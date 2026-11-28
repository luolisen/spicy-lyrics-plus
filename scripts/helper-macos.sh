#!/bin/bash
set -euo pipefail
project="$(cd "$(dirname "$0")/.." && pwd -P)"
support="$HOME/Library/Application Support/Spicy Lyrics Plus"
label=local.spicy-lyrics-plus.helper
plist="$HOME/Library/LaunchAgents/$label.plist"
gui="gui/$(id -u)"

case "${1:-}" in
  install)
    node="$(command -v node)"
    "$node" -e 'if (+process.versions.node.split(".")[0] < 22) process.exit(1)' || { echo "Node.js 22 or newer is required." >&2; exit 1; }
    [[ -f "$project/dist/cn-lyrics-helper.mjs" ]] || { echo "Missing helper build." >&2; exit 1; }
    install -d -m 700 "$support" "$HOME/Library/LaunchAgents"
    install -m 644 "$project/dist/cn-lyrics-helper.mjs" "$support/cn-lyrics-helper.mjs"
    launchctl bootout "$gui/$label" >/dev/null 2>&1 || true
    /usr/bin/plutil -create xml1 "$plist"
    /usr/bin/plutil -insert Label -string "$label" "$plist"
    /usr/bin/plutil -insert ProgramArguments -json '[]' "$plist"
    /usr/bin/plutil -insert ProgramArguments.0 -string "$node" "$plist"
    /usr/bin/plutil -insert ProgramArguments.1 -string "$support/cn-lyrics-helper.mjs" "$plist"
    /usr/bin/plutil -insert RunAtLoad -bool YES "$plist"
    /usr/bin/plutil -insert KeepAlive -bool YES "$plist"
    /usr/bin/plutil -lint "$plist"
    launchctl bootstrap "$gui" "$plist"
    ;;
  uninstall)
    launchctl bootout "$gui/$label" >/dev/null 2>&1 || true
    rm -f "$plist" "$support/cn-lyrics-helper.mjs"
    ;;
  *) echo "Usage: $0 install | uninstall" >&2; exit 2 ;;
esac
