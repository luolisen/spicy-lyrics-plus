import assert from "node:assert/strict";
import { resources } from "../src/i18n.mjs";

const port = Number(process.argv[2]);
assert(Number.isInteger(port) && port > 0 && port < 65536, "Pass the local Spotify DevTools port.");
const targets = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json();
const page = targets.find(({ type, url }) => type === "page" && new URL(url).origin === "https://xpui.app.spotify.com");
assert(page?.webSocketDebuggerUrl, "Spotify desktop renderer is unavailable.");
const endpoint = new URL(page.webSocketDebuggerUrl);
assert(endpoint.protocol === "ws:" && endpoint.hostname === "127.0.0.1" && endpoint.port === String(port));
const socket = new WebSocket(endpoint);

async function inspectClient(locales) {
  const api = window.SpicyLyricsPlus;
  const spotify = window.Spicetify;
  const q = (selector) => document.querySelector(selector);
  const require = (condition, message) => { if (!condition) throw Error(message); };
  const wait = async (predicate) => {
    for (let attempt = 0; attempt < 60; attempt++) {
      if (predicate()) return;
      await new Promise((resolve) => setTimeout(resolve, 75));
    }
    throw Error("Spotify UI did not settle.");
  };
  require(api && spotify?.Player?.data?.item, "The extension and a Spotify track must be loaded.");
  require(document.visibilityState === "visible", "Bring Spotify's main window to the foreground first.");
  const languageKey = "spicy-lyrics-plus:language:v1";
  const preference = api.language().preference;
  const storedPreference = localStorage.getItem(languageKey);
  const history = spotify.Platform.History;
  const path = history.location.pathname;
  const player = spotify.Player;
  const brand = "Spicy Lyrics Plus";
  const result = [];

  function panelFits(panel) {
    const bounds = panel.getBoundingClientRect();
    const controls = [...panel.querySelectorAll("button,select,input,summary")].filter((node) => node.getClientRects().length);
    return panel.scrollWidth <= panel.clientWidth + 1 && controls.every((node) => {
      const rect = node.getBoundingClientRect();
      return rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1 && node.scrollWidth <= node.clientWidth + 2;
    });
  }

  try {
    if (path !== "/SpicyLyrics") history.push("/SpicyLyrics");
    await wait(() => q("#SpicyLyricsCN_DockHeart"));
    const uri = player.data.item.uri;
    const playing = player.isPlaying();
    const avatar = q('[data-testid="user-widget-link"]');
    require(avatar, "Spotify avatar menu is unavailable.");
    const menuItems = () => [...document.querySelectorAll('[role="menuitem"],[role="menuitemcheckbox"]')]
      .filter((node) => node.textContent.includes(brand));
    for (const [locale, strings] of Object.entries(locales)) {
      api.openDiagnostics();
      const panel = q("#spicy-cn-lyrics-diagnostics");
      require(panel, "Diagnostics did not open.");
      const input = panel.querySelector('[data-control="language"]');
      input.value = locale;
      input.dispatchEvent(new Event("change", { bubbles: true }));
      require(panel.lang === locale && panel.querySelector("h2").textContent === strings.diagnostics,
        "Diagnostics locale did not update: " + locale);
      require(api.language().preference === locale && localStorage.getItem(languageKey) === locale,
        "Language was not saved: " + locale);
      require(panelFits(panel), "Diagnostics overflows at its normal width: " + locale);
      panel.style.inlineSize = "300px";
      require(panelFits(panel), "Diagnostics overflows at 300px: " + locale);
      const hearts = document.querySelectorAll("#SpicyLyricsCN_DockHeart");
      const heart = hearts[0], gear = q("#SpicyLyricsPage #SettingsToggle");
      require(hearts.length === 1 && heart.nextElementSibling === gear
        && Math.abs(heart.getBoundingClientRect().width - gear.getBoundingClientRect().width) < 1,
        "Dock layout differs: " + locale);
      const tooltip = strings[heart.getAttribute("aria-pressed") === "true" ? "removeLike" : "addLike"];
      require(heart.title === tooltip && heart.getAttribute("aria-label") === tooltip,
        "Dock tooltip did not update: " + locale);
      spotify.PopupModal.hide();

      avatar.click();
      await wait(() => menuItems().length === 4);
      const items = menuItems();
      require(["menuLyrics", "menuDock", "menuDiagnostics", "menuUpstreamI18n"].every((key) =>
        items.some((item) => item.textContent.trim() === brand + " · " + strings[key])),
        "Menu labels did not update: " + locale);
      require(items.every((item) => ![...item.querySelectorAll("span")].some((span) =>
        span.scrollWidth > span.clientWidth + 1 && getComputedStyle(span).textOverflow === "ellipsis")),
        "Avatar menu label is ellipsized: " + locale);
      avatar.click();
      await wait(() => !menuItems().length);
      result.push(locale);
    }
    require(player.data.item.uri === uri && player.isPlaying() === playing, "Playback changed during locale verification.");
    return result;
  } finally {
    if (q("#spicy-cn-lyrics-diagnostics")) spotify.PopupModal.hide();
    if (q('[data-testid="user-widget-link"]')?.getAttribute("aria-expanded") === "true") {
      q('[data-testid="user-widget-link"]').click();
    }
    api.setLanguage(preference);
    if (storedPreference === null) localStorage.removeItem(languageKey);
    if (history.location.pathname !== path) history.replace(path);
  }
}

try {
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  const result = new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error("Client verification timed out.")), 60_000);
    socket.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (message.id !== 1) return;
      clearTimeout(timeout);
      const response = message.result;
      if (message.error) reject(Error(message.error.message));
      else if (response.exceptionDetails) reject(Error(response.exceptionDetails.exception?.description ?? response.exceptionDetails.text));
      else resolve(response.result.value);
    };
  });
  socket.send(JSON.stringify({ id: 1, method: "Runtime.evaluate", params: {
    expression: `(${inspectClient})(${JSON.stringify(resources)})`,
    awaitPromise: true, returnByValue: true,
  } }));
  console.log("Spotify diagnostics, avatar menu and Dock passed for " + (await result).join(", "));
} finally {
  socket.close();
}
