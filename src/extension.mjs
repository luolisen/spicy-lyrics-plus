import { PROVIDERS, trim, RANK, MODES, getJson, LyricsParseError, sourceState, validResult, autoPolicy,
  chooseResult, searchLrclib, shiftTtml, stageLyrics } from "./core.mjs";
import { createI18n, LANGUAGE_KEY, languages } from "./i18n.mjs";
import { setupUpstreamI18n } from "./upstream-i18n.mjs";
import diagnosticsCss from "./diagnostics.css";

const SPOTIFY_ORIGIN = "https://xpui.app.spotify.com";
const HELPER = "http://127.0.0.1:17846/lyrics";
const CACHE_KEY = "spicy-lyrics-cn-fallback:cache:v3";
const FALLBACK_SETTING = "spicy-lyrics-cn-fallback:lyrics-enabled";
const DOCK_SETTING = "spicy-lyrics-cn-fallback:dock-heart-enabled";
const STAGED = "<!-- spicy-lyrics-cn-fallback:stage:v1 -->";
const STORE = "lyricsStore";
const DAY = 86_400_000;
const TRACK_URI = /^spotify:track:[a-zA-Z0-9]{22}$/;
const NOTICE = "#SpicyLyricsPage .LyricsContent > .LyricsNotice";
function readCache() {
  try { return new Map(JSON.parse(localStorage.getItem(CACHE_KEY) ?? "[]")); }
  catch { return new Map(); }
}

function saveCache(cache) {
  const rows = [...cache].filter(([, entry]) => entry.until > Date.now()).slice(-50);
  while (rows.reduce((bytes, [, entry]) => bytes + entry.result.ttml.length, 0) > 800_000) rows.shift();
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(rows)); }
  catch { /* Cache quota is optional. */ }
}

async function lookup(track, signal, { manual = false } = {}) {
  const methods = {
    cn: async (requestSignal) => {
      const data = await getJson(HELPER, {
        title: track.title, artist: JSON.stringify(track.artists), album: track.album, ms: track.durationMs,
        review: manual ? "1" : "0", aliases: JSON.stringify(track.aliases ?? {}),
      }, requestSignal);
      if (!data?.reports || !Array.isArray(data.choices)) throw new LyricsParseError("Unexpected local helper response");
      return { reports: data.reports, choices: data.choices.filter(validResult) };
    },
    lrclib: async (requestSignal) => {
      const { choices, ...report } = await searchLrclib(track, requestSignal, manual);
      return { reports: { lrclib: report }, choices };
    },
  };
  const reports = {};
  const results = await Promise.all(Object.entries(methods).map(async ([name, method]) => {
    const deadline = AbortSignal.any([signal, AbortSignal.timeout(name === "cn" ? 7600 : 4900)]);
    try {
      const outcome = await method(deadline);
      Object.assign(reports, outcome.reports);
      return outcome.choices;
    } catch (error) {
      reports[name] = { state: sourceState(error, deadline), candidates: [] };
      return [];
    }
  }));
  return { choices: results.flat(), reports };
}

async function purgeStaging(db) {
  const tx = db.transaction(STORE, "readwrite");
  let cursor = await tx.store.openCursor();
  while (cursor) {
    if (typeof cursor.value === "string" && cursor.value.startsWith(STAGED)) await cursor.delete();
    cursor = await cursor.continue();
  }
  await tx.done;
}

function currentTrack() {
  const item = window.Spicetify?.Player?.data?.item;
  const title = trim(item?.name);
  const artists = (item?.artists ?? []).map((artist) => trim(artist?.name)).filter(Boolean);
  const durationMs = item?.duration?.milliseconds;
  if (!TRACK_URI.test(item?.uri ?? "") || item.type !== "track" || item.mediaType !== "audio"
    || !title || !artists.length || !Number.isInteger(durationMs) || durationMs < 1000) return null;
  const aliases = readLocal(ALIAS_KEY, {})[item.uri] ?? { title: "", artists: [] };
  return { uri: item.uri, title, artists, durationMs, album: trim(item.metadata?.album_title), aliases };
}

function isMissing(notice) {
  return notice?.dataset.notice === "lyrics-not-found"
    && notice.querySelector(".notice-code")?.textContent === "Code: lyrics-not-found (404)";
}

const LYRICS_CONTENT = "#SpicyLyricsPage .LyricsContent";
const RENDERED = ".VirtualLyricsContainer";
const PROVIDER_LABELS = ["Apple Music", "Spotify", "Spicy Lyrics", "Unison"];
const POLICY_KEY = "spicy-lyrics-cn-fallback:policy:v1";
const PINS_KEY = "spicy-lyrics-cn-fallback:picks:v1";
const OFFSET_KEY = "spicy-lyrics-cn-fallback:offsets:v1";
const ALIAS_KEY = "spicy-lyrics-plus:aliases:v1";

function readLocal(key, defaultValue) {
  try { return JSON.parse(localStorage.getItem(key)) ?? defaultValue; }
  catch { return defaultValue; }
}

function writeLocal(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}

