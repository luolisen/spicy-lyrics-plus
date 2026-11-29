Spicy Lyrics Plus v0.5.1 improves automatic lyrics selection and introduces a new welcome dialog for first-time upstream consent.

## What’s new

- **Quality first by default.** Plus displays the first reliable result while other available sources continue querying. It can then upgrade to a better timing tier. Manual lyrics and selections retain priority.
- **First-use upstream consent.** The glass welcome dialog follows the current album palette, with localized copy in ten languages, keyboard navigation and reduced-motion support. The original 6.5.10 lookup joins automatic search immediately after consent. You can turn it off or back on from Lyrics diagnostics and corrections.
- **Automatic helper discovery.** LRCLIB works directly. A running local helper adds NetEase Cloud Music, QQ Music and KuGou without per-source setup. Marketplace installs the extension and the helper is available separately.
- **Simplified Chinese.** The Advanced settings section now reads 高级.

## Verification

On macOS ARM64, using Spotify 1.3.9.2055 and Spicetify 2.46.7, the 33-track cold-cache set produced lyrics in both views for 31 tracks with the helper and 30 without it. With the helper, 30 timing tiers matched the earlier non-standalone setup and one improved. All 53 automated tests passed. The welcome dialog was checked in regular, Cinema, Fullscreen and Compact modes. Windows, Linux and Intel macOS await desktop validation.

## 简体中文

0.5.1 默认使用质量优先，先显示可靠歌词，再自动择优升级。首次授权弹窗支持专辑取色和十种界面语言，同意后上游即时生效。本地助手运行时，网易云音乐、QQ 音乐和酷狗自动加入查询。简体中文设置里的「Advanced」已修正为「高级」。

## Downloads

Use `spicy-lyrics-plus-0.5.1.tar.gz` for the full installer and corresponding source, `spicy-lyrics-plus.mjs` for the standalone extension, or `spicy-lyrics-plus-0.5.1-helper.tar.gz` for the optional helper. Verify the files against `SHA256SUMS`.

[Install and roll back](https://github.com/luolisen/spicy-lyrics-plus/blob/v0.5.1/docs/INSTALL.md) · [Helper setup](https://github.com/luolisen/spicy-lyrics-plus/blob/v0.5.1/docs/HELPER.md) · [Changelog](https://github.com/luolisen/spicy-lyrics-plus/blob/v0.5.1/CHANGELOG.md)
