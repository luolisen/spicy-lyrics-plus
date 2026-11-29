import assert from "node:assert/strict";
import { test } from "node:test";
import {
  autoPolicy, chooseResult, classifyTrack, cleanLyrics, matchTrack, parseLrc, parseWordLyrics,
  searchProvider, searchRounds, shiftTtml, splitTitle, stageLyrics, toTtml,
} from "./src/core.mjs";

const original = { title: "我本将心向明月", artists: ["王朝1982", "朱旭BooBoo"], durationMs: 221333 };

test("match all artists and reject altered versions and timelines", () => {
  assert(matchTrack(original, { ...original, artists: "朱旭BooBoo、王朝1982", durationMs: 221000 }));
  for (const field of [
    { artists: ["王朝1982"] }, { artists: ["王朝1982", "另一位艺人"] }, { durationMs: 225000 },
    { durationMs: undefined }, { title: original.title + "（DJ版）" },
    { title: original.title + " - Slowed" }, { title: original.title + " Remix" },
    { title: original.title + "（现场）" },
  ]) assert(!matchTrack(original, { ...original, ...field }));
  assert(!matchTrack({ ...original, title: original.title + "（DJ版）" }, original));
});

test("LRC reads offset, empty boundaries and duplicate timestamps and escapes XML", () => {
  const lrc = "[offset:+200]\n[00:01.00][00:06.0]第一 & <行>\n[00:04.00]\n[00:10.10]第二行";
  const lines = parseLrc(lrc, 11000);
  assert.deepEqual(lines.map(({ start, end }) => [start, end]), [[1200, 4200], [6200, 10300], [10300, 11000]]);
  const result = toTtml(lines, 11000);
  assert.equal(result.timing, "Line");
  assert.match(result.ttml, /00:01\.200.*第一 &amp; &lt;行&gt;/);
  assert.deepEqual(parseLrc("[00:00]纯音乐，请欣赏", 11000), []);
});

test("KRC, YRC and QRC use the positions from their native clocks", () => {
  const formats = {
    krc: "[1000,700]<0,300,0>你<300,400,0>好\n[3000,800]<0,400,0>朋<400,400,0>友",
    yrc: "[1000,700](1000,300,0)你(1300,400,0)好\n[3000,800](3000,400,0)朋(3400,400,0)友",
    qrc: "[1000,700]你(1000,300)好(1300,400)\n[3000,800]朋(3000,400)友(3400,400)",
  };
  for (const [format, input] of Object.entries(formats)) {
    const lines = parseWordLyrics(input, format, 9000);
    assert.deepEqual(lines[0].words.map(({ start, end }) => [start, end]), [[1000, 1300], [1300, 1700]]);
    const result = toTtml(lines, 9000);
    assert.equal(result.timing, "Word");
    assert.match(result.ttml, /<span begin="00:01\.300" end="00:01\.700">好<\/span>/);
  }
});

test("a broken word timeline keeps line timing and text", () => {
  const lines = parseWordLyrics("[1000,700]<0,300,0>第<900,400,0>一\n[3000,700]<0,300,0>第<900,400,0>二", "krc", 9000);
  assert.equal(lines[0].text, "第一");
  assert.equal(lines[0].words, undefined);
  assert.equal(toTtml(lines, 9000).timing, "Line");
});

test("a verified word result outranks a line result from a higher-priority source", () => {
  const line = { provider: "netease", timing: "Line", lines: 4, ttml: "<tt id='line'></tt>" };
  const word = { provider: "qqmusic", timing: "Word", lines: 4, ttml: "<tt id='word'></tt>" };
  assert.equal(chooseResult([line, null, word]), word);
  assert.equal(chooseResult([line, null]), line);
  assert.equal(chooseResult([null]), null);
});

function mockDb(initial) {
  const records = new Map(initial === undefined ? [] : [["track", initial]]);
  return {
    records,
    async add(store, value, uri) {
      assert.equal(store, "lyricsStore");
      if (records.has(uri)) throw new DOMException("", "ConstraintError");
      records.set(uri, value);
    },
    transaction(store, mode) {
      assert.equal(store, "lyricsStore");
      assert.equal(mode, "readwrite");
      return { store: { get: (uri) => records.get(uri), delete: (uri) => records.delete(uri) }, done: Promise.resolve() };
    },
  };
}

test("staging preserves a preexisting manual key, even if its value is unreadable", async () => {
  const db = mockDb({ oldImport: true });
  assert.equal(await stageLyrics(db, "track", "auto", () => assert.fail("must not refresh")), "manual-local");
  assert.deepEqual(db.records.get("track"), { oldImport: true });
});