function nativeEntry(track = currentTrack()) {
  if (!track) return null;
  const content = document.querySelector(LYRICS_CONTENT);
  if (!content || content.classList.contains("HiddenTransitioned")) return null;
  const notice = content.querySelector(":scope > .LyricsNotice");
  if (notice) {
    return { track, content, marker: notice, native: { state: isMissing(notice) ? "no-lyrics" : notice.dataset.notice } };
  }
  const marker = content.querySelector(RENDERED);
  const vocals = marker?.querySelectorAll(".line:not(.musical-line)");
  if (!vocals?.length) return null;
  const label = content.closest(".LyricsContainer")?.querySelector(".LyricsProvider > .CreditsValue")?.textContent.trim();
  const source = [...PROVIDER_LABELS, "Local DB"].find((value) => value === label);
  const timing = marker.querySelector(".line.static") ? "None"
    : marker.querySelector(".line:not(.musical-line) .word") ? "Word" : vocals.length >= 2 ? "Line" : undefined;
  return { track, content, marker, native: { state: source ? "native" : "protected", source, timing } };
}

function sameEntry(entry) {
  return entry && currentTrack()?.uri === entry.track.uri && entry.content.isConnected
    && entry.marker.isConnected && entry.content.contains(entry.marker)
    && !entry.content.classList.contains("HiddenTransitioned");
}

async function nativeRefresh(entry, spicy, staged = true) {
  if (!sameEntry(entry)) return "track-or-view-changed";
  // The native testing notice clears the private current-lyrics atom. Its
  // own Retry callback then invokes the same native parser and renderer.
  const returned = spicy.testing.showLyricsNotice("unknown-error");
  const retry = entry.content.querySelector(':scope > .LyricsNotice[data-notice="unknown-error"] .notice-action-primary');
  if (!retry) return "refresh-unavailable";
  retry.click();
  await returned;
  const until = performance.now() + (staged ? 3000 : 5000);
  while (performance.now() < until && currentTrack()?.uri === entry.track.uri && entry.content.isConnected) {
    const rendered = nativeEntry();
    if (rendered?.content === entry.content && rendered.marker !== entry.marker) {
      if (rendered.native.state === "no-lyrics") return "no-lyrics";
      if (rendered.native.state === "native" || rendered.native.state === "protected") {
        return !staged || rendered.native.source === "Local DB" ? "rendered" : "refresh-unconfirmed";
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 40));
  }
  return "refresh-unconfirmed";
}

function readSetting(key) {
  try { return localStorage.getItem(key) !== "0"; }
  catch { return true; }
}

function writeSetting(key, value) {
  try { localStorage.setItem(key, value ? "1" : "0"); }
  catch { /* The in-memory setting still works. */ }
}

function addMenuToggle(label, getEnabled, setEnabled) {
  const item = new Spicetify.Menu.Item(label, getEnabled(), () => setEnabled(!getEnabled()));
  item.register();
  return item;
}

const BRAND = "Spicy Lyrics Plus";
const nativeStates = {
  "lyrics-not-found": "no-lyrics", "unknown-error": "error", "status-not-200": "service-unavailable",
  "unknown-track": "unsupported", "dj": "unsupported", "ad": "unsupported",
  "video-track": "unsupported", "episode-track": "unsupported", "mixed-track": "unsupported", "local-track": "unsupported",
};
const i18n = createI18n({
  storage: localStorage,
  getClientLocale: () => window.Spicetify?.Locale?.getLocale?.() || document.documentElement.lang || navigator.language,
});
const t = i18n.t;
const notify = (key, error = false) => window.Spicetify?.showNotification?.(t(key), error);
const describeState = (value) => value ? t("state." + (nativeStates[value] ?? value)) : "—";
const describeType = (value) => Object.hasOwn(RANK, value) ? t("type." + value) : describeState(value);
const describeSource = (id) => PROVIDERS.has(id) || ["cn", "cache"].includes(id) ? t("source." + id) : id;
const describeDuration = (ms) => Number.isFinite(ms)
  ? new Intl.NumberFormat(i18n.locale(), { style: "unit", unit: "second", maximumFractionDigits: 3 }).format(ms / 1000)
  : t("durationUnknown");
const menuLabel = (key) => BRAND + " · " + t(key);
const localeObserver = new MutationObserver(i18n.refresh);
localeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
window.addEventListener("languagechange", i18n.refresh);
const diagnosticsStyle = document.createElement("style");
diagnosticsStyle.textContent = diagnosticsCss;

const setLanguage = i18n.setPreference;

const resultMeta = (result) => {
  if (!result) return undefined;
  const { ttml, fingerprints, ...meta } = result;
  return meta;
};

function policyConfig() {
  const raw = readLocal(POLICY_KEY, {});
  const mode = MODES.includes(raw.mode) ? raw.mode : "quality";
  const saved = Array.isArray(raw.priority) ? raw.priority.filter((item) => PROVIDERS.has(item)) : [];
  return { mode, priority: [...new Set([...saved, ...PROVIDERS])] };
}

function outcomeState(reports) {
  const values = Object.values(reports).map((report) => report.state);
  for (const state of ["review", "no-match", "timeout", "parse-error", "rate-limited", "unavailable"]) {
    if (values.includes(state)) return state;
  }
  return "no-lyrics";
}

function fingerprint(track) {
  return JSON.stringify([track.title, track.artists, track.durationMs, track.album]);
}

