import { toHiragana, toRomaji } from "wanakana";

const russian = Object.fromEntries(Array.from("абвгдеёжзийклмнопрстуфхцчшщъыьэюя").map((letter, index) =>
  [letter, ["a","b","v","g","d","e","yo","zh","z","i","y","k","l","m","n","o","p","r","s","t","u","f","kh","ts","ch","sh","shch","","y","","e","yu","ya"][index]]));
const lead = ["g", "kk", "n", "d", "tt", "r", "m", "b", "pp", "s", "ss", "", "j", "jj", "ch", "k", "t", "p", "h"];
const vowel = ["a", "ae", "ya", "yae", "eo", "e", "yeo", "ye", "o", "wa", "wae", "oe", "yo", "u", "wo", "we", "wi", "yu", "eu", "ui", "i"];
const tail = ["", "k", "k", "k", "n", "n", "n", "t", "l", "k", "m", "l", "l", "l", "p", "l", "m", "p", "p", "t", "t", "ng", "t", "t", "k", "t", "p", "t"];

export function foldLatin(text) {
  return text.normalize("NFD").replace(/(\p{Script=Latin})\p{M}+/gu, "$1").normalize("NFC");
}

export function foldKana(text) {
  return text.replace(/[\p{Script=Katakana}ー]+/gu, (kana) => toHiragana(kana));
}

export function romanized(text) {
  const normalized = text.normalize("NFKC");
  const latin = toRomaji(normalized).replace(/[가-힣]/gu, (char) => {
    const index = char.codePointAt(0) - 0xac00;
    return lead[Math.floor(index / 588)] + vowel[Math.floor(index / 28) % 21] + tail[index % 28];
  }).replace(/[а-яё]/giu, (char) => russian[char.toLowerCase()]);
  // Kana conversion otherwise loses kanji readings, and the mechanical
  // Hangul/Cyrillic result is only a search or review hint.
  return latin !== normalized && !/[^\p{Script=Latin}\p{N}\p{P}\p{Z}\s]/u.test(latin) ? latin : "";
}
