# Standalone compatibility / 独立版兼容性

Plus 0.5.0 ships the Spicy Lyrics 6.5.10 renderer source and runs inside Spotify Desktop with Spicetify. The bundled renderer is pinned to upstream commit [`1c02f47`](https://github.com/Spikerko/spicy-lyrics/tree/1c02f47cd64ed8c34bb76dd8ff00755db9d1d66f). Plus settings and update checks use the Plus version and repository.

| Platform | Status |
| --- | --- |
| macOS ARM64 | Tested with an isolated Spotify 1.3.9.2055 copy and a clean Spicetify 2.46.7 configuration |
| Windows, Linux, Intel macOS | Manual installation provided. Live validation pending |
| Spotify mobile or web player | Requires the desktop client's Spicetify runtime |
| Optional helper | Node.js 22+ |

Use [standalone validation](STANDALONE-TESTS.md) for individual results. See [migration and rollback](MIGRATION-0.5.0.md) before switching from the original or the 0.4.x companion.

独立版只需 Spotify 桌面版与 Spicetify。原版 6.5.10 的渲染源码已随包构建。Windows、Linux 和 Intel Mac 提供手动安装，等待实机验收。
