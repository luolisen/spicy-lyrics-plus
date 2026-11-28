import { createServer } from "node:http";
import { inflateSync } from "node:zlib";
import { pathToFileURL } from "node:url";
import { chooseResult, getJson, LyricsParseError, parseLrc, parseWordLyrics, searchProvider, toTtml } from "./core.mjs";

const origin = "https://xpui.app.spotify.com";
import { HELPER_HOST, HELPER_IP, HELPER_PORT } from "./helper-contract.mjs";

const host = HELPER_HOST;
const headers = (referer) => ({ Accept: "application/json", Referer: referer, "User-Agent": "Spicy Lyrics Plus/0.5.0 (https://github.com/luolisen/spicy-lyrics-plus)" });
const parse = (text, kind, track) => {
  if (typeof text !== "string" || !text.trim()) return null;
  const lines = kind === "lrc" ? parseLrc(text, track.durationMs) : parseWordLyrics(text, kind, track.durationMs);
  const result = toTtml(lines, track.durationMs);
  if (!result) throw new LyricsParseError("Unusable " + kind.toUpperCase() + " payload");
  return result;
};
const orderQuality = (results) => results.find((entry) => entry?.timing === "Word") ?? results.find(Boolean) ?? null;

async function neteaseCatalog(query, signal) {
  const raw = await getJson("https://music.163.com/api/search/get/web", {
    s: query.broad ? query.title + " " + query.artists[0] : [query.title, ...query.artists].join(" "),
    type: 1, limit: query.broad ? 20 : 10, offset: 0,
  }, signal);
  if (raw?.code !== 200 || (!Array.isArray(raw.result?.songs) && raw.result?.songCount !== 0)) {
    throw new LyricsParseError("NetEase search response missing songs");
  }
  return (raw.result.songs ?? []).map((song) => ({
    id: song.id, title: song.name, artists: (song.artists ?? song.ar ?? []).map((artist) => artist.name),
    durationMs: song.duration ?? song.dt, album: song.album?.name ?? song.al?.name,
  }));
}

async function neteaseLyrics(song, signal, track) {
  const data = await getJson("https://music.163.com/api/song/lyric/v1", { id: song.id, lv: -1, yv: -1 }, signal);
  if (data?.code !== 200) throw new LyricsParseError("NetEase lyrics response rejected");
  if (data.pureMusic || data.nolyric) return null;
  return parseTimedPair(data.yrc?.lyric, "yrc", data.lrc?.lyric, track);
}

function parseTimedPair(word, kind, line, track) {
  const parsed = [];
  let error;
  for (const [text, format] of [[word, kind], [line, "lrc"]]) {
    try {
      const entry = parse(text, format, track);
      if (entry?.timing === "Word") return entry;
      if (entry) parsed.push(entry);
    } catch (caught) { error = caught; }
  }
  if (!parsed.length && error) throw error;
  return orderQuality(parsed);
}

function krcText(encoded) {
  const bytes = Buffer.from(encoded, "base64");
  if (bytes.length < 5 || bytes.subarray(0, 4).toString() !== "krc1") throw new LyricsParseError("Invalid KRC header");
  // KRC header and mask documented by lrcmux (MIT).
  const key = Buffer.from("404761775e3274475136312dced26e69", "hex");
  const data = bytes.subarray(4);
  for (let i = 0; i < data.length; i++) data[i] ^= key[i % key.length];
  try { return inflateSync(data, { maxOutputLength: 500_000 }).toString("utf8"); }
  catch { throw new LyricsParseError("Invalid KRC compressed payload"); }
}

async function kugouCatalog(query, signal, track) {
  const data = await getJson("https://krcs.kugou.com/search", {
    ver: 1, man: "yes", client: "mobi",
    keyword: query.artists.join("、") + " - " + query.title, duration: track.durationMs,
  }, signal, { headers: headers("https://www.kugou.com/") });
  if (data?.status !== 200 || !Array.isArray(data.candidates)) throw new LyricsParseError("KuGou search rejected");
  return data.candidates.map((song) => ({
    id: song.id, accesskey: song.accesskey, title: song.song, artists: song.singer, durationMs: song.duration,
    unverified: song.product_from !== "官方推荐歌词" || !song.accesskey,
  }));
}

