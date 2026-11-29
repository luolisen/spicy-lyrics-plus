<div align="center">
  <img src="assets/brand/plus-256.png" width="100" height="100" alt="Spicy Lyrics Plus waveform mark">
  <h1>Spicy Lyrics Plus</h1>
  <p><strong lang="en">English</strong> · <a href="README.zh-CN.md" hreflang="zh-CN" lang="zh-CN">简体中文</a> · <a href="README.zh-TW.md" hreflang="zh-TW" lang="zh-TW">繁體中文</a></p>
  <p>More lyrics. More languages. More immersion.</p>
  <p>
    <a href="CHANGELOG.md"><img alt="Version 0.5.1" src="https://img.shields.io/badge/Version-0.5.1-835bd4?style=flat-square&amp;labelColor=29233b"></a>
    <a href="docs/COMPATIBILITY.md"><img alt="Renderer baseline 6.5.10" src="https://img.shields.io/badge/Spicy%20Lyrics-6.5.10-835bd4?style=flat-square&amp;labelColor=29233b"></a>
    <a href="LICENSE-SCOPE.md"><img alt="AGPL-3.0-only" src="https://img.shields.io/badge/License-AGPL--3.0--only-835bd4?style=flat-square&amp;labelColor=29233b"></a>
  </p>
  <p><a href="#install">Install</a> · <a href="docs/RELEASE.md#download">Download</a> · <a href="#the-lyrics-experience">The lyrics experience</a> · <a href="#everyday-controls">Everyday controls</a> · <a href="docs/INSTALL.md">Documentation</a></p>
</div>

**Spicy Lyrics Plus is a standalone lyrics extension for Spotify Desktop.** Follow word-synced lyrics with animated album-art backgrounds, multiple lyric sources and ten interface languages.

<p align="center"><img src="assets/media/party-monster-playback-en.webp" width="860" alt="Fullscreen Bloom lyrics for Party Monster by The Weeknd in the English interface"></p>
<p align="center"><a href="https://open.spotify.com/track/6g47PHDHAHicbjbBlPQSAJ">Party Monster — The Weeknd</a> · Apple Music word timing</p>

<p align="center"><img src="assets/media/bi-shang-guan-playback-en.webp" width="860" alt="Fullscreen Bloom lyrics for 壁上观 - DJ亚明版 by 邓寓君 in the English interface"></p>
<p align="center"><a href="https://open.spotify.com/track/6jVMjyKSofa7zZX9tmAvaW">壁上观 - DJ亚明版 — 邓寓君（等什么君）</a> · QQ Music word timing</p>

## The lyrics experience

