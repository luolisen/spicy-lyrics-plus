# 0.4.1-rc.1 prerelease

This candidate addresses two items in the 0.4.0 [release audit](RELEASE-AUDIT.md).

- The JSON fetch reads bounded UTF-8 chunks and stops consuming the response above 2,000,000 bytes. The limit applies to the decoded response stream. Valid Unicode across chunk boundaries is retained.
- The loopback helper validates the request target, returns controlled failure responses, cancels lookups if clients disconnect, and releases the request slot after completion or failure.
- Three regression tests use synthetic responses and an isolated local listener. The 27 original tests remain in the source archive.

The desktop configuration stays on the previous tested 0.4.0 install. This candidate requires another live desktop check before use. The port, CORS policy, provider selection, and user settings keys retain their existing interfaces.

## Packaging

From the source folder use `npm ci && npm test && npm run build` and then `python3 scripts/package-release.py`. The output is `dist/spicy-lyrics-plus-0.4.1-rc.1.tar.gz`.

The public archive carries the original Plus logo and excludes the UI captures and lyrics payloads. Software uses AGPL-3.0-only with public attribution Spicy Lyrics Plus. All four provider integrations remain available. The LRCLIB request identifies this prerelease and its project page. Current compatibility notes refer to the installed 0.4.0 baseline. [Compatibility](COMPATIBILITY.md) · [Install and rollback](INSTALL.md)
