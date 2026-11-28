#!/bin/bash
set -euo pipefail

project="$(cd "$(dirname "$0")/.." && pwd -P)"
name="spicy-lyrics-cn-fallback.mjs"
label="local.spicy-lyrics-cn-fallback"
support="$HOME/Library/Application Support/Spicy Lyrics CN Fallback"
plist="$HOME/Library/LaunchAgents/$label.plist"
gui="gui/$(id -u)"
spicetify="$(command -v spicetify || true)"
if [[ -z "$spicetify" && -x "$HOME/.spicetify/spicetify" ]]; then
  spicetify="$HOME/.spicetify/spicetify"
fi
[[ -n "$spicetify" ]] || { echo "找不到 Spicetify"; exit 1; }
config_home="$("$spicetify" path userdata)"
installed="$config_home/Extensions/$name"
owned="$support/managed-extension"
phase1="$support/phase1"
phase2="$support/phase2"
phase3="$support/phase3"
register() { "$spicetify" config extensions "$1"; }

case "${1:-}" in
  install|restore-phase1|restore-phase2|restore-phase3)
    mode="${2:-}"
    source_dir="$project/dist"
    [[ "$#" -le 2 && ( -z "$mode" || "$mode" == "--extension-only" ) ]] || exit 2
    case "$1" in
      install)
        if [[ -d "$project/node_modules" ]]; then (cd "$project" && npm run build); fi
        [[ -f "$source_dir/$name" ]] || { echo "Missing build. Run npm ci and npm run build."; exit 1; }
        ;;
      restore-phase1) source_dir="$phase1" ;;
      restore-phase2) source_dir="$phase2" ;;
      restore-phase3) source_dir="$phase3" ;;
    esac
    [[ -f "$source_dir/$name" ]] || { echo "Missing extension backup."; exit 1; }
    [[ ! -e "$installed" || -e "$owned" ]] || { echo "扩展文件已存在，请先保留该文件的原始版本"; exit 1; }
    if [[ "$mode" != "--extension-only" ]]; then
      [[ -f "$source_dir/cn-lyrics-helper.mjs" ]] || { echo "Missing companion helper build or backup."; exit 1; }
      node="$(command -v node)"
      "$node" -e 'if (+process.versions.node.split(".")[0] < 22) process.exit(1)' || { echo "本地查词助手需要 Node.js 22 或更新版本"; exit 1; }
      [[ ! -e "$plist" || -e "$owned" ]] || { echo "已有同名启动项"; exit 1; }
    fi
    install -d -m 700 "$support" "$config_home/Extensions"
    if [[ ! -e "$support/config.before.ini" ]]; then
      cp -p "$config_home/config-xpui.ini" "$support/config.before.ini"
    fi
    if [[ "$1" == "install" && -e "$owned" && ! -d "$phase1" && -f "$support/cn-lyrics-helper.mjs" ]] \
      && grep -Fq 'const CACHE_KEY = "spicy-lyrics-cn-fallback:cache:v2";' "$installed"; then
      install -d -m 700 "$phase1"
      install -m 644 "$installed" "$support/cn-lyrics-helper.mjs" "$phase1/"
    fi
    if [[ "$1" == "install" && -e "$owned" && ! -d "$phase2" && -f "$support/cn-lyrics-helper.mjs" ]] \
      && grep -Fq 'Spicy Lyrics · 歌词诊断与纠错' "$installed"; then
      install -d -m 700 "$phase2"
      install -m 644 "$installed" "$support/cn-lyrics-helper.mjs" "$phase2/"
    fi
    if [[ "$1" == "install" && -e "$owned" && ! -d "$phase3" && -f "$support/cn-lyrics-helper.mjs" ]] \
      && grep -Fq 'window.SpicyLyricsPlus = window.SpicyLyricsCNFallback' "$installed" \
      && ! grep -Fq 'spicy-lyrics-plus:upstream-i18n:v1' "$installed"; then
      install -d -m 700 "$phase3"
      install -m 644 "$installed" "$support/cn-lyrics-helper.mjs" "$phase3/"
    fi
    install -m 644 "$source_dir/$name" "$installed"
    touch "$owned"
    if [[ "$mode" != "--extension-only" ]]; then
      install -d -m 700 "$support/vendor" "$HOME/Library/LaunchAgents"
      install -m 644 "$source_dir/$name" "$source_dir/cn-lyrics-helper.mjs" "$support/"
      install -m 644 "$project/vendor/"* "$support/vendor/"
      launchctl bootout "$gui/$label" >/dev/null 2>&1 || true
      /usr/bin/plutil -create xml1 "$plist"
      /usr/bin/plutil -insert Label -string "$label" "$plist"
      /usr/bin/plutil -insert ProgramArguments -json '[]' "$plist"
      /usr/bin/plutil -insert ProgramArguments.0 -string "$node" "$plist"
      /usr/bin/plutil -insert ProgramArguments.1 -string "$support/cn-lyrics-helper.mjs" "$plist"
      /usr/bin/plutil -insert RunAtLoad -bool YES "$plist"
      /usr/bin/plutil -insert KeepAlive -bool YES "$plist"
      /usr/bin/plutil -insert LimitLoadToSessionType -string Aqua "$plist"
      /usr/bin/plutil -lint "$plist"
      launchctl bootstrap "$gui" "$plist"
    elif [[ -e "$plist" && -e "$owned" ]]; then
      launchctl bootout "$gui/$label" >/dev/null 2>&1 || true
      rm -f "$plist"
    fi
    register "$name"
    "$spicetify" -n apply
    echo "已应用。重新打开 Spotify 后即可使用。"
    ;;
  rollback)
    [[ -e "$owned" ]] || { echo "没有找到本脚本安装的扩展"; exit 1; }
    register "$name-"
    "$spicetify" -n apply
    launchctl bootout "$gui/$label" >/dev/null 2>&1 || true
    rm -f "$plist" "$installed" "$owned" "$support/$name" "$support/cn-lyrics-helper.mjs" \
      "$support/vendor/qrc-codec.mjs" "$support/vendor/qrc-decoder-LICENSE.txt" "$support/vendor/lrcmux-LICENSE.txt" \
      "$support/vendor/opencc-LICENSE.txt" "$support/vendor/pako-LICENSE.txt" "$support/vendor/pako-Zlib-LICENSE.txt" \
      "$support/vendor/wanakana-LICENSE.txt" "$support/vendor/spicy-lyrics-LICENSE.txt"
    echo "已撤销扩展和助手。重新打开 Spotify 后生效。"
    ;;
  *)
    echo "用法：$0 install [--extension-only] | restore-phase1 | restore-phase2 | restore-phase3 | rollback" >&2
    exit 2
    ;;
esac
