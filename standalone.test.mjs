import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";
import { openDB } from "idb";
import "fake-indexeddb/auto";
import { toTtml } from "./src/core.mjs";
import { $nativeUpstreamConsent, findLyrics, loadRecording, migrateCompanion, nativeUpstreamConsent, readPolicy, retainDuringLookupFailure, savePin, savePolicy, setNativeUpstreamEnabled, nativeUpstreamEnabled,
  setHelperEnabled } from "./engine/src/plus/lyrics.mjs";

import { HELPER_URL, LEGACY_HELPER_URL } from "./src/helper-contract.mjs";

const track = { uri: "spotify:track:0123456789012345678901", title: "Evening fixture", artists: ["Made-up artist"], durationMs: 120000,
  album: "", aliases: { title: "", artists: [] } };
const signal = () => new AbortController().signal;
const sample = (timing, provider) => ({
  timing, provider, ttml: '<tt xmlns="http://www.w3.org/ns/ttml"><body><p>Sample</p></body></tt>',
  lines: 2, match: { score: 100, auto: true },
});
const plan = (mode) => ({ mode, priority: ["netease", "lrclib", "kugou", "qqmusic"] });
const lookup = (choice) => async () => ({ choices: [choice], reports: { [choice.provider]: { state: "matched" } } });
const mapStorage = () => {
  const data = new Map();
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
};

async function loadTs(contents) {
  const { outputFiles } = await build({
    stdin: { contents, resolveDir: process.cwd(), loader: "ts" },
    bundle: true, platform: "node", format: "esm", write: false,
  });
  return import("data:text/javascript;base64," + Buffer.from(outputFiles[0].text).toString("base64"));
}

test("only the authorized public lookup is needed when the optional helper is absent", async () => {
  const result = await findLyrics(track, signal(), {
    policy: plan("quality"),
    publicSearch: lookup(sample("Line", "lrclib")),
    helperSearch: async () => { throw new TypeError("Connection refused"); },
  });
  assert.equal(result.best.provider, "lrclib");
  assert.equal(result.reports.cn.state, "unavailable");
});

test("an optional helper timeout remains visible when the public source has no lyrics", async () => {
  const result = await findLyrics(track, signal(), {
    policy: plan("quality"),
    publicSearch: async () => ({ choices: [], reports: { lrclib: { state: "no-lyrics" } } }),
    helperSearch: async () => { throw new DOMException("Test timeout", "TimeoutError"); },
  });
  assert.equal(result.best, null);
  assert.equal(result.state, "timeout");
  assert.equal(result.reports.cn.state, "timeout");
});

test("original first avoids helper requests on a verified default-source hit", async () => {
  let helperCalls = 0;
  const result = await findLyrics(track, signal(), {
    policy: plan("original"), publicSearch: lookup(sample("Line", "lrclib")),
    helperSearch: async () => { helperCalls++; return lookup(sample("Word", "netease"))(); },
  });
  assert.equal(result.best.provider, "lrclib");
  assert.equal(helperCalls, 0);
});

test("quality prefers timing while third-party priority can prefer a verified line", async () => {
  const publicSearch = lookup(sample("Word", "lrclib"));
  const helperSearch = lookup(sample("Line", "netease"));
  assert.equal((await findLyrics(track, signal(), { policy: plan("quality"), publicSearch, helperSearch })).best.provider, "lrclib");
  assert.equal((await findLyrics(track, signal(), { policy: plan("third-party"), publicSearch, helperSearch })).best.provider, "netease");
});

test("the three policies place exact upstream lyrics ahead on equal quality and preserve third-party upgrades", async () => {
  const direct = { provider: "spicy-upstream", timing: "Line", lyrics: { Type: "Line" } };
  let directCalls = 0, publicCalls = 0;
  const upstreamSearch = async () => { directCalls++; return { state: "matched", best: direct }; };
  const publicSearch = () => { publicCalls++; return lookup(sample("Line", "lrclib"))(); };
  const base = { upstreamSearch, publicSearch, includeHelper: false };
  assert.equal((await findLyrics(track, signal(), { ...base, policy: plan("original") })).best, direct);
  assert.equal(publicCalls, 0);
  assert.equal((await findLyrics(track, signal(), { ...base, policy: plan("quality") })).best, direct);
  assert.equal((await findLyrics(track, signal(), { ...base, policy: plan("quality"),
    publicSearch: lookup(sample("Word", "qqmusic")) })).best.provider, "qqmusic");
  assert.equal((await findLyrics(track, signal(), { ...base, policy: plan("third-party") })).best.provider, "lrclib");
  assert.equal(directCalls, 3);
  const fallback = await findLyrics(track, signal(), { ...base, policy: plan("original"),
    upstreamSearch: async () => ({ state: "unauthorized" }) });
  assert.equal(fallback.best.provider, "lrclib");
  assert.equal(fallback.reports["spicy-upstream"].state, "unauthorized");
  assert.equal(savePin(track, direct), false);
});

