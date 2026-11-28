// These patterns are evaluated inside a recognized title suffix only.
export const internationalEditions = [
  [/radio edit|edición para radio|version radio|ラジオエディット|радиоверсия/iu, "radio-edit"],
  [/extended (?:mix|version|edit)|version longue|versi[oó]n extendida|version estendida|langfassung/iu, "extended"],
  [/alternate take|alternative version|version alternative|otra toma|otra versi[oó]n/iu, "alternate"],
  [/demo(?: version)?|デモ(?:版)?|데모|демо(?:-версия)?|maqueta|d[eé]mo/iu, "demo"],
  [/リミックス|리믹스|ремикс(?:-версия)?|remezcla|remixad[oa]|remix[eé]|mixagem|miks/iu, "mix"],
  [/ライブ(?:版)?|ライヴ(?:版)?|라이브|현장|живое исполнение|концертная версия|(?<!\p{L})концерт(?!\p{L})|\ben vivo\b|\ben directo?\b|\ben concierto\b|\bao vivo\b|\ben concert\b|\bim konzert\b/iu, "live"],
  [/インスト(?:版)?|반주(?: 버전)?|инструментал(?:ьная версия)?|\bsans voix\b|\bversi[oó]n instrumental\b|\bversion instrumentale\b/iu, "instrumental"],
  [/カラオケ|노래방|караоке|\bkaraoke\b/iu, "karaoke"],
  [/\bclub edit\b|\bclub mix\b|クラブミックス|клубн(?:ый микс|ая версия)/iu, "club"],
  [/\b(?:clean|censored) (?:version|edit)\b|放送用編集版|цензурная версия/iu, "clean"],
  [/\bexplicit (?:version|edit)\b|\bversi[oó]n expl[ií]cita\b/iu, "explicit"],
  [/アコースティック(?:版)?|어쿠스틱|акустическ(?:ая версия|ий)|акустика|\bac[uú]stic[oa]\b|\bacoustique\b|\bakustisch\b|\bunplugged\b/iu, "acoustic"],
  [/スロー(?:版)?|느린 버전|замедленн(?:ая версия|ый)|\bralent[íi]z?ad[oa]\b|\bversion ralentie\b|\bvers[aã]o lenta\b|\bverlangsamt\b/iu, "slowed"],
  [/加速版|高速版|빠른 버전|ускоренн(?:ая версия|ый)|\bacelerad[oa]\b|\bversion acc[eé]l[eé]r[eé]e\b|\bbeschleunigt\b/iu, "sped"],
];
export const hasInternationalEdition = (text) => internationalEditions.some(([pattern]) => pattern.test(text));

const inlineEditions = [
  /^(.+?)\s+((?:live|instrumental|acoustic)(?: version)?)$/iu,
  /^(.+?)\s*((?:ライブ|ライヴ|インスト|アコースティック|スロー)版)$/u,
  ...internationalEditions.map(([pattern]) => new RegExp(`^(.+?)\\s+(${pattern.source})$`, "iu")),
];
export const trailingEdition = (text) => inlineEditions.map((pattern) => text.match(pattern)).find(Boolean);