function storedPick(track) {
  const pin = readLocal(PINS_KEY, {})[track.uri];
  return pin?.schema === 3 && pin.fingerprint === fingerprint(track) && validResult(pin.result) ? pin.result : null;
}

function saveTrackPreference(key, uri, value, max) {
  const map = readLocal(key, {});
  delete map[uri];
  if (value != null) map[uri] = value;
  const rows = Object.entries(map).slice(-max);
  return writeLocal(key, Object.fromEntries(rows));
}

function run() {
  let enabled = readSetting(FALLBACK_SETTING);
  let menu, diagnosticsMenu, panel, cleanupReady, player;
  const unsubscribeLocale = i18n.subscribe(() => {
    if (menu) menu.children = menuLabel("menuLyrics");
    if (diagnosticsMenu) diagnosticsMenu.children = menuLabel("menuDiagnostics");
    if (panel?.isConnected) repaintPanel();
  });
  let active = null, owned = null, preview = null, refreshing = false, clearedUri = null;
  let lastStatus = { state: enabled ? "waiting-for-native-notice" : "disabled" };
  const cooling = new Map();
  const inspected = new WeakSet();

  const spicyDb = async () => {
    const db = await window.SpicyLyrics?.db?.dbPromise;
    if (!db?.objectStoreNames?.contains(STORE)) throw Error("Unknown Spicy Lyrics database");
    cleanupReady ??= purgeStaging(db).catch((error) => {
      cleanupReady = undefined;
      throw error;
    });
    await cleanupReady;
    return db;
  };
  function update(state, track, extra = {}) {
    lastStatus = { state, uri: track?.uri, title: track?.title, ...extra };
    if (panel?.isConnected) repaintPanel();
  }
  function isOwned(entry) {
    return !!owned && owned.track.uri === entry?.track.uri && entry.native.source === "Local DB";
  }
  function canManuallyApply(entry) {
    return sameEntry(entry) && (isOwned(entry) || autoPolicy(entry.native, "quality", true).allowed);
  }
  function resetAuto(uri) {
    const cache = readCache();
    cache.delete(uri);
    saveCache(cache);
    cooling.delete(uri);
  }
  function stageResult(entry, db, result, job) {
    const offset = readLocal(OFFSET_KEY, {})[entry.track.uri] ?? 0;
    return stageLyrics(db, entry.track.uri, shiftTtml(result.ttml, entry.track.durationMs, offset),
      () => enabled && active === job && !job.controller.signal.aborted
        ? nativeRefresh(entry, window.SpicyLyrics) : "track-or-view-changed");
  }
  async function renderResult(entry, db, result, extra, job) {
    refreshing = true;
    try {
      const state = await stageResult(entry, db, result, job);
      if (active !== job || currentTrack()?.uri !== entry.track.uri) return;
      if (state === "rendered") owned = { track: entry.track, result, native: extra.native };
      update(state, entry.track, { ...extra, result: resultMeta(result) });
    } finally {
      refreshing = false;
    }
  }
  async function fill(entry, manual = false) {
    if (!enabled || !sameEntry(entry) || typeof window.SpicyLyrics?.testing?.showLyricsNotice !== "function") return;
    if (refreshing || (!manual && (active?.entry === entry || isOwned(entry)))) return;
    const { track, native } = entry;
    const policy = policyConfig();
    const pin = storedPick(track);
    const rules = autoPolicy(native, policy.mode, !!pin);
    if (!manual && !rules.allowed) {
      if (!active) update(native.state, track, { native });
      return;
    }
    if (!manual && (clearedUri === track.uri || (cooling.get(track.uri) ?? 0) > Date.now())) return;
    active?.controller.abort();
    const controller = new AbortController();
    const job = { entry, controller };
    active = job;
    const current = () => enabled && active === job && !controller.signal.aborted && sameEntry(entry);
    try {
      const db = await spicyDb();
      if (!current()) return;
      const manualLocal = await db.getKey(STORE, track.uri) !== undefined;
      if (!current()) return;
      if (manualLocal && !manual) { update("manual-local", track, { native }); return; }
      const cache = readCache();
      const cached = cache.get(track.uri);
      const token = JSON.stringify([4, fingerprint(track), track.aliases, policy]);
      let result = !manual && (pin ?? (cached?.until > Date.now() && cached.fingerprint === token
        && RANK[cached.result?.timing] >= rules.minimum && validResult(cached.result) ? cached.result : null));
      let reports = {};
      if (result) {
        preview = null;
        reports = { cache: { state: pin ? "review" : "matched" } };
      } else {
        if (manual) preview = null;
        update("searching", track, { native, current: isOwned(entry) ? resultMeta(owned.result) : undefined });
        const candidates = await lookup(track, controller.signal, { manual });
        if (!current()) return;
        reports = candidates.reports;
        preview = { track, choices: candidates.choices, reports };
        result = chooseResult(candidates.choices, policy.mode, policy.priority, rules.minimum);
        if (manual) {
          const state = candidates.choices.length ? "review" : outcomeState(reports);
          update(state, track, { native, reports, current: isOwned(entry) ? resultMeta(owned.result) : undefined });
          return;
        }
        if (result && !pin) {
          const fresh = readCache();
          fresh.delete(track.uri);
          fresh.set(track.uri, { fingerprint: token, result, until: Date.now() + (result.timing === "Word" ? 14 : 3) * DAY });
          saveCache(fresh);
        }
      }
      if (!result) {
        cooling.set(track.uri, Date.now() + 60_000);
        if (cooling.size > 60) cooling.delete(cooling.keys().next().value);
        update(native.state === "native" ? "native-kept" : outcomeState(reports), track, { native, reports });
        return;
      }
      if (!current()) return;
      await renderResult(entry, db, result, { native, reports, pinned: Boolean(pin) }, job);
    } catch (error) {
      if (active === job) update("error", track, { native, detail: String(error.message) });
    } finally {
      if (active === job) active = null;
    }
  }

  async function applyPick(result, remember = true) {
    const entry = nativeEntry();
    if (!enabled || refreshing || !validResult(result) || !canManuallyApply(entry)) return false;
    if (result.match && !result.match.auto && !result.match.review) return false;
    active?.controller.abort();
    const job = { entry, controller: new AbortController() };
    active = job;
    const original = isOwned(entry) ? owned.native : entry.native;
    const reports = preview?.reports ?? lastStatus.reports;
    try {
      const db = await spicyDb();
      if (active !== job || !sameEntry(entry)) return false;
      if (await db.getKey(STORE, entry.track.uri) !== undefined) {
        update("manual-local", entry.track, { native: entry.native });
        return false;
      }
      if (active !== job || !sameEntry(entry)) return false;
      await renderResult(entry, db, result, { native: original, reports, pinned: remember || !!storedPick(entry.track) }, job);
      if (lastStatus.state !== "rendered" || currentTrack()?.uri !== entry.track.uri) return false;
      if (remember && !saveTrackPreference(PINS_KEY, entry.track.uri, { schema: 3, fingerprint: fingerprint(entry.track), result }, 12)) {
        update("rendered", entry.track, { native: original, reports, result: resultMeta(result), message: "pickTemporary" });
      }
      return true;
    } catch (error) {
      update("error", entry.track, { detail: String(error.message) });
      return false;
    } finally {
      if (active === job) active = null;
    }
  }

  async function restoreNative() {
    const entry = nativeEntry();
    if (!sameEntry(entry) || !isOwned(entry) || refreshing) return false;
    const db = await spicyDb();
    if (!sameEntry(entry) || await db.getKey(STORE, entry.track.uri) !== undefined || !sameEntry(entry)) return false;
    refreshing = true;
    active?.controller.abort();
    try { return await nativeRefresh(entry, window.SpicyLyrics, false); }
    finally {
      refreshing = false;
      owned = null;
      const next = nativeEntry();
      if (sameEntry(next)) void fill(next);
    }
  }

  async function clearCurrent() {
    const track = currentTrack();
    if (!track) return;
    resetAuto(track.uri);
    clearedUri = track.uri;
    active?.controller.abort();
    active = null;
    if (!storedPick(track)) await restoreNative();
    if (currentTrack()?.uri === track.uri) update("cache-cleared", track, { native: nativeEntry(track)?.native });
  }
  async function unpinCurrent() {
    const track = currentTrack();
    if (!track) return;
    saveTrackPreference(PINS_KEY, track.uri, null, 12);
    resetAuto(track.uri);
    if (await restoreNative()) return;
    if (panel?.isConnected) repaintPanel();
  }
  async function calibrate(ms) {
    const track = currentTrack();
    if (!track || !Number.isInteger(ms) || Math.abs(ms) > 10000) return false;
    if (!saveTrackPreference(OFFSET_KEY, track.uri, ms || null, 160)) return false;
    if (owned?.track.uri === track.uri && owned.result.timing !== "None") return applyPick(owned.result, false);
    return true;
  }
  function changePolicy(mode, priority) {
    if (!MODES.includes(mode)) return false;
    const order = [...new Set([...priority.filter((key) => PROVIDERS.has(key)), ...PROVIDERS])];
    if (!writeLocal(POLICY_KEY, { mode, priority: order })) return false;
    active?.controller.abort();
    active = null;
    const entry = nativeEntry();
    if (entry) {
      cooling.delete(entry.track.uri);
      if (!storedPick(entry.track) && isOwned(entry)) void restoreNative().catch(console.warn);
      else if (!isOwned(entry)) void fill(entry);
    }
    if (panel?.isConnected) repaintPanel();
    return true;
  }

  let reconcileQueued = false;
  const signalSelector = `${LYRICS_CONTENT}, ${NOTICE}, ${LYRICS_CONTENT} ${RENDERED}, #SpicyLyricsPage .LyricsProvider`;
  const observer = new MutationObserver((records) => {
    if (reconcileQueued || refreshing || !records.some((record) => [...record.addedNodes].some((node) =>
      node.nodeType === Node.ELEMENT_NODE && (node.matches(signalSelector) || node.querySelector(signalSelector))))) return;
    reconcileQueued = true;
    queueMicrotask(() => {
      reconcileQueued = false;
      if (!enabled || refreshing) return;
      const entry = nativeEntry();
      if (!entry || inspected.has(entry.marker)) return;
      inspected.add(entry.marker);
      void fill(entry);
    });
  });

  function songChanged() {
    const track = currentTrack();
    if (active && active.entry.track.uri !== track?.uri) {
      active.controller.abort();
      active = null;
    }
    if (owned?.track.uri !== track?.uri) owned = null;
    if (preview?.track.uri !== track?.uri) preview = null;
    if (clearedUri !== track?.uri) clearedUri = null;
    if (enabled) update("waiting-for-native-notice", track);
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    writeSetting(FALLBACK_SETTING, enabled);
    menu?.setState(enabled);
    if (enabled) {
      observer.observe(document, { childList: true, subtree: true });
      update("waiting-for-native-notice", currentTrack());
    } else {
      observer.disconnect();
      active?.controller.abort();
      active = null;
      update("disabled", currentTrack());
    }
  }

  function make(tag, content) {
    const node = document.createElement(tag);
    if (content) node.textContent = content;
    return node;
  }
  function repaintPanel() {
    const track = currentTrack(), live = nativeEntry(track), settings = policyConfig();
    const sameTrack = panel.dataset.track === track?.uri;
    const focused = panel.contains(document.activeElement) ? document.activeElement.dataset.control : undefined;
    const scroll = panel.scrollTop;
    const draft = (key, value) => sameTrack ? panel.querySelector(`[data-control="${key}"]`)?.value ?? value : value;
    const expanded = new Set([...panel.querySelectorAll("details[open]")].map((node) => node.dataset.section));
    panel.dataset.track = track?.uri ?? "";
    const current = isOwned(live) ? resultMeta(owned.result)
      : lastStatus.uri === track?.uri && lastStatus.state === "rendered" ? lastStatus.result : undefined;
    const search = preview?.track.uri === track?.uri ? preview : null;
    const controls = make("div"), info = make("div"), actions = make("div"), reports = make("div");
    panel.lang = i18n.locale();
    controls.className = actions.className = "sl-plus-row";
    const button = (label, action, parent = actions, disabled = false) => {
      const item = make("button", label);
      item.type = "button";
      item.disabled = disabled;
      item.addEventListener("click", () => Promise.resolve().then(action).catch((error) =>
        update("error", currentTrack(), { detail: String(error.message) })));
      parent.append(item);
    };
    const select = (key, options, value, onChange) => {
      const input = make("select");
      const label = t(key);
      input.dataset.control = key;
      input.setAttribute("aria-label", label);
      for (const [key, name] of options) {
        const option = make("option", name);
        option.value = key;
        input.append(option);
      }
      input.value = value;
      input.addEventListener("change", () => {
        if (onChange(input.value) === false) {
          input.value = value;
          notify("storageError", true);
        }
      });
      controls.append(make("span", label), input);
    };
    const list = (items) => new Intl.ListFormat(i18n.locale()).format(items ?? []);
    const version = (value) => value || t("originalVersion");
    const title = make("strong", track ? `${track.title} · ${list(track.artists)}` : t("noTrack"));
    select("language", [["follow", t("follow")], ...Object.entries(languages)], i18n.preference(), setLanguage);
    select("strategy", MODES.map((key) => [key, t("mode." + key)]), settings.mode,
      (value) => changePolicy(value, settings.priority));
    if (settings.mode === "third-party") {
      const priorityList = make("ol");
      settings.priority.forEach((provider, index) => {
        const row = make("li", describeSource(provider) + " ");
        button(t("moveUp"), () => {
          const order = [...settings.priority];
          [order[index - 1], order[index]] = [order[index], order[index - 1]];
          if (!changePolicy(settings.mode, order)) notify("storageError", true);
        }, row, index === 0);
        priorityList.append(row);
      });
      info.append(priorityList);
    }
    const status = lastStatus.uri === track?.uri ? lastStatus : {};
    const native = status.native ?? live?.native;
    const summary = make("p", `${describeState(status.state ?? native?.state)} · ${describeDuration(track?.durationMs)}`);
    summary.setAttribute("role", "status");
    info.append(summary, make("p", current ? t("currentWithScore", {
      source: describeSource(current.provider), type: describeType(current.timing), score: current.match?.score ?? "—",
    }) : t("current", { source: native?.source ?? t("state.native"), type: describeType(native?.timing) })));
    if (current?.match) info.append(make("p", `${current.match.title} · ${list(current.match.artists)} · ${version(current.match.version)} · ${describeDuration(current.match.durationMs)}`));
    if (status.message) info.append(make("p", t(status.message)));
    if (current?.credits?.length) {
      const credits = make("details");
      credits.dataset.section = "credits";
      credits.open = sameTrack && expanded.has("credits");
      credits.append(make("summary", t("credits")));
      for (const line of current.credits) credits.append(make("p", line));
      info.append(credits);
    }

    button(t("search"), () => fill(nativeEntry(), true), actions, !live || !enabled);
    button(t("clear"), clearCurrent, actions, !track);
    if (track && storedPick(track)) button(t("unpin"), unpinCurrent);
    if (track) {
      const label = make("label", t("offset"));
      const input = make("input");
      input.type = "number"; input.min = "-10000"; input.max = "10000"; input.step = "1";
      input.dataset.control = "offset";
      input.value = draft("offset", String(readLocal(OFFSET_KEY, {})[track.uri] ?? 0));
      label.append(input); actions.append(label);
      button(t("applyOffset"), () => {
        if (!input.checkValidity() || !Number.isInteger(input.valueAsNumber)) return notify("invalidOffset", true);
        return calibrate(input.valueAsNumber).then((ok) => { if (!ok) notify("storageError", true); });
      });

      const aliasBox = make("details");
      aliasBox.dataset.section = "aliases";
      aliasBox.open = sameTrack && expanded.has("aliases");
      aliasBox.append(make("summary", t("aliases")));
      const aliasInput = (key, caption, value) => {
        const row = make("label", caption), input = make("input");
        input.type = "text"; input.maxLength = 150;
        input.dataset.control = key;
        input.value = draft(key, value ?? "");
        row.append(input); aliasBox.append(row);
        return input;
      };
      const alternateTitle = aliasInput("alias-title", t("aliasTitle"), track.aliases.title);
      const alternateArtists = track.artists.map((artist, index) =>
        aliasInput("alias-artist-" + index, t("aliasArtist", { artist }), track.aliases.artists[index]));
      button(t("aliasSave"), () => {
        if (currentTrack()?.uri !== track.uri) return;
        const aliases = { title: trim(alternateTitle.value), artists: alternateArtists.map((input) => trim(input.value)) };
        const value = aliases.title || aliases.artists.some(Boolean) ? aliases : null;
        if (!saveTrackPreference(ALIAS_KEY, track.uri, value, 100)) return notify("storageError", true);
        resetAuto(track.uri);
        notify("aliasSaved");
      }, aliasBox);
      reports.append(aliasBox);
    }
    if (search?.choices.length) {
      const candidateList = make("ul");
      for (const result of search.choices) {
        const match = result.match;
        const row = make("li", `${describeSource(result.provider)} · ${match?.title ?? track.title} · ${list(match?.artists)} · ${describeDuration(match?.durationMs)} · ${describeType(result.timing)} · ${match?.score ?? "—"}/100 `);
        button(t(match?.review ? "confirmPick" : "pick"), () => applyPick(result), row, !canManuallyApply(live));
        candidateList.append(row);
      }
      reports.append(candidateList);
    }
    for (const [provider, report] of Object.entries(search?.reports ?? status.reports ?? {})) {
      const section = make("details");
      section.dataset.section = provider;
      section.open = sameTrack && expanded.has(provider);
      section.append(make("summary", `${describeSource(provider)} · ${describeState(report.state)}`));
      for (const attempt of report.attempts ?? []) section.append(make("p", t("round", {
        number: attempt.round, detail: attempt.candidates ?? describeState(attempt.state),
      })));
      for (const candidate of report.candidates ?? []) {
        const reasons = candidate.reasons.length ? list(candidate.reasons.map(describeState)) : t("verified");
        section.append(make("p", `${candidate.title ?? t("untitled")} · ${list(candidate.artists)} · ${version(candidate.version)} · ${describeDuration(candidate.durationMs)} · ${candidate.score}/100 · ${reasons}${candidate.lyrics ? " · " + describeType(candidate.lyrics) : ""}`));
      }
      reports.append(section);
    }
    panel.replaceChildren(make("h2", t("diagnostics")), title, controls, info, actions, reports);
    if (focused) [...panel.querySelectorAll("[data-control]")].find((node) => node.dataset.control === focused)?.focus({ preventScroll: true });
    panel.scrollTop = sameTrack ? scroll : 0;
  }
  function openDiagnostics() {
    i18n.refresh();
    panel = make("div");
    panel.id = "spicy-cn-lyrics-diagnostics";
    if (!diagnosticsStyle.isConnected) document.head.append(diagnosticsStyle);
    repaintPanel();
    Spicetify.PopupModal.display({ title: BRAND, content: panel, isLarge: true });
  }

  if (enabled) observer.observe(document, { childList: true, subtree: true });
  let readinessAttempts = 0;
  const playerReady = setInterval(() => {
    player = window.Spicetify?.Player;
    if (++readinessAttempts >= 240) clearInterval(playerReady);
    if (typeof player?.addEventListener !== "function" || !window.SpicyLyrics?.db?.dbPromise || !window.Spicetify?.Menu?.Item) return;
    clearInterval(playerReady);
    i18n.refresh();
    menu = addMenuToggle(menuLabel("menuLyrics"), () => enabled, setEnabled);
    diagnosticsMenu = new Spicetify.Menu.Item(menuLabel("menuDiagnostics"), false, openDiagnostics);
    diagnosticsMenu.register();
    player.addEventListener("songchange", songChanged);
    void spicyDb().catch((error) => update("error", null, { detail: String(error.message) }));
  }, 250);
  window.SpicyLyricsCNFallback = Object.freeze({
    status: () => structuredClone(lastStatus),
    language: () => ({ effective: i18n.locale(), preference: i18n.preference() }),
    setLanguage,
    policy: policyConfig,
    setPolicy: (mode, priority = policyConfig().priority) => changePolicy(mode, priority),
    setEnabled,
    openDiagnostics,
    retry: () => fill(nativeEntry(), true),
    candidates: () => preview?.track.uri === currentTrack()?.uri ? (preview?.choices ?? []).map(resultMeta) : [],
    selectCandidate: (provider, id) => {
      const result = preview?.track.uri === currentTrack()?.uri && preview?.choices.find((choice) => choice.provider === provider && choice.id === id);
      return result ? applyPick(result) : Promise.resolve(false);
    },
    clearCurrent,
    unpinCurrent,
    calibrate,
    clearCache: () => localStorage.removeItem(CACHE_KEY),
    prepareRollback: async () => {
      enabled = false;
      observer.disconnect();
      clearInterval(playerReady);
      menu?.deregister();
      diagnosticsMenu?.deregister();
      unsubscribeLocale();
      localeObserver.disconnect();
      window.removeEventListener("languagechange", i18n.refresh);
      diagnosticsStyle.remove();
      player?.removeEventListener("songchange", songChanged);
      active?.controller.abort();
      if (panel?.isConnected) Spicetify.PopupModal.hide();
      if (window.SpicyLyrics?.db?.dbPromise) await purgeStaging(await spicyDb());
      for (const key of [CACHE_KEY, "spicy-lyrics-cn-fallback:cache:v1", "spicy-lyrics-cn-fallback:cache:v2",
        FALLBACK_SETTING, POLICY_KEY, PINS_KEY, OFFSET_KEY, ALIAS_KEY, LANGUAGE_KEY]) localStorage.removeItem(key);
      window.SpicyLyricsDockHeart?.prepareRollback();
      window.SpicyLyricsPlusUI?.prepareRollback();
    },
  });
}

