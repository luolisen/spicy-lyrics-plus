import { PopupModal } from "../components/Modal.ts";
import { t } from "./i18n.ts";
import { lookupEnabled, nativeUpstreamConsent, setNativeUpstreamEnabled } from "./lyrics.mjs";

let offered = false;

export function offerUpstreamConsent() {
  if (offered || PopupModal.isConnected || !lookupEnabled() || nativeUpstreamConsent() !== null) return;
  offered = true;

  const content = document.createElement("div");
  content.className = "slp-tools";
  const description = document.createElement("p");
  description.textContent = t("upstreamDisclosure");
  const controls = document.createElement("div");
  controls.className = "slp-tools-actions";
  function choice(allowed: boolean) {
    const action = document.createElement("button");
    action.type = "button";
    action.textContent = t(allowed ? "upstreamAllow" : "upstreamSkip");
    action.addEventListener("click", () => {
      if (!setNativeUpstreamEnabled(allowed)) return Spicetify.showNotification(t("storageError"), true);
      PopupModal.hide();
    });
    return action;
  }
  controls.append(choice(true), choice(false));
  content.append(description, controls);
  PopupModal.display({ title: t("source.spicy-upstream"), modalId: "upstreamConsent", content });
  const dismiss = PopupModal.querySelector<HTMLButtonElement>(".sl-modal-close-btn");
  dismiss?.setAttribute("aria-label", t("upstreamLater"));
  dismiss?.focus();
}