test("staging is removed on failure and preserves any newer native import", async () => {
  const db = mockDb();
  await assert.rejects(stageLyrics(db, "track", "auto", async () => { throw Error("test failure"); }));
  assert(!db.records.has("track"));
  assert.equal(await stageLyrics(db, "track", "auto", async () => {
    db.records.set("track", "manual TTML");
    return "rendered";
  }), "rendered");
  assert.equal(db.records.get("track"), "manual TTML");
});

test("normalization keeps producer, drum style and explicit playback speed", () => {
  const edition = { title: "唐人恋曲 - Dj伟然 咚鼓版", artists: ["小唐人", "偉然"], durationMs: 206000 };
  assert(matchTrack(edition, { ...edition, title: "唐人恋曲（DJ偉然 咚鼓版）", artists: ["小唐人"] }));
  assert(!matchTrack(edition, { ...edition, title: "唐人恋曲（DJ偉然 咚鼓版伴奏）" }));
  assert(!matchTrack(edition, { ...edition, title: "唐人恋曲（DJ阿福 咚鼓版）" }));
  const slow = { title: "测试曲（0.8x Slowed）", artists: ["艺术家"], durationMs: 210000 };
  assert(!matchTrack(slow, { ...slow, title: "测试曲（0.9x Slowed）" }));
  assert(!matchTrack(slow, { ...slow, title: "测试曲（Slowed）" }));
  assert.equal(splitTitle("辞九门回忆 - 节奏版").version, "rhythm");
  assert.equal(splitTitle("年輪 - DJ版").version, "mix");
  const combined = splitTitle("曲名 (0.9x版)(DJ Wave版)");
  assert.equal(combined.base, "曲名");
  assert.match(combined.version, /rate:0.9/);
  assert.equal(combined.author, "wave");
  assert(!matchTrack({ ...slow, title: "测试曲（DJ版）" }, { ...slow, title: "测试曲（Remix版）" }));
  assert.equal(searchRounds({ title: "年輪 - ＤＪ版", artists: ["等什么君（邓寓君）"] })[2].title, "年轮");
});

test("rejected original recordings are never downloadable as review choices", async () => {
  const track = { title: "年輪 - DJ版", artists: ["DJ阿福"], durationMs: 418000 };
  let downloads = 0;
  const response = await searchProvider("kugou", track, AbortSignal.timeout(500), {
    manual: true,
    catalog: () => [{ ...track, title: "年轮", id: "1" }],
    read: () => { downloads++; },
  });
  assert.equal(downloads, 0);
  assert.deepEqual(response.candidates[0].reasons, ["version-mismatch"]);
  assert.equal(response.state, "no-match");
  assert(!classifyTrack(track, { ...track, title: "年轮" }).review);
  assert(classifyTrack(track, { ...track, title: "年轮（DJ阿福版）" }).review);
});

test("a shared release can verify a DJ omitted from the lyric catalog’s performer list", () => {
  const track = { title: "风催雨 - DJ0.8x-emo版", artists: ["费戚戚", "DJlucky小阳"],
    album: "风催雨 (DJlucky小阳版)", durationMs: 258000 };
  const candidate = { ...track, title: "风催雨 (DJ0.8x-emo版)", artists: ["费戚戚"] };
  assert(matchTrack(track, candidate));
  for (const change of [
    { album: "" }, { album: "风催雨 (DJlucky小阳精选)" }, { durationMs: 259001 },
    { title: "风催雨 (DJ0.8x-emo版伴奏)" }, { title: "风催雨 (DJ0.9x-emo版)" },
    { title: "风催雨 (DJ0.8x-氛围版)" }, { title: "风催雨 (DJlucky小阳版)" },
    { artists: ["DJlucky小阳"] }, { artists: ["费戚戚", "另一位艺人"] },
  ]) assert(!matchTrack(track, { ...candidate, ...change }), JSON.stringify(change));
  assert(!matchTrack({ ...track, artists: [...track.artists, "另一位艺人"] }, candidate));
  const genericAlbum = "风催雨精选 (DJlucky小阳版)";
  assert(!matchTrack({ ...track, album: genericAlbum }, { ...candidate, album: genericAlbum }));
});

test("exact edition, album and duration can supply plain lyrics while timed searches continue", async () => {
  const track = { title: "晚风 - DJ版", artists: ["测试歌手"], album: "晚风单曲", durationMs: 240000 };
  const plain = { ...track, id: "plain", title: "晚风 (DJ版)", durationMs: 239000 };
  const shift = { ...plain, id: "other-release", album: "合集" };
  const timed = { ...plain, id: "timed" };
  async function lookup(withTimed) {
    let round = 0;
    return searchProvider("lrclib", track, new AbortController().signal, {
      catalog: async () => ++round === 1 ? [plain, shift] : withTimed ? [timed] : [],
      read: async (song) => ({ timing: song.id === "timed" ? "Line" : "None" }),
    });
  }
  assert.deepEqual((await lookup(false)).choices.map(choice => [choice.id, choice.timing]), [["plain", "None"]]);
  assert.deepEqual((await lookup(true)).choices.map(choice => [choice.id, choice.timing]), [["timed", "Line"], ["plain", "None"]]);
});

