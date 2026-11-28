import en from "./locales/en.json" with { type: "json" };
import zhCN from "./locales/zh-CN.json" with { type: "json" };
import zhTW from "./locales/zh-TW.json" with { type: "json" };
import ja from "./locales/ja.json" with { type: "json" };
import ko from "./locales/ko.json" with { type: "json" };
import ru from "./locales/ru.json" with { type: "json" };
import es from "./locales/es.json" with { type: "json" };
import de from "./locales/de.json" with { type: "json" };
import fr from "./locales/fr.json" with { type: "json" };
import ptBR from "./locales/pt-BR.json" with { type: "json" };

export const resources = Object.freeze({ en, "zh-CN": zhCN, "zh-TW": zhTW, ja, ko, ru, es, de, fr, "pt-BR": ptBR });
export const languages = Object.freeze({
  en: "English", "zh-CN": "简体中文", "zh-TW": "繁體中文", ja: "日本語", ko: "한국어",
  ru: "Русский", es: "Español", de: "Deutsch", fr: "Français", "pt-BR": "Português (Brasil)",
});
export const LANGUAGE_KEY = "spicy-lyrics-plus:language:v1";

export function resolveLocale(raw) {
  try {
    const { language, script, region } = new Intl.Locale(String(raw).replaceAll("_", "-"));
    if (language === "zh") return script === "Hant" || (!script && ["TW", "HK", "MO"].includes(region)) ? "zh-TW" : "zh-CN";
    if (language === "pt") return "pt-BR";
    return Object.hasOwn(resources, language) ? language : "en";
  } catch { return "en"; }
}

export function translate(locale, key, params = {}, catalog = resources) {
  const lookup = (dictionary) => dictionary && Object.hasOwn(dictionary, key) ? dictionary[key] : undefined;
  const value = lookup(catalog[locale]) || lookup(catalog.en) || lookup(en) || en["state.unknown"];
  return value.replace(/\{([A-Za-z]+)\}/g, (original, name) => Object.hasOwn(params, name) ? String(params[name]) : original);
}

export function createI18n({ storage, getClientLocale }) {
  const supported = (value) => value === "follow" || Object.hasOwn(resources, value);
  let preference = "follow";
  try {
    const value = storage?.getItem(LANGUAGE_KEY);
    if (supported(value)) preference = value;
  } catch { /* Storage can be unavailable in embedded clients. */ }
  const chosen = () => preference === "follow" ? resolveLocale(getClientLocale?.()) : preference;
  let locale = chosen();
  const listeners = new Set();
  function refresh() {
    const next = chosen();
    if (next === locale) return;
    locale = next;
    for (const listener of listeners) listener(locale);
  }
  return {
    locale: () => locale,
    preference: () => preference,
    refresh,
    t: (key, params) => translate(locale, key, params),
    setPreference(value) {
      if (!supported(value)) return false;
      try { storage?.setItem(LANGUAGE_KEY, value); }
      catch { return false; }
      preference = value;
      refresh();
      return true;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
