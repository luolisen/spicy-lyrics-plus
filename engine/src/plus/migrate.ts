import { openDB } from "idb";
import { migrateCompanion } from "./lyrics.mjs";

export function migratePreferences() {
  for (const name of ["settings", "uiState", "songOffsets"]) {
    const destination = `SLP:${name}`;
    if (Spicetify.LocalStorage.get(destination) != null) continue;
    const previous = Spicetify.LocalStorage.get(`SL:${name}`);
    try {
      const record = JSON.parse(previous ?? "null");
      if (record === null || Array.isArray(record) || typeof record !== "object") continue;
      if (name === "settings") delete record.developerMode;
      if (name === "uiState") {
        for (const key of ["fromVersion", "previousVersion", "lastFetchedUri"]) delete record[key];
      }
      Spicetify.LocalStorage.set(destination, JSON.stringify(record));
    } catch {
      // Invalid or unavailable settings leave the independent defaults intact.
    }
  }
  migrateCompanion();
}

export async function migrateLibrary(destination: Awaited<ReturnType<typeof openDB>>) {
  const marker = "spicy-lyrics-plus:standalone:library-migrated";
  if (localStorage.getItem(marker) === "1") return;
  if (!(await indexedDB.databases()).some(({ name }) => name === "spicylyrics")) return;
  const source = await openDB("spicylyrics");
  try {
    if (!source.objectStoreNames.contains("lyricsStore")) return;
    const read = source.transaction("lyricsStore", "readonly");
    const [keys, values] = await Promise.all([read.store.getAllKeys(), read.store.getAll()]);
    const write = destination.transaction("lyricsStore", "readwrite");
    for (let index = 0; index < keys.length; index++) {
      const uri = keys[index];
      const value = values[index];
      if (typeof uri !== "string" || !uri.startsWith("spotify:") || typeof value !== "string" ||
          value.startsWith("<!-- spicy-lyrics-cn-fallback:stage:v1 -->")) continue;
      if (await write.store.getKey(uri) === undefined) await write.store.add(value, uri);
    }
    await write.done;
    localStorage.setItem(marker, "1");
  } finally {
    source.close();
  }
}
