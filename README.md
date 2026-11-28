<div align="center">
  <img src="assets/brand/plus-256.png" width="100" height="100" alt="Spicy Lyrics Plus waveform mark">
  <h1>Spicy Lyrics Plus</h1>
  <p><strong lang="en">English</strong> · <a href="README.zh-CN.md" hreflang="zh-CN" lang="zh-CN">简体中文</a> · <a href="README.zh-TW.md" hreflang="zh-TW" lang="zh-TW">繁體中文</a></p>
  <p>More lyrics. More languages. Same beautiful experience.</p>
  <p>
    <a href="CHANGELOG.md"><img alt="Version 0.4.1-rc.1" src="https://img.shields.io/badge/Version-0.4.1--rc.1-835bd4?style=flat-square&amp;labelColor=29233b"></a>
    <a href="docs/COMPATIBILITY.md"><img alt="Spicy Lyrics 6.5.10 verified" src="https://img.shields.io/badge/Spicy%20Lyrics-6.5.10-835bd4?style=flat-square&amp;labelColor=29233b"></a>
    <a href="docs/STABILITY.zh-CN.md"><img alt="Prerelease" src="https://img.shields.io/badge/Status-prerelease-835bd4?style=flat-square&amp;labelColor=29233b"></a>
  </p>
  <p><a href="#install">Install</a> · <a href="docs/RELEASE.md#download">Download</a> · <a href="#the-lyrics-experience">The lyrics experience</a> · <a href="#everyday-controls">Everyday controls</a> · <a href="docs/INSTALL.md">Documentation</a></p>
</div>

**Spicy Lyrics Plus brings a fuller lyrics experience to Spotify Desktop.** Open an animated lyrics view, switch to cinema or fullscreen, and follow the song word by word when timed lyrics are available. Plus adds more places to find matching lyrics, ten languages for the interface, and tools to fix a lyric that is missing or out of sync.

Plus is an independent, unofficial Spicetify extension that runs alongside [Spicy Lyrics](https://github.com/Spikerko/spicy-lyrics/tree/6.5.10). Spicy Lyrics renders the lyrics, backgrounds and animations. Plus uses that same view for fallback lyrics and preserves your existing visual settings.

## The lyrics experience

| What you can do | How it works |
| --- | --- |
| **Follow along at the pace of the song** | Spicy Lyrics highlights words or syllables when word timing is available, advances one line at a time with line timing, and shows plain text when timing is unavailable. Supported TTML can include background vocals, duets and romanization. |
| **Make the lyrics view your own** | Use the regular lyrics page, Cinema View, Fullscreen or Compact Mode. Spicy Lyrics provides the Spring and Bloom renderers, dynamic backgrounds, and controls for layout, typography and playback. See the [original visual demo and guides](https://github.com/Spikerko/spicy-lyrics/tree/6.5.10). |
| **Stay in the player** | Keep playback controls, the queue and Up Next in the Spicy Lyrics experience. Enable Grouped View Controls to use the Plus heart beside Settings. It stays in sync with Spotify Liked Songs. |
| **Read the interface in your language** | Plus can localize its controls and supported Spicy Lyrics settings, tooltips and Lyrics Manager. Settings search accepts English and the current language. Spotify language is followed by default, and you can switch instantly. Lyrics, song titles and artists keep their source text. |
| **Bring your own lyrics** | Open **Lyrics Manager** to import TTML temporarily or keep it in the local library. A manual import or a manually selected result takes priority over automatic Plus matches. |

Available interface languages are English, Simplified Chinese, Traditional Chinese, Japanese, Korean, Russian, Spanish, German, French and Brazilian Portuguese.

## How lyrics are selected

Spicy Lyrics can load your local imports, community-synced TTML and its supported services. Plus checks the result against your selected policy. When it searches for an alternative, it checks the recording version, artists and duration and prefers reliable timing. Low-confidence results can be reviewed manually.

| Strategy | When Plus looks for an alternative |
| --- | --- |
| **Quality first** (default) | Fills missing lyrics and can upgrade accurate plain text to line or word timing, or line timing to word timing. |
| **Original first** | Searches external providers when Spicy Lyrics reports that lyrics are missing. |
| **External providers first** | Uses your provider order for eligible results, while preserving manual lyrics and recording checks. |

LRCLIB runs directly from the extension. The optional local helper adds NetEase Cloud Music, KuGou and QQ Music. Check the [provider details](docs/PROVIDERS.md) for supported formats and limitations.

## Install

1. Start with **Spotify Desktop**. Follow the [Spicetify setup guide](https://spicetify.app/docs/getting-started) and install **Spicy Lyrics** from Marketplace → Extensions. Play a track to confirm its lyrics view opens. Enable Spotify Developer Mode for the original lyric refresh path.
2. Download and extract the prebuilt [Plus prerelease package](docs/RELEASE.md#download). On macOS, run `./manage.sh install` from that directory. The optional helper requires Node.js 22 or newer. For LRCLIB only, run `./manage.sh install --extension-only`.
3. Quit Spotify completely and reopen it. Open Spicy Lyrics and go to the Spotify avatar menu to find the Plus controls. Enable **Grouped View Controls** in Spicy Lyrics settings to show the Dock heart.

If you downloaded the source instead, run `npm ci && npm test && npm run build` first. The [installation guide](docs/INSTALL.md) covers manual setup on Windows and Linux, upgrades, and rollback. See [uninstall](docs/UNINSTALL.md) for full removal.

## Everyday controls

| Where | What you can do |
| --- | --- |
| **Spicy Lyrics → Settings** | Change the renderer, background and playback options. Pick the interface language and search settings in English or the selected language. |
| **Spotify avatar → Lyrics diagnostics** | See the current source, timing type, match score and rejected candidates. Change strategy or provider order, retry a search, enter an alternate title or artist, choose a candidate, clear this track's fallback cache, or apply an offset in milliseconds. |
| **Spotify avatar → Plus switches** | Toggle lyrics fallback, the Dock heart and original UI translation independently. |
| **Spicy Lyrics → Lyrics Manager** | Manage local TTML imports. For timing off by the same amount on every song, use the original playback offset in Spicy Lyrics settings. Use the Plus per-track offset for an individual match. |

A missing lyric and a network error show different statuses in diagnostics. For remixes, DJ edits and speed variants, pick a candidate for the exact recording. Verify the timing against the track before saving a manual selection.

## Compatibility, data and support

- Verified desktop baseline: **Plus 0.4.0**, **macOS ARM64**, **Spotify 1.3.9.2055**, **Spicetify 2.46.7** and **Spicy Lyrics 6.5.10**. The **0.4.1-rc.1** prerelease passed 30 automated tests. Desktop installation and long playback for this candidate, Windows, Linux and the separate lyrics popup are pending. [Compatibility](docs/COMPATIBILITY.md) · [Release notes](docs/RELEASE.md)
- Lyrics lookup sends recording metadata to the selected providers. The optional helper listens on `127.0.0.1:17846`, Spotify credentials stay in the client, and fallback lyrics are cached locally. [Provider audit](docs/RELEASE-AUDIT.md) · [Security](SECURITY.md)
- Report a Plus issue through [GitHub Issues](https://github.com/luolisen/spicy-lyrics-plus/issues). Use the [Spicy Lyrics guides](https://guides.spicylyrics.org/s/guides) for the original renderer, interface and TTML format. [Changelog](CHANGELOG.md) · [AGPL-3.0-only](LICENSE-SCOPE.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)
