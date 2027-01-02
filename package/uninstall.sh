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

PACKAGE=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
. "$PACKAGE/inventory.sh"
files_mods='customer-agents customer-machines customer-spaces customer-tabs customer-files-window customer-files'
previous_customer_mods='customer-agents customer-machines customer-tabs customer-files-window customer-files'

valid_dir() {
  case "$1" in
    layouts|mods) return 0 ;;
    mods/*) for mod in $installed_mods; do [ "$1" != "mods/$mod" ] || return 0; done ;;
  esac
  return 1
}

safe_path "$APP_HOME"
[ -d "$RECORD" ] && [ ! -L "$RECORD" ] || fail "no safe customer layout install record in $APP_HOME"
for record_file in files dirs; do
  [ -f "$RECORD/$record_file" ] && [ -f "$RECORD/$record_file.cksum" ] || fail "install record is incomplete; preserving files"
  [ ! -L "$RECORD/$record_file" ] && [ ! -L "$RECORD/$record_file.cksum" ] || fail "install record is symlinked; preserving files"
  set -- $(cksum < "$RECORD/$record_file")
  read -r recorded_sum recorded_size extra < "$RECORD/$record_file.cksum" || fail "install record checksum is unreadable; preserving files"
  [ -z "${extra:-}" ] && [ "$#" -eq 2 ] && [ "$1" = "$recorded_sum" ] && [ "$2" = "$recorded_size" ] || fail "install record was changed; preserving files"
done

# Match complete historical inventories, never a mix of current and retired paths.
record_mods() {
  graph_mods='customer-agents customer-machines customer-spaces customer-tabs customer-git-graph'
  for mods in "$customer_mods" "$graph_mods customer-todos" "$graph_mods"; do
    if [ "$paths" = "$(layout_files $mods)" ]; then
      printf '%s\n' "$mods"
      return
    fi
  done
  case $(printf '%s\n' "$paths" | head -n 1) in
    layouts/spaces-tree.json|layouts/customer.json|'layouts/Spaces Tree.json') ;;
    *) return 1 ;;
  esac
  old_files=$(printf '%s\n' "$paths" | tail -n +2)
  for mods in "$files_mods" "$previous_customer_mods" customer-agents; do
    if [ "$old_files" = "$(layout_files $mods | tail -n +2)" ]; then
      printf '%s\n' "$mods"
      return
    fi
  done
  return 1
}

# Accept the original agents-only installation too. Validate before deleting anything.
tab=$(printf '\t')
if paths=$(awk -F "$tab" 'NF != 3 || $2 !~ /^[0-9]+$/ || $3 !~ /^[0-9]+$/ {exit 1} {print $1}' "$RECORD/files"); then
  record_ifs=$tab
elif paths=$(awk 'NF != 3 || $2 !~ /^[0-9]+$/ || $3 !~ /^[0-9]+$/ {exit 1} {print $1}' "$RECORD/files"); then
  record_ifs=' '
else
  fail 'invalid install record'
fi
installed_mods=$(record_mods) || fail 'unexpected installed files; preserving files'
while IFS="$record_ifs" read -r file expected_sum expected_size; do
  safe_path "$APP_HOME/$(dirname -- "$file")"
done < "$RECORD/files"
while IFS= read -r directory; do
  valid_dir "$directory" || fail 'unexpected directory in install record'
  safe_path "$APP_HOME/$directory"
done < "$RECORD/dirs"
while IFS="$record_ifs" read -r path expected_sum expected_size; do
  target="$APP_HOME/$path"
  if [ -f "$target" ] && [ ! -L "$target" ]; then
    set -- $(cksum < "$target")
    if [ "$1" = "$expected_sum" ] && [ "$2" = "$expected_size" ]; then
      rm "$target"
    else
      printf 'customer layout uninstall: preserving changed file: %s\n' "$path" >&2
    fi
  elif [ -e "$target" ] || [ -L "$target" ]; then
    printf 'customer layout uninstall: preserving non-file path: %s\n' "$path" >&2
  fi
done < "$RECORD/files"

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
