#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
APP_HOME=${HERDR_APP_HOME:-"$ROOT/.herdr-dev"}

[ "$#" -eq 1 ] || {
  printf 'usage: %s <module-name>\n' "$0" >&2
  exit 2
}

name=$1
case "$name" in
  ''|.|..|*/*)
    printf 'module name must be a directory name without /\n' >&2
    exit 2
    ;;
esac

[ -f "$ROOT/mods/$name/mod.json" ] || {
  printf 'missing mod manifest: %s\n' "$ROOT/mods/$name/mod.json" >&2
  exit 1
}

HERDR_APP_HOME="$APP_HOME" "$ROOT/scripts/sync-dev.sh"
mkdir -p "$ROOT/.artifacts"
herdr-app check "$APP_HOME/mods/$name"
herdr-app status
herdr-app shot "$ROOT/.artifacts/$name.png"
