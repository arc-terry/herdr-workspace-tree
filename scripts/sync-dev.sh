#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
APP_HOME=${HERDR_APP_HOME:-"$ROOT/.herdr-dev"}

for directory in mods layouts themes; do
  mkdir -p "$APP_HOME/$directory"
  rsync -a --delete "$ROOT/$directory/" "$APP_HOME/$directory/"
done
