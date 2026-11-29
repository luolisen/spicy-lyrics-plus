import { atom } from "nanostores";
import { candidateSummary, chooseResult, classifyTrack, getJson, LyricsParseError, MODES, PROVIDERS, RANK,
  releaseMixerCredit, searchLrclib, sourceState, trim, validResult } from "../../../src/core.mjs";

import { HELPER_URL, LEGACY_HELPER_URL } from "../../../src/helper-contract.mjs";
const DAY = 86_400_000;
const NS = "spicy-lyrics-plus:standalone:";
const DEFAULT_ORDER = [...PROVIDERS];
const HELPER_ENDPOINTS = [HELPER_URL, LEGACY_HELPER_URL];
const HELPER_RETRY_MS = 30_000;
const unavailableUntil = new Map();
const TRACK_URI = /^spotify:track:[a-zA-Z0-9]{22}$/;
const entryKeys = { policy: "policy", aliases: "aliases", pins: "pins", offsets: "offsets", cache: "cache" };
export const $lookup = atom(null);
export const $nativeUpstreamConsent = atom(null);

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
export const helperEnabled = () => read("helperEnabled", true) !== false;
export const setHelperEnabled = (value) => {
  unavailableUntil.clear();
  return write("helperEnabled", value);
};
export const nativeUpstreamConsent = () => {
  const choice = read("nativeUpstream", null);
  return typeof choice === "boolean" ? choice : null;
};
export const nativeUpstreamEnabled = () => nativeUpstreamConsent() === true;
export function setNativeUpstreamEnabled(enabled) {
  if (typeof enabled !== "boolean" || !write("nativeUpstream", enabled)) return false;
  $nativeUpstreamConsent.set(enabled);
  return true;
}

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
async function searchHelper(track, signal, manual) {
  const params = {
    title: track.title,
    artist: JSON.stringify(track.artists),
    album: track.album,
    ms: track.durationMs,
    review: manual ? "1" : "0",
    aliases: JSON.stringify(track.aliases),
  };
  for (const endpoint of HELPER_ENDPOINTS) {
    if (signal.aborted) throw signal.reason;
    if (!manual && Date.now() < (unavailableUntil.get(endpoint) ?? 0)) continue;
    const reviewLegacyMixer = !manual && endpoint === LEGACY_HELPER_URL && releaseMixerCredit(track);
    let data;
    try {
      data = await getJson(endpoint, reviewLegacyMixer ? { ...params, review: "1" } : params, signal);
    } catch (error) {
      // Only fail over on a failed connection. An HTTP/provider error from a
      // reachable helper belongs to that request and should not trigger a second lookup.
      if (!(error instanceof TypeError) || signal.aborted) throw error;
      unavailableUntil.set(endpoint, Date.now() + HELPER_RETRY_MS);
      continue;
    }
    unavailableUntil.delete(endpoint);
    if (!data?.reports || !Array.isArray(data.choices)) throw new LyricsParseError("Unexpected local helper response");
    const choices = data.choices.filter(validResult);
    if (reviewLegacyMixer) {
      // Recheck the old helper's review results with the standalone matcher.
      for (const choice of choices) {
        if (choice.timing === "None" || !choice.match?.review) continue;
        const match = classifyTrack(track, choice.match);
        if (!match.auto) continue;
        choice.match = candidateSummary(choice.match, match);
        const report = data.reports[choice.provider];
        if (!report) continue;
        report.state = "matched";
        report.candidates = report.candidates?.map((row) => row.id === choice.match.id ? { ...row, ...choice.match } : row);
      }
    }
    return { reports: data.reports, choices };
  }
  throw new TypeError("Local lyrics helper unavailable");
}

