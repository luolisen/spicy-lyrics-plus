# 安装、更新与回滚

[English](INSTALL.md)

## macOS

1. 确认已装好的 Spotify、Spicetify 和 Spicy Lyrics 6.5.10 正常运行，并启用 Developer Mode。需要 Dock 收藏按钮时，在 Spicy Lyrics 设置中启用 Grouped View Controls。
2. 从源码构建时，在项目目录执行 `npm ci && npm test && npm run build`，使用 Node.js 22 或以上。已包含同版本 `dist/` 的发行包可跳过这一步。
3. 在同一目录执行 `./manage.sh install`。如只使用 LRCLIB，运行 `./manage.sh install --extension-only`，该模式会停止此前安装的伴生助手。阶段升级沿用已注册的扩展文件名。
4. 完全退出并重新打开 Spotify，在头像菜单检查两个开关和歌词诊断。若 Dock 按钮没有出现，检查原版 Grouped View Controls 是否已启用。

安装器只追加本扩展的配置项，首次安装时保留配置副本。从第二或第三阶段受管安装首次升级时会备份旧扩展和助手。内部文件名、设置键和 LaunchAgent 名称沿用旧版，以保留已有设置及回滚能力。

## Windows 和 Linux 手动参考

本阶段未在 Windows 或 Linux 桌面验证。两个构建产物共用，自动安装脚本仅支持 macOS。

1. 用 `spicetify path userdata` 查找 Spicetify 配置目录，把 `dist/spicy-lyrics-cn-fallback.mjs` 复制到该目录的 `Extensions`。手动升级前保留上一版文件。
2. 运行 `spicetify config extensions spicy-lyrics-cn-fallback.mjs` 和 `spicetify apply`，重开 Spotify。
3. 需要网易云、酷狗和 QQ 时，保持 `node dist/cn-lyrics-helper.mjs` 运行。助手只监听 `127.0.0.1:17846`，未启动时仍可使用 LRCLIB。分发构建时一并保留许可和署名文件。

## 回滚与卸载

- 临时停用可在 Spotify 头像菜单关闭对应开关。关闭**原版界面翻译**后，原版立即恢复英文。
- 回退到受管 0.3.0 时执行 `./manage.sh restore-phase3`，再完全退出并重开 Spotify。
- 回退到受管第二阶段时执行 `./manage.sh restore-phase2`，再完全退出并重开 Spotify。如需第一阶段且备份存在，可执行 `./manage.sh restore-phase1`。手动安装时可恢复此前保存的两个同版文件，再重新应用配置。
- 完整卸载前，在 Spotify DevTools 执行 `await window.SpicyLyricsPlus.prepareRollback()` 清理伴生缓存与偏好，再运行 `./manage.sh rollback` 并重开 Spotify。脚本同时移除本扩展的助手和自启动项，保留阶段备份。原版里手动导入的歌词不受清理影响。
- 手动卸载时，通过 `spicetify config extensions spicy-lyrics-cn-fallback.mjs-` 注销，执行 `spicetify apply`，停止助手并从 `Extensions` 移除对应文件，然后重开 Spotify。
