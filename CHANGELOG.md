# Changelog

## 0.5.1

- Present a one-time, localized welcome and consent dialog for the original Spicy Lyrics data transfer. The dialog follows the current cover palette, supports keyboard navigation and respects reduced motion. Allowing the service joins the default lookup immediately, and revoking access stops its current requests and session timers.
- Show the first reliable result in Quality first mode while other sources are querying, then apply the best verified timing. Continue to use running compatible helpers automatically for the three additional providers.
- Correct the Simplified Chinese label for Advanced settings to 高级.

## 0.5.0 standalone

- Bundled the pinned Spicy Lyrics 6.5.10 engine with local Spring and Bloom rendering, settings, TTML Manager, playback controls and the popup.
- Integrated provider selection, diagnostics, the ten language catalogs and the Dock heart directly into the engine.
- Added separate settings, lyrics storage, migration, rollback and an optional loopback helper on port 17847. Plus automatically uses a compatible running helper, including a previous 0.4.x helper on port 17846.
- Match DJ releases when both catalogs identify the same named edition and release, the duration agrees within one second, and the release explicitly credits the DJ omitted from the lyric provider’s performer list.
- Allow plain lyrics when the edition, artists, release and duration verify the recording. Continue searching for timed lyrics and preserve helper timeout and response errors in diagnostics.
- Restore the Spicy Lyrics 6.5.10 query, session and packed-response path in the standalone renderer as an opt-in source. Compare its timing with verified third-party results and show the selected lyrics and provider credits in both Plus views.
- Bundle the renderer and upstream client code locally. Prepare local packages and Marketplace metadata.
- Use the Plus waveform mark in Settings, add local-helper status and a setup link, and ship the same prebuilt module through Marketplace and manual downloads.

## 0.4.1-rc.1

- Bound JSON responses while reading and cancel oversized bodies.
- Handle request and lookup failures inside the local helper.
- Added three isolated regression checks. Desktop installation and extended playback verification remain pending.

- Added English, Simplified Chinese and Traditional Chinese release documentation. Identified the public client version and project URL in LRCLIB requests.

## 0.4.0

- Prepared a separate local review archive, bilingual product documentation, original release artwork, and release audits. The 0.4.0 runtime stays unchanged.
- Added a scoped, independently switchable localization layer for the original Spicy Lyrics 6.5.10 UI.
- Shared the Spotify-following locale preference between the original Settings and the Plus diagnostics panel.
- Added a bilingual settings index, supported-version reporting, and an in-memory list of unmatched UI strings.
- Preserved the original lyrics and music metadata. Added live interface verification and a phase 3 rollback command.

## 0.3.0

- Renamed the project to Spicy Lyrics Plus. Existing extension identity, toggles, user picks and offsets migrate in place.
- Added ten locale catalogs, live language selection, Spotify locale following and English fallback.
- Added international title, artist and edition matching, per-track search aliases and credit cleanup for several languages.
- Updated Quality first to upgrade from plain text to verified line-sync, with word-sync still preferred. Bundled QQ Music’s QRC decoder dependencies.
- Added deterministic bundles, phase 2 rollback, bilingual documentation and a release allowlist.

## Earlier stages

The first stage added lyrics fallback and a Dock Like control. The second stage introduced recording validation, lyrics diagnostics, correction and calibration, and fixed the clipped Dock selection disc.
