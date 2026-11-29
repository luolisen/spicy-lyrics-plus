import { isDev } from "../../components/Global/Defaults.ts";
import { $currentLyricsData, $currentLyricsType, $currentlyFetching } from "../stores.ts";
import Platform from "../../components/Global/Platform.ts";
import { SpotifyPlayer } from "../../components/Global/SpotifyPlayer.ts";
import PageView, { PageContainer } from "../../components/Pages/PageView.ts";
import { JapaneseRomajiIsCurrent, ProcessLyrics } from "./ProcessLyrics.ts";
import { IsEmptyLyrics } from "./EmptyLines.ts";
import Logger from "../Logger.ts";
import { LocalLyricsManager } from "./manager/index.ts";
import { ParseTTML } from "./manager/parseTTML.ts";
import { LyricsQueueRetry } from "./LyricsQueueRetry.ts";
import { SetShownNotice, SyncNoLyricsLayout } from "./LyricsNotice.ts";
import { HideLyricsSkeleton, IsLyricsSkeletonEnabled, ShowLyricsSkeleton } from "./LyricsSkeleton.ts";
import { onExperimentChange } from "../experiments.ts";
import { getRemoteConfig } from "../remoteConfig.ts";
import { $lookup, currentTrack, loadRecording, getOffset, getPin, clearCache, retainDuringLookupFailure } from "../../plus/lyrics.mjs";
import { RANK, shiftTtml } from "../../../../src/core.mjs";
import { NativeLyricsStore, getNativeUpstreamSearch } from "./UpstreamLyrics.ts";
import { forUpstreamRenderer } from "../../../../src/spicy-upstream.mjs";
import { ClearPinnedCredits } from "./Applyer/Credits/PinnedCredits.ts";
import ApplyLyrics from "./Global/Applyer.ts";

const lyricsLogger = new Logger("Lyrics Pipeline");
const lyricsCacheLogger = new Logger("Lyrics Cache");

export async function clearRecordingCaches(uri: string): Promise<boolean> {
  try {
    await NativeLyricsStore.RemoveItem(uri.split(":")[2]);
    return clearCache(uri);
  } catch {
    return false;
  }
}

export const LyricsStore = {
  RemoveItem: (id: string) => clearRecordingCaches(`spotify:track:${id}`),
  Destroy: async () => {
    await NativeLyricsStore.Destroy();
    return clearCache();
  },
};

function setRomanizationClass(hasTransliterations: boolean | undefined): void {
  if (hasTransliterations) {
    PageContainer?.classList.add("Lyrics_RomanizationAvailable");
  } else {
    PageContainer?.classList.remove("Lyrics_RomanizationAvailable");
  }
}

/**
 * Shared "lyrics are ready" presentation: toggle the romanization class, hide the
 * loader, publish the type, reveal the containers and view controls, and clear the
 * fetching flag. Used by every successful return path.
 */
function presentLyrics(lyricsData: any): void {
  // Lyrics are in hand — end any 503 retry loop that was running for this track.
  LyricsQueueRetry.NotifyResolved(lyricsData?.uri);
  setRomanizationClass(lyricsData?.HasTransliterations);
  HideLoaderContainer();
  $currentLyricsType.set(lyricsData.Type);
  SetShownNotice(null);
  SyncNoLyricsLayout();
  PageView.AppendViewControls(true);
  $currentlyFetching.set(false);
}

/**
 * A lyrics fetch result: the descriptor (a lyrics payload, or a keyword naming
 * the notice to show), the HTTP-ish status, and the uri the fetch was made for.
 * The uri lets ApplyLyrics recognise — and drop — a result that only lands
 * after the user has already skipped to another track.
 */
export type FetchLyricsResult = [object | string, number, string?] | null;

/**
 * The uri of the fetch currently in flight, or `null`.
 *
 * A second request for the SAME uri is de-duplicated — the one already running
 * will paint. A request for a DIFFERENT uri supersedes it: the older fetch is
 * left to finish, but its result carries its own uri, so ApplyLyrics drops it
 * rather than painting the previous track's lyrics (or its "no lyrics" notice)
 * over the new one.
 */