test("refreshes retain visible lyrics on a failed source without blocking equal quality or a manual pick", () => {
  const previous = { provider: "spicy-upstream", timing: "Word" };
  const line = sample("Line", "lrclib");
  const reports = { "spicy-upstream": { state: "timeout" } };
  assert.equal(retainDuringLookupFailure(previous, { state: "matched", best: line, reports }), true);
  assert.equal(retainDuringLookupFailure(previous, { state: "offline" }), true);
  assert.equal(retainDuringLookupFailure(previous, { state: "matched", best: sample("Word", "qqmusic"), reports }), false);
  assert.equal(retainDuringLookupFailure(previous, { state: "matched", best: line, reports, pinned: true }), false);
  assert.equal(retainDuringLookupFailure(previous, { state: "no-lyrics", reports: { cn: { state: "unavailable" } } }), false);
});

test("upstream opt-in persists and native payloads do not enter the external TTML cache", async (t) => {
  const storage = mapStorage();
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
  t.after(() => { delete globalThis.localStorage; });
  assert.equal(nativeUpstreamEnabled(), false);
  assert.equal(nativeUpstreamConsent(), null);
  assert.equal(readPolicy().mode, "quality");
  const choices = [];
  const unsubscribe = $nativeUpstreamConsent.listen((choice) => choices.push(choice));
  t.after(unsubscribe);
  assert.equal(setNativeUpstreamEnabled(true), true);
  assert.equal(nativeUpstreamEnabled(), true);
  assert.equal(savePolicy("original", plan("original").priority), true);
  const upstream = { provider: "spicy-upstream", timing: "Line", lyrics: { Type: "Line" } };
  const outcome = await loadRecording(track, signal(), {
    upstreamSearch: async (recording) => {
      assert.equal(recording.uri, track.uri);
      return { best: upstream, state: "matched" };
    },
  });
  assert.equal(outcome.best, upstream);
  assert.equal(storage.getItem("spicy-lyrics-plus:standalone:cache"), null);
  assert.equal(setNativeUpstreamEnabled(false), true);
  assert.equal(nativeUpstreamConsent(), false);
  assert.deepEqual(choices, [true, false]);
});

test("quality shows the first reliable result before slower providers finish, then returns the upgrade once", async () => {
  const direct = { provider: "spicy-upstream", timing: "Line", lyrics: { Type: "Line" } };
  const word = sample("Word", "qqmusic");
  const slow = Promise.withResolvers();
  const first = Promise.withResolvers();
  const displayed = [];
  const outcome = findLyrics(track, signal(), {
    policy: plan("quality"),
    upstreamSearch: async () => ({ state: "matched", best: direct }),
    publicSearch: async () => { throw new TypeError("Unavailable"); },
    helperSearch: () => slow.promise,
    onFirstResult(result) { displayed.push(result); first.resolve(result); },
  });
  assert.equal(await first.promise, direct);
  slow.resolve(await lookup(word)());
  assert.equal((await outcome).best, word);
  assert.deepEqual(displayed, [direct]);
});

test("quality never previews a review-only candidate or a request canceled by a song change", async () => {
  const word = sample("Word", "qqmusic");
  const controller = new AbortController();
  const displayed = [];
  await findLyrics(track, controller.signal, {
    policy: plan("quality"),
    publicSearch: lookup({ ...word, match: { auto: false, review: true } }),
    helperSearch: async () => {
      controller.abort();
      return lookup(word)();
    },
    onFirstResult: (result) => displayed.push(result),
  });
  assert.deepEqual(displayed, []);
});

test("legacy preferences and verified cache entries copy without overwriting or deleting", () => {
  const storage = mapStorage();
  const oldPolicy = "spicy-lyrics-cn-fallback:policy:v1";
  const oldCache = "spicy-lyrics-cn-fallback:cache:v3";
  const oldEnabled = "spicy-lyrics-cn-fallback:lyrics-enabled";
  storage.setItem(oldPolicy, JSON.stringify(plan("original")));
  const cache = JSON.stringify([
    [track.uri, { until: Date.now() + 10000, result: sample("Line", "lrclib") }],
    ["expired", { until: 1, result: sample("Line", "lrclib") }],
  ]);
  storage.setItem(oldCache, cache);
  storage.setItem(oldEnabled, "0");
  migrateCompanion(storage);
  assert.equal(readPolicy(storage).mode, "original");
  assert.equal(storage.getItem("spicy-lyrics-plus:standalone:enabled"), "false");
  const copied = JSON.parse(storage.getItem("spicy-lyrics-plus:standalone:cache"));
  assert.deepEqual(Object.keys(copied), [track.uri]);
  assert.equal(storage.getItem(oldCache), cache);
  storage.setItem(oldPolicy, JSON.stringify(plan("third-party")));
  migrateCompanion(storage);
  assert.equal(readPolicy(storage).mode, "original");
});

