#!/bin/bash
set -euo pipefail

project="$(cd "$(dirname "$0")/.." && pwd -P)"
name=spicy-lyrics-plus.mjs
original=spicy-lyrics.mjs
companion=spicy-lyrics-cn-fallback.mjs
spicetify="$(command -v spicetify || true)"
if [[ -z "$spicetify" && -x "$HOME/.spicetify/spicetify" ]]; then
  spicetify="$HOME/.spicetify/spicetify"
fi
[[ -n "$spicetify" ]] || { echo "Spicetify was not found." >&2; exit 1; }
config_home="$("$spicetify" path userdata)"
installed="$config_home/Extensions/$name"
state="$config_home/SpicyLyricsPlus"
old_registrations="$state/previous-extensions"

register() { "$spicetify" config extensions "$@" >/dev/null; }
apply() { "$spicetify" -n apply; }

install_extension() {
  local replace="${1:-}" active previous=() entry backup
  [[ -z "$replace" || "$replace" == --replace-existing ]] || return 2
  [[ -f "$project/builds/$name" ]] || { echo "Missing builds/$name. Run npm ci and npm run build." >&2; return 1; }
  active="$("$spicetify" config extensions)"
  for entry in "$original" "$companion"; do
    if printf '%s\n' "$active" | grep -Fxq "$entry"; then previous+=("$entry"); fi
  done
  if [[ "${#previous[@]}" -gt 0 && "$replace" != --replace-existing ]]; then
    echo "Spicy Lyrics or the companion is registered. Use install --replace-existing to switch renderers and keep a rollback record." >&2
    return 1
  fi
  [[ ! -e "$installed" || -f "$old_registrations" ]] || { echo "The target file already exists outside this installer." >&2; return 1; }
  install -d -m 700 "$state" "$config_home/Extensions"
  if [[ ! -f "$old_registrations" ]]; then
    : > "$old_registrations"
    if [[ "${#previous[@]}" -gt 0 ]]; then printf '%s\n' "${previous[@]}" > "$old_registrations"; fi
  fi
  backup="$(mktemp "$state/extension.XXXXXX")"
  if [[ -f "$installed" ]]; then cp -p "$installed" "$backup"; fi
  install -m 644 "$project/builds/$name" "$installed"
  for entry in "${previous[@]+"${previous[@]}"}"; do register "$entry-"; done
  register "$name"
  if ! apply; then
    for entry in "${previous[@]+"${previous[@]}"}"; do register "$entry"; done
    if [[ -s "$backup" ]]; then
      install -m 644 "$backup" "$installed"
    else
      register "$name-"
      rm -f "$installed" "$old_registrations"
    fi
    rm -f "$backup"
    apply || true
    return 1
  fi
  rm -f "$backup"
  echo "Spicy Lyrics Plus installed. Reopen Spotify."
}

remove_extension() {
  local mode="$1" previous
  [[ -f "$old_registrations" ]] || { echo "No installation managed by this script." >&2; return 1; }
  register "$name-"
  if [[ "$mode" == rollback ]]; then
    while IFS= read -r previous; do
      case "$previous" in "$original"|"$companion") register "$previous";; esac
    done < "$old_registrations"
  fi
  if ! apply; then
    if [[ "$mode" == rollback ]]; then
      while IFS= read -r previous; do
        case "$previous" in "$original"|"$companion") register "$previous-";; esac
      done < "$old_registrations"
    fi
    register "$name"
    apply || true
    return 1
  fi
  rm -f "$installed" "$old_registrations"
  echo "Reopen Spotify to apply the extension change. Lyrics and settings are retained."
}

case "${1:-}" in
  install)
    shift
    replace=""
    with_helper=false
    for option in "$@"; do
      case "$option" in
        --replace-existing) replace="$option" ;;
        --with-helper) with_helper=true ;;
        *) echo "Unknown install option: $option" >&2; exit 2 ;;
      esac
    done
    install_extension "$replace"
    if "$with_helper"; then "$project/scripts/helper-macos.sh" install; fi
    ;;
  uninstall|rollback)
    [[ "$#" -eq 1 ]] || exit 2
    remove_extension "$1"
    ;;
  helper)
    [[ "$#" -eq 2 ]] || exit 2
    exec "$project/scripts/helper-macos.sh" "$2"
    ;;
  *)
    echo "Usage: $0 install [--replace-existing] [--with-helper] | uninstall | rollback | helper install | helper uninstall" >&2
    exit 2
    ;;
esac