async function kugouLyrics(song, signal, track) {
  return fetchFormats(["krc", "lrc"], signal, async (fmt) => {
    const payload = await getJson("https://lyrics.kugou.com/download", {
      ver: 1, client: "pc", charset: "utf8", fmt, id: song.id, accesskey: song.accesskey,
    }, signal, { headers: headers("https://www.kugou.com/") });
    if (payload?.status !== 200) throw new LyricsParseError("KuGou lyrics response rejected");
    if (!payload.content) return null;
    const text = fmt === "krc" ? krcText(payload.content) : Buffer.from(payload.content, "base64").toString("utf8");
    return parse(text, fmt, track);
  });
}

async function fetchFormats(formats, signal, read) {
  let line = null, error;
  for (const format of formats) {
    if (signal.aborted) break;
    try {
      const result = await read(format);
      if (result?.timing === "Word") return result;
      line ??= result;
    } catch (caught) { error = caught; }
  }
  if (!line && error) throw error;
  return line;
}

function qrcAttribute(xml) {
  const attribute = xml.match(/\bLyricContent\s*=\s*"([^"]*)"/i)?.[1];
  if (attribute === undefined) throw new LyricsParseError("QQ Music QRC content missing");
  return attribute.replace(/&(amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);/gi, (entity, value) => {
    if (value.startsWith("#")) {
      const code = value.startsWith("#x") ? Number.parseInt(value.slice(2), 16) : Number(value.slice(1));
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : entity;
    }
    return { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" }[value] ?? entity;
  });
}

async function qqCatalog(query, signal) {
  const data = await getJson("https://shc.y.qq.com/soso/fcgi-bin/client_search_cp", {
    w: query.title + " " + query.artists[0], format: "json", new_json: 1, t: 0, aggr: 1, cr: 1, p: 1, n: query.broad ? 20 : 10,
  }, signal, { headers: headers("https://y.qq.com/") });
  if (data?.code !== 0 || !Array.isArray(data.data?.song?.list)) throw new LyricsParseError("QQ Music search response rejected");
  return data.data.song.list.filter((song) => Number.isInteger(song.id)).map((song) => ({
    id: song.id, title: song.title, artists: (song.singer ?? []).map((artist) => artist.name), album: song.album?.name,
    durationMs: Number(song.interval) * 1000,
  }));
}

async function qqLyrics(song, signal, track) {
  const operation = "music.musichallSong.PlayLyricInfo.GetPlayLyricInfo";
  return fetchFormats([1, 0], signal, async (qrc) => {
    const payload = await getJson("https://u.y.qq.com/cgi-bin/musicu.fcg", {}, signal, {
      method: "POST", headers: { ...headers("https://y.qq.com/"), "Content-Type": "application/json" },
      body: JSON.stringify({ [operation]: {
        module: "music.musichallSong.PlayLyricInfo", method: "GetPlayLyricInfo",
        param: { crypt: 0, qrc, songID: song.id },
      } }),
    });
    const reply = payload?.[operation];
    if (payload?.code !== 0 || reply?.code !== 0) throw new LyricsParseError("QQ Music lyric response rejected");
    const lyric = reply.data?.lyric;
    if (typeof lyric !== "string" || !lyric) return null;
    if (qrc && reply.data.qrc === 1) {
      const { decryptQrc } = await import("../vendor/qrc-codec.mjs");
      if (!/^(?:[\da-f]{16})+$/i.test(lyric) || lyric.length > 120_000) throw new LyricsParseError("Invalid QQ Music QRC");
      let decoded;
      try { decoded = decryptQrc(lyric); }
      catch { throw new LyricsParseError("QQ Music QRC decompression failed"); }
      return parse(qrcAttribute(decoded), "qrc", track);
    }
    return parse(lyric.startsWith("[") ? lyric : Buffer.from(lyric, "base64").toString("utf8"), "lrc", track);
  });
}

