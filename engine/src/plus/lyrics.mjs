import { atom } from "nanostores";
import { chooseResult, getJson, LyricsParseError, MODES, PROVIDERS, searchLrclib, sourceState, trim, validResult } from "../../../src/core.mjs";

import { HELPER_URL } from "../../../src/helper-contract.mjs";
const DAY = 86_400_000;
const NS = "spicy-lyrics-plus:standalone:";
const DEFAULT_ORDER = [...PROVIDERS];
const TRACK_URI = /^spotify:track:[a-zA-Z0-9]{22}$/;
const entryKeys = { policy: "policy", aliases: "aliases", pins: "pins", offsets: "offsets", cache: "cache" };
export const $lookup = atom(null);

function read(key, fallback, storage = localStorage) {
  try {
    const value = JSON.parse(storage.getItem(NS + key));
    return value ?? fallback;
  } catch {
    return fallback;
  }
}

function write(key, value, storage = localStorage) {
  try {
    storage.setItem(NS + key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function readPolicy(storage = localStorage) {
  const policy = read(entryKeys.policy, {}, storage);
  const priority = Array.isArray(policy.priority) ? policy.priority.filter((id) => PROVIDERS.has(id)) : [];
  return { mode: MODES.includes(policy.mode) ? policy.mode : "quality", priority: [...new Set([...priority, ...DEFAULT_ORDER])] };
}

export function savePolicy(mode, priority = readPolicy().priority) {
  return MODES.includes(mode) && write(entryKeys.policy, { mode, priority });
}

export function currentTrack(player) {
  const item = player?.data?.item;
  const uri = item?.uri;
  const title = trim(item?.name);
  const artists = (item?.artists ?? []).map((artist) => trim(artist?.name)).filter(Boolean);
  const durationMs = item?.duration?.milliseconds;
  if (!TRACK_URI.test(uri ?? "") || item.type !== "track" || item.mediaType !== "audio" ||
      !title || !artists.length || !Number.isInteger(durationMs) || durationMs < 1000) return null;
  return { uri, title, artists, durationMs, album: trim(item.metadata?.album_title), aliases: getAliases(uri) };
}

export function fingerprint(track) {
  return JSON.stringify([track.title, track.artists, track.durationMs, track.album]);
}

function updateMap(key, uri, value, max) {
  const map = new Map(Object.entries(read(key, {})));
  map.delete(uri);
  if (value != null) map.set(uri, value);
  return write(key, Object.fromEntries([...map].slice(-max)));
}

export const getAliases = (uri) => read(entryKeys.aliases, {})[uri] ?? { title: "", artists: [] };
export const saveAliases = (uri, value) => updateMap(entryKeys.aliases, uri, value, 160);
export const getOffset = (uri) => read(entryKeys.offsets, {})[uri] ?? 0;
export const saveOffset = (uri, ms) => Number.isInteger(ms) && Math.abs(ms) <= 10000
  && updateMap(entryKeys.offsets, uri, ms || null, 160);
export const clearCache = (uri) => uri ? updateMap(entryKeys.cache, uri, null, 50) : write(entryKeys.cache, {});
export const lookupEnabled = () => read("enabled", true) !== false;
export const setLookupEnabled = (value) => write("enabled", value);
export const helperEnabled = () => read("helperEnabled", false) === true;
export const setHelperEnabled = (value) => write("helperEnabled", value);

export function getPin(track) {
  const pin = read(entryKeys.pins, {})[track.uri];
  return pin?.schema === 3 && pin.fingerprint === fingerprint(track) && validResult(pin.result) ? pin.result : null;
}

export function savePin(track, result) {
  if (result && (!validResult(result) || (!result.match?.auto && !result.match?.review))) return false;
  return updateMap(entryKeys.pins, track.uri, result && { schema: 3, fingerprint: fingerprint(track), result }, 12);
}

function cacheKey(track, policy, helper = true) {
  // Version 4 is intentionally shared with companion caches for validated migration.
  return JSON.stringify(helper ? [4, fingerprint(track), track.aliases, policy] : [5, fingerprint(track), track.aliases, policy]);
}

function cachePut(track, policy, result, helper) {
  const map = new Map(Object.entries(read(entryKeys.cache, {})).filter(([, entry]) => entry.until > Date.now()));
  map.delete(track.uri);
  map.set(track.uri, { fingerprint: cacheKey(track, policy, helper), result, until: Date.now() + (result.timing === "Word" ? 14 : 3) * DAY });
  const rows = [...map].slice(-50);
  while (rows.reduce((size, [, row]) => size + row.result.ttml.length, 0) > 800_000) rows.shift();
  write(entryKeys.cache, Object.fromEntries(rows));
}

export function migrateCompanion(storage = localStorage) {
  const legacy = {
    policy: "spicy-lyrics-cn-fallback:policy:v1",
    aliases: "spicy-lyrics-plus:aliases:v1",
    pins: "spicy-lyrics-cn-fallback:picks:v1",
    offsets: "spicy-lyrics-cn-fallback:offsets:v1",
    cache: "spicy-lyrics-cn-fallback:cache:v3",
    enabled: "spicy-lyrics-cn-fallback:lyrics-enabled",
  };
  for (const [key, from] of Object.entries(legacy)) {
    if (storage.getItem(NS + key) !== null) continue;
    try {
      const old = storage.getItem(from);
      if (old === null) continue;
      let value = key === "enabled" ? old !== "0" : JSON.parse(old);
      if (key === "cache" && Array.isArray(value)) {
        value = Object.fromEntries(value.filter((row) => Array.isArray(row) && row[1]?.until > Date.now() && validResult(row[1].result)));
      }
      write(key, value, storage);
    } catch {
      // Leave the old file and skip invalid preferences.
    }
  }
}

const searchPublic = async (track, signal, manual) => {
  const { choices, ...report } = await searchLrclib(track, signal, manual);
  return { reports: { lrclib: report }, choices };
};
const searchHelper = async (track, signal, manual) => {
  const data = await getJson(HELPER_URL, {
    title: track.title,
    artist: JSON.stringify(track.artists),
    album: track.album,
    ms: track.durationMs,
    review: manual ? "1" : "0",
    aliases: JSON.stringify(track.aliases),
  }, signal);
  if (!data?.reports || !Array.isArray(data.choices)) throw new LyricsParseError("Unexpected local helper response");
  return { reports: data.reports, choices: data.choices.filter(validResult) };
};

export async function findLyrics(track, parentSignal, { manual = false, policy = readPolicy(),
  publicSearch = searchPublic, helperSearch = searchHelper, includeHelper = true } = {}) {
  const results = { choices: [], reports: {} };
  async function query(provider, method, timeout) {
    const signal = AbortSignal.any([parentSignal, AbortSignal.timeout(timeout)]);
    try {
      const { choices, reports } = await method(track, signal, manual);
      results.choices.push(...choices);
      Object.assign(results.reports, reports);
    } catch (error) {
      results.reports[provider] = { state: sourceState(error, signal), candidates: [] };
    }
  }
  if (!manual && policy.mode === "original") {
    await query("lrclib", publicSearch, 4900);
    if (includeHelper && !chooseResult(results.choices, policy.mode, policy.priority) && !parentSignal.aborted) {
      await query("cn", helperSearch, 7600);
    }
  } else if (includeHelper) {
    await Promise.all([query("lrclib", publicSearch, 4900), query("cn", helperSearch, 7600)]);
  } else {
    await query("lrclib", publicSearch, 4900);
  }
  const best = chooseResult(results.choices, policy.mode, policy.priority);
  const publicState = results.reports.lrclib?.state;
  const states = Object.entries(results.reports).filter(([id]) => id !== "cn").map(([, value]) => value.state);
  const state = best ? "matched"
    : ["review", "no-match", "timeout", "parse-error", "rate-limited", "unavailable"].find((entry) => states.includes(entry))
      ?? publicState ?? "no-lyrics";
  return { ...results, best, state };
}

export async function loadRecording(track, signal, { online = true } = {}) {
  if (!track) return { state: "disabled", best: null };
  const policy = readPolicy();
  const pinned = getPin(track);
  if (pinned) return { state: "matched", best: pinned, pinned: true };
  if (!lookupEnabled()) return { state: "disabled", best: null };
  const includeHelper = helperEnabled();
  const cached = read(entryKeys.cache, {})[track.uri];
  if (cached?.until > Date.now() && validResult(cached.result)
      && (cached.fingerprint === cacheKey(track, policy, includeHelper)
        || (!includeHelper && cached.result.provider === "lrclib" && cached.fingerprint === cacheKey(track, policy)))) {
    return { state: "cached", best: cached.result };
  }
  if (!online) return { state: "offline", best: null };
  $lookup.set({ uri: track.uri, state: "searching" });
  const outcome = await findLyrics(track, signal, { policy, includeHelper });
  if (!signal.aborted && outcome.best) cachePut(track, policy, outcome.best, includeHelper);
  return outcome;
}
