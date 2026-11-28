import { auditedVersion, cleanSource, searchUpstreamSettings, upstreamTranslation, versionStatus } from "./upstream-catalog.mjs";
import { languages } from "./i18n.mjs";
import css from "./upstream-i18n.css";

export const UPSTREAM_I18N_KEY = "spicy-lyrics-plus:upstream-i18n:v1";

const settings = "sl-generic-modal.SpicyLyricsModal .sl-sp";
const modal = "sl-generic-modal.SpicyLyricsModal";
const markup = ".sl-sp-label, .sl-sp-description";
const exposedText = [
  ".LyricsNotice .notice-title", ".LyricsNotice .notice-body", ".LyricsNotice .notice-action",
  ".loaderContainer .loaderMessage", ".SkeletonLabel", ".SongCredits .CreditsLabel", ".Credits .CreditsLabel",
  ".LyricsProviderViaLabel", ".SongInfoNote", ".SongInfoLead", ".SongInfoRole",
  ".QueueTitle", ".QueueStatus", ".QueueLabelText", ".QueueClear", ".QueueMore", ".QueueAnnounce",
  ".NextUpLabel", ".ViewSwitch", ".ViewControls",
].join(",");
const portals = [modal, ".sl-notice-host", ".sltoaster", ".SpicyLyrics_Tooltip", "#SpicyLyricsSettingsMenuItem"].join(",");
const pageSurfaces = [
  ".LyricsNotice", ".loaderContainer", ".SkeletonLabel", ".LyricsProvider", ".SongCredits", ".Credits", ".SongInfo",
  ".QueuePanel", ".NextUp", ".ViewSwitch", ".ViewControls", ".update-card-wrapper",
].join(",");
const surfaces = portals + "," + pageSurfaces;
const mountable = surfaces + ", #SpicyLyricsPage, #context-menu, #main, .main-view-container, div[data-overlayscrollbars-viewport]";
const exclusion = [
  ".notice-code", ".QueueName", ".QueueArtists", ".NextUpTrack",
  ".sl-ldb-row__title", ".sl-ldb-row__artists", ".CreditsValue", ".SongInfoName",
  ".sl-plus-upstream-language", ".sl-plus-upstream-search", "#SpicyLyricsCN_DockHeart",
  ".sl-sp-slider-value", ".sl-sp-bug-preview", ".sl-notice-version", "script", "style", "svg",
].join(",");
const recorded = ".sl-sp-label, .sl-sp-description, .sl-sp-reason, .sl-sp-tab-label, .sl-sp-option, .sl-modal-title, .notice-title, .notice-body, .SpicyLyrics_Tooltip .main-contextMenu-tippy";
const attributes = ["title", "aria-label", "placeholder"];
const dynamic = {
  search: ["No results for “{query}”"],
  count: ["{count} settings"],
  version: ["Updated to {version}", "Version {version} is out", "Staying on {version}"],
  note: ["For “{track}” by {artist}.", "For “{track}”.", "“{track}” also has {offset} ms of its own.",
    "“{track}” has {offset} ms of its own, ignored while TTML Reviewer is on.",
    "{feature} only plays over Dynamic (Kawarp), so it won't show with {background}."],
  queue: ["Play {track} by {artist}", "Play {track}", "Remove {track} from the queue",
    "Remove {track} from Liked Songs", "Save {track} to Liked Songs"],
  queueGroup: ["Next from {context}"],
  queueMore: ["{count} more song after these", "{count} more songs after these"],
  announce: ["{track} moved to {position} of {count}, {section}", "{track} moved to {position} of {count}"],
};

function templatesFor(element, attr) {
  if (element.matches(".sl-sp-empty-title")) return dynamic.search;
  if (element.matches(".sl-sp-pane-count")) return dynamic.count;
  if (element.matches(".sl-sp-note, .sl-sp-reason")) return dynamic.note;
  if (element.matches(".sl-notice-title, [data-sonner-toast] *")) return dynamic.version;
  if (element.matches(".QueueAnnounce")) return dynamic.announce;
  if (element.matches(".QueueLabelText")) return dynamic.queueGroup;
  if (element.matches(".QueueMore")) return dynamic.queueMore;
  if (attr === "aria-label" && element.matches(".QueuePlay, .QueueRemove, .QueueLike")) return dynamic.queue;
  return [];
}

