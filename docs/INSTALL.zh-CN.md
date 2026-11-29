# 安装 Spicy Lyrics Plus

[English](INSTALL.md) · **简体中文** · [繁體中文](INSTALL.zh-TW.md)

先安装 Spotify 桌面版和 [Spicetify](https://spicetify.app/docs/getting-started)。Plus 可独立运行。以下步骤使用 [v0.5.1 正式发行包](https://github.com/luolisen/spicy-lyrics-plus/releases/tag/v0.5.1)。Windows、Linux 和 Intel macOS 尚待桌面实测。

使用命令或手动安装前，请用 `spicetify config` 记录当前扩展列表，并通过原渠道停用其他已安装的 Spicy Lyrics 渲染扩展。macOS 安装脚本也支持下方的迁移选项。

## Marketplace

打开 Spicetify Marketplace 的 **Extensions**，搜索 **Spicy Lyrics Plus**，点击 **Install** 后选择立即重新加载。请选择一种安装渠道。若原版 Spicy Lyrics、0.4.x 伴生扩展或手动安装的 Plus 正在启用，先通过原安装渠道停用。[Marketplace 故障排查](MARKETPLACE.md)

<a name="windows-powershell"></a>

## Windows PowerShell

在 PowerShell 中进入一个空目录后执行。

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

## macOS 终端

在终端中进入一个空目录后执行。从原版 Spicy Lyrics 或 0.4.x 伴生扩展切换时，在最后一行括号内的安装命令后加上 `--replace-existing`。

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

## Linux 终端

在终端中进入一个空目录后执行。不同发行版的配置请见 [Spicetify Linux 安装指南](https://spicetify.app/docs/getting-started#linux)。Spotify 需使用 Spicetify 可修改的安装包，例如 Debian 或 Ubuntu 上的 APT 包。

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

## 手动安装

下载 [spicy-lyrics-plus.mjs](https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1/spicy-lyrics-plus.mjs)，放入 `spicetify path userdata` 返回的目录下的 `Extensions` 文件夹。然后运行以下命令。[扩展目录与命令用法](https://spicetify.app/docs/customization/extensions)

```sh
spicetify config extensions spicy-lyrics-plus.mjs
spicetify apply
```

<a name="helper"></a>

## 可选歌词助手

助手提供网易云音乐、QQ 音乐和酷狗，需要 Node.js 22 或以上。Plus 会自动发现已运行的兼容助手。下载并解压 [spicy-lyrics-plus-0.5.1-helper.tar.gz](https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1/spicy-lyrics-plus-0.5.1-helper.tar.gz)，也可以使用完整发行包。

- **macOS，独立助手包** — 执行 `./scripts/helper-macos.sh install`。
- **macOS，完整发行包** — 执行 `./manage.sh helper install`。首次手动安装时，也可用 `./manage.sh install --with-helper` 一起安装。
- **前台运行，适用于有 Node.js 22+ 的平台** — 在解压目录执行 `node dist/cn-lyrics-helper.mjs` 并保持该终端运行。

[助手设置与卸载](HELPER.md)

## 安装后

命令安装或手动安装后，完全退出并重新打开 Spotify。点击播放栏的 Plus 歌词按钮。阅读首次打开时的数据传输说明，选择「同意并启用」即可立即接入 Spicy Lyrics 上游。LRCLIB 始终可用。可在「歌词诊断与纠错」中随时调整。[上游请求与缓存](LYRICS-PIPELINE.md)

## 升级、回滚与卸载

从旧版切换时，Plus 会将设置、偏移、符合条件的缓存及本机 TTML 复制到独立存储。原有数据保留，可用于回滚。[迁移说明](MIGRATION-0.5.0.md)

- **Marketplace** — 在 **Installed** 中移除 Plus 并重新加载。
- **macOS 安装包** — 执行 `./manage.sh rollback` 恢复安装时替换的扩展注册，或执行 `./manage.sh uninstall` 卸载 Plus，之后重新打开 Spotify。
- **手动安装** — 执行 `spicetify config extensions spicy-lyrics-plus.mjs-` 和 `spicetify apply`。需要时按保存的列表恢复之前的注册。

[完整卸载说明](UNINSTALL.md)
