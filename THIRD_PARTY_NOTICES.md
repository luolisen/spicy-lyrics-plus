# Third-party notices

The following material is bundled or adapted. The notices travel with the release archive.

| Component | License | Use and attribution |
| --- | --- | --- |
| Spicy Lyrics 6.5.10 (Spikerko and contributors) | AGPL-3.0 | The selected Dock button face adapts the SVG recipe in `Icons.ts`. The companion joins the upstream Dock via its runtime API and CSS classes. The UI catalogs in `src/upstream-locales/` contain English labels and translations derived from this upstream release. `audit.json` records the originating source paths. [Pinned source](https://github.com/Spikerko/spicy-lyrics/blob/1c02f47cd64ed8c34bb76dd8ff00755db9d1d66f/src/components/Styling/Icons.ts) · [License](vendor/spicy-lyrics-LICENSE.txt) |
| OpenCC `TSCharacters.txt` (BYVoid and contributors) | Apache-2.0 | Its first-choice traditional-to-simplified mappings were extracted into `src/core.mjs` in the second phase. The input snapshot’s SHA-256 is `9ff46a7d30e5765375eb13d33f2b03a34d298913caf2b120380679f33ae1642d`. [Source dictionary](https://github.com/BYVoid/OpenCC/blob/master/data/dictionary/TSCharacters.txt) · [License](vendor/opencc-LICENSE.txt) |
| qrc-decoder 1.0.2 (apoint123) and Beautiful Lyrics Reborn contributors | MIT for qrc-decoder. Reborn declares AGPL-3.0-or-later for its server changes. | The vendored file matches the bounded decoder in Reborn’s server. The original decoder credits SuJiKiNen’s LyricDecoder for format research. [Reborn source](https://github.com/yeahnangua/beautiful-lyrics-reborn/blob/cf7d879757b66a89e36c7be880403dd6fa12d4b7/Server/src/vendor/qrc-codec.mjs) · [Reborn notice](https://github.com/yeahnangua/beautiful-lyrics-reborn/blob/cf7d879757b66a89e36c7be880403dd6fa12d4b7/NOTICE.md) · [MIT license](vendor/qrc-decoder-LICENSE.txt) · [AGPL license text](vendor/spicy-lyrics-LICENSE.txt) |
| pako 2.1.0 (Vitaly Puzrin, Andrei Tuputcyn, Jean-loup Gailly, Mark Adler) | MIT and Zlib | Bundled decompression support in the Node helper. [Pinned source](https://github.com/nodeca/pako/tree/2.1.0) · [MIT notice](vendor/pako-LICENSE.txt) · [Zlib notice](vendor/pako-Zlib-LICENSE.txt) |
| WanaKana 5.3.1 (WaniKani, Ethan Wirtz and contributors) | MIT | Bundled kana-to-romaji conversion. [Upstream package](https://www.npmjs.com/package/wanakana/v/5.3.1) · [License](vendor/wanakana-LICENSE.txt) |
| lrcmux (f1nniboy) | MIT | KRC header and mask format reference for the Node helper. [Project](https://github.com/f1nniboy/lrcmux) · [License](vendor/lrcmux-LICENSE.txt) |

Spicetify 2.46.7 is a separately installed runtime (LGPL-2.1). esbuild 0.25.12 is an MIT build dependency. Provider behavior was cross-checked with SpotXero (MIT), Beautiful Lyrics Reborn (AGPL-3.0), Lyricify Lyrics Helper (Apache-2.0) and Lyrimuse (GPL-3.0). See [provider audit details](docs/PROVIDERS.md). Third-party lyrics are fetched at runtime.

Project-origin software is licensed under AGPL-3.0-only with the public attribution Spicy Lyrics Plus. Preserve the original terms and attributions listed above. [License scope](LICENSE-SCOPE.md)
