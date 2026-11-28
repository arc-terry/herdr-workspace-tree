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

for path in layouts/customer.json mods/customer-agents/main.js mods/customer-agents/mod.json package/install.sh package/uninstall.sh package/manifest.txt package/README.md; do
  [ -f "$ROOT/$path" ] && [ ! -L "$ROOT/$path" ] || fail "missing or symlinked source: $path"
done

PACKAGE="$STAGE/customer-layout"
copy_file "$ROOT/layouts/customer.json" "$PACKAGE/layouts/customer.json"
copy_file "$ROOT/mods/customer-agents/main.js" "$PACKAGE/mods/customer-agents/main.js"
copy_file "$ROOT/mods/customer-agents/mod.json" "$PACKAGE/mods/customer-agents/mod.json"
copy_file "$ROOT/package/install.sh" "$PACKAGE/install.sh"
copy_file "$ROOT/package/uninstall.sh" "$PACKAGE/uninstall.sh"
copy_file "$ROOT/package/manifest.txt" "$PACKAGE/manifest.txt"
copy_file "$ROOT/package/README.md" "$PACKAGE/README.md"
chmod 755 "$PACKAGE/install.sh" "$PACKAGE/uninstall.sh"

mkdir -p "$ROOT/dist"
temporary="$ARCHIVE.tmp.$$"
tar -czf "$temporary" -C "$STAGE" customer-layout
mv "$temporary" "$ARCHIVE"
printf '%s\n' "$ARCHIVE"
