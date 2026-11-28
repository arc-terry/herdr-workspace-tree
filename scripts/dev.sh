#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
APP_HOME=${HERDR_APP_HOME:-"$ROOT/.herdr-dev"}

HERDR_APP_HOME="$APP_HOME" "$ROOT/scripts/sync-dev.sh"
exec env HERDR_APP_HOME="$APP_HOME" herdr-app
