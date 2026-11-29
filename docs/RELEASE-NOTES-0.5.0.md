# Spicy Lyrics Plus v0.5.0

Spicy Lyrics Plus is now a standalone Spicetify extension. It bundles the Spring and Bloom renderers, dynamic backgrounds, a floating lyrics window, the Dock favorite control and settings in ten languages. If upgrading from the previous companion setup, disable the original renderer and companion when switching.

- **Lyrics sources** — LRCLIB works at first launch. The optional Spicy Lyrics upstream setting uses the original 6.5.10 track-ID lookup. The optional local helper adds NetEase Cloud Music, KuGou and QQ Music.
- **Lyrics quality and corrections** — Select quality-first, upstream-first or third-party-first. Keep manual picks and TTML imports, review rejected matches, remove confirmed non-lyric credits and calibrate individual tracks.
- **Installation** — In Marketplace, open Extensions, select Spicy Lyrics Plus and reload after installing. For manual installation, use the full archive and see the installation guide. Pick one channel when switching. An optional helper download is available separately.
- **Privacy** — When enabled, upstream lookup sends the current Spotify access token and track ID to `api.spicylyrics.org`. The setting is off on a new installation. The optional helper uses loopback and has its own install procedure.
- **Verification** — On macOS ARM64 with Spotify 1.3.9.2055 and Spicetify 2.46.7, the existing cold-cache baseline shows 31/33 in both lyrics views. The selected timing tier tied the original environment on 30 tracks and was higher on one. All 51 software tests pass. Windows, Linux and Intel macOS await desktop verification.

The full archive contains the corresponding source, bundled notices and build instructions under AGPL-3.0-only. [Installation and rollback](INSTALL.md) · [Compatibility](COMPATIBILITY.md) · [Security](../SECURITY.md) · [Changelog](../CHANGELOG.md)
