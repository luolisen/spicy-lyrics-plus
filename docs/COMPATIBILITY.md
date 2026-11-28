# Verified compatibility / 已验证组合

| Component | Verified combination |
| --- | --- |
| Plus | 0.4.0 |
| macOS | ARM64 |
| Spotify | 1.3.9.2055 |
| Spicetify | 2.46.7 |
| Spicy Lyrics | 6.5.10 |
| Node.js | 24.22.2 tested; 22+ required by the helper |

The upstream version is verified from the live plugin. Open the original Settings → About, then run `window.SpicyLyricsPlusUI.status()` in Spotify DevTools. The result reports `verified`, `unverified`, or `unknown`.

- **Unverified:** the native UI layer translates only recognized labels, leaves unknown strings in English, and disables the supplemental localized settings index. The original interface and its English search remain available.
- **Unknown:** the version has not been read yet. Open About to verify it. Until a different version is identified, the supplemental index can still be available.
- Dock and lyrics fallback are independent. If the layout or refresh interface changes, use the corresponding avatar-menu switch while validating the new combination. Plus does not upgrade, synchronize or patch the upstream build automatically.

Windows, Linux and the independent lyric popup remain unverified. For the existing macOS acceptance evidence see [0.4.0 tests](STAGE4-TESTS.md).

原版版本未核实时，先到「原版设置 → 关于」读取实际安装版本。检测到未验证版本后，附加本地语搜索安全降级，原版英文搜索仍可用。歌词补全、Dock 和原版界面翻译可分别关闭。Plus 不联动升级上游。
