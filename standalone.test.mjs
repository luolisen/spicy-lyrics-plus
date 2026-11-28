import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { build } from "esbuild";
import { openDB } from "idb";
import "fake-indexeddb/auto";
import { toTtml } from "./src/core.mjs";
import { findLyrics, loadRecording, migrateCompanion, readPolicy, savePin } from "./engine/src/plus/lyrics.mjs";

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
  for (const token of ["spicy-lyrics-plus:standalone", "PlusDockHeart", "spicylyricsplus", "slp-tools"]) {
    assert.ok(code.includes(token), token);
  }
  for (const token of ["SpicyLyrics-WebAuth", "api.spicylyrics.org", "window.SpicyLyrics", "pkgs.spikerko.org"]) {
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
