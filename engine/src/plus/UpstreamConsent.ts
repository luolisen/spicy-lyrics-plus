import plusLogo from "../../../assets/brand/plus.svg";
import { getCurrentCoverPalette } from "../components/DynamicBG/dynamicBackground.ts";
import Global from "../components/Global/Global.ts";
import { PopupModal } from "../components/Modal.ts";
import { i18n, t } from "./i18n.ts";
import { lookupEnabled, nativeUpstreamConsent, setNativeUpstreamEnabled } from "./lyrics.mjs";
import "./upstream-consent.css";

const featureKeys = ["upstreamFeatureSources", "upstreamFeatureTiming", "upstreamFeatureImmersive"];
let offered = false;

export function offerUpstreamConsent() {
  if (offered || PopupModal.isConnected || !lookupEnabled() || nativeUpstreamConsent() !== null) return;
  offered = true;

  const restoreFocus = document.activeElement;
  const lifetime = new AbortController();
  let closing = false;
  let paletteGeneration = 0;
  function close() {
    if (closing) return;
    closing = true;
    PopupModal.hide();
  }

  const content = document.createElement("div");
  content.className = "slp-consent-content";
  const features = document.createElement("ul");
  features.className = "slp-consent-features";
  const featureRows = featureKeys.map(() => document.createElement("li"));
  features.append(...featureRows);
  const description = document.createElement("p");
  description.className = "slp-consent-disclosure";
  description.id = "slp-upstream-description";
  const controls = document.createElement("div");
  controls.className = "slp-consent-actions";
  const enable = document.createElement("button");
  const skip = document.createElement("button");
  enable.className = "slp-consent-primary";
  for (const [button, allowed] of [[enable, true], [skip, false]] as const) {
    button.type = "button";
    button.addEventListener("click", () => {
      if (closing) return;
      if (!setNativeUpstreamEnabled(allowed)) return Spicetify.showNotification(t("storageError"), true);
      close();
    }, { signal: lifetime.signal });
  }
  controls.append(enable, skip);
  content.append(features, description, controls);

  PopupModal.display({
    title: t("upstreamWelcome"),
    modalId: "upstreamConsent",
    content,
    closeHandler: close,
    onClose() {
      lifetime.abort();
      removeLocaleListener();
      Global.Event.unListen(songListener);
      if (!PopupModal.isConnected && restoreFocus instanceof HTMLElement && restoreFocus.isConnected) {
        restoreFocus.focus({ preventScroll: true });
      }
    },
  });

  const dialog = PopupModal.querySelector<HTMLElement>(".slmodal-upstreamConsent")!;
  const title = dialog.querySelector<HTMLHeadingElement>(".sl-modal-title")!;
  const dismiss = dialog.querySelector<HTMLButtonElement>(".sl-modal-close-btn")!;
  const logo = document.createElement("img");
  logo.className = "slp-consent-logo";
  logo.src = plusLogo;
  logo.alt = "";
  const tagline = document.createElement("p");
  tagline.className = "slp-consent-tagline";
  title.before(logo);
  title.after(tagline);
  title.id = "slp-upstream-title";
  title.tabIndex = -1;
  dialog.removeAttribute("aria-label");
  dialog.setAttribute("aria-labelledby", title.id);
  dialog.setAttribute("aria-describedby", description.id);

  function updateCopy() {
    dialog.lang = i18n.locale();
    title.textContent = t("upstreamWelcome");
    tagline.textContent = t("upstreamTagline");
    featureRows.forEach((row, index) => { row.textContent = t(featureKeys[index]); });
    description.textContent = t("upstreamConsentDisclosure");
    dismiss.setAttribute("aria-label", t("upstreamLater"));
    enable.textContent = t("upstreamAllow");
    skip.textContent = t("upstreamSkip");
  }
  updateCopy();
  const removeLocaleListener = i18n.subscribe(updateCopy);

  async function updatePalette() {
    const version = ++paletteGeneration;
    const palette = await getCurrentCoverPalette().catch(() => null);
    if (closing || lifetime.signal.aborted || version !== paletteGeneration) return;
    if (palette) {
      dialog.style.setProperty("--slp-consent-cover-accent", `rgba(${palette.min})`);
      dialog.style.setProperty("--slp-consent-cover-deep", `rgba(${palette.deep})`);
    } else {
      dialog.style.removeProperty("--slp-consent-cover-accent");
      dialog.style.removeProperty("--slp-consent-cover-deep");
    }
  }
  const songListener = Global.Event.listen("playback:songchange", () => void updatePalette());
  void updatePalette();

  const actions = [dismiss, enable, skip];
  document.addEventListener("keydown", (event) => {
    if (closing) return;
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopImmediatePropagation();
      close();
    } else if (event.key === "Tab") {
      const position = actions.findIndex((action) => action === document.activeElement);
      const step = event.shiftKey ? -1 : 1;
      const next = position === -1 ? (event.shiftKey ? actions.length - 1 : 0)
        : (position + step + actions.length) % actions.length;
      event.preventDefault();
      actions[next].focus();
    }
  }, { capture: true, signal: lifetime.signal });
  title.focus({ preventScroll: true });
  requestAnimationFrame(() => {
    if (!closing && dialog.isConnected && !dialog.contains(document.activeElement)) title.focus({ preventScroll: true });
  });
}
