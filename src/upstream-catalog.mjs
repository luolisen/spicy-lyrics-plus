import en from "./upstream-locales/en.json" with { type: "json" };
import zhCN from "./upstream-locales/zh-CN.json" with { type: "json" };
import zhTW from "./upstream-locales/zh-TW.json" with { type: "json" };
import ja from "./upstream-locales/ja.json" with { type: "json" };
import ko from "./upstream-locales/ko.json" with { type: "json" };
import ru from "./upstream-locales/ru.json" with { type: "json" };
import es from "./upstream-locales/es.json" with { type: "json" };
import de from "./upstream-locales/de.json" with { type: "json" };
import fr from "./upstream-locales/fr.json" with { type: "json" };
import ptBR from "./upstream-locales/pt-BR.json" with { type: "json" };
import audit from "./upstream-locales/audit.json" with { type: "json" };

export const upstreamLocales = Object.freeze({ en, "zh-CN": zhCN, "zh-TW": zhTW, ja, ko, ru, es, de, fr, "pt-BR": ptBR });
export const auditedVersion = audit.version;
const placeholder = /\{([A-Za-z]+)\}/g;
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const patterns = new Map(Object.keys(en).filter((key) => key.includes("{")).map((key) => {
  const names = [...key.matchAll(placeholder)].map((match) => match[1]);
  const expression = key.split(placeholder).map((part, index) => index % 2 ? "(.+?)" : escapeRegExp(part)).join("");
  return [key, { names, pattern: new RegExp("^" + expression + "$", "u") }];
}));

export const cleanSource = (value) => value.replace(/\s+/gu, " ").trim();

export function upstreamTranslation(locale, source, templates = []) {
  const key = cleanSource(source);
  const dictionary = upstreamLocales[locale] ?? en;
  if (Object.hasOwn(en, key)) return { key, text: dictionary[key] || en[key] };
  for (const template of templates) {
    const { names, pattern } = patterns.get(template);
    const match = pattern.exec(source.trim());
    if (!match) continue;
    const values = Object.fromEntries(names.map((name, index) => [name, match[index + 1]]));
    return { key: template, text: (dictionary[template] || en[template]).replace(placeholder, (_, name) => values[name]) };
  }
  return null;
}

export function versionStatus(observed) {
  const version = typeof observed === "string" && /^\d+\.\d+\.\d+(?:[-+][\w.-]+)?$/u.test(observed) ? observed : null;
  return { version, compatibility: version === auditedVersion ? "verified" : version ? "unverified" : "unknown" };
}

const searchKey = (value) => value.normalize("NFKC").toLowerCase().normalize("NFD")
  .replace(/(\p{Script=Latin})\p{M}+/gu, "$1").normalize("NFC");
const searchByLocale = new Map();

export function searchUpstreamSettings(locale, query) {
  const terms = searchKey(query).trim().split(/\s+/u).filter(Boolean);
  if (!terms.length || query.length > 200) return [];
  if (!searchByLocale.has(locale)) {
    const strings = upstreamLocales[locale] ?? en;
    searchByLocale.set(locale, audit.index.map((row) => {
      const title = strings[row.label] ?? row.label;
      const info = strings[row.description] ?? row.description;
      return { ...row, title, titleKey: searchKey(title),
        all: searchKey([row.label, title, row.description, info, row.keywords].join(" ")) };
    }));
  }
  return searchByLocale.get(locale).filter((row) => terms.every((term) => row.all.includes(term)))
    .sort((a, b) => Number(terms.every((term) => b.titleKey.includes(term))) - Number(terms.every((term) => a.titleKey.includes(term))));
}
