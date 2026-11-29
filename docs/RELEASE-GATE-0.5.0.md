# 0.5.0 公开发行审阅

## 授权

| 范围 | 证据和当前状态 |
| --- | --- |
| 源码派生及分发 | 原版 6.5.10 源码随 AGPL-3.0 发布。Plus 按 AGPL-3.0-only 发行项目代码并提供对应源码、上游和第三方署名。 |
| 原版查词和认证 | 用户确认已联络上游开发者并获许可。此次查阅未找到邮件原文，待核实是否明确覆盖 Plus 面向其他用户使用原版 `POST /query` 和 Spotify 访问令牌机制。真实请求通过表明接口可运行。 |
| 公开 Release、Marketplace、项目名称 | 待核实授权文字是否覆盖向其他用户公开分发、在 Spicetify Marketplace 上架和使用 **Spicy Lyrics Plus** 项目名称。候选包使用原创声波图标。设置截图裁到 Plus 设置框内，待随发布内容审批。 |
| 上游歌词使用及缓存 | 本机按 6.5.10 默认三天有效期读取，缓存独立。原版查词授权的缓存规则及过期副本是否需要主动删除待核实。歌曲正文、同步数据及专辑媒体的权利归相应权利人。 |

上游网站条款及开发者平台条款分别声明适用范围。两者用于了解各自服务，原版 Spicetify 查词授权应以原版服务条件和书面许可为准。另核对 Spotify 对桌面访问令牌的用途与披露要求。 [6.5.10 许可证](https://github.com/Spikerko/spicy-lyrics/blob/6.5.10/LICENSE) · [上游网站条款](https://spicylyrics.org/legal/terms?return_type=default) · [上游开发者平台条款](https://developers.spicylyrics.org/terms) · [Spotify 使用条款](https://www.spotify.com/legal/end-user-agreement/)

## 凭据与包体

- 原版上游是新安装中默认关闭的选项。启用并重启后，Plus 通过已有 Spotify 客户端授权接口获得当前访问令牌。歌词请求在 `SpicyLyrics-WebAuth` 请求头附令牌，初始化和刷新 Spicy Lyrics 会话在 `Authorization` 请求头附令牌。两者的目的地均为 `https://api.spicylyrics.org/query`。会话 `tk` 只在内存中处理。
- 查询实现禁用随请求携带浏览器 Cookie，并拒绝重定向。业务日志记录操作名和状态码。LRCLIB 和本地助手走独立的曲目元数据查询，发行包的 Marketplace 下载使用 GitHub 和 jsDelivr。
- 上游缓存的三天期限属于读取有效期。现有存储实现可以在缓存区保留过期文件直到覆盖或清除。诊断可清除当前曲目的缓存，分开保留用户导入。
- 预览取自隔离客户端中实际运行的设置面板，避开歌词、专辑封面、账号及个人库。完整发行包采用明确的文件白名单，附对应源码及许可证。Release 模块从 Marketplace 入口逐字节复制。助手安装和启动由用户独立发起。

[Plus 查询传输](../engine/src/utils/API/Query.ts) · [查词认证](../engine/src/utils/Lyrics/UpstreamLyrics.ts) · [会话操作](../engine/src/utils/SessionManager/operations.ts) · [缓存实现](../engine/src/modules/Store.ts) · [安全说明](../SECURITY.md)
