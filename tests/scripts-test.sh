#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
TMP=$(mktemp -d)
SOURCE_NAME="scripts-test-mod-$$"
SOURCE_MOD="$ROOT/mods/$SOURCE_NAME"
[ ! -e "$SOURCE_MOD" ] || {
  printf 'test fixture path already exists: %s\n' "$SOURCE_MOD" >&2
  exit 1
}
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
for directory in mods layouts themes; do
  printf '%s\n' base > "$TMP/home/$directory/base.txt"
  printf '%s\n' stale > "$TMP/home/$directory/stale-customer.txt"
  printf '%s\n' stale-customer.txt > "$TMP/home/.herdr-app-customer-$directory"
done

cat > "$TMP/bin/herdr-app" <<'EOF'
#!/bin/sh
printf '%s|' "$@" >> "$CALLS"
printf '\n' >> "$CALLS"
EOF
chmod +x "$TMP/bin/herdr-app"

HERDR_APP_HOME="$TMP/home" "$ROOT/scripts/sync-dev.sh"
[ -f "$TMP/home/mods/$SOURCE_NAME/mod.json" ] || fail "sync did not copy the module"
for directory in mods layouts themes; do
  [ -f "$TMP/home/$directory/base.txt" ] || fail "sync deleted an unowned $directory artifact"
  [ ! -e "$TMP/home/$directory/stale-customer.txt" ] || fail "sync did not delete a stale customer $directory artifact"
done

: > "$TMP/calls"
PATH="$TMP/bin:$PATH" CALLS="$TMP/calls" HERDR_APP_HOME="$TMP/home" "$ROOT/scripts/check-mod.sh" "$SOURCE_NAME"
printf '%s\n' \
  "check|$TMP/home/mods/$SOURCE_NAME|" \
  'status|' \
  "shot|$ROOT/.artifacts/$SOURCE_NAME.png|" > "$TMP/expected-calls"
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
