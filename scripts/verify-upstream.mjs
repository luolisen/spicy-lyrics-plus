import assert from "node:assert/strict";
import { upstreamLocales } from "../src/upstream-catalog.mjs";

const port = Number(process.argv[2]);
assert(Number.isInteger(port) && port > 0 && port < 65536, "Pass the local Spotify DevTools port.");
const targets = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json();
const target = targets.find(({ type, url }) => type === "page" && new URL(url).origin === "https://xpui.app.spotify.com");
assert(target?.webSocketDebuggerUrl, "Spotify desktop renderer is unavailable.");
const endpoint = new URL(target.webSocketDebuggerUrl);
assert(endpoint.protocol === "ws:" && endpoint.hostname === "127.0.0.1" && endpoint.port === String(port));
const socket = new WebSocket(endpoint);

async function verify(locales) {
  const api = window.SpicyLyricsPlus;
  const native = window.SpicyLyricsPlusUI;
  const q = (selector) => document.querySelector(selector);
  const require = (condition, message) => { if (!condition) throw Error(message); };
  const wait = (ms = 45) => new Promise((resolve) => setTimeout(resolve, ms));
  const normalize = (text) => text?.replace(/\s+/gu, " ").trim();
  const check = (text, source, locale) => require(normalize(text) === normalize(locales[locale][source]),
    locale + " expected " + locales[locale][source] + " but saw " + text);
  require(api && native?.status() && document.visibilityState === "visible", "Open the Spotify main window first.");
  require(!q("sl-generic-modal.SpicyLyricsModal"), "Close the existing Spicy Lyrics modal before running the test.");
  const original = { language: api.language().preference, enabled: native.status().enabled };
  const tabs = { lyrics: "Lyrics", background: "Background", playback: "Playback", interface: "Interface",
    appearance: "Appearance", experiments: "Experiments", advanced: "Advanced", reviewer: "TTML Reviewer",
    bug: "Got a Bug?", about: "About" };
  const output = { locales: [], widths: [], search: {}, layout: [], reviewedLabels: 0 };
  const englishRows = {};
  const text = (selector) => q(selector)?.textContent.trim();
  const type = (input, value) => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(input, value);
    input.dispatchEvent(new InputEvent("input", { bubbles: true }));
  };
  const width = (node) => node.getBoundingClientRect().width;
  function checkLayout(panel, locale, tab) {
    const pane = q(".sl-sp-pane-scroll");
    if (pane.scrollWidth > pane.clientWidth + 2) output.layout.push([locale, tab, "pane", pane.clientWidth, pane.scrollWidth]);
    for (const node of panel.querySelectorAll(".sl-sp-tab-label, .sl-sp-pane-title, .sl-sp-select-value, .sl-sp-label, .sl-sp-description, .sl-sp-reason")) {
      if (node.getClientRects().length && node.clientWidth > 0 && node.scrollWidth > node.clientWidth + 3) {
        output.layout.push([locale, tab, node.className, node.textContent, node.clientWidth, node.scrollWidth]);
      }
    }
  }

  try {
    native.setEnabled(true);
    SpicyLyrics.panels.settings.open();
    await wait();
    const panel = q(".sl-sp");
    require(panel, "Settings did not mount.");
    output.widths.push(Math.round(width(panel)));
    panel.style.inlineSize = "760px";
    output.widths.push(Math.round(width(panel)));
    for (const locale of Object.keys(locales)) {
      const select = q("#sl-plus-upstream-language");
      require(select, "Language select unavailable.");
      select.value = locale;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      await wait();
      require(api.language().preference === locale, "Language preference did not change.");
      check(text(".sl-sp-title"), "Settings", locale);
      for (const [id, name] of Object.entries(tabs)) {
        q("#sl-sp-tab-" + id).click();
        await wait();
        check(text(".sl-sp-pane-title"), name, locale);
        checkLayout(panel, locale, id);
        const rows = [...panel.querySelectorAll(".sl-sp-pane-body :is(.sl-sp-label,.sl-sp-description)")]
          .map((node) => node.textContent.replace(/\s+/gu, " ").trim());
        if (locale === "en") englishRows[id] = rows;
        else for (const [index, source] of englishRows[id].entries()) {
          if (!Object.hasOwn(locales[locale], source)) continue;
          check(rows[index], source, locale);
          output.reviewedLabels++;
        }
      }
      output.locales.push(locale);
    }
    panel.style.inlineSize = "";
    api.setLanguage("zh-CN");
    await wait();
    const input = q(".sl-sp-search");
    type(input, locales["zh-CN"]["Lyrics Size"]);
    await wait();
    const result = q(".sl-plus-upstream-search button");
    require(result, "Localized search did not show a result.");
    result.click();
    await wait();
    check(text(".sl-sp-label"), "Lyrics Size", "zh-CN");
    output.search.local = input.value === "Lyrics Size";
    type(input, "playback offset");
    await wait();
    check(text(".sl-sp-label"), "Playback Offset", "zh-CN");
    output.search.english = !!q(".sl-sp-slider-input");
    require(output.search.local && output.search.english, "Could not reach the native setting controls.");

    const fixture = document.createElement("div");
    fixture.innerHTML = '<div class="VirtualLyricsContainer"><span class="line" begin="0:01.000">Settings</span></div>' +
      '<span class="sl-ldb-row__title" title="Settings">Settings</span><span class="sl-sp-label">Uncatalogued settings fixture</span>';
    panel.append(fixture);
    await wait();
    require(fixture.querySelector(".line").textContent === "Settings" && fixture.querySelector(".line").getAttribute("begin") === "0:01.000"
      && fixture.querySelector(".sl-ldb-row__title").textContent === "Settings"
      && fixture.querySelector(".sl-ldb-row__title").title === "Settings", "Lyrics or song metadata were touched.");
    require(fixture.querySelector(".sl-sp-label").textContent === "Uncatalogued settings fixture" &&
      native.status().missing.includes("Uncatalogued settings fixture"), "Unknown labels were not preserved and logged.");
    fixture.remove();
    output.protected = true;

    q("#sl-sp-tab-about").click();
    await wait();
    const version = q(".sl-sp-about-version");
    const token = [...version.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && /^\d+\.\d+\.\d+$/.test(node.data));
    require(token && native.status().compatibility === "verified", "The installed upstream version did not match the audited version.");
    const actual = token.data;
    try {
      token.data = "99.8.7";
      await wait();
      require(native.status().compatibility === "unverified", "A future version was not detected.");
      output.unknownVersion = true;
    } finally {
      token.data = actual;
      await wait();
    }
    native.setEnabled(false);
    check(text(".sl-sp-title"), "Settings", "en");
    require(!q("#sl-plus-upstream-language"), "The native UI toggle did not remove its controls.");
    native.setEnabled(true);
    await wait();
    check(text(".sl-sp-title"), "Settings", "zh-CN");

    q(".sl-sp-close").click();
    await wait(400);
    SpicyLyrics.panels.lyricsDB.open();
    await wait();
    check(text(".sl-modal-title"), "Local Lyrics DB", "zh-CN");
    q(".sl-ldb-toolbar .sl-ldb-icon-btn--primary").click();
    await wait();
    check(text(".sl-modal-title"), "Upload TTML", "zh-CN");
    check(text(".sl-ldb-dropzone-title"), "Drop a .ttml file or click to browse", "zh-CN");
    output.manager = true;
    output.version = native.status().version;
    output.untranslated = native.status().missing.filter((key) => key !== "Uncatalogued settings fixture");
    return output;
  } finally {
    q(".sl-ldb-upload-back")?.click();
    q(".sl-sp-close, .sl-modal-close-btn")?.click();
    api.setLanguage(original.language);
    native.setEnabled(original.enabled);
  }
}

try {
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  const result = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error("Live upstream verification timed out.")), 60_000);
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (message.id !== 1) return;
      clearTimeout(timeout);
      const { result: response, error } = message;
      if (error || response.exceptionDetails) reject(Error(error?.message ?? response.exceptionDetails.exception?.description ?? response.exceptionDetails.text));
      else resolve(response.result.value);
    };
  });
  socket.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: {
    expression: `(${verify})(${JSON.stringify(upstreamLocales)})`,
    awaitPromise: true, returnByValue: true,
  } }));
  const output = await result;
  console.log(JSON.stringify(output, null, 2));
  assert.equal(output.layout.length, 0, "Some native UI labels overflowed.");
} finally {
  socket.close();
}