export async function searchCn(track, signal = new AbortController().signal, manual = false) {
  const methods = { netease: [neteaseCatalog, neteaseLyrics], kugou: [kugouCatalog, kugouLyrics], qqmusic: [qqCatalog, qqLyrics] };
  const reports = {}, choices = [];
  await Promise.all(Object.entries(methods).map(async ([name, [catalog, read]]) => {
    const deadline = AbortSignal.any([signal, AbortSignal.timeout(6600)]);
    const { choices: found, ...report } = await searchProvider(name, track, deadline, {
      catalog: (query, signal) => catalog(query, signal, track),
      read: (song, signal) => read(song, signal, track),
      manual,
    });
    reports[name] = report;
    choices.push(...found);
  }));
  return { reports, choices, result: chooseResult(choices) };
}

function readTrack(url) {
  const title = url.searchParams.get("title");
  const album = url.searchParams.get("album") ?? "";
  const durationMs = Number(url.searchParams.get("ms"));
  let artists;
  try { artists = JSON.parse(url.searchParams.get("artist")); }
  catch { return null; }
  if (!title?.trim() || title.length > 300 || album.length > 300 || !Array.isArray(artists) || !artists.length
    || artists.length > 12 || !artists.every((artist) => typeof artist === "string" && artist.trim() && artist.length <= 150)
    || !Number.isInteger(durationMs) || durationMs < 1000 || durationMs > 3_600_000) return null;
  let aliases;
  try {
    const value = JSON.parse(url.searchParams.get("aliases") ?? "{}");
    if (value && typeof value === "object") {
      const cleaned = (text) => typeof text === "string" ? text.trim().slice(0, 150) : "";
      aliases = { title: cleaned(value.title),
        artists: Array.isArray(value.artists) ? value.artists.slice(0, artists.length).map(cleaned) : [] };
    }
  } catch { /* An invalid optional aliases argument does not change the track. */ }
  return { title, artists, album, durationMs, aliases };
}

export function createLyricsServer(search = searchCn) {
  let requests = 0;
  const server = createServer(async (request, response) => {
    response.setHeader("Cache-Control", "no-store");
    const end = (status, data) => {
      if (response.destroyed || response.writableEnded) return;
      const payload = data === undefined ? "" : JSON.stringify(data);
      response.writeHead(status, { "Content-Type": "application/json; charset=utf-8" });
      response.end(payload);
    };
    try {
      if (request.headers.host !== host || request.headers.origin !== origin || request.url?.length > 5000) {
        return end(403);
      }
      const base = `http://${host}`;
      if (!request.url?.startsWith("/")) return end(400);
      let url;
      try { url = new URL(request.url, base); }
      catch { return end(400); }
      if (url.origin !== base) return end(400);
      if (url.pathname !== "/lyrics") return end(404);
      response.setHeader("Access-Control-Allow-Origin", origin);
      if (request.method === "OPTIONS") {
        response.setHeader("Access-Control-Allow-Methods", "GET");
        if (request.headers["access-control-request-private-network"] === "true") {
          response.setHeader("Access-Control-Allow-Private-Network", "true");
        }
        return end(204);
      }
      if (request.method !== "GET") return end(405);
      const track = readTrack(url);
      if (!track) return end(400);
      if (requests >= 4) return end(429);
      requests++;
      const abort = new AbortController();
      const cancel = () => abort.abort();
      response.once("close", cancel);
      try {
        end(200, await search(track, abort.signal, url.searchParams.get("review") === "1"));
      } finally {
        response.off("close", cancel);
        requests--;
      }
    } catch {
      if (response.headersSent) response.destroy();
      else end(500);
    }
  });
  server.requestTimeout = 10_000;
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  createLyricsServer().listen(HELPER_PORT, HELPER_IP, () => console.log(`Spicy Lyrics Plus helper on ${HELPER_HOST}`));
}