function runDock() {
  const pageId = "#SpicyLyricsPage";
  const grouped = "Exp_GroupedViewControls";
  const gear = ".ViewControls > #SettingsToggle";
  const mainView = ":is(.Root__main-view, #main-view) .main-view-container";
  const style = document.createElement("style");
  style.textContent = "#SpicyLyricsPage .NowBar .MediaBox .Heart { display: none !important; pointer-events: none !important; }";
  // A 24-unit outline matches the native Dock glyph and its mask proportions.
  const path = '<path d="M12 20.5C7.2 17.4 3.2 13.6 3.2 9.1c0-2.7 1.9-4.6 4.5-4.6 1.8 0 3.2 1 4.3 2.5 1.1-1.5 2.5-2.5 4.3-2.5 2.6 0 4.5 1.9 4.5 4.6 0 4.5-4 8.3-8.8 11.4Z" stroke-width="2"/>';
  const button = document.createElement("button");
  button.id = "SpicyLyricsCN_DockHeart";
  button.type = "button";
  button.className = "ViewControl ViewToggle";
  const stroke = 'fill="none" stroke-linecap="round" stroke-linejoin="round"';
  // Selected face adapted from Spicy Lyrics 6.5.10 Icons.ts (AGPL-3.0).
  button.innerHTML = `<svg class="NoFill" width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" ${stroke} aria-hidden="true">${path}</svg>
    <svg class="SL_KnockoutDisc" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><mask id="SL_CN_HeartMask" maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="0" y="0" width="48" height="48"><rect width="48" height="48" fill="#fff"/><g transform="translate(12 12)" stroke="#000" ${stroke}>${path}</g></mask><circle cx="24" cy="24" r="24" fill="#fff" mask="url(#SL_CN_HeartMask)"/></svg>`;

  let enabled = readSetting(DOCK_SETTING);
  let menu;
  let player;
  let library;
  let events;
  let unlistenHistory;
  let unlistenPlayerState;
  let uri;
  let liked = false;
  const unsubscribeLocale = i18n.subscribe(() => {
    if (menu) menu.children = menuLabel("menuDock");
    setLiked(liked);
  });
  const pending = new Set();
  let targets = [];
  let queued = false;
  let attempts = 0;

  function setLiked(value) {
    liked = value;
    const label = t(value ? "removeLike" : "addLike");
    button.setAttribute("aria-pressed", String(value));
    button.setAttribute("aria-label", label);
    button.title = label;
  }

  function bindTrack() {
    const item = player?.data?.item;
    const next = button.isConnected && TRACK_URI.test(item?.uri ?? "") ? item.uri : undefined;
    if (next === uri) return;
    uri = next;
    button.disabled = !uri;
    setLiked(Boolean(uri && player.getHeart()));
    if (!uri) {
      unlistenPlayerState?.();
      unlistenPlayerState = undefined;
      return;
    }
    // The library event can carry optimistic writes and stale collection stream
    // values. Spotify's Player update is the same source read by its getHeart().
    unlistenPlayerState ??= events.addListener("update", ({ data }) => {
      if (data?.item?.uri !== uri) return;
      const inCollection = data.item.metadata?.["collection.in_collection"] === "true";
      if (liked !== inCollection) setLiked(inCollection);
    });
  }

  button.addEventListener("click", async () => {
    const clicked = uri;
    if (!enabled || !clicked || clicked !== player.data?.item?.uri || pending.has(clicked)) return;
    pending.add(clicked);
    try {
      const action = liked ? "remove" : "add";
      await library[action]({ uris: [clicked] });
    } catch (error) {
      notify("likeError", true);
      console.warn("[Spicy Lyrics Plus Dock]", error);
      if (uri === clicked) setLiked(player.getHeart());
    } finally {
      pending.delete(clicked);
    }
  });

  const observer = new MutationObserver(schedule);
  function schedule() {
    if (!enabled || queued) return;
    queued = true;
    queueMicrotask(() => {
      queued = false;
      try { reconcile(); }
      catch (error) { console.warn("[Spicy Lyrics Dock Heart]", error); }
    });
  }

  function reconcile() {
    if (!enabled) return;
    if (!style.isConnected) document.head.append(style);
    const main = document.querySelector(mainView);
    const mount = main?.querySelector("div[data-overlayscrollbars-viewport]")
      ?? main?.querySelector(".main-view-container__scroll-node-child")?.parentElement
      ?? main?.querySelector(".os-host");
    const page = document.querySelector(`:is(body, #main) > ${pageId}`)
      ?? mount?.querySelector(pageId) ?? document.querySelector(pageId);
    const settings = page?.querySelector(gear);
    const dock = settings?.parentElement;
    const box = page?.querySelector(":scope > .ContentBox");
    const nowBar = box?.querySelector(":scope > .NowBar");
    const next = [...new Set([document.body, document.querySelector("#main"), main, mount, page, box,
      nowBar, nowBar?.querySelector(".CenteredView"), nowBar?.querySelector(".Header"),
      nowBar?.querySelector(".MediaBox"), nowBar?.querySelector(".MediaContent"), dock,
    ].filter(Boolean))];
    // Observe only direct children of the mount and Dock ancestry. Lyric lines,
    // canvases and native animation attribute updates are outside this scope.
    if (next.length !== targets.length || next.some((element, index) => element !== targets[index])) {
      targets = next;
      observer.disconnect();
      for (const element of targets) {
        observer.observe(element, element === page
          ? { childList: true, attributes: true, attributeFilter: ["class"] }
          : { childList: true });
      }
    }
    if (settings && page.classList.contains(grouped) && events) {
      if (button.nextElementSibling !== settings) settings.before(button);
    } else {
      button.remove();
    }
    bindTrack();
  }

  function setEnabled(value, persist = true) {
    enabled = Boolean(value);
    if (persist) writeSetting(DOCK_SETTING, enabled);
    menu?.setState(enabled);
    if (enabled) {
      schedule();
    } else {
      observer.disconnect();
      targets = [];
      button.remove();
      style.remove();
      bindTrack();
    }
  }

  const ready = () => {
    const spotify = window.Spicetify;
    if (typeof spotify?.Platform?.LibraryAPI?.add !== "function"
      || typeof spotify?.Platform?.LibraryAPI?.remove !== "function"
      || typeof spotify?.Menu?.Item !== "function" || typeof spotify.Player?.getHeart !== "function") return false;
    player = spotify.Player;
    library = spotify.Platform.LibraryAPI;
    events = player.origin?.getEvents?.();
    if (typeof events?.addListener !== "function") return false;
    player.addEventListener("songchange", schedule);
    unlistenHistory = spotify.Platform.History.listen(schedule);
    menu = addMenuToggle(menuLabel("menuDock"), () => enabled, setEnabled);
    schedule();
    return true;
  };
  setLiked(false);
  schedule();
  const waiting = setInterval(() => {
    try {
      if (ready() || ++attempts >= 120) clearInterval(waiting);
    } catch (error) {
      clearInterval(waiting);
      console.warn("[Spicy Lyrics Dock Heart]", error);
    }
  }, 250);
  window.SpicyLyricsDockHeart = Object.freeze({
    enabled: () => enabled,
    setEnabled,
    prepareRollback: () => {
      setEnabled(false, false);
      menu?.deregister();
      unsubscribeLocale();
      clearInterval(waiting);
      player?.removeEventListener("songchange", schedule);
      unlistenHistory?.();
      localStorage.removeItem(DOCK_SETTING);
    },
  });
}

