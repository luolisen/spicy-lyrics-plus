import assert from "node:assert/strict";
import { test } from "node:test";
import audit from "./src/upstream-locales/audit.json" with { type: "json" };
import { auditedVersion, searchUpstreamSettings, upstreamLocales, upstreamTranslation, versionStatus } from "./src/upstream-catalog.mjs";
import { languages } from "./src/i18n.mjs";

test("each upstream locale covers the audited 6.5.10 catalog and preserves template keys", () => {
  assert.deepEqual(Object.keys(upstreamLocales), Object.keys(languages));
  const english = Object.keys(upstreamLocales.en).sort();
  assert.deepEqual(english, Object.keys(audit.strings).sort());
  assert(audit.index.every(({ label, description }) => english.includes(label) && english.includes(description)));
  const tokens = (text) => text.match(/\{[A-Za-z]+\}/gu)?.sort() ?? [];
  for (const [locale, dictionary] of Object.entries(upstreamLocales)) {
    assert.deepEqual(Object.keys(dictionary).sort(), english, locale);
    for (const key of english) {
      assert(dictionary[key].trim(), locale + " " + key);
      assert(!/ZXQ\s*\d+\s*QXZ/iu.test(dictionary[key]), locale + " " + key);
      assert.deepEqual(tokens(dictionary[key]), tokens(key), locale + " " + key);
    }
  }
});

test("matching is exact, with an English fallback for unsupported languages and unknown UI labels", () => {
  assert.equal(upstreamTranslation("xx", "Renderer Visual Style").text, "Renderer Visual Style");
  assert.equal(upstreamTranslation("de", "A song named Settings"), null);
  assert.equal(upstreamTranslation("ru", "An unreviewed new settings option"), null);
  assert.equal(upstreamTranslation("zh-CN", "Code: lyrics-not-found (404)"), null);
});

test("localized templates keep embedded track and artist names exactly as provided", () => {
  const track = "Play  This Song 光";
  const artist = "DJ  Köln";
  const source = `For “${track}” by ${artist}.`;
  assert.equal(upstreamTranslation("fr", source), null);
  const res = upstreamTranslation("fr", source, ["For “{track}” by {artist}."]);
  assert(res.text.includes(track));
  assert(res.text.includes(artist));
});

test("the native settings index searches English labels and localized labels", () => {
  for (const locale of Object.keys(upstreamLocales)) {
    const english = "Lyrics Size";
    const local = upstreamLocales[locale][english];
    assert(searchUpstreamSettings(locale, english).some((row) => row.label === english), locale);
    assert.equal(searchUpstreamSettings(locale, local)[0]?.label, english, locale);
  }
  assert.equal(searchUpstreamSettings("es", "aconsejo un título nuevo").length, 0);
});

test("upstream version detection distinguishes verified, updated, and unresolved versions", () => {
  assert.deepEqual(versionStatus(auditedVersion), { version: "6.5.10", compatibility: "verified" });
  assert.deepEqual(versionStatus("6.6.0"), { version: "6.6.0", compatibility: "unverified" });
  assert.deepEqual(versionStatus("6.5.10-beta"), { version: "6.5.10-beta", compatibility: "unverified" });
  for (const value of [undefined, "", 123, "Version 6.5.10"]) {
    assert.deepEqual(versionStatus(value), { version: null, compatibility: "unknown" });
  }
});
