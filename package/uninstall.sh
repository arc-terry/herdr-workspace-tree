#!/bin/sh
set -eu

APP_HOME=${HERDR_APP_HOME:-"${HOME:?HOME must be set}/.config/herdr-app"}
case "$APP_HOME" in
  /*) ;;
  *) APP_HOME=$PWD/$APP_HOME ;;
esac
RECORD="$APP_HOME/.herdr-customer-layout"

fail() {
  printf 'customer layout uninstall: %s\n' "$*" >&2
  exit 1
}

safe_path() {
  path=$1
  while [ "$path" != / ]; do
    [ ! -L "$path" ] || fail "refusing symlinked path: $path"
    parent=$(dirname -- "$path")
    [ "$parent" != "$path" ] || break
    path=$parent
  done
}

valid_path() {
  case "$1" in
    layouts/customer.json|mods/customer-agents/main.js|mods/customer-agents/mod.json) return 0 ;;
    *) return 1 ;;
  esac
}

valid_dir() {
  case "$1" in
    layouts|mods|mods/customer-agents) return 0 ;;
    *) return 1 ;;
  esac
}

safe_path "$APP_HOME"
[ -d "$RECORD" ] && [ ! -L "$RECORD" ] || fail "no safe customer layout install record in $APP_HOME"
for record_file in files dirs; do
  [ -f "$RECORD/$record_file" ] && [ -f "$RECORD/$record_file.cksum" ] || fail "install record is incomplete; preserving files"
  [ ! -L "$RECORD/$record_file" ] && [ ! -L "$RECORD/$record_file.cksum" ] || fail "install record is symlinked; preserving files"
  set -- $(cksum "$RECORD/$record_file")
  read -r recorded_sum recorded_size extra < "$RECORD/$record_file.cksum" || fail "install record checksum is unreadable; preserving files"
  [ -z "${extra:-}" ] && [ "$#" -eq 3 ] && [ "$1" = "$recorded_sum" ] && [ "$2" = "$recorded_size" ] || fail "install record was changed; preserving files"
done

seen=''
while IFS=' ' read -r path expected_sum expected_size extra || [ -n "${path:-}" ]; do
  valid_path "${path:-}" && [ -n "${expected_sum:-}" ] && [ -n "${expected_size:-}" ] && [ -z "${extra:-}" ] || fail "install record contains an unsafe path; preserving files"
  case " $seen " in *" $path "*) fail "install record repeats a path; preserving files";; esac
  seen="$seen $path"
  target="$APP_HOME/$path"
  if [ -f "$target" ] && [ ! -L "$target" ]; then
    set -- $(cksum "$target")
    if [ "$1" = "$expected_sum" ] && [ "$2" = "$expected_size" ]; then
      rm "$target"
    else
      printf 'customer layout uninstall: preserving changed file: %s\n' "$path" >&2
    fi
  elif [ -e "$target" ] || [ -L "$target" ]; then
    printf 'customer layout uninstall: preserving non-file path: %s\n' "$path" >&2
  fi
done < "$RECORD/files"

[ "$seen" = ' layouts/customer.json mods/customer-agents/main.js mods/customer-agents/mod.json' ] || fail "install record is incomplete; preserving files"
seen_dirs=''
while IFS= read -r directory || [ -n "${directory:-}" ]; do
  valid_dir "${directory:-}" || fail "install record contains an unsafe directory; preserving files"
  case " $seen_dirs " in *" $directory "*) fail "install record repeats a directory; preserving files";; esac
  seen_dirs="$seen_dirs $directory"
  rmdir "$APP_HOME/$directory" 2>/dev/null || true
done < "$RECORD/dirs"
rm "$RECORD/files" "$RECORD/files.cksum" "$RECORD/dirs" "$RECORD/dirs.cksum"
rmdir "$RECORD" 2>/dev/null || printf '%s\n' 'customer layout uninstall: preserving extra installer metadata' >&2
printf '%s\n' "Uninstalled unchanged customer layout files from $APP_HOME."