let inFlightUri: string | null = null;
let fetchController: AbortController | null = null;

/**
 * Where a fetch ended up when it didn't produce lyrics, and the underlying
 * error if there was one. The result tuple only carries a keyword, which is
 * enough to pick the notice but not to debug it, so the notice's copyable
 * report reads the rest from here.
 */
export type LyricsFetchFailure = {
  uri: string;
  /** Which stage answered: "saved state", "lyrics cache" or "API". */
  source: string;
  detail?: string;
};

let lastFailure: LyricsFetchFailure | null = null;

function noteFailure(uri: string, source: string, detail?: unknown): void {
  let text: string | undefined;
  if (detail instanceof Error) text = `${detail.name}: ${detail.message}`;
  else if (detail !== undefined) text = String(detail);
  lastFailure = { uri, source, detail: text };
}

/** The last failure recorded for `uri`, or `null` if its last fetch didn't fail. */
export function GetLastLyricsFailure(uri: string | undefined): LyricsFetchFailure | null {
  return uri && lastFailure?.uri === uri ? lastFailure : null;
}

/** Which stage last served lyrics, for the bug report: a cached copy is the usual suspect. */
let lastAnswer: { uri: string; from: "already loaded" | "Local DB" | "cache" | "API" } | null = null;

/** Where `uri`'s lyrics came from, or `null` if it hasn't been served lyrics. */
export function GetLyricsAnsweredFrom(uri: string | undefined): string | null {
  return uri && lastAnswer?.uri === uri ? lastAnswer.from : null;
}

/**
 * Whether `uri` is showing a "Just once" TTML upload. It exists only in
 * `$currentLyricsData`, so clearing that to refetch would replace it with the
 * song's normal lyrics.
 */
export function HoldsTemporaryUpload(uri: string | undefined): boolean {
  const saved = $currentLyricsData.get();
  if (!uri || !saved.startsWith("{")) return false;
  try {
    const data = JSON.parse(saved);
    return data?.temporaryUpload === true && data.uri === uri;
  } catch {
    return false;
  }
}

/**
 * The uri of the most recent fetch request. Unlike `inFlightUri` this is never
 * cleared, so a fetch that finishes *after* the one that superseded it still
 * sees that it lost the race.
 */
let latestRequestedUri: string | null = null;

/**
 * True when the fetch for `uri` has been overtaken and its result must not be
 * shown: a newer fetch for a different track was started, or the player has
 * already moved on. Presenting it would paint the previous track's lyrics — or
 * its "no lyrics" notice — over the track now playing, and stamp
 * `$currentLyricsData` with the wrong track's payload.
 */
function isStaleFetch(uri: string): boolean {
  if (latestRequestedUri !== null && latestRequestedUri !== uri) return true;
  const currentUri = SpotifyPlayer.GetUri();
  return currentUri != null && currentUri !== uri;
}

/**
 * Hide the loader on behalf of the fetch for `uri` — unless that fetch has been
 * overtaken, in which case the loader belongs to the newer fetch.
 */
function hideLoaderFor(uri: string): void {
  if (!isStaleFetch(uri)) HideLoaderContainer();
}

/**
 * Skipping through uncached tracks would otherwise fire an API request for
 * every one of them. When an uncached fetch follows the previous one within
 * `rapidSwitchWindowMs`, it waits `rapidSwitchBackoffMs` (loader up) and only
 * goes to the network if the user is still on the track. Both come from the
 * remote config's `lyricsFetch` group.
 */

/** When the last fetch reached the network stage, backed off or not. */
let lastNetworkStageAt = 0;

/** Ends the pending backoff early and tells its fetch to give up. */
let cancelPendingBackoff: (() => void) | null = null;

