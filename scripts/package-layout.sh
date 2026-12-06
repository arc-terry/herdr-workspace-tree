#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
STAGE=$(mktemp -d)
ARCHIVE="$ROOT/dist/customer-layout.tar.gz"
trap 'rm -rf "$STAGE"' EXIT HUP INT TERM

fail() {
  printf 'customer layout package: %s\n' "$*" >&2
  exit 1
}

copy_file() {
  source=$1
  destination=$2
  [ -f "$source" ] && [ ! -L "$source" ] || fail "missing or symlinked source: $source"
  mkdir -p "$(dirname -- "$destination")"
  cp "$source" "$destination"
}

. "$ROOT/package/inventory.sh"
PACKAGE="$STAGE/customer-layout"
layout_files $customer_mods | cmp -s - "$ROOT/package/manifest.txt" || fail 'incomplete runtime manifest'
while IFS= read -r path; do
  copy_file "$ROOT/$path" "$PACKAGE/$path"
done < "$ROOT/package/manifest.txt"
for path in install.sh uninstall.sh inventory.sh manifest.txt README.md; do
  copy_file "$ROOT/package/$path" "$PACKAGE/$path"
done
for path in HERDR-LICENSE.txt LICENSE NOTICE.md; do
  copy_file "$ROOT/$path" "$PACKAGE/$path"
done
chmod 755 "$PACKAGE/install.sh" "$PACKAGE/uninstall.sh"

mkdir -p "$ROOT/dist"
temporary="$ARCHIVE.tmp.$$"
tar -czf "$temporary" -C "$STAGE" customer-layout
mv "$temporary" "$ARCHIVE"
printf '%s\n' "$ARCHIVE"
