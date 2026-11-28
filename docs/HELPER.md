# Optional local lyrics helper

The standalone extension uses LRCLIB independently. The helper adds NetEase Cloud Music, KuGou and QQ Music using the previously reviewed integrations. It uses Node.js 22 or later and listens on `127.0.0.1:17847`. Version 0.4.x used port 17846.

- **macOS** — From the full distribution, run `./manage.sh helper install`. From the helper-only archive, run `./scripts/helper-macos.sh install`. The script registers a user LaunchAgent.
- **Manual** — Run `node dist/cn-lyrics-helper.mjs` from the extracted directory. Keep the process running while using the three additional providers.
- **Remove** — Run `./manage.sh helper uninstall` or `./scripts/helper-macos.sh uninstall`, or stop the manual process. The extension continues using LRCLIB.

In Plus Settings → **Lyrics diagnostics and corrections**, enable **Local lyrics helper**. Provider failures appear per source. Searches send the recording's title, artists and duration to the configured sources. See the [provider notes](https://github.com/luolisen/spicy-lyrics-plus/blob/main/docs/PROVIDERS.md) and the full distribution for access and usage limitations.

To reproduce the helper from the full corresponding source, run `npm ci && npm run build`. The full build emits exactly the helper beneath `dist/` and the standalone extension beneath `builds/`.