function excluded(element) {
  return element.closest(exclusion) ||
    (element.closest(".VirtualLyricsContainer") && !element.closest(".SongCredits, .Credits, .LyricsProvider, .SongInfo"));
}

export function setupUpstreamI18n(i18n) {
  let enabled = localStorage.getItem(UPSTREAM_I18N_KEY) !== "0";
  const ledger = new Map();
  const missing = new Set();
  let loadedVersion;
  let mounted = new Map();
  let panel, panelInput, searchResult, languageControl, style;
  let needsMount = true, scheduled = false, disposed = false;
  let flushes = 0;
  const dirty = new Set();
  const t = i18n.t;
  const scope = document.body;
  const observer = new MutationObserver(onMutations);
  const history = window.Spicetify?.Platform?.History;
  const stopHistory = history?.listen(() => schedule(true));
  const stopLocale = i18n.subscribe(() => {
    for (const [root, deep] of mounted) if (deep) dirty.add(root);
    schedule(false);
  });

  function noteMissing(element, key) {
    if (missing.size >= 200 || key.length > 180 || !/[A-Za-z]/.test(key) || !element.matches(recorded)) return;
    missing.add(key);
  }

  function currentValue(node, attr) {
    return attr ? node.getAttribute(attr) : node.data;
  }

  function sourceValue(node, attr = "") {
    const current = currentValue(node, attr);
    const entry = ledger.get(node)?.get(attr);
    return entry?.localized === current ? entry.original : current;
  }

  function write(node, attr, original, localized) {
    const entries = ledger.get(node) ?? new Map();
    if (localized !== original) {
      entries.set(attr, { localized, original });
      ledger.set(node, entries);
    } else {
      entries.delete(attr);
      if (!entries.size) ledger.delete(node);
    }
    if (localized === currentValue(node, attr)) return;
    if (attr) node.setAttribute(attr, localized);
    else node.data = localized;
  }

  function localize(node, element, attr = "") {
    if (excluded(element)) return;
    if (!element.closest(modal + ", .sl-notice-host, .sltoaster, .SpicyLyrics_Tooltip, #SpicyLyricsSettingsMenuItem, .update-card-wrapper")
      && !element.closest(exposedText) && !(attr && element.matches(".QueuePlay, .QueueRemove, .QueueLike, .QueuePanel"))) return;
    // The dropzone text is built as a fixed prefix, whitespace, then the track title.
    if (element.matches(".sl-ldb-dropzone-sub") && (attr || node !== element.firstChild)) return;
    const original = sourceValue(node, attr);
    if (!original || !/[A-Za-z]/.test(original)) return;
    const locale = i18n.locale();
    const item = upstreamTranslation(locale, original, templatesFor(element, attr));
    // These are intentional proper names or machine status, not missing UI copy.
    const key = cleanSource(original);
    if (!item && !attr && !/^(?:Spicy Lyrics|Spicy Lyrics Plus|Bloom|Spotify|Discord|Ko-fi|NowBar|v?\d+(?:[.:%]\d+)*|[a-z]+\.[a-z.]+)$/u.test(key)) noteMissing(element, key);
    const localized = item && locale !== "en"
      ? original.match(/^\s*/u)[0] + item.text + original.match(/\s*$/u)[0] : original;
    write(node, attr, original, localized);
  }

  function highlightedLabel(element) {
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const values = nodes.map((node) => sourceValue(node));
    const item = upstreamTranslation(i18n.locale(), values.join(""));
    const translated = item && i18n.locale() !== "en";
    nodes.forEach((node, index) => write(node, "", values[index],
      translated ? (index ? "" : item.text) : values[index]));
  }

  function applyBranch(branch) {
    const processed = new Set();
    const text = (node) => {
      const parent = node.parentElement;
      if (!parent) return;
      const group = parent.closest(markup);
      if (!group?.querySelector(".sl-sp-mark")) return localize(node, parent);
      if (!processed.has(group)) {
        processed.add(group);
        highlightedLabel(group);
      }
    };
    if (branch.nodeType === Node.TEXT_NODE) {
      text(branch);
      return;
    }
    if (!(branch instanceof Element) || excluded(branch)) return;
    for (const attr of attributes) if (branch.hasAttribute(attr)) localize(branch, branch, attr);
    // Excluded containers are pruned as a subtree instead of scanning lyric lines.
    const walker = document.createTreeWalker(branch, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        return node instanceof Element && excluded(node) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      },
    });
    while (walker.nextNode()) {
      const node = walker.currentNode;
      if (node.nodeType === Node.TEXT_NODE) text(node);
      else for (const attr of attributes) if (node.hasAttribute(attr)) localize(node, node, attr);
    }
  }

  function restore() {
    for (const [node, entries] of ledger) {
      if (!node.isConnected) continue;
      for (const [attr, { localized, original }] of entries) {
        if (attr && node.getAttribute(attr) === localized) node.setAttribute(attr, original);
        else if (!attr && node.data === localized) node.data = original;
      }
    }
    ledger.clear();
  }

  function observedVersion() {
    const advertised = window._spicy_lyrics_metadata?.LoadedVersion;
    if (typeof advertised === "string" && versionStatus(advertised).version) return advertised;
    // The loader clears its metadata after initialization. About renders the
    // loaded version atom separately from the remote latest-version fetch.
    const about = panel?.querySelector(".sl-sp-about-version");
    return about?.textContent.match(/\d+\.\d+\.\d+(?:[-+][\w.-]+)?/u)?.[0];
  }

  function createLanguageControl(current) {
    const row = document.createElement("div");
    row.className = "sl-plus-upstream-language";
    const label = document.createElement("label");
    const select = document.createElement("select");
    select.id = "sl-plus-upstream-language";
    label.htmlFor = select.id;
    select.addEventListener("change", () => {
      if (!i18n.setPreference(select.value)) select.value = i18n.preference();
    });
    row.append(label, select);
    current.querySelector(".sl-sp-sidebar .sl-sp-brand")?.after(row);
    return { row, label, select };
  }

  function updateLanguageControl() {
    if (!panel || !languageControl) return;
    const { label, select } = languageControl;
    const caption = t("language");
    if (label.textContent !== caption) label.textContent = caption;
    const options = [["follow", t("follow")], ...Object.entries(languages)];
    if (select.options[0]?.textContent !== options[0][1]) {
      select.replaceChildren(...options.map(([value, name]) => new Option(name, value)));
    }
    select.value = i18n.preference();
  }

  function clearSearch() {
    searchResult?.remove();
    searchResult = undefined;
  }

  function updateSearch() {
    if (!panel || !panelInput || i18n.locale() === "en" || versionStatus(loadedVersion).compatibility === "unverified"
      || !panel.querySelector(".sl-sp-pane-body .sl-sp-empty-hint")) {
      clearSearch();
      return;
    }
    const query = panelInput.value;
    const locale = i18n.locale();
    if (searchResult?.dataset.query === query && searchResult.dataset.locale === locale) return;
    clearSearch();
    const matches = searchUpstreamSettings(locale, query).slice(0, 24);
    if (!matches.length) return;
    const results = document.createElement("div");
    results.className = "sl-plus-upstream-search";
    results.dataset.query = query;
    results.dataset.locale = locale;
    const title = document.createElement("h3");
    title.className = "sl-sp-group-title";
    title.textContent = t("localizedSettingResults");
    results.append(title);
    const list = document.createElement("div");
    list.className = "sl-sp-card";
    results.append(list);
    for (const match of matches) {
      const row = document.createElement("div");
      row.className = "sl-sp-row";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "sl-sp-group-title sl-sp-group-link";
      button.textContent = match.title;
      button.addEventListener("click", () => {
        const input = panelInput;
        if (!input?.isConnected) return;
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
        if (!setter) return;
        setter.call(input, match.label);
        input.dispatchEvent(new InputEvent("input", { bubbles: true }));
        input.focus({ preventScroll: true });
      });
      row.append(button);
      list.append(row);
    }
    panel.querySelector(".sl-sp-pane-scroll")?.append(results);
    searchResult = results;
  }

  function markWatches() {
    const found = new Map([[scope, false]]);
    const add = (node, deep = false) => { if (node) found.set(node, deep || found.get(node) || false); };
    for (const root of document.querySelectorAll(portals)) add(root, true);
    const page = document.getElementById("SpicyLyricsPage");
    for (let node = page; node && node !== scope; node = node.parentElement) add(node);
    for (const root of document.querySelectorAll("#main, .main-view-container, div[data-overlayscrollbars-viewport], #context-menu, #context-menu ul[role=menu]")) add(root);
    if (page) {
      for (const root of page.querySelectorAll(pageSurfaces)) add(root, true);
      for (const root of page.querySelectorAll(".ContentBox, .LyricsContainer, .LyricsContent, .NowBar, .MediaContent, .Header")) add(root);
    }
    if (found.size === mounted.size && [...found].every(([root, deep]) => mounted.get(root) === deep)) return;
    observer.disconnect();
    for (const [root, deep] of found) {
      if (deep && mounted.get(root) !== true) dirty.add(root);
      observer.observe(root, deep
        ? { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: attributes }
        : { childList: true });
    }
    mounted = found;
  }

  function inScope(node) {
    return node instanceof Element && node.closest(surfaces);
  }

  function onMutations(records) {
    for (const record of records) {
      const node = record.target;
      const parent = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
      if (!parent || excluded(parent)) continue;
      if (record.type === "childList") {
        if (!inScope(parent)) {
          const mightMount = (value) => value instanceof Element && (value.matches(mountable) || value.querySelector(mountable));
          if (Array.from(record.addedNodes).some(mightMount) || Array.from(record.removedNodes).some(mightMount)) needsMount = true;
          continue;
        }
        for (const added of record.addedNodes) dirty.add(added);
        if ((panel && !panel.isConnected) || (!panel?.contains(parent) && parent.closest?.(modal))) needsMount = true;
      } else {
        const attr = record.attributeName ?? "";
        const current = attr ? parent.getAttribute(attr) : node.data;
        if ((current && /[A-Za-z]/.test(current) && ledger.get(node)?.get(attr)?.localized !== current)
          || parent.matches(".sl-sp-about-version")) dirty.add(node);
      }
    }
    if (dirty.size || needsMount) schedule(false);
  }

  function flush() {
    scheduled = false;
    if (!enabled || disposed) return;
    flushes++;
    if (needsMount) {
      markWatches();
      const nextPanel = document.querySelector(settings);
      if (nextPanel !== panel) {
        clearSearch();
        languageControl?.row.remove();
        panel = nextPanel;
        panelInput = panel?.querySelector(".sl-sp-search");
        if (panel) {
          panel.classList.add("sl-plus-upstream-active");
          languageControl = createLanguageControl(panel);
          dirty.add(panel);
        } else languageControl = undefined;
      }
      needsMount = false;
    }
    loadedVersion = observedVersion() ?? loadedVersion;
    if (panel) updateLanguageControl();
    const roots = [...dirty];
    dirty.clear();
    for (const root of roots) if (root.isConnected) applyBranch(root);
    for (const node of ledger.keys()) if (!node.isConnected) ledger.delete(node);
    if (panel) updateSearch();
  }

  function schedule(mount) {
    needsMount ||= mount;
    if (!enabled || scheduled || disposed) return;
    scheduled = true;
    queueMicrotask(flush);
  }

  function start() {
    style ??= document.createElement("style");
    style.textContent = css;
    document.head.append(style);
    schedule(true);
  }

  function stop() {
    observer.disconnect();
    restore();
    clearSearch();
    languageControl?.row.remove();
    panel?.classList.remove("sl-plus-upstream-active");
    style?.remove();
    languageControl = panel = panelInput = undefined;
    mounted.clear();
    dirty.clear();
  }

  if (enabled) start();
  return {
    enabled: () => enabled,
    setEnabled(value) {
      const next = Boolean(value);
      if (next === enabled) return;
      enabled = next;
      localStorage.setItem(UPSTREAM_I18N_KEY, enabled ? "1" : "0");
      if (enabled) start(); else stop();
    },
    status: () => ({ enabled, ...versionStatus(loadedVersion), auditedVersion, localizedNodes: ledger.size, flushes, missing: [...missing] }),
    dispose() {
      disposed = true;
      enabled = false;
      stop();
      stopHistory?.();
      stopLocale();
      localStorage.removeItem(UPSTREAM_I18N_KEY);
    },
  };
}
