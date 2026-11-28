<div align="center">
  <img src="assets/brand/plus-256.png" width="100" height="100" alt="Spicy Lyrics Plus 声波图标">
  <h1>Spicy Lyrics Plus</h1>
  <p><a href="README.md" hreflang="en" lang="en">English</a> · <strong lang="zh-CN">简体中文</strong> · <a href="README.zh-TW.md" hreflang="zh-TW" lang="zh-TW">繁體中文</a></p>
  <p>更多歌词，更多语言，延续原版体验。</p>
  <p>
    <a href="CHANGELOG.md"><img alt="版本 0.4.1-rc.1" src="https://img.shields.io/badge/Version-0.4.1--rc.1-835bd4?style=flat-square&amp;labelColor=29233b"></a>
    <a href="docs/COMPATIBILITY.md"><img alt="已验证 Spicy Lyrics 6.5.10" src="https://img.shields.io/badge/Spicy%20Lyrics-6.5.10-835bd4?style=flat-square&amp;labelColor=29233b"></a>
    <a href="docs/STABILITY.zh-CN.md"><img alt="预发行" src="https://img.shields.io/badge/Status-prerelease-835bd4?style=flat-square&amp;labelColor=29233b"></a>
  </p>
  <p><a href="#安装">安装</a> · <a href="docs/RELEASE.md#download">下载</a> · <a href="#功能">功能</a> · <a href="docs/INSTALL.zh-CN.md">使用文档</a></p>
</div>

面向 Spotify 桌面客户端的非官方伴生扩展，通过 Spicetify 与 Spicy Lyrics 一起安装。项目有独立的版本和发行流程，Spicy Lyrics 继续负责渲染、视觉效果和原版设置。本项目独立维护，与 Spicy Lyrics、Spicetify 和 Spotify 无隶属关系。

## 功能

- **歌词补全**校验录音版本、合作艺人和时长。质量优先允许纯文本升级至逐行或逐字，逐行升级至逐字。另有原版优先和第三方来源排序。手动指定始终优先。
- **歌词诊断**显示来源、同步类型、匹配分数与拒绝原因。支持重查、指定候选、单曲校准和清理自动缓存。
- **界面国际化**覆盖 Plus 和已验证的 Spicy Lyrics 原版界面，共 10 种语言。两个入口共用语言偏好，默认跟随 Spotify。原版设置可用英文或当前语言搜索。关闭「原版界面翻译」立即恢复英文。歌词、时间轴和音乐元数据保留来源。
- **Dock 收藏按钮**把爱心移到设置齿轮旁，与原生「已点赞歌曲」同步。补全和 Dock 功能可以分别开关。

## 安装

已实际验证 **macOS ARM64、Spotify 1.3.9.2055、Spicetify 2.46.7、Spicy Lyrics 6.5.10**。Windows 与 Linux 有手动安装说明，尚未实机验证。更换上游版本前可查看[兼容性说明](docs/COMPATIBILITY.md)。

1. 确认 Spotify、Spicetify 与原版 Spicy Lyrics 正常运行。歌词刷新路径需要 Developer Mode。
2. 解压[预发行包](docs/RELEASE.md#download)，运行 `./manage.sh install`。可选本地助手需要 Node.js 22 或更新版本。`./manage.sh install --extension-only` 只使用 LRCLIB。
3. 完全退出并重新打开 Spotify。头像菜单提供诊断和各项独立开关。原版 Spicy Lyrics 设置也能选择语言。

从源码安装时，先运行 `npm ci && npm test && npm run build`。更新、手动安装、卸载与回滚见[安装指南](docs/INSTALL.zh-CN.md)。存在受管备份时可用 `./manage.sh restore-phase3` 回退到 0.3.0。

## 歌词源和本地数据

客户端直接查询 LRCLIB。可选助手只监听 `127.0.0.1:17846`，向网易云音乐、酷狗和 QQ 音乐发送查词所需的曲目元数据。Spotify 账户凭据留在客户端，歌词缓存在本机。[歌词源说明](docs/PROVIDERS.md) · [发行审计](docs/RELEASE-AUDIT.md) · [安全说明](SECURITY.md)

## 发行状态

首个公开预发行版通过了 30 项自动测试。0.4.1-rc.1 的桌面安装和长时间播放仍待实测。见[发行说明](docs/RELEASE.md)和[已验证的 0.4.0 环境](docs/COMPATIBILITY.md)。[版本记录](CHANGELOG.md) · [软件许可](LICENSE-SCOPE.md) · [第三方署名](THIRD_PARTY_NOTICES.md)