/** Resolves `true` to go ahead with the request, `false` if superseded. */
function backOffIfSwitchingFast(): Promise<boolean> {
  const { rapidSwitchWindowMs, rapidSwitchBackoffMs } = getRemoteConfig().lyricsFetch;
  const now = performance.now();
  const switchingFast = now - lastNetworkStageAt < rapidSwitchWindowMs;
  lastNetworkStageAt = now;
  if (!switchingFast) return Promise.resolve(true);

  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      cancelPendingBackoff = null;
      resolve(true);
    }, rapidSwitchBackoffMs);
    cancelPendingBackoff = () => {
      clearTimeout(timer);
      cancelPendingBackoff = null;
      resolve(false);
    };
  });
}

export default async function fetchLyrics(uri: string, refreshVisible = false): Promise<FetchLyricsResult> {
  if (inFlightUri === uri) {
    lyricsLogger.debug("Fetch already in flight for this track, skipping", uri);
    return null;
  }

  // A different track was requested, so whatever is waiting out a backoff has
  // been skipped past — drop it now instead of letting its timer run out.
  cancelPendingBackoff?.();

  fetchController?.abort();
  const controller = new AbortController();
  fetchController = controller;
  inFlightUri = uri;
  latestRequestedUri = uri;
  $currentlyFetching.set(true);

  try {
    const result = await runFetchLyrics(uri, controller.signal, refreshVisible);
    // Stamp the result with the uri it was requested for, so a late arrival can
    // be told apart from a result for the track that's playing now.
    return !controller.signal.aborted && result ? [result[0], result[1], uri] : null;
  } finally {
    // Only release the lock if we still hold it — a newer fetch may have taken
    // over while this one was awaiting, and the flag is then that fetch's.
    if (fetchController === controller) {
      inFlightUri = null;
      $currentlyFetching.set(false);
    }
  }
}

export function cancelLyricsFetch() {
  fetchController?.abort();
  fetchController = null;
  inFlightUri = null;
  $currentlyFetching.set(false);
}

