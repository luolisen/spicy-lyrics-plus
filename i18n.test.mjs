import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { createI18n, LANGUAGE_KEY, languages, resolveLocale, resources, translate } from "./src/i18n.mjs";
import { autoPolicy, chooseResult, classifyTrack, cleanLyrics, MODES, PROVIDERS, RANK, searchRounds, toTtml } from "./src/core.mjs";
import { encryptQrc, decryptQrc } from "./vendor/qrc-codec.mjs";

test("all ten locale resources have the English keys and the same template placeholders", async () => {
  const placeholders = (str) => [...str.matchAll(/\{[A-Za-z]+\}/g)].map(([fragment]) => fragment).sort();
  assert.equal(Object.keys(languages).length, 10);
  assert.deepEqual(Object.keys(languages), Object.keys(resources));
  for (const [locale, dictionary] of Object.entries(resources)) {
    assert.deepEqual(Object.keys(dictionary).sort(), Object.keys(resources.en).sort(), locale);
    for (const [key, english] of Object.entries(resources.en)) {
      assert.ok(dictionary[key].trim(), `${locale} ${key}`);
      assert.deepEqual(placeholders(dictionary[key]), placeholders(english), `${locale} ${key}`);
    }
  }
  const targets = [
    "./engine/src/plus/Diagnostics.tsx",
    "./engine/src/components/Pages/PageView.ts",
    "./engine/src/components/ReactComponents/SettingsPanel/index.tsx",
  ];
  const source = (await Promise.all(targets.map((path) => readFile(new URL(path, import.meta.url), "utf8")))).join("\n");
  for (const match of source.matchAll(/\b(?:t|notify|menuLabel)\("([\w.-]+)"(?!\s*\+)/g)) {
    assert.ok(resources.en[match[1]], match[1]);
  }
  for (const [prefix, values] of [["mode", MODES], ["type", Object.keys(RANK)], ["source", [...PROVIDERS, "cn", "cache"]]]) {
    for (const value of values) assert.ok(resources.en[prefix + "." + value], value);
  }
});

test("missing or unsupported translations fall back to English", () => {
  assert.equal(translate("ja", "round", { number: 2, detail: "3" }, { en: resources.en, ja: {} }), "Round 2 • 3");
  assert.equal(resolveLocale("not a locale"), "en");
  for (const [value, result] of [["zh_HK", "zh-TW"], ["zh-Hant", "zh-TW"], ["zh-Hans", "zh-CN"],
    ["ja-JP", "ja"], ["es-419", "es"], ["pt-PT", "pt-BR"], ["it-IT", "en"]]) assert.equal(resolveLocale(value), result);
});

test("locale changes notify once, persist only the language key, and follow client updates again", () => {
  const data = new Map([["cache", "word-lyrics"], ["policy", "quality"]]);
  const storage = { getItem: (key) => data.get(key), setItem: (key, value) => data.set(key, value) };
  let client = "zh-HK";
  const options = { storage, getClientLocale: () => client };
  const i18n = createI18n(options);
  const changes = [];
  const off = i18n.subscribe((locale) => changes.push(locale));
  assert.equal(i18n.locale(), "zh-TW");
  i18n.setPreference("de");
  i18n.setPreference("de");
  client = "pt-BR"; i18n.refresh();
  assert.equal(createI18n(options).locale(), "de");
  assert.equal(data.get(LANGUAGE_KEY), "de");
  assert.equal(i18n.setPreference("xx"), false);
  i18n.setPreference("follow");
  assert.equal(i18n.locale(), "pt-BR");
  assert.deepEqual(changes, ["de", "pt-BR"]);
  off(); client = "fr"; i18n.refresh();
  assert.deepEqual(changes, ["de", "pt-BR"]);
  assert.equal(data.get("cache"), "word-lyrics");
  assert.equal(data.get("policy"), "quality");
});

test("local version labels compare across languages but unfamiliar edits stay distinct", () => {
  for (const alternate of ["光 (En concierto)", "光 (라이브)", "光 (En direct)", "光 Ao vivo", "光 (Живое исполнение)",
    "光 (Im Konzert)", "光 (Концерт)", "光ライブ版", "光 Live Version"]) {
    const track = { title: "光 (ライブ版)", artists: ["Ａ"], durationMs: 215000 };
    assert.equal(classifyTrack(track, { ...track, title: alternate }).auto, true, alternate);
    assert.equal(classifyTrack(track, { ...track, title: "光 (インスト版)" }).review, false);
    assert.equal(classifyTrack(track, { ...track, title: "光" }).review, false);
  }
});

test("signed aliases and Latin accents match; guessed romanization goes to review only", () => {
  for (const [title, artist, romanTitle, romanArtist] of [
    ["さくら", "やまだ", "Sakura", "Yamada"], ["바다", "민지", "Bada", "Minji"], ["Песня", "Анна", "Pesnya", "Anna"],
  ]) {
    const track = { title, artists: [artist], durationMs: 190000 };
    const candidate = { ...track, title: romanTitle, artists: [romanArtist], durationMs: 190200 };
    const result = classifyTrack(track, candidate);
    assert(!result.auto && result.review && result.reasons.includes("transliteration-unverified"), title);
    assert.equal(classifyTrack(track, { ...candidate, title: romanTitle + " (Live)" }).review, false);
    assert.equal(classifyTrack({ ...track, aliases: { title: romanTitle, artists: [romanArtist] } }, candidate).auto, true);
    assert(searchRounds(track).some((round) => round.title.toLowerCase() === romanTitle.toLowerCase()));
  }
  const track = { title: "東京 (Tokyo)", artists: ["日本語名 (Latin Name)", "Beyoncé"], durationMs: 211000 };
  assert(classifyTrack(track, { ...track, title: "Tokyo", artists: ["Latin Name", "Beyonce"] }).auto);
  assert(!classifyTrack(track, { ...track, title: "Tokyo", artists: ["Latin Name"] }).auto);
  assert.deepEqual(searchRounds(track).at(-1), { title: "Tokyo", artists: ["Latin Name", "Beyonce"], broad: true });
  assert(!classifyTrack({ ...track, title: "東京" }, { ...track, title: "東京 (Club Edit)" }).review);
  const kana = { title: "ｻｸﾗ", artists: ["ヤマダ"], durationMs: 203000 };
  assert(classifyTrack(kana, { ...kana, title: "さくら", artists: ["やまだ"] }).auto);
  assert.equal(searchRounds({ ...kana, title: "桜 (さくら)" }).at(-1).title, "さくら");
  const possibleReading = classifyTrack({ ...kana, title: "桜 (さくら)" }, { ...kana, title: "さくら" });
  assert(!possibleReading.auto && possibleReading.review);
});

test("multilingual credits and rights notices are removed without changing vocals or timestamps", () => {
  const fieldLines = ["Lyrics by: Alex", "作詞・作曲：山田", "작곡: 김", "Автор слов: Анна",
    "Mezcla: Marta", "Produktion: Alex", "Mixage : Anaïs", "Gravadora: João", "℗ 2025 Test"];
  const sung = ["I met the producer", "私は歌う", "합창으로 불러", "Мы поём", "Cantamos más", "Wir singen", "On chante", "Nós cantamos", "Paroles : je t’aime"];
  const entries = [...fieldLines, ...sung, sung[1]].map((text, index) => {
    const start = index < fieldLines.length ? index * 750 : 47000 + index * 2500;
    return { start, end: start + 1000, text, words: [{ start, end: start + 500, text }] };
  });
  const { lines, removed } = cleanLyrics(entries, 150000);
  assert.equal(removed, fieldLines.length);
  assert.deepEqual(lines, entries.slice(fieldLines.length));
  const ttml = toTtml(lines, 150000).ttml;
  assert(ttml.includes("Nós cantamos") && !ttml.includes("Lyrics by"));
});

test("quality first upgrades native plain text to a verified line result", () => {
  const native = { state: "native", source: "Apple Music", timing: "None" };
  const policy = autoPolicy(native, "quality");
  const line = { provider: "qqmusic", timing: "Line", lines: 3, ttml: "<tt id='test'></tt>", match: { auto: true } };
  assert.equal(policy.minimum, 1);
  assert.equal(chooseResult([line], "quality", ["qqmusic"], policy.minimum), line);
  assert.equal(chooseResult([{ ...line, match: { auto: false, review: true } }], "quality", ["qqmusic"], policy.minimum), null);
  assert.equal(autoPolicy({ ...native, timing: "Line" }, "quality").minimum, 2);
});

test("the packaged QRC dependency can decode a synthetic known-format fixture", () => {
  const fixture = '<QrcInfos><Lyric_1 LyricContent="[1000,500]测试(1000,500)"/></QrcInfos>';
  assert.equal(decryptQrc(encryptQrc(fixture)), fixture);
});
