import { pinyin } from "pinyin-pro";

const Han = /\p{Script=Han}/u;

export const ChineseCharReadings = (text: string, _provider?: unknown): string[] => {
  const chars = text.split("");
  for (const match of text.matchAll(/\p{Script=Han}+/gu)) {
    const readings = pinyin(match[0], { type: "array" });
    if (readings.length !== match[0].length) continue;
    for (let i = 0; i < readings.length; i++) chars[(match.index ?? 0) + i] = readings[i];
  }
  return chars;
};

/** Pinyin for a piece of text, one reading per Han character, spaced apart. */
export const JoinChineseReadings = (chars: string[], readings: string[]): string => {
  let out = "";
  chars.forEach((c, i) => {
    const reading = readings[i];
    const prev = chars[i - 1];
    // Han readings are spaced from each other and from the words beside them.
    if (
      i > 0 &&
      (Han.test(c) || Han.test(prev)) &&
      /[\p{L}\p{N}]/u.test(prev) &&
      /[\p{L}\p{N}]/u.test(c)
    ) {
      out += " ";
    }
    out += reading;
  });
  return out;
};

export const IsHan = (c: string | undefined) => c !== undefined && Han.test(c);
