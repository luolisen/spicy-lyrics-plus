# Uninstall and rollback / 卸载与回滚

For a quick reversal, turn off the affected feature in Spotify's avatar menu. You can disable original UI translation, lyrics fallback or the Dock Like button independently. This preserves the installation and existing choices.

For a version rollback on a managed macOS installation, run `./manage.sh restore-phase3` from the candidate folder, then quit and reopen Spotify. It restores the retained 0.3.0 bundle and helper. Earlier backups use `restore-phase2` or `restore-phase1` when present.

For a full uninstall, first decide whether to retain Plus preferences and the local cache for a later reinstall. To remove them as well, run `await window.SpicyLyricsPlus.prepareRollback()` in Spotify DevTools. Then run `./manage.sh rollback` and quit and reopen Spotify. Check the Plus entry has been removed from the Spicetify extension list and that the auxiliary listener is gone.

macOS 下从头像菜单独立关闭功能，可保留配置继续观察。版本回退使用 `./manage.sh restore-phase3`，完全退出并重开 Spotify。仅在希望同时移除 Plus 偏好和缓存时，先执行 DevTools 清理命令。完整卸载执行 `./manage.sh rollback` 并重开 Spotify。Windows/Linux 手动移除方式见 [安装指南](INSTALL.zh-CN.md)。
