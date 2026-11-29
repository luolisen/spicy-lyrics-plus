# 安装 Spicy Lyrics Plus 0.5.0

## Marketplace 安装

在已安装 Spicetify Marketplace 的 Spotify 桌面版中，打开 **Extensions**，搜索 **Spicy Lyrics Plus**，点击 **Install** 后选择立即重新加载。已有原版或手动安装的 Plus 时，先通过原安装渠道注销并重新加载。[Marketplace 故障排查](MARKETPLACE.md)

## GitHub Releases 手动安装

1. 使用 Spotify 桌面版，并按 [Spicetify 安装指南](https://spicetify.app/docs/getting-started) 完成配置。
2. 从 [GitHub Releases](https://github.com/luolisen/spicy-lyrics-plus/releases) 下载并解压 0.5.0 完整包。若从源码构建，在目录中运行 `npm ci && npm run build`。
3. macOS 执行 `./manage.sh install`。若此前安装过原版 Spicy Lyrics 或 Plus 0.4.x，执行 `./manage.sh install --replace-existing`，把扩展注册切换至独立 Plus。
4. 完全退出并重开 Spotify。播放栏有 Plus 歌词按钮，头像菜单有 **Spicy Lyrics Plus** 设置入口。独立版无需安装原版，也无需开启原版 Developer Mode。

**Windows、Linux** 可把 `builds/spicy-lyrics-plus.mjs` 放进 `spicetify path userdata` 显示的目录下的 `Extensions`。先记录当前注册项，注销已启用的旧版，再执行 `spicetify config extensions spicy-lyrics-plus.mjs` 和 `spicetify apply`，然后重启。Windows、Linux 和 Intel Mac 尚待桌面实测。

Plus 默认查询 LRCLIB，并自动使用已经运行的本地助手。macOS 新装时可用 `./manage.sh install --with-helper` 一次安装两项，助手需要 Node.js 22 或以上。已经在运行 0.4.x 助手的用户可以沿用。可在「歌词诊断与纠错」关闭本地歌词助手。[助手安装说明](HELPER.md)

要使用原版查询链路，在「歌词诊断与纠错」开启「Spicy Lyrics 上游服务」后重启 Spotify。该路径会用当前 Spotify 登录令牌向 Spicy Lyrics 上游服务发出请求。关闭同一开关后重启可停用。[上游请求与缓存说明](LYRICS-PIPELINE.md)

macOS 回滚执行 `./manage.sh rollback`，卸载执行 `./manage.sh uninstall`，之后重启 Spotify。若曾安装助手，可用 `./manage.sh helper uninstall` 单独停用。原版的配置和歌词库会保留，具体复制和回滚规则见[数据迁移](MIGRATION-0.5.0.md)。
