#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
APP_HOME=${HERDR_APP_HOME:-"$ROOT/.herdr-dev"}

sync_directory() {
  directory=$1
  target="$APP_HOME/$directory"
  state="$APP_HOME/.herdr-app-customer-$directory"
  next="$state.next"

  mkdir -p "$target"
  if [ -f "$state" ]; then
    while IFS= read -r name || [ -n "$name" ]; do
      case "$name" in
        ''|.|..|*/*)
          printf 'invalid customer artifact name: %s\n' "$name" >&2
          exit 1
          ;;
      esac
      [ -e "$ROOT/$directory/$name" ] || rm -rf "$target/$name"
    done < "$state"
  fi

  : > "$next"
  for source in "$ROOT/$directory"/*; do
    [ -e "$source" ] || continue
    rsync -a --delete "$source" "$target/"
    printf '%s\n' "${source##*/}" >> "$next"
  done
  mv "$next" "$state"
}

for directory in mods layouts themes; do
  sync_directory "$directory"
done