async function runFetchLyrics(uri: string, signal: AbortSignal, refreshVisible = false): Promise<[object | string, number] | null> {
  lyricsLogger.debug("Fetch requested", uri);
  if (lastFailure?.uri === uri) lastFailure = null;
  //if (!PageContainer) return;
  const LyricsContent =
    PageContainer?.querySelector(".LyricsContainer .LyricsContent") ?? undefined;
  if (!LyricsContent) return;
  if (LyricsContent?.classList.contains("offline")) {
    LyricsContent.classList.remove("offline");
  }

  //if (!Fullscreen.IsOpen) PageView.AppendViewControls(true);

  if (SpotifyPlayer.IsDJ()) {
    $currentlyFetching.set(false);
    return ["dj", 400];
  }

  // Ads (music ads, podcast pre-rolls) can be audio or video, so this goes before the media checks.
  if (SpotifyPlayer.GetContentType() === "ad") {
    $currentlyFetching.set(false);
    return ["ad", 400];
  }

  const mediaType = SpotifyPlayer.GetMediaType();

  if (
    mediaType &&
    mediaType !== "audio"
  ) {
    $currentlyFetching.set(false);
    if (mediaType === "video") {
      return ["video-track", 400];
    } else if (mediaType === "mixed") {
      return ["mixed-track", 400];
    }
    return ["unknown-track", 400];
  }

  const contentType = SpotifyPlayer.GetContentType();
  if (contentType !== "track") {
    $currentlyFetching.set(false);
    if (contentType === "episode") {
      return ["episode-track", 400];
    }
    return ["unknown-track", 400];
  }


  const previousLookup = $lookup.get();
  const displayed = refreshVisible && previousLookup?.uri === uri ? previousLookup.best : null;
  if (!displayed && IsLyricsSkeletonEnabled()) ShowLyricsSkeleton();

  if (!displayed && LyricsContent) {
    LyricsContent.classList.add("HiddenTransitioned");
  }


  // Check if there's already data in localStorage
  const savedLyricsData = $currentLyricsData.get();

  // Dev builds always refetch, except for an upload that nothing could refetch.
  if (savedLyricsData && ((!refreshVisible && !isDev) || HoldsTemporaryUpload(uri))) {
    try {
      if (savedLyricsData.startsWith("NO_LYRICS:")) {
        // Sentinel format is `NO_LYRICS:<uri>`. The uri itself contains colons,
        // so strip the prefix rather than splitting on ":".
        const savedUri = savedLyricsData.slice("NO_LYRICS:".length);
        if (savedUri === uri) {
          $currentlyFetching.set(false);
          noteFailure(uri, "saved state");
          return ["lyrics-not-found", 404];
        }
      } else {
        let lyricsData = JSON.parse(savedLyricsData);
        // Return the stored lyrics if the URI matches the current track URI
        if (lyricsData?.uri === uri) {
          // A "Just once" upload made with the other Japanese spelling is romanized again
          // from its own TTML, since its processed syllables keep the old romaji.
          if (
            lyricsData.temporaryUpload === true &&
            typeof lyricsData.uploadedTTML === "string" &&
            !JapaneseRomajiIsCurrent(lyricsData)
          ) {
            const reparsed = ParseTTML(lyricsData.uploadedTTML);
            if (reparsed) {
              const refreshed = { ...reparsed, uri, temporaryUpload: true, uploadedTTML: lyricsData.uploadedTTML };
              await ProcessLyrics(refreshed);
              if (isStaleFetch(uri) || signal.aborted) return null;
              // Something saved meanwhile (another upload) is newer, so answer with that. Its own
              // fetch was turned away while this one held the in-flight lock.
              if ($currentLyricsData.get() !== savedLyricsData) return runFetchLyrics(uri, signal);
              lyricsData = refreshed;
              $currentLyricsData.set(JSON.stringify(lyricsData));
            }
          }
          // Shown again: keep where they first came from, when that's known.
          if (lastAnswer?.uri !== uri) lastAnswer = { uri, from: "already loaded" };
          presentLyrics(lyricsData);
          return [lyricsData, 200];
        }
      }
    } catch (error) {
      lyricsCacheLogger.error("Error parsing saved lyrics data", error);
      $currentlyFetching.set(false);
      hideLoaderFor(uri);
    }
  }

  const localLyric = await LocalLyricsManager.get(uri);
  if (isStaleFetch(uri) || signal.aborted) return null;
  if (localLyric) {
    const lyricsData = { ...localLyric, uri };
    if (isStaleFetch(uri)) return [lyricsData, 200];
    lastAnswer = { uri, from: "Local DB" };
    $lookup.set({ uri, state: "manual-local", source: "ldb" });
    $currentLyricsData.set(JSON.stringify(lyricsData));
    presentLyrics(lyricsData);
    return [lyricsData, 200];
  }

  // Local files have no real track id (uri.split(":")[2] is the URL-encoded
  // artist name), so they can't be looked up in LyricsStore or fetched from the
  // API. Bail out here — after LocalLyricsManager.get() (which serves any
  // user-uploaded TTML) but before the meaningless remote cache read.
  if (uri.startsWith("spotify:local:")) {
    $currentlyFetching.set(false);
    return ["local-track", 400];
  }

  if (isStaleFetch(uri) || signal.aborted) return null;
  if (navigator.onLine) {
    if (!displayed) ShowLoaderContainer(uri);
    if (!(await backOffIfSwitchingFast()) || isStaleFetch(uri) || signal.aborted) return null;
  }

  const track = currentTrack(Spicetify.Player);
  if (!track || track.uri !== uri) return ["unknown-track", 400];
  const mayApply = () => !signal.aborted && !isStaleFetch(uri) && !HoldsTemporaryUpload(uri) && !!PageContainer;
  async function prepare(result: any) {
    const offset = getOffset(uri);
    if (result.provider === "spicy-upstream") return forUpstreamRenderer(result, uri, track.durationMs, offset);
    const parsed = ParseTTML(shiftTtml(result.ttml, track.durationMs, offset));
    return parsed && { ...parsed, uri, source: result.provider };
  }
  let shownEarly: any;
  let preview: Promise<void> | undefined;
  try {
    const state = await loadRecording(track, signal, {
      online: navigator.onLine,
      upstreamSearch: getNativeUpstreamSearch(),
      onFirstResult(result: any) {
        if (displayed && RANK[displayed.timing] >= RANK[result.timing]) return;
        preview = (async () => {
          const lyrics = await prepare(result);
          if (!lyrics || !mayApply()) return;
          await ProcessLyrics(lyrics);
          if (IsEmptyLyrics(lyrics) || !mayApply() || getPin(track) || await LocalLyricsManager.get(uri) || !mayApply()) return;
          $currentLyricsData.set(JSON.stringify(lyrics));
          $lookup.set({ uri, state: "searching", best: result });
          lastAnswer = { uri, from: "API" };
          presentLyrics(lyrics);
          shownEarly = result;
          await ApplyLyrics([lyrics, 200, uri]);
        })().catch(() => lyricsLogger.debug("Could not present the preliminary lyric result", uri));
      },
    });
    await preview;
    if (signal.aborted || isStaleFetch(uri)) return null;

    // An import committed while lookup was in flight wins over an online result.
    const imported = await LocalLyricsManager.get(uri);
    if (signal.aborted || isStaleFetch(uri)) return null;
    let lyrics: any;
    if (imported) {
      lyrics = { ...imported, uri };
      $lookup.set({ uri, state: "manual-local", source: "ldb" });
    } else {
      const shown = shownEarly ?? displayed;
      if (retainDuringLookupFailure(shown, state)) {
        $lookup.set({ uri, ...state, best: shown });
        return null;
      }
      $lookup.set({ uri, ...state });
      const result = state.best;
      if (!result) {
        hideLoaderFor(uri);
        noteFailure(uri, "provider", state.state);
        if (state.state === "queued") {
          LyricsQueueRetry.HandleQueued(uri);
          return ["lyrics-queued", 503];
        }
        if (state.state === "offline") return ["offline", 400];
        if (state.state === "rate-limited") return ["rate-limited", 429];
        if (["unavailable", "timeout", "unauthorized"].includes(state.state)) return ["service-unavailable", 0];
        if (state.state === "parse-error") return ["unknown-error", 0];
        return ["lyrics-not-found", 404];
      }
      if (result === shownEarly) return null;
      lyrics = await prepare(result);
      if (!lyrics) throw new Error("Unable to parse the selected recording");
    }

    await ProcessLyrics(lyrics);
    if (signal.aborted || isStaleFetch(uri) || HoldsTemporaryUpload(uri)) return null;
    if (IsEmptyLyrics(lyrics)) {
      if (shownEarly || displayed) throw new Error("Unable to render the selected recording");
      return ["lyrics-not-found", 404];
    }
    lastAnswer = { uri, from: imported ? "Local DB" : "API" };
    $currentLyricsData.set(JSON.stringify(lyrics));
    presentLyrics(lyrics);
    return [lyrics, 200];
  } catch (error) {
    if (signal.aborted || isStaleFetch(uri)) return null;
    hideLoaderFor(uri);
    noteFailure(uri, "provider", error);
    lyricsLogger.error("Error fetching Plus lyrics", error);
    const shown = shownEarly ?? displayed;
    if (shown) {
      $lookup.set({ ...$lookup.get(), uri, state: "parse-error", best: shown });
      return null;
    }
    return ["unknown-error", 0];
  }
}

