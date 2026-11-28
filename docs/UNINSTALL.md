# Removing Spicy Lyrics Plus

On macOS run `./manage.sh uninstall`, then quit and reopen Spotify. To re-enable the earlier renderer and companion registrations recorded during setup, use `./manage.sh rollback` instead. The optional helper is managed with `./manage.sh helper uninstall`.

For a manual installation, run `spicetify config extensions spicy-lyrics-plus.mjs-` and `spicetify apply`, remove the installed module, then reopen Spotify. When installed through Marketplace, remove the card from Marketplace → Installed and restart Spotify. The helper uses its own removal procedure.

Settings and lyric libraries remain available for reinstall or rollback. See [migration and rollback](MIGRATION-0.5.0.md) for the paths and copy behavior.