export async function findLyrics(track, parentSignal, { manual = false, policy = readPolicy(),
  publicSearch = searchPublic, helperSearch = searchHelper, includeHelper = true, upstreamSearch, cachedFallback, onFirstResult } = {}) {
  const results = { choices: [], reports: {} };
  let upstream;
  let previewed = false;
  const bestResult = () => {
    const external = chooseResult(results.choices, policy.mode, policy.priority);
    // A Spotify-ID match is stronger recording evidence than external catalog metadata.
    return upstream && (!external || policy.mode === "original"
      || (policy.mode === "quality" && RANK[upstream.timing] >= RANK[external.timing])) ? upstream : external;
  };
  function publishFirst() {
    if (!onFirstResult || previewed || manual || policy.mode !== "quality" || parentSignal.aborted) return;
    const best = bestResult();
    if (!best) return;
    previewed = true;
    onFirstResult(best);
  }
  async function query(provider, method, timeout) {
    const signal = AbortSignal.any([parentSignal, AbortSignal.timeout(timeout)]);
    try {
      const { choices, reports } = await method(track, signal, manual);
      results.choices.push(...choices);
      Object.assign(results.reports, reports);
    } catch (error) {
      results.reports[provider] = { state: sourceState(error, signal), candidates: [] };
    }
    publishFirst();
  }
  async function queryExternal() {
    if (cachedFallback) {
      results.choices.push(cachedFallback);
      publishFirst();
    } else if (!manual && policy.mode === "original") {
      await query("lrclib", publicSearch, 4900);
      if (includeHelper && !chooseResult(results.choices, policy.mode, policy.priority) && !parentSignal.aborted) {
        await query("cn", helperSearch, 7600);
      }
    } else if (includeHelper) {
      await Promise.all([query("lrclib", publicSearch, 4900), query("cn", helperSearch, 7600)]);
    } else {
      await query("lrclib", publicSearch, 4900);
    }
  }
  async function queryUpstream() {
    if (!upstreamSearch || parentSignal.aborted) return;
    const signal = parentSignal;
    try {
      const result = await upstreamSearch(track, signal);
      upstream = result.best;
      results.reports["spicy-upstream"] = { state: result.state };
    } catch (error) {
      results.reports["spicy-upstream"] = { state: sourceState(error, signal) };
    }
    publishFirst();
  }
  if (manual || policy.mode === "quality") {
    await Promise.all([queryExternal(), queryUpstream()]);
  } else if (policy.mode === "original") {
    await queryUpstream();
    if (!upstream && !parentSignal.aborted) await queryExternal();
  } else {
    await queryExternal();
    if (!chooseResult(results.choices, policy.mode, policy.priority)) await queryUpstream();
  }
  const best = bestResult();
  const publicState = results.reports.lrclib?.state;
  // A missing optional helper need not overshadow a public result. A helper
  // that times out, is rate-limited, or sends invalid data is a failed lookup.
  const states = Object.entries(results.reports)
    .filter(([id, value]) => id !== "cn" || value.state !== "unavailable")
    .map(([, value]) => value.state);
  const state = best ? "matched"
    : ["queued", "review", "no-match", "timeout", "parse-error", "rate-limited", "unauthorized", "unavailable"].find((entry) => states.includes(entry))
      ?? publicState ?? "no-lyrics";
  return { ...results, best, state };
}

export async function loadRecording(track, signal, { online = true, upstreamSearch, onFirstResult } = {}) {
  if (!track) return { state: "disabled", best: null };
  const policy = readPolicy();
  const pinned = getPin(track);
  if (pinned) return { state: "matched", best: pinned, pinned: true };
  if (!lookupEnabled()) return { state: "disabled", best: null };
  const includeHelper = helperEnabled();
  const cached = read(entryKeys.cache, {})[track.uri];
  const helperCoolingDown = HELPER_ENDPOINTS.every((endpoint) => Date.now() < (unavailableUntil.get(endpoint) ?? 0));
  const canReuse = cached?.until > Date.now() && validResult(cached.result)
      && (cached.fingerprint === cacheKey(track, policy, includeHelper)
        || (includeHelper && (helperCoolingDown || !online) && cached.fingerprint === cacheKey(track, policy, false))
        || (!includeHelper && cached.result.provider === "lrclib" && cached.fingerprint === cacheKey(track, policy)));
  if (canReuse && (!online || !upstreamSearch)) {
    return { state: "cached", best: cached.result };
  }
  if (!online) return { state: "offline", best: null };
  $lookup.set({ uri: track.uri, state: "searching" });
  const cachedFallback = canReuse ? cached.result : undefined;
  const outcome = await findLyrics(track, signal, { policy, includeHelper, upstreamSearch, cachedFallback, onFirstResult });
  if (!signal.aborted && validResult(outcome.best) && outcome.best !== cachedFallback) {
    const helperParticipated = includeHelper && !outcome.reports.cn;
    cachePut(track, policy, outcome.best, helperParticipated);
  }
  return outcome;
}

export function retainDuringLookupFailure(displayed, outcome) {
  if (!displayed || outcome.pinned || (outcome.best && RANK[outcome.best.timing] >= RANK[displayed.timing])) return false;
  const transient = ["offline", "timeout", "rate-limited", "unavailable", "unauthorized", "parse-error"];
  return transient.includes(outcome.state)
    || Object.entries(outcome.reports ?? {}).some(([provider, { state }]) =>
      transient.includes(state) && !(provider === "cn" && state === "unavailable"));
}
