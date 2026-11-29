import assert from "node:assert/strict";
import { once } from "node:events";
import { request } from "node:http";
import { test } from "node:test";
import { getJson, LyricsParseError } from "./src/core.mjs";
import { createLyricsServer } from "./src/helper.mjs";
import { HELPER_HOST } from "./src/helper-contract.mjs";
import { forUpstreamRenderer, toUpstreamRecording } from "./src/spicy-upstream.mjs";

const fixtureUrl = "https://example.invalid/lyrics";
const fixtureId = "0123456789012345678901";
const upstreamLine = {
  source: "aml", Type: "Line",
  Content: [{ Type: "Vocal", Text: "Synthetic lyric", StartTime: 3.25, EndTime: 5 }],
  StartTime: 3.25, EndTime: 5,
};

test("native upstream shapes preserve embedded attribution and keep calibrated timing separate", () => {
  const upstream = { ...upstreamLine, SongWriters: ["Synthetic songwriter"] };
  const matched = toUpstreamRecording(upstream, 180000);
  assert.equal(matched.sourceLabel, "Apple Music");
  assert.equal(matched.timing, "Line");
  const shifted = forUpstreamRenderer(matched, `spotify:track:${fixtureId}`, 180000, 250);
  assert.equal(shifted.Content[0].StartTime, 3.5);
  assert.equal(matched.lyrics.Content[0].StartTime, 3.25);
  assert.deepEqual(shifted.SongWriters, upstream.SongWriters);
  assert.throws(() => toUpstreamRecording(upstream, 100), LyricsParseError);
});

test("upstream credit filtering preserves duet and background voices and their original timestamps", () => {
  const vocal = (Text, StartTime, EndTime) => ({ StartTime, EndTime, Syllables: [{ Text, StartTime, EndTime }] });
  const credit = { Type: "Vocal", Lead: vocal("作词：测试", 0, 0.5) };
  const duet = { Type: "Vocal", Lead: vocal("主唱", 1, 2), Background: [vocal("合唱", 1.25, 2)], OppositeAligned: true };
  const data = { ...upstreamLine, Type: "Syllable", StartTime: 0, EndTime: 2, Content: [credit, duet] };
  const result = toUpstreamRecording(data, 180000);
  assert.deepEqual(result.lyrics.Content, [duet]);
  assert.deepEqual(result.credits, ["作词：测试"]);
  assert.deepEqual(data.Content, [credit, duet]);
});

test("bounded JSON loading preserves multibyte characters split across response chunks", async (t) => {
  const fixture = { title: "星光", artists: ["Mélodie"] };
  const bytes = new TextEncoder().encode(JSON.stringify(fixture));
  const body = new ReadableStream({
    start(stream) {
      for (const byte of bytes) stream.enqueue(Uint8Array.of(byte));
      stream.close();
    },
  });
  t.mock.method(globalThis, "fetch", async () => new Response(body));
  assert.deepEqual(await getJson(fixtureUrl, {}, undefined), fixture);
  assert.equal(body.locked, false);
});

test("bounded JSON loading cancels an oversized response and releases the reader", async (t) => {
  let canceled = false;
  const body = new ReadableStream({
    start(stream) {
      stream.enqueue(new Uint8Array(1_000_001));
      stream.enqueue(new Uint8Array(1_000_001));
    },
    cancel() { canceled = true; },
  });
  t.mock.method(globalThis, "fetch", async () => new Response(body));
  await assert.rejects(getJson(fixtureUrl, {}, undefined), { name: LyricsParseError.name, message: "Oversize response" });
  assert.equal(canceled, true);
  assert.equal(body.locked, false);
});

test("the local server returns a controlled error and continues handling requests after a lookup rejects", async (t) => {
  let calls = 0;
  const server = createLyricsServer(async (track) => {
    assert.deepEqual(track.artists, ["Release Fixture"]);
    if (++calls <= 4) throw new Error("Synthetic provider failure");
    return { reports: {}, choices: [] };
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));
  const query = new URLSearchParams({ title: "Evening Signal", artist: '["Release Fixture"]', ms: "180000" });
  const ask = () => new Promise((resolve, reject) => {
    const req = request({
      hostname: "127.0.0.1",
      port: server.address().port,
      path: "/lyrics?" + query,
      headers: { Host: HELPER_HOST, Origin: "https://xpui.app.spotify.com" },
    }, (response) => {
      response.on("error", reject);
      response.resume();
      response.on("end", () => resolve(response.statusCode));
    });
    req.on("error", reject);
    req.end();
  });

  for (let i = 0; i < 4; i++) assert.equal(await ask(), 500);
  assert.equal(await ask(), 200);
  assert.equal(calls, 5);
});