test("library copy preserves both databases, skips staging entries, and keeps Plus imports", async (t) => {
  const storage = mapStorage();
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
  t.after(() => { delete globalThis.localStorage; });
  const { migrateLibrary } = await loadTs('export { migrateLibrary } from "./engine/src/plus/migrate.ts";');
  const open = (name) => openDB(name, 1, { upgrade(db) { db.createObjectStore("lyricsStore"); } });
  const source = await open("spicylyrics"), plus = await open("spicylyricsplus");
  const protectedUri = "spotify:track:protected", staged = "spotify:track:staging";
  try {
    await source.put("lyricsStore", "original test text", track.uri);
    await source.put("lyricsStore", "old import", protectedUri);
    await source.put("lyricsStore", "<!-- spicy-lyrics-cn-fallback:stage:v1 -->payload", staged);
    await plus.put("lyricsStore", "new import", protectedUri);
    await migrateLibrary(plus);
    assert.equal(await source.count("lyricsStore"), 3);
    assert.equal(await plus.get("lyricsStore", track.uri), "original test text");
    assert.equal(await plus.get("lyricsStore", protectedUri), "new import");
    assert.equal(await plus.get("lyricsStore", staged), undefined);
  } finally {
    source.close();
    plus.close();
  }
});

test("the bundled renderer parser accepts formatted fallback TTML without changing words or timestamps", async (t) => {
  globalThis.Spicetify = { LocalStorage: { get: () => null } };
  t.after(() => { delete globalThis.Spicetify; });
  const { parseTTML } = await loadTs('export { parseTTML } from "./engine/src/utils/Lyrics/ttml/parser.ts";');
  const plain = toTtml([{ text: "今天下雨" }, { text: "但我喜欢" }], track.durationMs);
  const words = toTtml([
    { text: "今天下雨", start: 1000, end: 2000, words: [
      { text: "今天", start: 1000, end: 1500 }, { text: "下雨", start: 1500, end: 2000 },
    ] },
    { text: "但我喜欢", start: 2000, end: 3000, words: [
      { text: "但我", start: 2000, end: 2500 }, { text: "喜欢", start: 2500, end: 3000 },
    ] },
  ], track.durationMs);
  assert.deepEqual(parseTTML(plain.ttml).Lines.map((row) => row.Text), ["今天下雨", "但我喜欢"]);
  const parsed = parseTTML(words.ttml);
  assert.equal(parsed.Type, "Syllable");
  assert.deepEqual(parsed.Content[0].Lead.Syllables.map((item) => [item.Text, item.StartTime]), [["今天", 1], ["下雨", 1.5]]);
});

test("the Marketplace entry is the self-contained standalone release bundle", async () => {
  const manifest = JSON.parse(await readFile("manifest.json", "utf8"));
  const code = await readFile(manifest.main, "utf8");
  await Promise.all([readFile(manifest.preview), readFile(manifest.readme)]);
  for (const token of ["spicy-lyrics-plus:standalone", "PlusDockHeart", "spicylyricsplus", "slp-tools",
    "SpicyLyrics-WebAuth", "SpicyLyricsPlus_LyricsStore_g1"]) {
    assert.ok(code.includes(token), token);
  }
  for (const token of ["/v1/lyrics/", "grabPluginFile", "window.SpicyLyrics", "pkgs.spikerko.org"]) {
    assert.equal(code.includes(token), false, token);
  }
});


test("standalone refuses Marketplace paths pointing to the original renderer", async () => {
  const scripts = await readFile("builds/spicy-lyrics-plus.mjs", "utf8");
  let warnings = 0;
  const sandbox = {
    document: { body: {} },
    Spicetify: {
      LocalStorage: {}, Platform: { History: {} }, CosmosAsync: {}, Player: {},
      Config: { extensions: ["./builds/spicy-lyrics.mjs", "spicy-lyrics-plus.mjs"] },
      showNotification: () => { warnings++; },
    },
  };
  runInNewContext(scripts, sandbox);
  await sandbox[Symbol.for("spicy-lyrics-plus:standalone")];
  assert.equal(warnings, 1);
});

