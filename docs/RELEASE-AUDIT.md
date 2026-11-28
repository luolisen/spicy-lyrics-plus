# 0.4.0 发行审计

审阅日期为 2026-11-27。**2026-11-28 更新** 已确认项目软件采用 `AGPL-3.0-only`，公开署名 Spicy Lyrics Plus。冻结了 0.4.0 的运行时代码与既有用户配置。本文区分可验证的代码许可、服务接入条件与公开使用素材的权利。

**公开候选版说明。** 0.4.1-rc.1 只随包提供原创 Logo B。原版界面截图留在本地，候选版保留四个现有歌词接入，LRCLIB 客户端标识已补上公开项目地址和版本。下表记录 0.4.0 审计时的状态。第三方服务的访问及歌词权利取决于各服务的条件。

## 代码与品牌

- **软件许可与第三方出处。** 本阶段保留现有第三方声明和完整许可证文本。原版设置词条与 Dock 相关改编来自 AGPL-3.0 上游。QRC 解码器含 MIT 原件与 Beautiful Lyrics Reborn 的有界解压适配，后者标示服务器改动适用 AGPL-3.0-or-later。项目软件许可及公开署名以[授权范围](../LICENSE-SCOPE.md)为准。OpenCC 字表为 Apache-2.0，WanaKana、QRC 原版和 lrcmux 参考为 MIT，pako 带 MIT 与 Zlib。构建依赖 esbuild 为 MIT。[第三方署名](../THIRD_PARTY_NOTICES.md) · [上游许可证](https://github.com/Spikerko/spicy-lyrics/blob/1c02f47cd64ed8c34bb76dd8ff00755db9d1d66f/LICENSE) · [GNU 许可兼容说明](https://www.gnu.org/licenses/license-compatibility.en.html)
- **A 是本地品牌草案。** 底图取自官网的 SVG 图标，公开品牌授权未取得。A 的 SVG、32 px 和 256 px PNG 留在被忽略的本地目录，候选包排除 A。B 的声波与 Plus 图形为原创，README 采用 B。开发者 API 条款明确限制受其约束的应用在名称和图标中沿用该品牌。Plus 源码使用本地原版桥接，本阶段未发现独立调用 Spicy Lyrics Developers API 的实现。条款对本伴生扩展的适用范围、现名及上游界面素材的公开使用仍需确认。可以保留原品牌作为兼容性说明。[官网原图](https://spicylyrics.org/icon.svg) · [Spicy Lyrics 开发者条款](https://developers.spicylyrics.org/terms)
- **展示素材。** 实机截图使用原创中英词句、测试响应和原创封面，打包的动画无音轨。已人工查看画面，未发现真实歌词、真实封面、账户昵称、头像或凭据。原创测试内容的取材可追溯，画面仍呈现上游渲染器和界面，公开使用确认未取得。Spotify 的开发者品牌指南着重说明平台内容和标志的使用，不能视为本截图的许可。[展示素材说明](SHOWCASE.md) · [Spotify 使用条款](https://www.spotify.com/us/legal/end-user-agreement/) · [Spotify 品牌指南](https://developer.spotify.com/documentation/design)

## 歌词服务

| 本地实现 | 本次核查 | 公开发行前 |
| --- | --- | --- |
| LRCLIB | 官方文档允许匿名应用查询，要求带项目名称、版本及项目链接或邮箱，支持浏览器使用 `Lrclib-Client`。当前构建有客户端头，仍写作 0.3，缺少公共项目链接或邮箱。 | 在获得项目地址或联系方式后更新标识，保留限流退避。公开 API 可查不代表已获歌词再分发授权。[LRCLIB API 说明](https://lrclib.net/docs) |
| 网易云音乐 | `/api/search/get/web` 与 `/api/song/lyric/v1` 用于请求测试。已核对官方 App 公布的条款入口，本轮直连未取得条款全文。未找到这些接口供本项目公开分发的开发者许可。 | 确认第三方客户端的接入条件或调整公开构建中的来源。[网易云音乐服务条款](https://music.163.com/html/web2/service.html) · [官方 App 条目](https://apps.apple.com/cn/app/id590338362) |
| QQ 音乐 | 查歌与模板歌词使用匿名可响应的客户端接口。腾讯音乐协议要求同时遵守 QQ 音乐产品协议，并对未经授权的第三方工具作出限制。未找到本用法的公开授权。 | 核对产品接入和缓存条件，避免把匿名响应当作许可。[腾讯音乐服务协议](https://www.tencentmusic.com/zh-cn/protocol.html) |
| 酷狗 | 用歌曲查找及歌词下载接口，下载凭据来自候选响应。已检查公开用户条款。未证实有授权本项目使用这套接口的公开文档。 | 分别核对第三方访问和歌词版权。[酷狗公开服务条款](https://m.kugou.com/html/rule.html) |

BetterLyrics、lrc.red 和 Genius 在 0.4.0 中属于调研记录。当前发行候选未打包歌词缓存，未授权的数据源应先处理再公开开启。[来源实现记录](PROVIDERS.md)

## 本地助手与安全范围

实测监听仅绑定 `127.0.0.1:17846`。普通请求验证通过，Spotify Origin 预检 204，缺 Origin 403，缺查词参数 400，POST 405，未知路径 404。代码限定 Host 和 Origin，使用固定上游 URL，禁止跟随重定向，略过浏览器凭据，限制请求长度、曲目字段、并发和查词超时。KRC/QRC 解压按源码设有限制。依赖审计在测试时报告 0 项已知漏洞。

| 代码审阅项 | 条件与影响 | 本次验证与修复建议 |
| --- | --- | --- |
| 本机调用边界 | 浏览器来源头用于跨域边界，本机进程自行设置请求头。该服务不应视为针对本机任意进程的认证边界。可能产生额外查词与限流消耗。 | 确认仅回环监听及普通 Origin/Host 路径。保持端口本机专用。若将来扩展到其他客户端，先设计独立认证。 |
| 上游响应读入内存 | `getJson` 先调用 `response.text()` 再判断长度。超过预期的上游响应可能先占用较多内存。 | 源码确认。本期保留 0.4.0 基线。后续把大小限制移至流式读入阶段，并在隔离环境中增加正常边界回归。 |
| HTTP 入口异常边界 | 请求处理器在解析 URL 和完成响应时没有统一的兜底。异常输入或请求生命周期竞争可能影响助手可用性，实际影响未复现。 | 源码确认。建议在兼容修订中统一捕获边界异常、返回受控错误，并用普通拒绝路径保持回归验证。 |

辅助进程空闲采样 12 次，每 3 秒一次。CPU 显示约 0.0%，RSS 约 95.0 MiB。该读数没有覆盖网络查询峰值、长时泄漏与 Spotify GPU。运行与发行边界见 [安全说明](../SECURITY.md)。

## README 参考记录

本次从各仓库的默认 README 实际读取文本。取用的布局思路如下，素材均使用本项目的图标和实际画面。

- 极短的首屏品牌及下载、文档导航。[Zen Browser](https://github.com/zen-browser/desktop)
- 语言入口、平台状态以及可扫描的画面区。[LocalSend](https://github.com/localsend/localsend)
- 居中的项目标题、徽章和安装入口。[Best-README-Template](https://github.com/othneildrew/Best-README-Template)
- 双语入口和按模块说明的文档层级。[Apple Music-like Lyrics](https://github.com/amll-dev/applemusic-like-lyrics)
- 大幅产品画面、明确的客户端版本和独立的排故说明。[Spicy Lyrics](https://github.com/Spikerko/spicy-lyrics)
