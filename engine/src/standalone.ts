import { migratePreferences } from "./plus/migrate.ts";

declare const __SLP_installStyles: () => void;
const marker = Symbol.for("spicy-lyrics-plus:standalone");
const legacyEntries = new Set(["spicy-lyrics.mjs", "spicy-lyrics-cn-fallback.mjs"]);

async function boot() {
  // The bundled modules initialize settings at import time.
  for (let attempt = 0; attempt < 240; attempt++) {
    const host = globalThis.Spicetify;
    if (host?.LocalStorage && host?.Platform?.History && host.CosmosAsync && host.Player && document.body) {
      const extensions = host.Config?.extensions;
      if (Array.isArray(extensions) && extensions.some((name) =>
        typeof name === "string" && legacyEntries.has(name.split("/").at(-1) ?? ""))) {
        host.showNotification?.("Disable the original Spicy Lyrics and the 0.4.x companion before starting Plus 0.5.0.", true);
        return;
      }
      __SLP_installStyles();
      migratePreferences();
      const { default: start } = await import("./app.tsx");
      await start();
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error("Spicetify did not become ready");
}

if (!globalThis[marker]) {
  globalThis[marker] = boot().catch((error) => {
    delete globalThis[marker];
    console.error("[Spicy Lyrics Plus]", error);
  });
}