let ContainerShowLoaderTimeout: ReturnType<typeof setTimeout> | null = null;

/** Default copy shown in the loader while a lyrics request is queued (HTTP 503). */
export const LYRICS_QUEUE_MESSAGE =
  "Your request is in the queue. Hang tight, your lyrics are on the way!";

/**
 * Show the loader container after a delay
 */
function ShowLoaderContainer(uri: string): void {
  // The skeleton went up when the fetch started; it replaces the spinner.
  if (IsLyricsSkeletonEnabled()) return;
  const loaderContainer = PageContainer?.querySelector<HTMLElement>(
    ".LyricsContainer .loaderContainer"
  );
  if (!loaderContainer) return;
  // One pending reveal at a time. Overwriting the handle used to orphan the
  // previous track's timer, which then fired after this track's hide.
  if (ContainerShowLoaderTimeout) clearTimeout(ContainerShowLoaderTimeout);
  ContainerShowLoaderTimeout = setTimeout(() => {
    ContainerShowLoaderTimeout = null;
    if (isStaleFetch(uri) || inFlightUri !== uri) return;
    loaderContainer.classList.add("active");
  }, getRemoteConfig().lyricsFetch.loaderRevealDelayMs);
}

/**
 * Immediately reveal the loader with a "request queued" message. Used for the
 * HTTP 503 server-queue state, where we want instant feedback (no reveal delay)
 * plus a note explaining the wait. Idempotent and safe to call when the page is
 * closed (no-ops if there's no loader in the current DOM).
 */
