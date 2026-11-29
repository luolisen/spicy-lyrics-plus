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

Use Spotify Desktop. Plus v0.5.1 has been verified on **Apple silicon macOS**. Windows, Linux and Intel macOS await desktop verification.

### Step 1 — Install Spicetify

Skip this step if Spicetify is already installed. If Spotify is new, open it and sign in before running the installer.

**Windows · PowerShell**

```powershell
iwr -useb https://raw.githubusercontent.com/spicetify/cli/main/install.ps1 | iex
```

**macOS / Linux · Terminal**

```sh
curl -fsSL https://raw.githubusercontent.com/spicetify/cli/main/install.sh | sh
```

On Linux, use a supported Spotify package. Snap requires switching to a supported package. [Spicetify’s Linux guide](https://spicetify.app/docs/getting-started#linux)

### Step 2 — Install Marketplace

If **Marketplace** is already visible in Spotify, or you plan to install Plus from GitHub Releases, continue to Step 3. The Spicetify installer can also offer to install Marketplace.

**Windows · PowerShell**

```powershell
iwr -useb https://raw.githubusercontent.com/spicetify/marketplace/main/resources/install.ps1 | iex
```

**macOS / Linux · Terminal**

```sh
curl -fsSL https://raw.githubusercontent.com/spicetify/marketplace/main/resources/install.sh | sh
```

### Step 3 — Install Spicy Lyrics Plus

**Marketplace** → **Extensions** → search **Spicy Lyrics Plus** → **Install** → **Reload now**.

The repository appears in GitHub’s `spicetify-extensions` topic search, which Marketplace uses for discovery. If the entry is missing in your client, use [GitHub Releases](https://github.com/luolisen/spicy-lyrics-plus/releases/tag/v0.5.1). Choose one installation method. If you have an older installation, see Step 5 before continuing.

For a first-time Spicetify setup without Marketplace, run `spicetify backup apply` before using a release installation method below.

<details>
<summary>Windows · PowerShell</summary>

Run in an empty folder. This downloads and verifies v0.5.1 before installing.

```powershell
$ErrorActionPreference = 'Stop'
$base = 'https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1'
$module = 'spicy-lyrics-plus.mjs'
Invoke-WebRequest -UseBasicParsing -Uri "$base/$module" -OutFile $module
Invoke-WebRequest -UseBasicParsing -Uri "$base/SHA256SUMS" -OutFile 'SHA256SUMS'
$entry = Select-String -Path 'SHA256SUMS' -Pattern '^[0-9a-f]{64}\s+\*?spicy-lyrics-plus\.mjs$'
if (-not $entry -or (Get-FileHash -Path $module -Algorithm SHA256).Hash -ne ($entry.Line -split '\s+')[0]) {
    throw 'Spicy Lyrics Plus checksum verification failed.'
}
$userdata = spicetify path userdata
if ($LASTEXITCODE -ne 0 -or -not $userdata) { throw 'Spicetify userdata path is unavailable.' }
$extensions = Join-Path $userdata 'Extensions'
New-Item -ItemType Directory -Path $extensions -Force | Out-Null
Copy-Item $module -Destination $extensions -Force
spicetify config extensions $module
if ($LASTEXITCODE -ne 0) { throw 'Spicetify extension registration failed.' }
spicetify apply
```

</details>

<details>
<summary>macOS · Terminal</summary>

Run in an empty folder. This downloads and verifies v0.5.1 before installing.

```bash
base='https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1'
archive='spicy-lyrics-plus-0.5.1.tar.gz'
curl -fLO "$base/$archive" &&
  curl -fLO "$base/SHA256SUMS" &&
  awk -v name="$archive" '$2 == name' SHA256SUMS | shasum -a 256 -c - &&
  tar -xzf "$archive" &&
  (cd 'spicy-lyrics-plus-0.5.1' && ./manage.sh install)
```

</details>

<details>
<summary>Linux · Terminal</summary>

Run in an empty folder. This downloads and verifies v0.5.1 before installing.

```bash
base='https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1'
module='spicy-lyrics-plus.mjs'
curl -fLO "$base/$module" &&
  curl -fLO "$base/SHA256SUMS" &&
  awk -v name="$module" '$2 == name' SHA256SUMS | sha256sum -c - &&
  userdata="$(spicetify path userdata)" &&
  test -n "$userdata" &&
  extensions="$userdata/Extensions" &&
  mkdir -p "$extensions" &&
  cp "$module" "$extensions/" &&
  spicetify config extensions "$module" &&
  spicetify apply
```

</details>

<details>
<summary>Manual installation</summary>

Download [spicy-lyrics-plus.mjs](https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1/spicy-lyrics-plus.mjs) and compare its SHA-256 against [SHA256SUMS](https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1/SHA256SUMS). Use `Get-FileHash ./spicy-lyrics-plus.mjs -Algorithm SHA256` on Windows, `shasum -a 256 spicy-lyrics-plus.mjs` on macOS, or `sha256sum spicy-lyrics-plus.mjs` on Linux. Copy the verified module into the `Extensions` folder at the location printed by `spicetify path userdata`, then run:

```sh
spicetify config extensions spicy-lyrics-plus.mjs
spicetify apply
```

</details>

### Step 4 — Add the optional lyrics helper

The helper adds NetEase Cloud Music, QQ Music and KuGou. It requires **Node.js 22 or later**. Plus automatically connects to a running compatible helper. Marketplace installs the main extension, and you can add the helper separately.

Download and extract the [helper archive](https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1/spicy-lyrics-plus-0.5.1-helper.tar.gz) or the [full release archive](https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1/spicy-lyrics-plus-0.5.1.tar.gz). [SHA-256 checksums](https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1/SHA256SUMS)

**macOS · From the helper archive**

```sh
./scripts/helper-macos.sh install
```

**macOS · From the full archive**

```sh
./manage.sh helper install
```

**Windows / Linux / macOS · Run in the foreground**

Run this from the extracted folder and keep the terminal open.

```sh
node dist/cn-lyrics-helper.mjs
```

### Step 5 — Start using Plus

After a command-line or manual install, quit and reopen Spotify. Play a track and open Plus with the lyrics button in the playbar. On first use, review the data-sharing notice and choose **Agree and enable** if you want to use the Spicy Lyrics upstream service. Plus automatically combines available sources in **Quality first** mode. LRCLIB is available immediately.

**Migrating from an older installation?** Disable the original Spicy Lyrics and the Plus 0.4.x companion through their original installation channels before enabling standalone Plus. On macOS, `./manage.sh install --replace-existing` can switch older Spicetify CLI registrations.

[Migration and rollback](docs/MIGRATION-0.5.0.md) · [Uninstall](docs/UNINSTALL.md) · [Troubleshooting](docs/MARKETPLACE.md)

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
