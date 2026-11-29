import { cleanLyrics, LyricsParseError } from "./core.mjs";

const types = { Syllable: "Word", Line: "Line", Static: "None" };
const sources = {
  spt: "Spotify",
  aml: "Apple Music",
  spl: "Spicy Lyrics",
  uns: "Unison",
};

function validPayload(body, durationMs) {
  const readable = (row) => typeof row?.Text === "string";
  if (body.Type === "Static") return Array.isArray(body.Lines) && body.Lines.length && body.Lines.every(readable)
    && body.Lines.some((row) => row.Text.trim());
  const withinTrack = (row) => Number.isFinite(row?.StartTime) && row.StartTime >= 0
    && Number.isFinite(row.EndTime) && row.EndTime >= row.StartTime && row.EndTime <= durationMs / 1000 + 3;
  if (!Array.isArray(body.Content) || !body.Content.length || !withinTrack(body)) return false;
  if (body.Type === "Line") return body.Content.every((row) => withinTrack(row) && (row.Type === "Interlude" || readable(row)))
    && body.Content.some((row) => row.Text?.trim());
  const vocal = (row) => withinTrack(row) && Array.isArray(row.Syllables) && row.Syllables.every((word) =>
    readable(word) && withinTrack(word));
  return body.Content.every((row) => row?.Type === "Interlude" ? withinTrack(row)
    : vocal(row?.Lead) && (!row.Background || (Array.isArray(row.Background) && row.Background.every(vocal))))
    && body.Content.some((row) => [row.Lead, ...(row.Background ?? [])].some((group) =>
      group?.Syllables.some((word) => word.Text.trim())));
}

/** Keep the native renderer payload and its attribution. Remove only non-vocal rows. */
export function toUpstreamRecording(body, durationMs) {
  if (!body || !Object.hasOwn(types, body.Type) || !validPayload(body, durationMs)) {
    throw new LyricsParseError("Invalid upstream lyrics");
  }
  const source = typeof body.source === "string" ? body.source : "unknown";
  const sourceLabel = Object.entries(sources).find(([id]) => source.toLowerCase().includes(id))?.[1] ?? null;
  const rows = body.Type === "Static" ? body.Lines : body.Content;
  const candidates = rows.flatMap((row, index) => {
    // Grouped vocals, explicit duet alignment and the service's interludes
    // remain intact. Apply the normal credit rules to the other full rows.
    if (row.Background?.length || row.OppositeAligned || row.Type === "Interlude") return [];
    const words = row.Lead?.Syllables;
    const start = row.Lead?.StartTime ?? row.StartTime;
    const end = row.Lead?.EndTime ?? row.EndTime;
    return [{ index, text: words ? words.map((word) => word.Text || word.TransliteratedText || "").join("")
      : (row.Text || row.TransliteratedText), words: words ?? [start, end],
      start: start === undefined ? undefined : Math.round(start * 1000),
      end: end === undefined ? undefined : Math.round(end * 1000) }];
  });
  const { lines: kept, credits } = cleanLyrics(candidates, durationMs);
  const removed = new Set(candidates.map((row) => row.index));
  for (const row of kept) removed.delete(row.index);
  const displayRows = rows.filter((_, index) => !removed.has(index));
  if (!displayRows.some((row) => row.Type !== "Interlude")) throw new LyricsParseError("Empty upstream lyrics after cleaning");
  return {
    provider: "spicy-upstream", sourceLabel, timing: types[body.Type], credits,
    lyrics: {
      ...body,
      ...(body.Type === "Static" ? { Lines: displayRows } : { Content: displayRows }),
      source,
    },
  };
}

export function forUpstreamRenderer(recording, uri, durationMs, offsetMs) {
  const lyrics = structuredClone(recording.lyrics);
  if (lyrics.Type !== "Static" && offsetMs) {
    const shifted = (time) => Math.min(durationMs / 1000, Math.max(0, time + offsetMs / 1000));
    const shift = (row) => {
      if (Number.isFinite(row.StartTime)) row.StartTime = shifted(row.StartTime);
      if (Number.isFinite(row.EndTime)) row.EndTime = shifted(row.EndTime);
    };
    shift(lyrics);
    for (const line of lyrics.Content) {
      shift(line);
      if (line.Lead) {
        for (const group of [line.Lead, ...(line.Background ?? [])]) {
          shift(group);
          group.Syllables.forEach(shift);
        }
      }
    }
  }
  return { ...lyrics, uri };
}
