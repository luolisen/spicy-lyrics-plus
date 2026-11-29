# 安裝 Spicy Lyrics Plus

[English](INSTALL.md) · [简体中文](INSTALL.zh-CN.md) · **繁體中文**

先安裝 Spotify 桌面版及 [Spicetify](https://spicetify.app/docs/getting-started)。Plus 可獨立運作。以下步驟使用 [v0.5.1 正式發行套件](https://github.com/luolisen/spicy-lyrics-plus/releases/tag/v0.5.1)。Windows、Linux 與 Intel macOS 尚待桌面實測。

使用指令或手動安裝前，請以 `spicetify config` 記下目前的擴充功能清單，並透過原管道停用其他已安裝的 Spicy Lyrics 算繪擴充功能。macOS 安裝腳本也支援下方的移轉選項。

## Marketplace

開啟 Spicetify Marketplace 的 **Extensions**，搜尋 **Spicy Lyrics Plus**，按下 **Install** 後選擇立即重新載入。請擇一安裝管道。如果原版 Spicy Lyrics、0.4.x 伴生擴充功能或手動安裝的 Plus 正在啟用，請先透過原管道停用。[Marketplace 疑難排解](MARKETPLACE.md)

<a name="windows-powershell"></a>

## Windows PowerShell

在 PowerShell 中切換至空白資料夾後執行。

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

## macOS 終端機

在終端機中切換至空白資料夾後執行。若從原版 Spicy Lyrics 或 0.4.x 伴生擴充功能移轉，請在最後一行括號內的安裝指令後加上 `--replace-existing`。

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

## Linux 終端機

在終端機中切換至空白資料夾後執行。各發行版的設定請參閱 [Spicetify Linux 安裝指南](https://spicetify.app/docs/getting-started#linux)。Spotify 須採用 Spicetify 可修改的套件，例如 Debian 或 Ubuntu 上的 APT 套件。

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

## 手動安裝

下載 [spicy-lyrics-plus.mjs](https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1/spicy-lyrics-plus.mjs)，放入 `spicetify path userdata` 傳回目錄下的 `Extensions` 資料夾。接著執行以下指令。[擴充功能目錄與指令用法](https://spicetify.app/docs/customization/extensions)

```sh
spicetify config extensions spicy-lyrics-plus.mjs
spicetify apply
```

<a name="helper"></a>

## 選用歌詞助手

助手提供網易雲音樂、QQ 音樂和酷狗，需要 Node.js 22 以上版本。Plus 會自動偵測執行中的相容助手。下載並解壓縮 [spicy-lyrics-plus-0.5.1-helper.tar.gz](https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1/spicy-lyrics-plus-0.5.1-helper.tar.gz)，也可以使用完整發行套件。

- **macOS，獨立助手套件** — 執行 `./scripts/helper-macos.sh install`。
- **macOS，完整發行套件** — 執行 `./manage.sh helper install`。首次手動安裝時，也可執行 `./manage.sh install --with-helper` 一併安裝。
- **前景執行，適用於有 Node.js 22+ 的平台** — 在解壓縮目錄執行 `node dist/cn-lyrics-helper.mjs` 並保持該終端機開啟。

[助手設定與移除](HELPER.md)

## 安裝後

透過指令安裝或手動安裝後，請完全結束 Spotify 再重新開啟。選擇播放列的 Plus 歌詞按鈕。閱讀首次開啟時的資料傳輸說明，選擇「同意並啟用」即可立即連線至 Spicy Lyrics 上游。LRCLIB 隨時可用。可在「歌詞診斷與修正」調整。[上游查詢與快取](LYRICS-PIPELINE.md)

## 更新、還原與移除

從舊版本移轉時，Plus 會將設定、偏移、符合條件的快取和本機 TTML 複製到獨立儲存空間。原有資料會保留以供還原。[移轉說明](MIGRATION-0.5.0.md)

- **Marketplace** — 在 **Installed** 中移除 Plus 並重新載入。
- **macOS 安裝套件** — 執行 `./manage.sh rollback` 還原安裝時替換的擴充功能註冊，或執行 `./manage.sh uninstall` 移除 Plus，接著重新開啟 Spotify。
- **手動安裝** — 執行 `spicetify config extensions spicy-lyrics-plus.mjs-` 和 `spicetify apply`。需要時依照儲存的清單還原先前的註冊。

[完整移除說明](UNINSTALL.md)