function runUpstreamI18n() {
  let controller, menu, unsubscribe, attempts = 0;
  const ready = setInterval(() => {
    if (++attempts >= 240) clearInterval(ready);
    if (!window.Spicetify?.Menu?.Item || !window.Spicetify?.Platform?.History || !window.SpicyLyrics?.panels?.settings || !document.body) return;
    clearInterval(ready);
    controller = setupUpstreamI18n(i18n);
    menu = addMenuToggle(menuLabel("menuUpstreamI18n"), controller.enabled, setEnabled);
    unsubscribe = i18n.subscribe(() => { menu.children = menuLabel("menuUpstreamI18n"); });
  }, 250);

  function setEnabled(value) {
    controller?.setEnabled(value);
    if (controller) menu?.setState(controller.enabled());
  }

  window.SpicyLyricsPlusUI = Object.freeze({
    status: () => controller?.status(),
    setEnabled,
    prepareRollback() {
      clearInterval(ready);
      unsubscribe?.();
      menu?.deregister();
      controller?.dispose();
    },
  });
}

if (typeof window !== "undefined" && location.origin === SPOTIFY_ORIGIN) {
  if (!window.SpicyLyricsCNFallback) {
    try { run(); window.SpicyLyricsPlus = window.SpicyLyricsCNFallback; }
    catch (error) { console.warn("[Spicy Lyrics CN Fallback]", error); }
  }
  if (!window.SpicyLyricsDockHeart) {
    try { runDock(); }
    catch (error) { console.warn("[Spicy Lyrics Dock Heart]", error); }
  }
  if (!window.SpicyLyricsPlusUI) runUpstreamI18n();
}
