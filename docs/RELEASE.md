# Spicy Lyrics Plus 0.5.0 standalone build

## Download

The 0.5.0 build is prepared for local review. The public release channel still carries [0.4.1-rc.1](https://github.com/luolisen/spicy-lyrics-plus/releases/tag/v0.4.1-rc.1), the previous companion extension.

| Local build artifact | Contents |
| --- | --- |
| `dist/spicy-lyrics-plus-0.5.0.tar.gz` | Standalone module, optional helper, license notices, complete source and installer |
| `dist/spicy-lyrics-plus-0.5.0-helper.tar.gz` | Optional Node.js helper, installation instructions and corresponding helper source |
| `dist/SHA256SUMS` | SHA-256 checksums for both archives |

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

The root [manifest](../manifest.json) points directly to the bundled `builds/spicy-lyrics-plus.mjs` and the original Plus mark. Marketplace resolves the files from the repository branch and loads a `.mjs` entry as a module. The `spicetify-extensions` topic is the opt-in for public discovery. The candidate has its manifest and entry locally. The public topic, branch and Release require the user's publication approval. Search and click-to-install in the live Marketplace are verified after that approval. [Publishing rules](https://github.com/spicetify/marketplace/wiki/Publishing-to-Marketplace) · [Loader source](https://github.com/spicetify/marketplace/blob/20fb5bcbf1a08255fd2285d2624d5b2d82970108/src/extensions/extension.tsx)
