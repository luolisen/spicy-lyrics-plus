# Install Spicy Lyrics Plus

**English** · [简体中文](INSTALL.zh-CN.md) · [繁體中文](INSTALL.zh-TW.md)

Install Spotify Desktop and [Spicetify](https://spicetify.app/docs/getting-started) first. Plus runs as a standalone extension. These instructions use the [v0.5.1 release](https://github.com/luolisen/spicy-lyrics-plus/releases/tag/v0.5.1). Windows, Linux and Intel macOS await desktop verification.

Before a command-line or manual installation, record the current extension list with `spicetify config` and disable other installed Spicy Lyrics renderers through their original channels. The macOS installer also supports the migration flag below.

## Marketplace

Open **Extensions** in Spicetify Marketplace, search for **Spicy Lyrics Plus**, click **Install**, then choose **Reload now**. Use one install channel at a time. If the original Spicy Lyrics, the 0.4.x companion, or a manually installed Plus is active, remove it through its original installation channel first. [Marketplace troubleshooting](MARKETPLACE.md)

<a name="windows-powershell"></a>

## Windows PowerShell

Run this from an empty folder in PowerShell.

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

<a name="macos-terminal"></a>

## macOS Terminal

Run this from an empty folder in Terminal. If you are switching from the original Spicy Lyrics or the 0.4.x companion, replace the last command with the same command followed by `--replace-existing` inside the parentheses.

```bash
base='https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1'
archive='spicy-lyrics-plus-0.5.1.tar.gz'
curl -fLO "$base/$archive" &&
  curl -fLO "$base/SHA256SUMS" &&
  awk -v name="$archive" '$2 == name' SHA256SUMS | shasum -a 256 -c - &&
  tar -xzf "$archive" &&
  (cd 'spicy-lyrics-plus-0.5.1' && ./manage.sh install)
```

<a name="linux-terminal"></a>

## Linux Terminal

Run this from an empty folder in your terminal. For distro-specific setup, follow the [Spicetify Linux guide](https://spicetify.app/docs/getting-started#linux). Spicetify requires a Spotify package it can modify, such as the APT package on Debian or Ubuntu.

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

<a name="manual"></a>

## Manual installation

Download [spicy-lyrics-plus.mjs](https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1/spicy-lyrics-plus.mjs) and copy it to the `Extensions` folder inside the path printed by `spicetify path userdata`. Then run the following commands. [Extension folder and CLI usage](https://spicetify.app/docs/customization/extensions)

```sh
spicetify config extensions spicy-lyrics-plus.mjs
spicetify apply
```

<a name="helper"></a>

## Optional lyrics helper

The helper adds NetEase Cloud Music, QQ Music and KuGou and requires Node.js 22 or later. Plus detects a running compatible helper automatically. Download and extract [spicy-lyrics-plus-0.5.1-helper.tar.gz](https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1/spicy-lyrics-plus-0.5.1-helper.tar.gz), or use the full release archive.

- **macOS, helper archive** — Run `./scripts/helper-macos.sh install`.
- **macOS, full archive** — Run `./manage.sh helper install`. Use `./manage.sh install --with-helper` during a new manual installation if you want both components.
- **Foreground, any platform with Node.js 22+** — Run `node dist/cn-lyrics-helper.mjs` in the extracted folder and keep that terminal open.

[Helper settings and removal](HELPER.md)

## After installation

Quit and reopen Spotify after a command-line or manual installation. Open Plus from the lyrics button in the playbar. Review the one-time data-sharing notice and select **Agree and enable** to add Spicy Lyrics upstream immediately. LRCLIB is available either way. You can change your choices in **Lyrics diagnostics and corrections**. [Query and cache details](LYRICS-PIPELINE.md)

## Upgrade, rollback and removal

When moving from an older installation, Plus copies settings, offsets, eligible cache entries and local TTML into its own storage. The original data remains available for rollback. [Migration](MIGRATION-0.5.0.md)

- **Marketplace** — Remove Plus from **Installed** and reload.
- **macOS archive installer** — Run `./manage.sh rollback` to restore the extension registrations replaced during installation, or `./manage.sh uninstall` to remove Plus. Reopen Spotify afterward.
- **Manual** — Run `spicetify config extensions spicy-lyrics-plus.mjs-` and `spicetify apply`. Restore previous registrations from your saved list if needed.

[Full uninstall instructions](UNINSTALL.md)
