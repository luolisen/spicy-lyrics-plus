<div align="center">
  <img src="assets/brand/plus-256.png" width="100" height="100" alt="Spicy Lyrics Plus 声波图标">
  <h1>Spicy Lyrics Plus</h1>
  <p><a href="README.md" hreflang="en" lang="en">English</a> · <strong lang="zh-CN">简体中文</strong> · <a href="README.zh-TW.md" hreflang="zh-TW" lang="zh-TW">繁體中文</a></p>
  <p>更多歌词，更多语言，更沉浸的音乐体验。</p>
  <p>
    <a href="CHANGELOG.md"><img alt="版本 0.5.1" src="https://img.shields.io/badge/Version-0.5.1-835bd4?style=flat-square&amp;labelColor=29233b"></a>
    <a href="docs/COMPATIBILITY.md"><img alt="渲染器基线 6.5.10" src="https://img.shields.io/badge/Spicy%20Lyrics-6.5.10-835bd4?style=flat-square&amp;labelColor=29233b"></a>
    <a href="LICENSE-SCOPE.md"><img alt="AGPL-3.0-only" src="https://img.shields.io/badge/License-AGPL--3.0--only-835bd4?style=flat-square&amp;labelColor=29233b"></a>
  </p>
  <p><a href="#安装">安装</a> · <a href="docs/RELEASE.md#download">下载</a> · <a href="#歌词体验">歌词体验</a> · <a href="#日常操作">日常操作</a> · <a href="docs/INSTALL.zh-CN.md">使用文档</a></p>
</div>

**Spicy Lyrics Plus 是 Spotify 桌面版的独立歌词扩展。** 逐字跟唱，用专辑封面生成动态背景，自动匹配多来源歌词，并可切换十种界面语言。

<p align="center"><img src="assets/media/party-monster-playback-zh-CN.webp" width="860" alt="简体中文界面中 Party Monster 的 Bloom 全屏逐字歌词"></p>
<p align="center"><a href="https://open.spotify.com/track/6g47PHDHAHicbjbBlPQSAJ">Party Monster — The Weeknd</a> · Apple Music 逐字歌词</p>

<p align="center"><img src="assets/media/bi-shang-guan-playback-zh-CN.webp" width="860" alt="简体中文界面中《壁上观 - DJ亚明版》的 Bloom 全屏逐字歌词"></p>
<p align="center"><a href="https://open.spotify.com/track/6jVMjyKSofa7zZX9tmAvaW">壁上观 - DJ亚明版 — 邓寓君（等什么君）</a> · QQ 音乐逐字歌词</p>

## 歌词体验

