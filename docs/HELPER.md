# Optional local lyrics helper

The standalone extension can use LRCLIB and, with consent, Spicy Lyrics upstream. The helper adds NetEase Cloud Music, KuGou and QQ Music. The existing endpoints do not grant read access to the Spotify CEF page origin, so the independent helper sends the provider queries using only recording metadata. It uses Node.js 22 or later and listens on `127.0.0.1:17847`. Plus also detects a running 0.4.x helper on port 17846 if its own helper cannot connect.

- **macOS** — From the full distribution, run `./manage.sh helper install`. From the helper-only archive, run `./scripts/helper-macos.sh install`. The script registers a user LaunchAgent. On a new setup, `./manage.sh install --with-helper` installs both components in one command.
- **Manual** — Run `node dist/cn-lyrics-helper.mjs` from the extracted directory. Keep the process running while using the three additional providers.
- **Remove** — Run `./manage.sh helper uninstall` or `./scripts/helper-macos.sh uninstall`, or stop the manual process. The extension continues with its remaining sources.

Plus uses the running helper automatically. The **Local lyrics helper** switch in **Lyrics diagnostics and corrections** lets you disable automatic use. Provider failures appear per source. Searches send the recording's title, artists and duration to the configured sources. See the [provider notes](https://github.com/luolisen/spicy-lyrics-plus/blob/main/docs/PROVIDERS.md) and the full distribution for access and usage limitations.

The original Spicy Lyrics upstream query runs inside the Plus desktop renderer when enabled. The optional helper is dedicated to NetEase Cloud Music, KuGou and QQ Music. [Upstream query details](LYRICS-PIPELINE.md)

To reproduce the helper from the full corresponding source, run `npm ci && npm run build`. The full build emits exactly the helper beneath `dist/` and the standalone extension beneath `builds/`.
