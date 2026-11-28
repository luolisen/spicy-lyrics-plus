import { build } from "esbuild";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const shared = { absWorkingDir: root, bundle: true, format: "esm", legalComments: "inline",
  banner: { js: "/*! Spicy Lyrics Plus | See THIRD_PARTY_NOTICES.md and vendor/ for third-party licenses. */" } };
await Promise.all([
  build({ ...shared, entryPoints: ["src/extension.mjs"], platform: "browser", target: "chrome130", loader: { ".css": "text" },
    outfile: "dist/spicy-lyrics-cn-fallback.mjs" }),
  build({ ...shared, entryPoints: ["src/helper.mjs"], platform: "node", target: "node22",
    outfile: "dist/cn-lyrics-helper.mjs" }),
]);
