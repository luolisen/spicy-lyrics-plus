# Spicy Lyrics Plus 0.5.1 standalone build

## Download

Download the standalone module or installer archive from [v0.5.1](https://github.com/luolisen/spicy-lyrics-plus/releases/tag/v0.5.1).

| Local build artifact | Contents |
| --- | --- |
| `dist/spicy-lyrics-plus.mjs` | Same prebuilt entry as the Marketplace manifest |
| `dist/spicy-lyrics-plus-0.5.1.tar.gz` | Standalone module, optional helper, license notices, complete source and installer |
| `dist/spicy-lyrics-plus-0.5.1-helper.tar.gz` | Optional Node.js helper, installation instructions and corresponding helper source |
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

The root [manifest](../manifest.json) points to the bundled `builds/spicy-lyrics-plus.mjs` and the [English fullscreen preview](../assets/media/party-monster-en.png). Marketplace resolves these files from the repository branch and uses the `spicetify-extensions` topic for discovery. The same bundled module is attached to the GitHub Release. [Marketplace procedure](MARKETPLACE.md) · [v0.5.1 release notes](RELEASE-NOTES-0.5.1.md)
