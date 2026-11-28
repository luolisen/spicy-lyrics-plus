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
  <p><a href="#安装">安装</a> · <a href="docs/RELEASE.md#download">下载</a> · <a href="#歌词体验">歌词体验</a> · <a href="#日常操作">日常操作</a> · <a href="docs/INSTALL.zh-CN.md">使用文档</a></p>
</div>

**Spicy Lyrics Plus 为 Spotify 桌面版提供更完整的歌词体验。** 打开动态歌词页，切换影院或全屏，在有逐字时间轴时跟唱。Plus 补充更多歌词来源，提供十种界面语言，也能手动修正缺失、错配或不同步的歌词。

Plus 是独立的非官方 Spicetify 扩展，与 [Spicy Lyrics](https://github.com/Spikerko/spicy-lyrics/tree/6.5.10) 搭配使用。歌词渲染、背景和动画由 Spicy Lyrics 提供。Plus 把补全结果送入同一个歌词界面，保留已有的视觉设置。

## 歌词体验

| 你可以做什么 | 使用方式 |
| --- | --- |
| **跟着歌曲逐字唱** | 有逐字时间轴时，Spicy Lyrics 按字词或音节高亮。逐行歌词随播放推进，纯文本歌词静态显示。符合格式的 TTML 还可包含和声、对唱与罗马音。 |
| **按喜好布置歌词页** | 可使用普通歌词页、影院、全屏和紧凑模式。Spicy Lyrics 提供 Spring 和 Bloom 渲染器、动态背景，以及布局、字体和播放设置。[原版演示与指南](https://github.com/Spikerko/spicy-lyrics/tree/6.5.10) |
| **边看歌词边控制播放** | Spicy Lyrics 提供播放控件、队列和下一首预览。启用「分组视图控件」后，Plus 将封面爱心移到设置齿轮旁，与 Spotify「已点赞歌曲」同步。 |
| **使用熟悉的界面语言** | Plus 可翻译自身控件，以及已覆盖的 Spicy Lyrics 设置、按钮提示和歌词管理器。设置可用当前语言和英文搜索，语言默认跟随 Spotify，也可即时切换。歌词正文、歌名和艺人保留来源文字。 |
| **使用自己的歌词** | 在原版「歌词管理器」临时导入 TTML，或把它保存到本地库。手工导入及手动指定的歌词始终优先于 Plus 自动匹配。 |

界面支持英语、简体中文、繁体中文、日语、韩语、俄语、西班牙语、德语、法语和巴西葡萄牙语。

## 如何选择歌词

Spicy Lyrics 可加载本地导入、社区制作的 TTML 和原版支持的歌词服务。Plus 按所选策略处理结果，寻找替代歌词时核对录音版本、艺人和时长，优先采用可靠的时间轴。低置信度结果可在诊断中手动确认。

| 策略 | Plus 何时寻找替代歌词 |
| --- | --- |
| **质量优先**（默认） | 补齐缺失歌词，并允许用准确匹配的逐行或逐字歌词升级纯文本，或用逐字升级逐行。 |
| **原版优先** | 在 Spicy Lyrics 明确无歌词时检索第三方来源。 |
| **第三方优先** | 对通过校验的候选按所设来源顺序选择，同时保护手动歌词。 |

扩展直接查询 LRCLIB。可选本地助手提供网易云音乐、酷狗和 QQ 音乐。[歌词源支持与限制](docs/PROVIDERS.md)

## 安装

1. 使用 **Spotify 桌面版**。按 [Spicetify 安装指南](https://spicetify.app/docs/getting-started) 配置，再到 Marketplace → Extensions 安装 **Spicy Lyrics**。播放一首歌确认原版歌词页能打开，并启用 Spotify Developer Mode 供原版歌词刷新使用。
2. 下载并解压[预发行包](docs/RELEASE.md#download)，在目录中运行 `./manage.sh install`。可选本地助手需要 Node.js 22 或更新版本。仅使用 LRCLIB 时运行 `./manage.sh install --extension-only`。
3. 完全退出并重新打开 Spotify。打开 Spicy Lyrics，在 Spotify 头像菜单中查看 Plus 功能。要显示 Dock 爱心，请在原版设置开启「分组视图控件」。

若下载的是源代码，先运行 `npm ci && npm test && npm run build`。[安装与回滚](docs/INSTALL.zh-CN.md)涵盖升级及 Windows、Linux 手动设置。[卸载说明](docs/UNINSTALL.md)

## 日常操作

| 入口 | 可以做什么 |
| --- | --- |
| **Spicy Lyrics → 设置** | 调整渲染器、背景和播放选项，设置界面语言，用英文或当前语言搜索设置。 |
| **Spotify 头像 → 歌词诊断** | 查看来源、同步类型、分数与拒绝原因。切换策略或来源排序、重搜、设置歌名或艺人别名、选择候选、清除本曲补全缓存，或按毫秒校准时间轴。 |
| **Spotify 头像 → Plus 开关** | 独立启用或关闭歌词补全、Dock 收藏和原版界面翻译。 |
| **Spicy Lyrics → 歌词管理器** | 管理本地 TTML 导入。单首歌不齐可用 Plus 的单曲时间轴校准。一批歌曲出现同样偏移时，可用原版播放偏移设置。 |

诊断面板会区分无歌词和网络错误。手动选择 DJ 版、混音版或变速版时，先确认候选对应当前录音，再试听核对时间轴。

## 兼容性、数据与反馈

- 实机验证基线为 **Plus 0.4.0、macOS ARM64、Spotify 1.3.9.2055、Spicetify 2.46.7、Spicy Lyrics 6.5.10**。**0.4.1-rc.1** 通过 30 项自动测试，候选版安装、长时间播放、Windows、Linux 以及独立歌词弹窗仍待实测。[兼容性](docs/COMPATIBILITY.md) · [发行说明](docs/RELEASE.md)
- 查词会向选用的来源发送曲目信息。可选助手只监听 `127.0.0.1:17846`，Spotify 凭据留在客户端，补全缓存保存于本机。[来源审计](docs/RELEASE-AUDIT.md) · [安全说明](SECURITY.md)
- Plus 相关问题请提交到 [GitHub Issues](https://github.com/luolisen/spicy-lyrics-plus/issues)。原版渲染、界面和 TTML 格式见 [Spicy Lyrics 指南](https://guides.spicylyrics.org/s/guides)。[版本记录](CHANGELOG.md) · [AGPL-3.0-only](LICENSE-SCOPE.md) · [第三方署名](THIRD_PARTY_NOTICES.md)