| 你可以做什么 | 使用方式 |
| --- | --- |
| **跟着歌曲逐字唱** | 有逐字时间轴时，内置渲染器按字词或音节高亮。逐行歌词随播放推进，纯文本歌词静态显示。符合格式的 TTML 还可包含和声、对唱与罗马音。 |
| **按喜好布置歌词页** | 可使用普通歌词页、影院、全屏和紧凑模式。Plus 内置 Spring 和 Bloom 渲染器、动态背景，以及布局、字体和播放设置。[原版演示与指南](https://github.com/Spikerko/spicy-lyrics/tree/6.5.10) |
| **边看歌词边控制播放** | 在歌词界面播放、暂停、切歌或查看播放队列。 |
| **使用熟悉的界面语言** | Plus 的设置、按钮提示、歌词管理器和诊断支持多语言。设置可用当前语言和英文搜索，语言默认跟随 Spotify，也可即时切换。歌词正文、歌名和艺人保留来源文字。 |
| **使用自己的歌词** | 在原版「歌词管理器」临时导入 TTML，或把它保存到本地库。手工导入及手动指定的歌词始终优先于 Plus 自动匹配。 |

界面支持英语、简体中文、繁体中文、日语、韩语、俄语、西班牙语、德语、法语和巴西葡萄牙语。

<p align="center"><img src="assets/media/settings-zh-CN.png" width="860" alt="Plus 简体中文设置界面"></p>

## 如何选择歌词

Plus 默认使用质量优先策略，自动查询所有可用来源。TTML 导入和手动选择优先。查询在线歌词时核对录音版本、艺人和时长。

| 策略 | Plus 何时寻找替代歌词 |
| --- | --- |
| **质量优先**（默认） | 先显示首个可靠结果，其他来源返回后再择优。逐字优先于逐行和纯文本，同等同步等级优先采用按 Spotify 曲目 ID 精确匹配的结果。 |
| **上游优先** | 先查已启用的 Spicy Lyrics 上游服务，再尝试 LRCLIB 和已启用的助手来源。 |
| **第三方优先** | 对通过校验的候选按所设来源顺序选择，同时保护手动歌词。 |

扩展直接查询 LRCLIB，Spicy Lyrics 上游继续使用[原版 6.5.10 查词链路](docs/LYRICS-PIPELINE.md)。[本地助手](docs/HELPER.md)运行后会自动加入网易云音乐、酷狗和 QQ 音乐。[歌词源支持与限制](docs/PROVIDERS.md)

## 安装

请使用 Spotify 桌面版。Plus v0.5.1 已在 **Apple 芯片的 macOS** 上实机验证。Windows、Linux 和 Intel macOS 尚待实机验证。

### 步骤 1 — 安装 Spicetify

已安装 Spicetify 的用户可跳过。首次安装 Spotify 时，请先打开并登录，再运行安装命令。

**Windows · PowerShell**

```powershell
iwr -useb https://raw.githubusercontent.com/spicetify/cli/main/install.ps1 | iex
```

**macOS / Linux · 终端**

```sh
curl -fsSL https://raw.githubusercontent.com/spicetify/cli/main/install.sh | sh
```

Linux 上请使用 Spicetify 支持的 Spotify 安装包。Snap 用户需换用受支持的安装包。[Spicetify Linux 指南](https://spicetify.app/docs/getting-started#linux)

### 步骤 2 — 安装 Marketplace

Spotify 中已有 **Marketplace** 入口，或打算从 GitHub Releases 安装 Plus，可跳到步骤 3。步骤 1 的脚本也可能提示安装 Marketplace。

**Windows · PowerShell**

```powershell
iwr -useb https://raw.githubusercontent.com/spicetify/marketplace/main/resources/install.ps1 | iex
```

**macOS / Linux · 终端**

```sh
curl -fsSL https://raw.githubusercontent.com/spicetify/marketplace/main/resources/install.sh | sh
```

### 步骤 3 — 安装 Spicy Lyrics Plus

打开 **Marketplace** → **Extensions** → 搜索 **Spicy Lyrics Plus** → **Install** → **Reload now**。

Marketplace 通过 GitHub 的 `spicetify-extensions` 主题发现扩展，本仓库已可通过该主题搜到。如果客户端没有显示条目，可用 [GitHub Releases](https://github.com/luolisen/spicy-lyrics-plus/releases/tag/v0.5.1) 安装。请选择一种安装方式。从旧版切换时，请先看步骤 5 的迁移说明。

如果刚装好 Spicetify 并跳过了 Marketplace，请先执行 `spicetify backup apply`，再使用下方的发行包安装方式。

<details>
<summary>Windows · PowerShell</summary>

在空目录中运行。命令会下载并校验 v0.5.1，再执行安装。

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
<summary>macOS · 终端</summary>

在空目录中运行。命令会下载并校验 v0.5.1，再执行安装。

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
<summary>Linux · 终端</summary>

在空目录中运行。命令会下载并校验 v0.5.1，再执行安装。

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
<summary>手动安装</summary>

下载 [spicy-lyrics-plus.mjs](https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1/spicy-lyrics-plus.mjs)，与 [SHA256SUMS](https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1/SHA256SUMS) 核对 SHA-256。Windows 用 `Get-FileHash ./spicy-lyrics-plus.mjs -Algorithm SHA256`，macOS 用 `shasum -a 256 spicy-lyrics-plus.mjs`，Linux 用 `sha256sum spicy-lyrics-plus.mjs`。将校验后的模块复制到 `spicetify path userdata` 返回目录的 `Extensions` 文件夹，再运行下列命令。

```sh
spicetify config extensions spicy-lyrics-plus.mjs
spicetify apply
```

</details>

### 步骤 4 — 安装可选歌词助手

助手提供网易云音乐、QQ 音乐和酷狗音乐歌词源，需要 **Node.js 22 或以上**。Plus 会自动连接正在运行的兼容助手。Marketplace 安装主扩展，助手可单独安装。

下载并解压[独立助手包](https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1/spicy-lyrics-plus-0.5.1-helper.tar.gz)或[完整发行包](https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1/spicy-lyrics-plus-0.5.1.tar.gz)。[SHA-256 校验文件](https://github.com/luolisen/spicy-lyrics-plus/releases/download/v0.5.1/SHA256SUMS)

**macOS · 使用独立助手包**

```sh
./scripts/helper-macos.sh install
```

**macOS · 使用完整发行包**

```sh
./manage.sh helper install
```

**Windows / Linux / macOS · 前台运行**

在解压目录执行以下命令，并保持终端开启。

```sh
node dist/cn-lyrics-helper.mjs
```

### 步骤 5 — 开始使用

用命令或手动安装后，完全退出并重新打开 Spotify。播放歌曲，点击播放栏里的歌词按钮打开 Plus。首次使用时请阅读数据传输说明。如需接入 Spicy Lyrics 上游服务，选择「同意并启用」。Plus 默认以「质量优先」策略自动融合可用歌词源，LRCLIB 开箱可用。

**从旧版迁移**时，先通过原渠道停用原版 Spicy Lyrics 和 Plus 0.4.x 伴生扩展，再启用独立 Plus。macOS 完整包也可用 `./manage.sh install --replace-existing` 切换由 Spicetify 命令注册的旧扩展。

[迁移与回滚](docs/MIGRATION-0.5.0.md) · [卸载](docs/UNINSTALL.md) · [故障排查](docs/MARKETPLACE.md)

## 日常操作

| 入口 | 可以做什么 |
| --- | --- |
| **Spicy Lyrics Plus → 设置** | 调整渲染器、背景和播放选项，设置界面语言，用英文或当前语言搜索设置。 |
| **Plus 设置 → 歌词诊断与纠错** | 查看来源、同步类型、分数与拒绝原因。切换策略或来源排序、重搜、设置歌名或艺人别名、选择候选、清除本曲补全缓存，或按毫秒校准时间轴。 |
| **Plus 设置 → 歌词诊断与纠错** | 分别启用或关闭在线歌词、上游服务及本地助手，即时生效。 |
| **Spicy Lyrics Plus → 歌词管理器** | 管理本地 TTML 导入。单首歌不齐可用 Plus 的单曲时间轴校准。一批歌曲出现同样偏移时，可用原版播放偏移设置。 |

诊断面板会区分无歌词和网络错误。手动选择 DJ 版、混音版或变速版时，先确认候选对应当前录音，再试听核对时间轴。

## 兼容性、数据与反馈

本项目是基于 [Spicy Lyrics 6.5.10](https://github.com/Spikerko/spicy-lyrics/tree/6.5.10) 的非官方独立派生版本，内置 Spring 和 Bloom 渲染器。

- 已在 **macOS ARM64** 验证 Spotify **1.3.9.2055** 和 Spicetify **2.46.7**。Windows、Linux 和 Intel macOS 提供安装步骤，待桌面实测。详见[测试报告](docs/STANDALONE-TESTS.md)、[兼容性](docs/COMPATIBILITY.md)和[迁移与回滚](docs/MIGRATION-0.5.0.md)。
- 启用上游后，Plus 会向 `https://api.spicylyrics.org/query` 发送当前 Spotify 访问令牌和曲目 ID，执行原版查询。LRCLIB 和可选本机助手接收曲目信息。歌词缓存和设置保存在本机。[来源审计](docs/RELEASE-AUDIT.md) · [安全说明](SECURITY.md)
- Plus 相关问题请提交到 [GitHub Issues](https://github.com/luolisen/spicy-lyrics-plus/issues)。原版渲染、界面和 TTML 格式见 [Spicy Lyrics 指南](https://guides.spicylyrics.org/s/guides)。[版本记录](CHANGELOG.md) · [AGPL-3.0-only](LICENSE-SCOPE.md) · [第三方署名](THIRD_PARTY_NOTICES.md)