| What you can do | How it works |
| --- | --- |
| **Follow along at the pace of the song** | The bundled renderer highlights words or syllables when word timing is available, advances one line at a time with line timing, and shows plain text when timing is unavailable. Supported TTML can include background vocals, duets and romanization. |
| **Make the lyrics view your own** | Use the regular lyrics page, Cinema View, Fullscreen or Compact Mode. Plus includes the Spring and Bloom renderers, dynamic backgrounds, and controls for layout, typography and playback. See the [original visual demo and guides](https://github.com/Spikerko/spicy-lyrics/tree/6.5.10). |
| **Stay in the player** | Play, pause or skip tracks and check the queue without leaving the lyrics view. |
| **Read the interface in your language** | Plus localizes its settings, tooltips, diagnostics and Lyrics Manager using ten language catalogs. Settings search accepts English and the current language. Spotify language is followed by default, and you can switch instantly. Lyrics, song titles and artists keep their source text. |
| **Bring your own lyrics** | Open **Lyrics Manager** to import TTML temporarily or keep it in the local library. A manual import or a manually selected result takes priority over automatic Plus matches. |

Available interface languages are English, Simplified Chinese, Traditional Chinese, Japanese, Korean, Russian, Spanish, German, French and Brazilian Portuguese.

<p align="center"><img src="assets/media/settings-en.png" width="860" alt="Plus settings in English"></p>

## How lyrics are selected

Plus automatically looks up lyrics from every available source in Quality first mode. Imported TTML and manual picks take priority. Plus checks recording version, artists and duration when looking for online lyrics.

| Strategy | When Plus looks for an alternative |
| --- | --- |
| **Quality first** (default) | Shows the first reliable result while other sources finish, then selects the best result. Word timing outranks line timing and plain text. At equal timing, an exact Spotify track ID takes precedence over metadata matches. |
| **Upstream first** | Tries the enabled Spicy Lyrics service first, then LRCLIB and the enabled helper providers. |
| **External providers first** | Uses your provider order for eligible results, while preserving manual lyrics and recording checks. |

LRCLIB runs directly from the extension. The authorized Spicy Lyrics service uses the original [6.5.10 query](docs/LYRICS-PIPELINE.md). A running [local helper](docs/HELPER.md) automatically adds NetEase Cloud Music, KuGou and QQ Music. [Provider details](docs/PROVIDERS.md)

## Install

[Install Spicetify](https://spicetify.app/docs/getting-started) for Spotify Desktop, then choose one installation method.

- **Marketplace** — Open **Extensions** in Marketplace, search for **Spicy Lyrics Plus**, click **Install**, and choose **Reload now**.
- **[Windows PowerShell](docs/INSTALL.md#windows-powershell)**
- **[macOS Terminal](docs/INSTALL.md#macos-terminal)**
- **[Linux Terminal](docs/INSTALL.md#linux-terminal)**
- **[Manual installation](docs/INSTALL.md#manual)**
- **[Optional lyrics helper](docs/INSTALL.md#helper)**

When switching from an older installation, remove Spicy Lyrics and the 0.4.x companion through their original installation channels. [Migration and rollback](docs/MIGRATION-0.5.0.md) · [Uninstall](docs/UNINSTALL.md)

Open the Plus lyrics page and review the one-time Spicy Lyrics data-sharing notice. Choosing **Agree and enable** immediately adds the upstream service to lyrics lookup. LRCLIB is available either way, and Plus automatically detects a running helper.

## Everyday controls

| Where | What you can do |
| --- | --- |
| **Spicy Lyrics Plus → Settings** | Change the renderer, background and playback options. Pick the interface language and search settings in English or the selected language. |
| **Plus Settings → Lyrics diagnostics and corrections** | See the current source, timing type, match score and rejected candidates. Change strategy or provider order, retry a search, enter an alternate title or artist, choose a candidate, clear this track's fallback cache, or apply an offset in milliseconds. |
| **Plus Settings → Lyrics diagnostics and corrections** | Toggle online lyrics, upstream access and the optional helper independently. Changes take effect in the current session. |
| **Spicy Lyrics Plus → Lyrics Manager** | Manage local TTML imports. For timing off by the same amount on every song, use the original playback offset in Spicy Lyrics settings. Use the Plus per-track offset for an individual match. |

A missing lyric and a network error show different statuses in diagnostics. For remixes, DJ edits and speed variants, pick a candidate for the exact recording. Verify the timing against the track before saving a manual selection.

## Compatibility, data and support

This is an unofficial derivative of [Spicy Lyrics 6.5.10](https://github.com/Spikerko/spicy-lyrics/tree/6.5.10). The extension bundles the Spring and Bloom renderers.

- Tested on **macOS ARM64** with Spotify **1.3.9.2055** and Spicetify **2.46.7**. Windows, Linux and Intel macOS have installation instructions and await desktop validation. See [validation results](docs/STANDALONE-TESTS.md), [compatibility](docs/COMPATIBILITY.md) and [migration and rollback](docs/MIGRATION-0.5.0.md).
- With the upstream option enabled, Plus sends the current Spotify access token and track ID to `https://api.spicylyrics.org/query` for the original lookup. LRCLIB and the optional localhost helper receive recording metadata. Lyrics and preferences are cached locally. [Provider audit](docs/RELEASE-AUDIT.md) · [Security](SECURITY.md)
- Report a Plus issue through [GitHub Issues](https://github.com/luolisen/spicy-lyrics-plus/issues). Use the [Spicy Lyrics guides](https://guides.spicylyrics.org/s/guides) for the original renderer, interface and TTML format. [Changelog](CHANGELOG.md) · [AGPL-3.0-only](LICENSE-SCOPE.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)
