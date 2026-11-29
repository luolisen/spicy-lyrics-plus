import Platform from "../../components/Global/Platform.ts";
import { GetExpireStore } from "../../modules/Store.ts";
import { $nativeUpstreamConsent, nativeUpstreamEnabled } from "../../plus/lyrics.mjs";
import { toUpstreamRecording } from "../../../../src/spicy-upstream.mjs";
import { Query, QueryHttpError, QueryNetworkError } from "../API/Query.ts";
import { IsTripStatus, ServiceUnavailableError } from "../API/CircuitBreaker.ts";
import { SLObjPack } from "../objpack.ts";
import { getRemoteConfig } from "../remoteConfig.ts";

let consent = new AbortController();
$nativeUpstreamConsent.listen((allowed) => {
  if (allowed) consent = new AbortController();
  else consent.abort();
});
const packer = new SLObjPack();
export const NativeLyricsStore = GetExpireStore<any>("SpicyLyricsPlus_LyricsStore_g1", 6, {
  Unit: "Days",
  get Duration() { return getRemoteConfig().cache.lyricsTtlDays; },
});

type Track = { uri: string; durationMs: number };
const spotifyTrack = /^spotify:track:([A-Za-z0-9]{22})$/;

async function queryLyrics(id: string, signal: AbortSignal) {
  const runLyricsQuery = async (token: string) => {
    const queries = await Query([
      { operation: "lyrics", variables: { id, auth: "SpicyLyrics-WebAuth" } },
    ], { "SpicyLyrics-WebAuth": `Bearer ${token}` }, { probe: true, signal });
    return queries.get("0");
  };
  const token = await Platform.GetSpotifyAccessToken();
  signal.throwIfAborted();
  let result = await runLyricsQuery(token);
  if (result?.httpStatus === 401) {
    Platform.InvalidateSpotifyAccessToken(token);
    const retryToken = await Platform.GetSpotifyAccessToken().catch(() => undefined);
    if (retryToken && retryToken !== token) {
      try {
        result = await runLyricsQuery(retryToken);
      } catch (error) {
        if (!(error instanceof ServiceUnavailableError)) throw error;
      }
    }
  }
  return result;
}

async function lookup(track: Track, signal: AbortSignal) {
  if (!nativeUpstreamEnabled()) return { state: "disabled" };
  signal = AbortSignal.any([signal, consent.signal]);
  const id = track.uri.match(spotifyTrack)?.[1];
  if (!id) return { state: "no-match" };
  try {
    const cached = await NativeLyricsStore.GetItem(id);
    signal.throwIfAborted();
    if (cached) return { state: "matched", best: toUpstreamRecording(cached, track.durationMs), cached: true };
  } catch {
    if (signal.aborted) return { state: "timeout" };
    await NativeLyricsStore.RemoveItem(id).catch(() => {});
  }

  try {
    const result = await queryLyrics(id, signal);
    if (!result || result.httpStatus === 404) return { state: "no-lyrics" };
    if (result.httpStatus === 401 || result.httpStatus === 403) return { state: "unauthorized" };
    if (result.httpStatus === 503) return { state: "queued" };
    if (result.httpStatus === 429) return { state: "rate-limited" };
    if (result.httpStatus !== 200) return { state: "unavailable" };
    const raw = packer.unpack(result.data);
    if (raw == null || raw === "") return { state: "no-lyrics" };
    const best = toUpstreamRecording(raw, track.durationMs);
    if (!signal.aborted) await NativeLyricsStore.SetItem(id, raw);
    return { state: "matched", best };
  } catch (error) {
    if (signal.aborted) return { state: "timeout" };
    if (error instanceof ServiceUnavailableError || error instanceof QueryNetworkError) return { state: "unavailable" };
    if (error instanceof QueryHttpError) {
      if (error.status === 401 || error.status === 403) return { state: "unauthorized" };
      if (error.status === 429) return { state: "rate-limited" };
      if (IsTripStatus(error.status) || error.status === 400) return { state: "unavailable" };
    }
    return { state: "parse-error" };
  }
}

export const getNativeUpstreamSearch = () => nativeUpstreamEnabled() ? lookup : undefined;
