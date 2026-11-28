# Installation and rollback

[简体中文](INSTALL.zh-CN.md)

## Install or update on macOS

1. Confirm Spicetify and Spicy Lyrics 6.5.10 are already working in Spotify and Developer Mode is enabled. Enable Grouped View Controls in Spicy Lyrics if you want the Dock button.
2. With Node.js 22 or later, run `npm ci && npm test && npm run build` from the source directory. Skip this build when using a package containing the matching `dist/` files.
3. Run `./manage.sh install` from that same directory. To use LRCLIB only, pass `--extension-only`. This also stops a previously installed helper. An existing extension registered under the legacy filename is updated in place.
4. Quit Spotify completely and reopen it. Open the avatar menu to confirm the two toggles and diagnostics appear. A missing Dock button can mean Grouped View Controls is off in Spicy Lyrics settings.

The installer appends only this extension to the Spicetify configuration and writes a first-install configuration snapshot. It backs up a recognized managed phase 2 or phase 3 installation on the first upgrade. It uses the existing legacy names for the deployed extension, helper and settings to preserve upgrades and rollback.

## Manual Spicetify setup for other platforms

The manual steps use the same builds. Windows and Linux have no automated installer and were not validated on a running desktop in this phase.

1. Locate the config root with `spicetify path userdata`. Copy `dist/spicy-lyrics-cn-fallback.mjs` into its `Extensions` directory. Keep the previous managed file if you are upgrading manually.
2. Run `spicetify config extensions spicy-lyrics-cn-fallback.mjs` and `spicetify apply`. Reopen Spotify.
3. For the three helper providers, keep `node dist/cn-lyrics-helper.mjs` running. It binds only to `127.0.0.1:17846`. Running without it still permits LRCLIB. Keep the package’s notices with the two bundles when redistributing them.

## Disable, roll back or uninstall

- To temporarily disable a feature, toggle it off in the avatar menu. Turning off **Translate UI** immediately restores the original Spicy Lyrics English interface.
- To restore the managed 0.3.0 release, run `./manage.sh restore-phase3` and reopen Spotify.
- To return a previous managed install to phase 2, run `./manage.sh restore-phase2` and reopen Spotify. If available, `./manage.sh restore-phase1` restores the earlier backup. For manual installations, restore the two previous bundle files and apply the Spicetify configuration. Keep the new bundles if you plan to re-upgrade.
- To remove the extension and its own persistent preferences, open Spotify Developer Tools and run `await window.SpicyLyricsPlus.prepareRollback()`. Then run `./manage.sh rollback` on macOS and reopen Spotify. This also removes the local LaunchAgent. The installer keeps existing backups.
- For manual removal, run `spicetify config extensions spicy-lyrics-cn-fallback.mjs-` followed by `spicetify apply`. Stop the helper, remove the managed extension file from `Extensions` and reopen Spotify. The DevTools cleanup preserves lyrics manually imported into Spicy Lyrics.
