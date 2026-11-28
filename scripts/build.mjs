import { build } from "esbuild";
import * as sass from "sass";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const notice = "/*! Spicy Lyrics Plus | AGPL-3.0-only | Corresponding source and notices: https://github.com/luolisen/spicy-lyrics-plus */";
const shared = { absWorkingDir: root, bundle: true, legalComments: "inline", metafile: true };

const scss = {
  name: "sass",
  setup(build) {
    build.onLoad({ filter: /\.scss$/ }, async ({ path }) => ({
      contents: (await sass.compileAsync(path)).css,
      loader: "css",
    }));
  },
};

const [browser, helper] = await Promise.all([
  build({
    ...shared,
    entryPoints: ["engine/src/standalone.ts"],
    outfile: "builds/spicy-lyrics-plus.mjs",
    format: "iife",
    platform: "browser",
    target: "chrome130",
    jsx: "automatic",
    loader: { ".svg": "dataurl" },
    define: { __SLdev__m: "false", "process.env.NODE_ENV": '"production"' },
    plugins: [scss],
    write: false,
  }),
  build({
    ...shared,
    entryPoints: ["src/helper.mjs"],
    outfile: "dist/cn-lyrics-helper.mjs",
    format: "esm",
    platform: "node",
    target: "node22",
    banner: { js: notice },
  }),
]);
const script = browser.outputFiles.find((file) => file.path.endsWith(".mjs"));
const styles = browser.outputFiles.find((file) => file.path.endsWith(".css"));
if (!script || !styles) throw new Error("The standalone build requires JavaScript and stylesheet outputs.");
const styleSetup = `const __SLP_installStyles = () => {
  if (document.getElementById("slstyles")) return;
  const style = document.createElement("style");
  style.id = "slstyles";
  style.textContent = ${JSON.stringify(styles.text)};
  document.head.append(style);
};`;
await mkdir(new URL("../builds/", import.meta.url), { recursive: true });
await writeFile(script.path, `${notice}\n${styleSetup}\n${script.text}`);

const dependencies = new Set();
for (const result of [browser, helper]) {
  for (const path of Object.keys(result.metafile.inputs)) {
    const pkg = path.match(/node_modules\/((?:@[^/]+\/)?[^/]+)\//g)?.at(-1);
    if (pkg) dependencies.add(pkg);
  }
}
const notices = [];
// These npm tarballs omit their project license files. Keep the exact upstream copies in vendor/.
const vendoredNotices = new Map([
  ["@nodable/entities@3.1.0", "nodable-entities-LICENSE.txt"],
  ["franc-all@7.2.0", "franc-all-LICENSE.txt"],
]);
for (const base of [...dependencies].sort()) {
  const directory = new URL("../" + base, import.meta.url);
  const metadata = JSON.parse(await readFile(new URL("package.json", directory), "utf8"));
  const files = (await readdir(directory)).filter((file) => /^(LICENSE|LICENCE|COPYING|NOTICE)(?:[.-]|$)/i.test(file)).sort();
  const id = metadata.name + "@" + metadata.version;
  if (!files.length && vendoredNotices.has(id)) {
    const license = await readFile(new URL("../vendor/" + vendoredNotices.get(id), import.meta.url), "utf8");
    notices.push(id + " (" + metadata.license + ")\n" + license);
    continue;
  }
  if (!files.length) throw new Error(`Missing license file for ${id}`);
  const licenses = await Promise.all(files.map(async (file) =>
    "\n--- " + file + " ---\n" + await readFile(new URL(file, directory), "utf8")));
  notices.push(metadata.name + "@" + metadata.version + " (" + metadata.license + ")\n" + licenses.join("\n"));
}
await writeFile(new URL("../vendor/BUNDLED-LICENSES.txt", import.meta.url), notices.join("\n\n"));
