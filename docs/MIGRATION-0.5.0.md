# 0.5.0 standalone migration and rollback

1. Save the current Spicetify extension list (`spicetify config extensions`). On macOS, use `./manage.sh install --replace-existing` only when switching from the original renderer or the 0.4.x companion. It deregisters the two legacy entry names while keeping their installed files. Do not run two renderers in one Spotify session.
2. At first startup, Plus copies the original settings, UI state and song offsets from `SL:` into the independent `SLP:` namespace. Original Developer Mode and version bookkeeping are ignored. The Plus language preference, strategy, source ordering, manual picks, aliases, offsets and eligible unexpired companion cache can migrate. Each destination already set by Plus takes precedence.
3. Persistent TTML imports are copied from the original IndexedDB database `spicylyrics` to `spicylyricsplus`. The migration reads the original store and copies entries missing in the destination. Temporary companion staging records and temporary TTML previews are skipped. Offline online-source payloads retain their original cache scope.
4. To roll back on macOS, run `./manage.sh rollback` and restart Spotify. This restores the previous extension registrations. Uninstall the optional 0.5.0 helper independently. Both lyrics libraries and both sets of preferences remain intact. New 0.5.0 imports are not automatically transferred back to 0.4.x. Use the Plus Lyrics Manager to export any file you want to import in the old version.

本次迁移只读取旧数据，写入独立命名空间和歌词库。切回旧版时，旧配置及歌词库可以继续使用。若要带回迁移后新增的 TTML，可在 Plus 歌词管理器导出，再导入旧版。
