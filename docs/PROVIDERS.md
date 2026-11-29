# 歌词源实现与上游核查

## 0.5.1 默认在线查询

质量优先会并发查询 LRCLIB、已获用户授权的 Spicy Lyrics 上游，以及已运行的本地助手。Plus 先显示首个通过校验的结果，其余查询完成后按同步等级和录音证据择优。手动导入及手选仍优先。试听中的歌词文字保留来源原文。

在 Spotify 1.3.9.2055 的 CEF 中，用现有助手实现的参数测试。LRCLIB 直接返回 HTTP 200；网易云搜索和取词响应缺少相符的 `Access-Control-Allow-Origin`，酷狗搜索的允许来源不匹配，QQ 搜索和取词预检缺少相符的允许来源。Spicetify 的 `CosmosAsync` 会附带 Spotify 会话信息，国产接口继续由助手独立查询。Marketplace 只安装扩展，助手可从完整包执行一次 `./manage.sh helper install`，运行后自动发现。 [Spicetify 网络接口说明](https://spicetify.app/docs/development/api-wrapper/methods/cosmos-async) · [助手安装](HELPER.md)

## 0.5.0 独立版

| 来源 | 处理 |
| --- | --- |
| 用户 TTML | 歌词管理器读取独立本地库，临时或持久导入均优先。旧库仅复制，保持原样。 |
| LRCLIB | 默认在线来源。按公开规范用 `Lrclib-Client` 标识 Plus、版本和项目地址，保留退避和严格录音匹配。 |
| 网易云、酷狗、QQ 音乐 | 保留现有接入，Plus 默认自动使用已运行的新旧本机助手，也可在设置中关闭。下文记录现有实现及各服务的公开授权状态。 |
| Spicy Lyrics 上游服务 | 可选来源。在 Plus 内直接沿用 6.5.10 的按 Spotify 曲目 ID 查询、登录认证、ObjPack 解包及来源署名。启用后重启生效。[接入说明](LYRICS-PIPELINE.md) |
| 原版专用动态封面签发服务 | 已移除签发调用。Spotify Canvas、传统封面及本机动态背景路径保留。 |

「上游优先」先查询已启用的上游，无可靠结果时按 LRCLIB、助手的顺序回退。质量优先并发比较同步精度，同精度优先上游。第三方优先按用户设置排序，无可靠第三方结果时回退到上游。DJ 版只有在歌曲的完整版本名、同名发行专辑及一秒以内的时长差逐项通过，且专辑明确署名艺人栏缺失的 DJ 时，才允许以专辑署名补足艺人证据。匹配和解析保留歌词文字与原时间轴，单曲手动校准除外。 [LRCLIB API](https://lrclib.net/docs.txt) · [0.4.0 歌词服务审计](RELEASE-AUDIT.md)

Spotify 自带歌词由 Spotify 客户端内部服务提供。独立 Plus 在自己的主界面和悬浮窗渲染上表来源，Spotify 的 Web API 没有可供该扩展使用的歌词端点。[Spotify Web API](https://developer.spotify.com/documentation/web-api) · [歌词管线差异](LYRICS-PIPELINE.md)

## 0.4.x 伴生版历史

下文保留原查词与兼容性研究记录。

## SpotXero 源码审计

已获取 MIT 源码，提交 `216ba3ef55e6f5cea27688f06e36d469eaa96374`。[源代码](https://github.com/s1ddhants1/spotxero/tree/216ba3ef55e6f5cea27688f06e36d469eaa96374/app/src/main/kotlin/app/spotxero/hooks/lyrics)

| 来源 | SpotXero 的实现 | Mac 版处理 |
| --- | --- | --- |
| BetterLyrics | 旧地址 `lyrics-api.boidu.dev/getLyrics`，发送 `s/a/al/d` 和客户端标识，解析返回的 TTML。会尝试去掉专辑或精简标题。 | [公开文档](https://docs.betterlyrics.org/docs/authentication) 现用 `api.betterlyrics.org`，缓存命中可匿名读取。以目标曲完整元数据请求公开地址实测 401，且响应契约没有可供复核的候选曲目标识，本版未启用。 |
| LRCLIB | 匿名 `GET /api/get` 传 `track_name/artist_name/album_name/duration`，再用 `/api/search?q=…`。搜到的结果先取有同步的条目，再取纯文本。 | 使用 [公开匿名接口](https://lrclib.net/docs) 的 `/api/search?track_name=…&artist_name=…`，带客户端标识并逐条校验。目标曲实测具有完整两位艺人和准确时长的逐行条目。当前 API 还提供独立的 Lyricsfile YAML 逐字字段，本版尚未读取。 |
| lrc.red | `/search.json?q=…` 按标题、艺人、时长计分，取 ISRC 的 `/s/{isrc}.lrc`，可从 `.json` 读取文件地址。发送 `X-Client-ID`。 | [公开 API](https://lrc.red/api) 还提供 TTML，要求客户端标识含联系信息、显示歌词时明确署名和链接。保留作研究来源。 |
| 酷狗 | `lyrics.kugou.com/search` 使用 `ver/man/client/keyword/duration`，选时长最接近的候选。下载用 `id/accesskey/fmt=lrc/charset`，Base64 解码。 | `krcs.kugou.com/search` 的移动端搜索经本机验证，下载保留 `id/accesskey`，先尝试 `fmt=krc` 再尝试 `lrc`。对照 lrcmux 的 MIT 格式实现解码 KRC。 |
| 网易云 | `/api/cloudsearch/pc` 用 `s/type/offset/limit=1`，发送 `os=pc` 设备标记。取首条 ID，`/api/song/lyric` 读取 LRC 和翻译。 | 匿名实测 `/api/search/get/web` 和 `/api/song/lyric/v1?id=…&lv=-1&yv=-1`，先校验候选，优先 YRC。目标 ID `1964850580` 成功返回过 LRC，也发生过超时。 |
| Genius | 匿名网页搜索 `genius.com/api/search/song?per_page=5&q=…`，再读取网页歌词容器。遇到拦截时尝试 lyrics.ovh，输出无时间轴文本。 | 研究参考。本机请求曾收到 HTTP 403。该实现没有定时数据，本扩展未启用。 |
| QQ 音乐 | 此 SpotXero 提交没有 QQ 独立源。 | 用 Lyrimuse 采用的 `shc.y.qq.com/soso/fcgi-bin/client_search_cp` 核对候选，再用 Reborn 的 `u.y.qq.com/cgi-bin/musicu.fcg`、`GetPlayLyricInfo` 和 `songID/qrc/crypt`。独立回查中曾返回逐行。第三阶段实测 `275626620`、`367883412` 返回可渲染的逐字结果。原始 QRC 解码器为 MIT，随包文件是 Reborn 的有界解压改编。许可和改编出处见[第三方署名](../THIRD_PARTY_NOTICES.md)。 |

SpotXero 默认顺序为 Spicy Lyrics → BetterLyrics → lrc.red → LRCLIB → 酷狗 → 网易云 → Genius。它为同一曲目合并进行中的查找，单线程预取，逐源串行回退。连接与读取超时分别为 3.5 秒、4 秒，等待共用任务的一条路径最长等 15 秒。它解析普通及扩展 LRC 的行/词时标和 TTML 的 `p/span` 开始时间，最终生成 Spotify Android 的歌词 protobuf。解析缓存最多 50 项，持久层另有内存 LRU 60 项和约 300 个磁盘文件，按文件日期修剪。曲目 ID 和标题/艺人/专辑键都可命中。Mac 版采用并行查找、严格匹配和独立 TTML 缓存。

## 其他源码和许可

Beautiful Lyrics Reborn、Lyricify Lyrics Helper 和 Lyrimuse 分别以 AGPL-3.0、Apache-2.0 和 GPL-3.0 审阅。它们提供歌词接口及格式行为参考。随包的第三方原件或改编及对应许可见 [第三方署名](../THIRD_PARTY_NOTICES.md)。

- [Beautiful Lyrics Reborn 源码](https://github.com/yeahnangua/beautiful-lyrics-reborn/tree/cf7d879757b66a89e36c7be880403dd6fa12d4b7)
- [Lyricify Lyrics Helper 源码](https://github.com/WXRIW/Lyricify-Lyrics-Helper/tree/3fc579b029c24a1f54ebb2fd002ee3624c85c7e7)
- [Lyrimuse 源码](https://github.com/Yudaotor/lyrimuse/tree/9d74d785be00faca056bc9b5b1575abe7b7820ea)

Spotify 客户端集成在本机 Spicetify 2.46.7 验证。覆写原版歌词沿用 6.5.10 的公开调试接口、Local DB 和原版刷新回调。原版 DOM 中的歌词署名在该路径上是 Local DB，伴生诊断显示实际提供方。原版更新后应重新验证这些入口。

- [Spicy Lyrics 公开接口](https://github.com/Spikerko/spicy-lyrics/blob/6.5.10/src/utils/expose.ts)
- [Spicy Lyrics 查词顺序](https://github.com/Spikerko/spicy-lyrics/blob/6.5.10/src/utils/Lyrics/fetchLyrics.ts)
- [Spicetify 2.46.7 菜单实现](https://github.com/spicetify/cli/blob/v2.46.7/src/jsHelper/spicetifyWrapper/menus.js)