test("cleaning archives structured credits and keeps chorus, spoken and overlapping vocals", () => {
  const lead = { start: 40000, end: 41000, text: "我唱", words: [{ start: 40000, end: 40400, text: "我" }, { start: 40400, end: 41000, text: "唱" }] };
  const lines = [
    { start: 1000, end: 1200, text: "作词：某某" },
    { start: 1200, end: 1400, text: "混音: 某某" },
    { start: 2410, end: 2600, text: "点击" },
    { start: 3500, end: 5200, text: "（念白）且听我说" },
    { start: 5200, end: 5500, text: "戏腔：我来试问" },
    lead, { ...lead }, { ...lead, text: "你唱", words: [] },
    { ...lead, start: 51000, end: 52000, words: undefined },
    { start: 80000, end: 82000, text: "作词：我想你啊！" },
    { start: 170000, end: 171000, text: "未经版权方授权，不得使用" },
    { start: 171000, end: 172000, text: "undefined" },
  ];
  const result = cleanLyrics(lines, 172000, { structuredCredits: ["lyricist: Source"] });
  assert.deepEqual(result.lines.map(row => row.text), ["点击", "（念白）且听我说", "戏腔：我来试问", "我唱", "你唱", "我唱", "作词：我想你啊！"]);
  assert.deepEqual(result.credits, ["lyricist: Source", "作词：某某", "混音: 某某"]);
  assert.deepEqual(result.lines[3].words, lead.words);
});

test("the LRC reader retains different voices on a shared timestamp", () => {
  const lines = parseLrc("[00:03]甲\n[00:03]乙\n[00:03]甲\n[00:05]甲", 12000);
  assert.deepEqual(lines.map(({ start, text }) => [start, text]), [[3000,"甲"],[3000,"乙"],[5000,"甲"]]);
});

test("calibration shifts both words and lines together inside the song bounds", () => {
  const lines = parseWordLyrics("[1000,700]<0,300,0>你<300,400,0>好\n[3000,500]<0,200,0>朋<200,300,0>友", "krc", 5000);
  const ttml = toTtml(lines, 5000).ttml;
  assert.match(shiftTtml(ttml, 5000, 200), /<span begin="00:01\.500" end="00:01\.900">好<\/span>/);
  assert.match(shiftTtml(ttml, 5000, -1400), /<span begin="00:00\.000" end="00:00\.300">好<\/span>/);
  assert.equal(shiftTtml(ttml, 5000, 0), ttml);
});

test("quality gates protect native Local DB and temporary uploads; third mode obeys provider priority", () => {
  assert.deepEqual(autoPolicy({ state: "native", source: "Apple Music", timing: "Line" }, "quality"), { allowed: true, minimum: 2 });
  assert.equal(autoPolicy({ state: "native", source: "Apple Music", timing: "Line" }, "original").allowed, false);
  assert.equal(autoPolicy({ state: "native", source: "Apple Music", timing: "Word" }, "quality").allowed, false);
  assert.equal(autoPolicy({ state: "native", source: "Apple Music", timing: "Word" }, "third-party").allowed, true);
  assert.equal(autoPolicy({ state: "native", source: "Local DB", timing: "Line" }, "third-party", true).allowed, false);
  assert.equal(autoPolicy({ state: "protected", timing: "Line" }, "third-party", true).allowed, false);
  const word = { provider: "kugou", timing: "Word", lines: 4, ttml: "<tt id='a'></tt>" };
  const line = { provider: "qqmusic", timing: "Line", lines: 4, ttml: "<tt id='b'></tt>" };
  assert.equal(chooseResult([word, line], "third-party", ["qqmusic", "kugou"]), line);
  assert.equal(chooseResult([word, line], "quality"), word);
  assert.equal(chooseResult([line], "quality", ["qqmusic"], 2), null);
});

test("a broad search can recover the exact edition after earlier misses without accepting the base take", async () => {
  const track = { title: "测试曲 - ＤＪ甲版", artists: ["歌者（艺名）"], durationMs: 210000 };
  const calls = [];
  const outcome = await searchProvider("qqmusic", track, AbortSignal.timeout(500), {
    catalog: (query) => {
      calls.push(query.title);
      return [{ ...track, id: "wrong", title: "测试曲" }, ...(query.broad ? [{ ...track, id: "right" }] : [])];
    },
    read: (song) => {
      assert.equal(song.id, "right");
      return { timing: "Line", lines: 3, ttml: "<tt id='test'></tt>" };
    },
  });
  assert.equal(calls.length, 3);
  assert.equal(outcome.state, "matched");
  assert.equal(outcome.choices[0].id, "right");
  assert.equal(outcome.candidates[0].reasons[0], "version-mismatch");
});
