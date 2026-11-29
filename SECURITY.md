# Security

Use [GitHub private vulnerability reporting](https://github.com/luolisen/spicy-lyrics-plus/security/advisories/new) for sensitive findings. Include affected versions, a short impact description, and sanitized observations. Keep account data, secrets, and complete lyric payloads out of reports.

The optional lyrics helper listens on `127.0.0.1:17847` (Plus can also reuse a running 0.4.x helper on `127.0.0.1:17846`). Use it as a local desktop companion without exposing the port through a proxy, tunnel, or firewall rule. The browser Origin and Host checks restrict the browser request path. They do not authenticate arbitrary processes on the machine.

The original 6.5.10 upstream path sends the current Spotify login token directly to `https://api.spicylyrics.org/query` from the renderer. In 0.5.1, the first-use notice explains this transfer before the listener allows it. The decision takes effect immediately and can be changed in diagnostics. Plus keeps authentication in memory, omits browser cookies, rejects redirects and logs operation names and status codes without authentication headers or response bodies. The local helper handles the three optional metadata-based providers. [Query and cache details](docs/LYRICS-PIPELINE.md)

See the [standalone validation](docs/STANDALONE-TESTS.md), the [release audit](docs/RELEASE-AUDIT.md) for review findings and the [installation guide](docs/INSTALL.md) for removing the helper.
