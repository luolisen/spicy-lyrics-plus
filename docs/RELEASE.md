# Spicy Lyrics Plus 0.5.0 standalone build

## Download

The 0.5.0 build is prepared for local review. The public release channel still carries [0.4.1-rc.1](https://github.com/luolisen/spicy-lyrics-plus/releases/tag/v0.4.1-rc.1), the previous companion extension.

| Local build artifact | Contents |
| --- | --- |
| `dist/spicy-lyrics-plus.mjs` | Same prebuilt entry as the Marketplace manifest |
| `dist/spicy-lyrics-plus-0.5.0.tar.gz` | Standalone module, optional helper, license notices, complete source and installer |
| `dist/spicy-lyrics-plus-0.5.0-helper.tar.gz` | Optional Node.js helper, installation instructions and corresponding helper source |
| `dist/SHA256SUMS` | SHA-256 checksums for the module and both archives |

## Reproduce

Use Node.js 22 or later, npm and Python 3.9 or later.

```sh
npm ci
npm run build
npm test
python3 scripts/package-release.py
(cd dist && shasum -a 256 -c SHA256SUMS)
```

`builds/spicy-lyrics-plus.mjs` embeds the renderer and CSS. See [installation](INSTALL.md), [helper setup](HELPER.md), [migration](MIGRATION-0.5.0.md) and [test results](STANDALONE-TESTS.md).

## Marketplace

The root [manifest](../manifest.json) points directly to the bundled `builds/spicy-lyrics-plus.mjs` and the [desktop preview](../assets/media/standalone-settings.png). Marketplace resolves the files from the repository branch and loads a GitHub-hosted `.mjs` entry as a module. The `spicetify-extensions` topic enables public discovery. The public topic, branch and Release await publication approval. Search and install from the public catalog are checked after indexing. [Marketplace procedure](MARKETPLACE.md) · [Release notes](RELEASE-NOTES-0.5.0.md) · [Authorization review](RELEASE-GATE-0.5.0.md)
