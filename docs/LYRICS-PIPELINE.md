# Spicy Lyrics 6.5.10 歌词链路迁移

原生客户端（非整合版）为原版 Spicy Lyrics 加 Plus 伴生扩展。Plus 发行版为独立整合的客户端。两者均使用自己的歌词视图。Spicy Lyrics 上游服务可返回多个来源，响应中的 Spotify 来源与 Spotify 自带歌词页面是独立的显示途径。

## 接入前的差异

| 环节 | 原生客户端（非整合版） | 独立化时的变化 |
| --- | --- | --- |
| 启动 | `app.tsx` 初始化原版会话，`SessionManager` 负责创建、续期、Ping 和重试。 | 启动调用、会话模块和通用 API 查询模块被移除。 |
| 查词认证 | `Platform.ts` 从当前 Spotify 登录取得访问令牌。`fetchLyrics.ts` 的查词使用它，收到操作层 401 时只尝试一次换新令牌。启动时的 Spicy Lyrics 会话令牌存在内存，仅用于其会话操作。 | Spotify 令牌解析代码仍在，查词入口改为第三方元数据匹配。 |
| 曲目与解析 | `fetchLyrics.ts` 从 Spotify URI 取曲目 ID。`Query.ts` 通过 `POST /query` 查询 `lyrics` 操作并取编号 `0` 的结果，成功后用 `SLObjPack` 解包。 | `Query` 和熔断器被移除，原版解包器和渲染器仍在。 |
| 缓存与回退 | 本地手动 TTML 优先，原版缓存之后再联网。操作层 503 进入原版排队重试，404 转入伴生扩展回退。 | 保留本地歌词、第三方缓存和重试控制器，上游缓存及 503 的入口被移除。 |

[原版查词](https://github.com/Spikerko/spicy-lyrics/blob/6.5.10/src/utils/Lyrics/fetchLyrics.ts#L403-L555) · [查询传输](https://github.com/Spikerko/spicy-lyrics/blob/6.5.10/src/utils/API/Query.ts) · [Spotify 令牌来源](https://github.com/Spikerko/spicy-lyrics/blob/6.5.10/src/components/Global/Platform.ts) · [会话操作](https://github.com/Spikerko/spicy-lyrics/blob/6.5.10/src/utils/SessionManager/operations.ts)

## 本次迁移

- 直接移入 6.5.10 的查询、熔断器和会话模块。置入独立缓存命名空间并保留原版默认的三天查词有效期。版本化的远程前端加载由 Plus 自建产物承担，API 客户端仍使用编译时的上游协议和配置基线。
- Plus 产品版本为 0.5.0，内置查询协议对应 6.5.10。隔离 Spotify 使用当前登录执行同一曲目请求时，协议字段填 0.5.0 得到 HTTP 400 `Invalid Request`，填实际迁入的 6.5.10 得到 HTTP 200、歌词操作 200 和 ObjPack 负载。此路径使用原版运行时的 Spotify 登录令牌，认证值不进入日志、缓存、源码或发行包。
- 歌词候选直接从 ObjPack 解包后交给 Plus 原版派生渲染器。`src/spicy-upstream.mjs` 接住现有的歌词清洗和单曲偏移，保留原文、精度、背景唱段和上游署名。保护手动 TTML 和手选。质量优先在同精度下选上游，第三方逐字可以升级上游逐行。实际无可用结果时沿用第三方回退和原版排队控制器。
- 0.5.0 的上游开关位于「歌词诊断与纠错」，更改后重启 Spotify。0.5.1 在首次打开歌词页面时直接说明令牌和曲目 ID 的传输。用户授权后，当场开始查词和上游会话；撤销后终止上游请求和会话定时器。过去已保存的授权或拒绝选择会保留。

[Plus 查询传输](../engine/src/utils/API/Query.ts) · [原版链路接线](../engine/src/utils/Lyrics/UpstreamLyrics.ts) · [选择策略](../engine/src/plus/lyrics.mjs) · [相应源码许可证](../LICENSE)

## 运行证据

前次冷缓存使用相同 33 个 Spotify 曲目 ID。原生客户端（非整合版）的主界面与悬浮窗均有 31 首显示歌词。旧 Plus 发行版均为 22 首。九首缺失均为经上游返回的 Apple Music 歌词。两边都成功的 22 首中，旧 Plus 有 1 首精度更高、16 首持平、5 首更低。

已安装原版的扩展入口指向官方加载器。在原生客户端（非整合版）此前使用的隔离 Spotify HTTP 缓存中，找到两份官方 `spicy-lyrics@6.5.10.mjs` 记录。按 Chromium Simple Cache 格式读取，校验 CRC，再解开 Brotli，两份构建的 SHA-256 均为 `69e680036ed12f3db89a7bb0ea8d97107175810fecc732051088ab3026aff34f`。这个实际构建与标签源码均使用相同的 `/query`、`SpicyLyrics-WebAuth`、会话创建与续期及原版歌词缓存。官方公开加载器复核时提供的是 6.6.0。Plus 随包使用 6.5.10 派生源码。
