# Install Spicy Lyrics Plus

[简体中文](INSTALL.zh-CN.md)

## Marketplace

Open Spotify Desktop with Spicetify Marketplace installed. In **Extensions**, search for **Spicy Lyrics Plus**, click **Install**, then choose **Reload now**. If a previous renderer or a manual Plus installation is active, first remove its registration from its original installation channel and reload. For indexing and conflicts, see [Marketplace troubleshooting](MARKETPLACE.md).

## Manual installation on macOS

1. Install Spotify Desktop and [Spicetify](https://spicetify.app/docs/getting-started).
2. Extract the full archive from [GitHub Releases](https://github.com/luolisen/spicy-lyrics-plus/releases), or run `npm ci && npm run build` from its source directory.
3. Run `./manage.sh install`. If this is an upgrade from Spicy Lyrics or Plus 0.4.x, use `./manage.sh install --replace-existing` to switch the registered renderer.
4. Quit Spotify completely and reopen it. Use the Plus lyrics button in the playbar or **Spicy Lyrics Plus** in the profile menu. Plus automatically uses a running local helper. To install both on macOS, add `--with-helper`. See [the helper guide](HELPER.md).

## Windows and Linux

Copy the standalone `spicy-lyrics-plus.mjs` from GitHub Releases or `builds/spicy-lyrics-plus.mjs` from the full archive into the Extensions folder shown by `spicetify path userdata`. Keep a copy of the current Spicetify extension list. If installed, deregister `spicy-lyrics.mjs` and `spicy-lyrics-cn-fallback.mjs` before enabling the new renderer. Then run:

```sh
spicetify config extensions spicy-lyrics-plus.mjs
spicetify apply
```

Restart Spotify. Windows, Linux and Intel macOS await desktop validation.

## Upgrade, rollback and removal

The migration copies existing settings, offsets, eligible Plus cache entries and local TTML into a separate namespace and library. The original data remains available for rollback. See [data migration](MIGRATION-0.5.0.md).

- **Rollback on macOS** — Run `./manage.sh rollback` and restart. The installer restores the original extension registrations it replaced.
- **Uninstall on macOS** — Run `./manage.sh uninstall` to remove the standalone extension registration and its installed file. Data stays available for reinstall.
- **Manual** — Run `spicetify config extensions spicy-lyrics-plus.mjs-` followed by `spicetify apply`. Restore any previous extension registrations from your saved list as needed.
- **Optional helper** — See [helper installation and removal](HELPER.md).
- **Spicy Lyrics upstream** — The first time you open the Plus lyrics page in 0.5.1, review the disclosure and choose whether to allow the original lookup. Allowing it adds the source immediately. You can change your decision in **Lyrics diagnostics and corrections**. Previously saved choices carry over. [Query and cache details](LYRICS-PIPELINE.md)

The standalone Plus extension requires Spotify Desktop and Spicetify.
