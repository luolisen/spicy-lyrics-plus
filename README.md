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
  <p><a href="#install">Install</a> · <a href="docs/RELEASE.md#download">Download</a> · <a href="#features">Features</a> · <a href="docs/INSTALL.md">Documentation</a></p>
</div>

An unofficial companion for the Spotify desktop client, installed through Spicetify alongside Spicy Lyrics. Its release and versioning are independent. Spicy Lyrics still handles rendering, effects and its settings. This independent project is unaffiliated with Spicy Lyrics, Spicetify, or Spotify.

## Features

- **Lyrics fallback** checks the recording, participating artists and duration. Quality first upgrades plain text to line- or word-sync, and line-sync to word-sync. Original first and provider priority are also available. Manually selected lyrics take priority.
- **Lyrics diagnostics** shows the provider, timing quality, match score and rejection reasons. Retry a search, select a candidate, adjust per-track timing, or clear the track's automatic cache.
- **Interface localization** covers ten languages across Plus and the verified Spicy Lyrics interface. The two settings screens share one preference, which follows Spotify by default. The original settings search accepts English and the selected language. Turn off **Translate UI** to restore English. Song names, artist names, lyrics and timestamps stay in their source form.
- **Dock Like button** puts a native-library toggle beside the settings gear and synchronizes it with Liked Songs. The cover-heart relocation and lyrics fallback have independent controls.

## Install

The verified combination is **Spotify 1.3.9.2055**, **Spicetify 2.46.7**, and **Spicy Lyrics 6.5.10** on macOS ARM64. Windows and Linux have manual setup instructions and await live desktop testing. If an upstream version changes, check the [compatibility notes](docs/COMPATIBILITY.md).

1. Confirm that Spotify, Spicetify and Spicy Lyrics are running. Enable Developer Mode for the original lyrics refresh path.
2. Extract the [prerelease package](docs/RELEASE.md#download) and run `./manage.sh install`. The optional helper requires Node.js 22 or later. `./manage.sh install --extension-only` uses LRCLIB only.
3. Quit Spotify completely and reopen it. The avatar menu opens Plus diagnostics and the independent feature controls. The original Spicy Lyrics Settings also offers the language picker.

From source, run `npm ci && npm test && npm run build` before installing. The [installation guide](docs/INSTALL.md) covers updates, manual setup, uninstall and rollback. `./manage.sh restore-phase3` restores a managed 0.3.0 backup when present.

## Providers and local data

LRCLIB is queried from the client. The optional helper binds to `127.0.0.1:17846` and queries NetEase Cloud Music, KuGou and QQ Music. Searches send recording metadata to the selected sources; Spotify credentials stay in the client. Lyrics are cached locally. See the [provider review](docs/PROVIDERS.md), [release audit](docs/RELEASE-AUDIT.md), and [security notes](SECURITY.md).

## Project status

This first public prerelease passed 30 automated checks. Installation and extended playback on the desktop are pending for 0.4.1-rc.1. See the [release notes](docs/RELEASE.md) and [verified 0.4.0 baseline](docs/COMPATIBILITY.md). [Changelog](CHANGELOG.md) · [License](LICENSE-SCOPE.md) · [Third-party notices](THIRD_PARTY_NOTICES.md)
