# Security

Use [GitHub private vulnerability reporting](https://github.com/luolisen/spicy-lyrics-plus/security/advisories/new) for sensitive findings. Include affected versions, a short impact description, and sanitized observations. Keep account data, secrets, and complete lyric payloads out of reports.

The optional lyrics helper listens on `127.0.0.1:17847`. Use it as a local desktop companion without exposing the port through a proxy, tunnel, or firewall rule. The browser Origin and Host checks restrict the browser request path. They do not authenticate arbitrary processes on the machine.

See the [standalone validation](docs/STANDALONE-TESTS.md), the [release audit](docs/RELEASE-AUDIT.md) for review findings and the [installation guide](docs/INSTALL.md) for removing the helper.
