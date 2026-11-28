#!/bin/bash
set -euo pipefail
project="$(cd "$(dirname "$0")" && pwd -P)"
case "$(uname -s)" in
  Darwin) exec "$project/scripts/macos.sh" "$@" ;;
  *) echo "Automatic installation is available on macOS. See docs/INSTALL.md for manual setup." >&2; exit 2 ;;
esac
