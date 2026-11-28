# 0.4.1-rc.1 prerelease

This is the first public prerelease of the independent Spicy Lyrics Plus companion. See [changes and verification](RC-0.4.1.md). The installed 0.4.0 version is the [desktop testing baseline](COMPATIBILITY.md).

## Download

Download `spicy-lyrics-plus-0.4.1-rc.1.tar.gz` and `SHA256SUMS` from [GitHub Releases](https://github.com/luolisen/spicy-lyrics-plus/releases/tag/v0.4.1-rc.1). On macOS, verify the archive from the download directory with `shasum -a 256 -c SHA256SUMS`.

The package includes the two prebuilt modules, corresponding source, the dependency lockfile, documentation and the original Plus logo. See the [installation guide](INSTALL.md) for setup, upgrade and rollback. [简体中文安装说明](INSTALL.zh-CN.md)

## Reproduce the archive

Use Node.js 22 or later and Python 3.9 or later.

```sh
npm ci
npm test
npm run build
python3 scripts/package-release.py
```

The packager uses an explicit allowlist, sorted paths and fixed timestamps. Its output is `dist/spicy-lyrics-plus-0.4.1-rc.1.tar.gz`.

## Scope

Project software is AGPL-3.0-only and publicly attributed to Spicy Lyrics Plus. See the [license scope](../LICENSE-SCOPE.md) and [third-party notices](../THIRD_PARTY_NOTICES.md). The four existing lyrics integrations fetch responses at runtime. The archive excludes local screenshots, lyrics caches, account data and installed dependencies. See [provider details](PROVIDERS.md) and the [release audit](RELEASE-AUDIT.md).

Extended desktop testing of this candidate is pending. Windows and Linux have manual setup instructions and await live verification.

预发行包和校验文件可在 [GitHub Release](https://github.com/luolisen/spicy-lyrics-plus/releases/tag/v0.4.1-rc.1) 下载。候选版桌面验收仍待完成。
