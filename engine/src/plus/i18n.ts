import { useSyncExternalStore } from "react";
import { createI18n, languages, LANGUAGE_KEY } from "../../../src/i18n.mjs";
import { upstreamTranslation } from "../../../src/upstream-catalog.mjs";

const preferenceKey = "spicy-lyrics-plus:standalone:language";
const storage = {
  getItem: () => localStorage.getItem(preferenceKey) ?? localStorage.getItem(LANGUAGE_KEY),
  setItem: (_key: string, value: string) => localStorage.setItem(preferenceKey, value),
};
export const i18n = createI18n({
  storage,
  getClientLocale: () => Spicetify.Locale?.getLocale?.() || document.documentElement.lang || navigator.language,
});
export { languages };
export const t = i18n.t;
export function tr(text: string): string;
export function tr(text: string | undefined): string | undefined;
export function tr(text: string | undefined) {
  return text ? upstreamTranslation(i18n.locale(), text)?.text ?? text : text;
}

export function template(key: string, values: Record<string, string>) {
  const source = key.replace(/\{([A-Za-z]+)\}/g, (part, name) => values[name] ?? part);
  return upstreamTranslation(i18n.locale(), source, [key])?.text ?? source;
}

export function useLocale() {
  return useSyncExternalStore(i18n.subscribe, i18n.locale);
}
