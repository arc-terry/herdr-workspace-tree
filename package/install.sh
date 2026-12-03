#!/bin/sh
set -eu

PACKAGE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
APP_HOME=${HERDR_APP_HOME:-"${HOME:?HOME must be set}/.config/herdr-app"}
case "$APP_HOME" in
  /*) ;;
  *) APP_HOME=$PWD/$APP_HOME ;;
esac
RECORD="$APP_HOME/.herdr-customer-layout"

fail() {
  printf 'customer layout install: %s\n' "$*" >&2
  exit 1
}

safe_path() (
  path=$1
  while [ "$path" != / ]; do
    [ ! -L "$path" ] || fail "refusing symlinked path: $path"
    parent=$(dirname -- "$path")
    [ "$parent" != "$path" ] || break
    path=$parent
  done
)

. "$PACKAGE/inventory.sh"
[ -f "$PACKAGE/manifest.txt" ] && [ ! -L "$PACKAGE/manifest.txt" ] || fail "missing or unsafe package manifest"
layout_files $customer_mods | cmp -s - "$PACKAGE/manifest.txt" || fail "invalid package manifest"

safe_path "$APP_HOME"
[ ! -e "$APP_HOME" ] || [ -d "$APP_HOME" ] || fail "app home is not a directory: $APP_HOME"
for directory in layouts mods; do
  target="$APP_HOME/$directory"
  [ ! -L "$target" ] || fail "refusing symlinked path: $target"
  [ ! -e "$target" ] || [ -d "$target" ] || fail "target is not a directory: $target"
done
[ ! -e "$RECORD" ] && [ ! -L "$RECORD" ] || fail "customer layout package is already installed"

while IFS= read -r path || [ -n "$path" ]; do
  safe_path "$APP_HOME/$(dirname -- "$path")"
  source="$PACKAGE/$path"
  [ -f "$source" ] && [ ! -L "$source" ] || fail "missing or unsafe package file: $path"
  target="$APP_HOME/$path"
  [ ! -e "$target" ] && [ ! -L "$target" ] || fail "destination already exists: $path"
done < "$PACKAGE/manifest.txt"

had_layouts=yes
[ -e "$APP_HOME/layouts" ] || had_layouts=no
had_mods=yes
[ -e "$APP_HOME/mods" ] || had_mods=no
for mod in $customer_mods; do
  directory="$APP_HOME/mods/$mod"
  [ ! -e "$directory" ] || [ -d "$directory" ] || fail "not a mod directory: $directory"
done
mkdir -p "$APP_HOME/layouts" "$RECORD"
{
  for mod in $customer_mods; do
    if [ ! -d "$APP_HOME/mods/$mod" ]; then
      mkdir -p "$APP_HOME/mods/$mod"
      printf 'mods/%s\n' "$mod"
    fi
  done
  [ "$had_mods" = yes ] || printf '%s\n' mods
  [ "$had_layouts" = yes ] || printf '%s\n' layouts
} > "$RECORD/dirs"
while IFS= read -r path || [ -n "$path" ]; do
  cp "$PACKAGE/$path" "$APP_HOME/$path"
  set -- $(cksum "$APP_HOME/$path")
  printf '%s\t%s\t%s\n' "$path" "$1" "$2" >> "$RECORD/files"
done < "$PACKAGE/manifest.txt"
for record_file in files dirs; do
  set -- $(cksum "$RECORD/$record_file")
  printf '%s %s\n' "$1" "$2" > "$RECORD/$record_file.cksum"
done
printf '%s\n' "Installed customer layout in $APP_HOME. Choose it in Herdr when ready."
