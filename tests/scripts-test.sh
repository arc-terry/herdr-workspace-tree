#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
TMP=$(mktemp -d)
SOURCE_MOD="$ROOT/mods/customer-test-mod"
HAD_MODS=no
[ -d "$ROOT/mods" ] && HAD_MODS=yes
cleanup() {
  rm -rf "$TMP" "$SOURCE_MOD"
  [ "$HAD_MODS" = yes ] || rmdir "$ROOT/mods" 2>/dev/null || true
}
trap cleanup EXIT HUP INT TERM

fail() {
  printf 'FAIL: %s\n' "$*" >&2
  exit 1
}

mkdir -p "$SOURCE_MOD" "$TMP/bin" "$TMP/home/mods" "$TMP/home/layouts" "$TMP/home/themes"
printf '%s\n' '{"place":"none"}' > "$SOURCE_MOD/mod.json"
printf '%s\n' stale > "$TMP/home/mods/stale.txt"
printf '%s\n' stale > "$TMP/home/layouts/stale.txt"
printf '%s\n' stale > "$TMP/home/themes/stale.txt"

cat > "$TMP/bin/herdr-app" <<'EOF'
#!/bin/sh
printf '%s|' "$@" >> "$CALLS"
printf '\n' >> "$CALLS"
EOF
chmod +x "$TMP/bin/herdr-app"

HERDR_APP_HOME="$TMP/home" "$ROOT/scripts/sync-dev.sh"
[ -f "$TMP/home/mods/customer-test-mod/mod.json" ] || fail "sync did not copy the module"
[ ! -e "$TMP/home/mods/stale.txt" ] || fail "sync did not delete a stale mod artifact"
[ ! -e "$TMP/home/layouts/stale.txt" ] || fail "sync did not delete a stale layout artifact"
[ ! -e "$TMP/home/themes/stale.txt" ] || fail "sync did not delete a stale theme artifact"

: > "$TMP/calls"
PATH="$TMP/bin:$PATH" CALLS="$TMP/calls" HERDR_APP_HOME="$TMP/home" "$ROOT/scripts/check-mod.sh" customer-test-mod
printf '%s\n' \
  "check|$TMP/home/mods/customer-test-mod|" \
  'status|' \
  "shot|$ROOT/.artifacts/customer-test-mod.png|" > "$TMP/expected-calls"
cmp -s "$TMP/expected-calls" "$TMP/calls" || fail "check-mod did not call Herdr with the isolated paths"

: > "$TMP/calls"
if PATH="$TMP/bin:$PATH" CALLS="$TMP/calls" HERDR_APP_HOME="$TMP/home" "$ROOT/scripts/check-mod.sh" ../outside; then
  fail "check-mod accepted a path traversal name"
fi
[ ! -s "$TMP/calls" ] || fail "invalid module name invoked Herdr"

if PATH="$TMP/bin:$PATH" CALLS="$TMP/calls" HERDR_APP_HOME="$TMP/home" "$ROOT/scripts/check-mod.sh" missing; then
  fail "check-mod accepted a missing manifest"
fi
[ ! -s "$TMP/calls" ] || fail "missing manifest invoked Herdr"

printf '%s\n' 'PASS: scripts isolate, sync, and validate customer mods'