test("an offline manual pick stays available when online lookup is disabled", async (t) => {
  const storage = mapStorage();
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
  t.after(() => { delete globalThis.localStorage; });
  storage.setItem("spicy-lyrics-plus:standalone:enabled", "false");
  const pinned = sample("Word", "lrclib");
  assert.equal(savePin(track, pinned), true);
  const result = await loadRecording(track, signal(), { online: false });
  assert.equal(result.pinned, true);
  assert.deepEqual(result.best, pinned);
});

test("automatic helper lookup reuses the legacy port after the current port fails to connect", async (t) => {
  const storage = mapStorage();
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
  t.after(() => { setHelperEnabled(true); delete globalThis.localStorage; });
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    const endpoint = url.origin + url.pathname;
    calls.push(endpoint);
    if (endpoint === HELPER_URL) throw new TypeError("Connection refused");
    assert.equal(endpoint, LEGACY_HELPER_URL);
    return Response.json({ reports: { qqmusic: { state: "matched" } }, choices: [sample("Word", "qqmusic")] });
  });
  const publicSearch = lookup(sample("Line", "lrclib"));
  const result = await findLyrics(track, signal(), { policy: plan("quality"), publicSearch });
  assert.equal(result.best.provider, "qqmusic");
  assert.deepEqual(calls, [HELPER_URL, LEGACY_HELPER_URL]);
  await findLyrics(track, signal(), { policy: plan("quality"), publicSearch });
  assert.deepEqual(calls, [HELPER_URL, LEGACY_HELPER_URL, LEGACY_HELPER_URL]);
});

test("a legacy helper review becomes automatic only for the verified timed DJ recording", async (t) => {
  const storage = mapStorage();
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
  t.after(() => { setHelperEnabled(true); delete globalThis.localStorage; });
  const recording = { ...track, title: "晚风 - DJ0.8x-emo版", artists: ["歌手", "DJ小明"],
    album: "晚风 (DJ小明版)" };
  const candidate = { ...recording, id: "1", title: "晚风 (DJ0.8x-emo版)", artists: ["歌手"], auto: false, review: true };
  const wrongDuration = { ...candidate, id: "2", durationMs: recording.durationMs + 2000 };
  t.mock.method(globalThis, "fetch", async (url) => {
    const endpoint = url.origin + url.pathname;
    if (endpoint === HELPER_URL) throw new TypeError("Connection refused");
    assert.equal(endpoint, LEGACY_HELPER_URL);
    assert.equal(url.searchParams.get("review"), "1");
    return Response.json({ reports: { qqmusic: { state: "review", candidates: [candidate, wrongDuration] } }, choices: [
      { ...sample("Word", "qqmusic"), match: wrongDuration },
      { ...sample("None", "qqmusic"), match: candidate },
      { ...sample("Word", "qqmusic"), match: candidate },
    ] });
  });
  const result = await findLyrics(recording, signal(), { policy: plan("quality"), publicSearch: lookup(sample("Line", "lrclib")) });
  assert.equal(result.state, "matched");
  assert.equal(result.best.provider, "qqmusic");
  assert.deepEqual(result.choices.filter(({ provider }) => provider === "qqmusic").map(({ match }) => match.auto), [false, false, true]);
  assert.deepEqual(result.reports.qqmusic.candidates.map(({ auto }) => auto), [true, false]);
});

test("a reachable current helper wins and a server error does not duplicate the request", async (t) => {
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    const endpoint = url.origin + url.pathname;
    calls.push(endpoint);
    return new Response(null, { status: 429 });
  });
  const result = await findLyrics(track, signal(), { policy: plan("quality"), publicSearch: lookup(sample("Line", "lrclib")) });
  assert.equal(result.best.provider, "lrclib");
  assert.equal(result.reports.cn.state, "rate-limited");
  assert.deepEqual(calls, [HELPER_URL]);
});

test("explicitly disabling the local helper always keeps lookups on LRCLIB", async (t) => {
  const storage = mapStorage();
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
  t.after(() => { delete globalThis.localStorage; });
  assert.equal(setHelperEnabled(false), true);
  const calls = [];
  t.mock.method(globalThis, "fetch", async (url) => {
    calls.push(url.hostname);
    return Response.json([]);
  });
  assert.equal((await loadRecording(track, signal())).state, "no-lyrics");
  assert.ok(calls.length > 0);
  assert.ok(calls.every((host) => host === "lrclib.net"));
});