export function ShowQueueLoader(message: string = LYRICS_QUEUE_MESSAGE): void {
  if (IsLyricsSkeletonEnabled()) {
    ShowLyricsSkeleton(message);
    return;
  }
  const loaderContainer = PageContainer?.querySelector<HTMLElement>(
    ".LyricsContainer .loaderContainer"
  );
  if (!loaderContainer) return;

  // We're showing now, so cancel the delayed plain-loader reveal.
  if (ContainerShowLoaderTimeout) {
    clearTimeout(ContainerShowLoaderTimeout);
    ContainerShowLoaderTimeout = null;
  }

  loaderContainer.classList.add("active", "queued");

  let messageEl = loaderContainer.querySelector<HTMLElement>(".loaderMessage");
  if (!messageEl) {
    messageEl = document.createElement("div");
    messageEl.className = "loaderMessage";
    loaderContainer.appendChild(messageEl);
  }
  messageEl.textContent = message;
}

/**
 * Hide the loader container and clear any pending timeout
 */
export function HideLoaderContainer(): void {
  if (ContainerShowLoaderTimeout) {
    clearTimeout(ContainerShowLoaderTimeout);
    ContainerShowLoaderTimeout = null;
  }
  const loaderContainer = PageContainer?.querySelector<HTMLElement>(
    ".LyricsContainer .loaderContainer"
  );
  if (loaderContainer) {
    loaderContainer.classList.remove("active", "queued");
    loaderContainer.querySelector(".loaderMessage")?.remove();
  }
}

// The CSS hides whichever loader the experiment isn't using, so flipping it
// mid-fetch would hide the one that went up and leave nothing in its place.
// Hand the loading state, and any queue message, across to the other one.
onExperimentChange((experiment) => {
  if (experiment.id !== "lyricsSkeleton") return;
  const loaderContainer = PageContainer?.querySelector<HTMLElement>(
    ".LyricsContainer .loaderContainer"
  );
  const skeleton = PageContainer?.querySelector<HTMLElement>(".LyricsContainer .LyricsSkeleton");
  const queuedMessage = loaderContainer?.classList.contains("queued")
    ? loaderContainer.querySelector(".loaderMessage")?.textContent
    : skeleton?.classList.contains("active") && skeleton.classList.contains("LongLabel")
      ? skeleton.querySelector(".SkeletonLabel")?.textContent
      : null;
  if (!$currentlyFetching.get() && !queuedMessage) return;

  if (IsLyricsSkeletonEnabled()) {
    HideLoaderContainer();
    ShowLyricsSkeleton(queuedMessage ?? undefined);
  } else {
    HideLyricsSkeleton();
    if (queuedMessage) ShowQueueLoader(queuedMessage);
    else loaderContainer?.classList.add("active");
  }
});

/**
 * Clear the lyrics container content
 */
export function ClearLyricsPageContainer(): void {
  const lyricsContent = PageContainer?.querySelector<HTMLElement>(
    ".LyricsContainer .LyricsContent"
  );
  if (lyricsContent) {
    lyricsContent.innerHTML = "";
  }
  ClearPinnedCredits();
}
