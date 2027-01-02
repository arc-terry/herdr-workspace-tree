#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
TMP=$(mktemp -d)
TMP=$(CDPATH= cd -- "$TMP" && pwd -P)
ARCHIVE="$ROOT/dist/customer-layout.tar.gz"
trap 'rm -rf "$TMP"' EXIT HUP INT TERM

fail() {
  printf 'FAIL: %s\n' "$*" >&2
  exit 1
}

seed_home() {
  home=$1
  mkdir -p "$home/layouts" "$home/mods/unrelated/assets" "$home/themes" "$home/data"
  printf '%s\n' '{"zoom":1,"theme":"graphite"}' > "$home/settings.json"
  printf '%s\n' '{"id":"main","type":"row"}' > "$home/layouts/main.json"
  printf '%s\n' '{"place":"none"}' > "$home/mods/unrelated/mod.json"
  printf '%s\n' 'unrelated code' > "$home/mods/unrelated/main.js"
  printf '%s\n' 'original asset' > "$home/mods/unrelated/assets/reference.txt"
  ln -s reference.txt "$home/mods/unrelated/assets/current"
  printf '%s\n' '{"view":"unchanged"}' > "$home/view.json"
  printf '%s\n' '{"state":"unchanged"}' > "$home/shared.json"
  printf '%s\n' 'existing app data' > "$home/data/state.txt"
}

snapshot() {
  home=$1
  (
    cd "$home"
    /usr/bin/find . -print | LC_ALL=C sort | while IFS= read -r path; do
      if [ -L "$path" ]; then
        printf 'link %s -> %s\n' "$path" "$(readlink "$path")"
      elif [ -f "$path" ]; then
        set -- $(cksum "$path")
        printf 'file %s %s %s\n' "$path" "$1" "$2"
      elif [ -d "$path" ]; then
        printf 'dir %s\n' "$path"
      else
        fail "unsupported original asset: $path"
      fi
    done
  )
}

extract_package() {
  destination=$1
  mkdir -p "$destination"
  tar -xzf "$ARCHIVE" -C "$destination"
  printf '%s/customer-layout\n' "$destination"
}

assert_install_fails_unchanged() {
  home=$1
  package=$2
  before="$TMP/before-$(basename "$home")"
  snapshot "$home" > "$before"
  if HOME="$TMP/fake-home" HERDR_APP_HOME="$home" "$package/install.sh"; then
    fail "install accepted unsafe target: $home"
  fi
  snapshot "$home" > "$before.after"
  cmp -s "$before" "$before.after" || fail "failed install changed target: $home"
  [ ! -e "$home/.herdr-customer-layout" ] && [ ! -L "$home/.herdr-customer-layout" ] || fail "failed install left metadata: $home"
}

"$ROOT/scripts/package-layout.sh"
[ -f "$ARCHIVE" ] || fail "package builder did not create archive"

cat > "$TMP/expected-archive" <<'EOF'
customer-layout/
customer-layout/HERDR-LICENSE.txt
customer-layout/LICENSE
customer-layout/NOTICE.md
customer-layout/README.md
customer-layout/install.sh
customer-layout/inventory.sh
customer-layout/layouts/
customer-layout/layouts/spaces-tree.json
customer-layout/manifest.txt
customer-layout/mods/
customer-layout/uninstall.sh
EOF
graph_mods='customer-agents customer-machines customer-spaces customer-tabs customer-git-graph'
mods="$graph_mods customer-pier-todos"
graph_files='graph.svg lanes.js LICENSE LICENSE-lucide.txt'
printf 'customer-layout/mods/customer-git-graph/%s\n' $graph_files >> "$TMP/expected-archive"
for mod in $mods; do
  printf 'customer-layout/mods/%s\n' "$mod/" "$mod/main.js" "$mod/mod.json" >> "$TMP/expected-archive"
done
LC_ALL=C sort -o "$TMP/expected-archive" "$TMP/expected-archive"
tar -tzf "$ARCHIVE" | LC_ALL=C sort > "$TMP/archive-contents"
cmp -s "$TMP/expected-archive" "$TMP/archive-contents" || fail "archive includes unexpected runtime files"
! grep -q '^customer-layout/mods/spaces/' "$TMP/archive-contents" || fail "archive bundled host-owned spaces mod"

roundtrip="$TMP/roundtrip/app-home"
fake_home="$TMP/roundtrip/fake-home"
seed_home "$roundtrip"
snapshot "$roundtrip" > "$TMP/roundtrip.before"
package=$(extract_package "$TMP/roundtrip/extract")
HOME="$fake_home" HERDR_APP_HOME="$roundtrip" "$package/install.sh"
tab=$(printf '\t')
awk -F "$tab" '$1 == "layouts/spaces-tree.json" && NF == 3 && $2 ~ /^[0-9]+$/ && $3 ~ /^[0-9]+$/ { found = 1 } END { exit !found }' "$roundtrip/.herdr-customer-layout/files" || fail "install record does not preserve the layout path"
python3 - "$roundtrip/layouts/spaces-tree.json" <<'PY'
import json
import sys

assert json.load(open(sys.argv[1]))["title"] == "Spaces Tree"
PY
cmp -s "$ROOT/layouts/spaces-tree.json" "$roundtrip/layouts/spaces-tree.json" || fail "installed layout differs from package source"
for asset in $graph_files; do
  cmp "$ROOT/mods/customer-git-graph/$asset" "$roundtrip/mods/customer-git-graph/$asset"
done
for mod in $mods; do
  cmp "$ROOT/mods/$mod/main.js" "$roundtrip/mods/$mod/main.js"
  cmp "$ROOT/mods/$mod/mod.json" "$roundtrip/mods/$mod/mod.json"
  HOME="$fake_home" HERDR_APP_HOME="$roundtrip" herdr-app check "$roundtrip/mods/$mod"
done
HOME="$fake_home" HERDR_APP_HOME="$roundtrip" "$package/uninstall.sh"
snapshot "$roundtrip" > "$TMP/roundtrip.after"
grep -Ev '^(dir ./mods/customer-(agents|machines|spaces|tabs|git-graph|pier-todos)$|file ./mods/customer-(agents|machines|spaces|tabs|git-graph|pier-todos)/(gpui-kit\.d\.ts|jsconfig\.json) )' "$TMP/roundtrip.after" > "$TMP/roundtrip.after-owned"
cmp -s "$TMP/roundtrip.before" "$TMP/roundtrip.after-owned" || fail "round trip changed original paths, bytes, or links outside Herdr-generated mod state"
[ ! -e "$roundtrip/.herdr-customer-layout" ] && [ ! -L "$roundtrip/.herdr-customer-layout" ] || fail "round trip left installer metadata"

# Upgrade a pre-rename install: remove its owned metadata but retain its edited source.
rename_home="$TMP/rename/app-home"
old=$(extract_package "$TMP/rename/extract")
mv "$old/mods/customer-pier-todos" "$old/mods/customer-todos"
printf "customer_mods='%s customer-todos'\n" "$graph_mods" >> "$old/inventory.sh"
(. "$old/inventory.sh"; layout_files $customer_mods) > "$old/manifest.txt"
HERDR_APP_HOME="$rename_home" "$old/install.sh"
printf '// user edit\n' >> "$rename_home/mods/customer-todos/main.js"
HERDR_APP_HOME="$rename_home" "$package/uninstall.sh"
[ ! -e "$rename_home/mods/customer-todos/mod.json" ] || fail 'kept retired mod metadata'
HERDR_APP_HOME="$rename_home" "$package/install.sh"
grep -q '// user edit' "$rename_home/mods/customer-todos/main.js" || fail 'lost retired mod edit'
[ -f "$rename_home/mods/customer-pier-todos/mod.json" ] || fail 'renamed mod missing after upgrade'

# Upgrade the last Graph-only inventory without removing user edits.
graph_home="$TMP/graph/app-home"
seed_home "$graph_home"
old=$(extract_package "$TMP/graph/extract")
printf "customer_mods='%s'\n" "$graph_mods" >> "$old/inventory.sh"
(. "$old/inventory.sh"; layout_files $customer_mods) > "$old/manifest.txt"
HERDR_APP_HOME="$graph_home" "$old/install.sh"
[ ! -e "$graph_home/mods/customer-pier-todos" ] || fail 'unexpected Pier Todos in old fixture'
printf '// edited\n' >> "$graph_home/mods/customer-git-graph/main.js"
HERDR_APP_HOME="$graph_home" "$package/uninstall.sh"
grep -q '// edited' "$graph_home/mods/customer-git-graph/main.js" || fail 'lost graph edit'
[ ! -e "$graph_home/mods/customer-git-graph/lanes.js" ] || fail 'kept old graph assets'

# Recreate pre-Graph packages without depending on Git history or shipping retired code.
old_package() {
  old=$(extract_package "$1")
  for mod in customer-files-window customer-files; do
    mkdir "$old/mods/$mod"
    printf '// retired\n' > "$old/mods/$mod/main.js"
    printf '{}\n' > "$old/mods/$mod/mod.json"
  done
  printf "customer_mods='customer-agents customer-machines customer-spaces customer-tabs customer-files-window customer-files'\n" > "$old/inventory.sh"
  cat >> "$old/inventory.sh" <<'EOF'
layout_files() {
  printf '%s\n' layouts/spaces-tree.json
  for mod do printf 'mods/%s\n' "$mod/main.js" "$mod/mod.json"; done
}
EOF
  . "$old/inventory.sh"
  layout_files $customer_mods > "$old/manifest.txt"
  printf '%s\n' "$old"
}

previous="$TMP/previous/Application Support/herdr"
seed_home "$previous"
old=$(old_package "$TMP/previous/extract")
HERDR_APP_HOME="$previous" "$old/install.sh"
printf '// edited\n' >> "$previous/mods/customer-files/main.js"
if HERDR_APP_HOME="$previous" "$package/install.sh"; then fail 'overwrote prior installation'; fi
HERDR_APP_HOME="$previous" "$package/uninstall.sh"
[ ! -e "$previous/mods/customer-files-window" ] || fail 'kept unchanged retired mod'
[ ! -e "$previous/mods/customer-files/mod.json" ] || fail 'kept retired metadata'
HERDR_APP_HOME="$previous" "$package/install.sh"
[ -f "$previous/mods/customer-git-graph/lanes.js" ] || fail 'missing lanes after upgrade'
HERDR_APP_HOME="$previous" "$package/uninstall.sh"
grep -q '// edited' "$previous/mods/customer-files/main.js" || fail 'lost retired user edit'

legacy="$TMP/legacy/app-home"
seed_home "$legacy"
package=$(old_package "$TMP/legacy/extract")
rm -rf "$package/mods/customer-spaces"
mv "$package/layouts/spaces-tree.json" "$package/layouts/customer.json"
python3 - "$package/inventory.sh" "$package/manifest.txt" <<'PY'
import pathlib
import sys

for path in map(pathlib.Path, sys.argv[1:]):
    text = path.read_text()
    text = text.replace("customer-spaces ", "")
    text = text.replace("mods/customer-spaces/main.js\nmods/customer-spaces/mod.json\n", "")
    path.write_text(text.replace("layouts/spaces-tree.json", "layouts/customer.json"))
PY
HOME="$TMP/legacy/fake-home" HERDR_APP_HOME="$legacy" "$package/install.sh"
awk -F "$tab" 'BEGIN { OFS = " " } { print $1, $2, $3 }' "$legacy/.herdr-customer-layout/files" > "$legacy/.herdr-customer-layout/files.legacy"
mv "$legacy/.herdr-customer-layout/files.legacy" "$legacy/.herdr-customer-layout/files"
set -- $(cksum "$legacy/.herdr-customer-layout/files")
printf '%s %s\n' "$1" "$2" > "$legacy/.herdr-customer-layout/files.cksum"
HOME="$TMP/legacy/fake-home" HERDR_APP_HOME="$legacy" "$ROOT/package/uninstall.sh"
[ ! -e "$legacy/layouts/customer.json" ] || fail "uninstall kept the legacy layout"
[ ! -e "$legacy/mods/customer-agents" ] || fail "uninstall kept the previous customer mod"
[ ! -e "$legacy/.herdr-customer-layout" ] && [ ! -L "$legacy/.herdr-customer-layout" ] || fail "legacy uninstall left installer metadata"
package=$(extract_package "$TMP/legacy/current-extract")
HOME="$TMP/legacy/fake-home" HERDR_APP_HOME="$legacy" "$package/install.sh"
[ -f "$legacy/mods/customer-spaces/main.js" ] || fail "upgrade did not install customer Spaces replacement"
HOME="$TMP/legacy/fake-home" HERDR_APP_HOME="$legacy" "$package/uninstall.sh"

transient="$TMP/transient/app-home"
seed_home "$transient"
package=$(old_package "$TMP/transient/extract")
mv "$package/layouts/spaces-tree.json" "$package/layouts/Spaces Tree.json"
python3 - "$package/inventory.sh" "$package/manifest.txt" <<'PY'
import pathlib
import sys

for path in map(pathlib.Path, sys.argv[1:]):
    text = path.read_text().replace("layouts/spaces-tree.json", "layouts/Spaces Tree.json")
    if path.name == "inventory.sh":
        text = text.replace("printf '%s\\n' layouts/Spaces Tree.json", "printf '%s\\n' 'layouts/Spaces Tree.json'")
    path.write_text(text)
PY
HOME="$TMP/transient/fake-home" HERDR_APP_HOME="$transient" "$package/install.sh"
HOME="$TMP/transient/fake-home" HERDR_APP_HOME="$transient" "$ROOT/package/uninstall.sh"
[ ! -e "$transient/layouts/Spaces Tree.json" ] || fail "uninstall kept the transient spaced layout"
[ ! -e "$transient/.herdr-customer-layout" ] && [ ! -L "$transient/.herdr-customer-layout" ] || fail "transient uninstall left installer metadata"

invalid="$TMP/invalid-package/app-home"
seed_home "$invalid"
package=$(extract_package "$TMP/invalid-package/extract")
printf '%s\n' layouts/spaces-tree.json > "$package/manifest.txt"
assert_install_fails_unchanged "$invalid" "$package"

empty="$TMP/empty-parents/app-home"
mkdir -p "$empty/layouts" "$empty/mods"
package=$(extract_package "$TMP/empty-parents/extract")
HOME="$TMP/empty-parents/fake-home" HERDR_APP_HOME="$empty" "$package/install.sh"
HOME="$TMP/empty-parents/fake-home" HERDR_APP_HOME="$empty" "$package/uninstall.sh"
[ -d "$empty/layouts" ] && [ -d "$empty/mods" ] || fail "uninstall removed pre-existing empty directories"

for collision in layout mod; do
  home="$TMP/collision-$collision/app-home"
  seed_home "$home"
  if [ "$collision" = layout ]; then
    printf '%s\n' 'existing Spaces Tree layout' > "$home/layouts/spaces-tree.json"
  else
    mkdir "$home/mods/customer-agents"
    printf '%s\n' 'existing customer mod' > "$home/mods/customer-agents/main.js"
  fi
  package=$(extract_package "$TMP/collision-$collision/extract")
  assert_install_fails_unchanged "$home" "$package"
done

preserved="$TMP/preserved/app-home"
seed_home "$preserved"
package=$(extract_package "$TMP/preserved/extract")
HOME="$TMP/preserved/fake-home" HERDR_APP_HOME="$preserved" "$package/install.sh"
printf '%s\n' '// user edit' >> "$preserved/mods/customer-agents/main.js"
printf '%s\n' 'user file' > "$preserved/mods/customer-agents/user-note.txt"
HOME="$TMP/preserved/fake-home" HERDR_APP_HOME="$preserved" "$package/uninstall.sh"
grep -F '// user edit' "$preserved/mods/customer-agents/main.js" >/dev/null || fail "uninstall removed edited customer file"
[ -f "$preserved/mods/customer-agents/user-note.txt" ] || fail "uninstall removed extra customer file"
[ ! -e "$preserved/mods/customer-agents/mod.json" ] || fail "uninstall kept unchanged customer file"
[ ! -e "$preserved/layouts/spaces-tree.json" ] || fail "uninstall kept unchanged layout"
[ ! -e "$preserved/.herdr-customer-layout" ] && [ ! -L "$preserved/.herdr-customer-layout" ] || fail "preserving user files left installer metadata"

real_home="$TMP/symlink-home/real"
seed_home "$real_home"
ln -s "$real_home" "$TMP/symlink-home/app-home"
package=$(extract_package "$TMP/symlink-home/extract")
if HOME="$TMP/symlink-home/fake-home" HERDR_APP_HOME="$TMP/symlink-home/app-home" "$package/install.sh"; then
  fail "install followed symlinked app home"
fi
[ ! -e "$real_home/layouts/spaces-tree.json" ] || fail "symlinked app home wrote outside target"

outside="$TMP/symlink-ancestor/outside"
mkdir -p "$outside"
ln -s "$outside" "$TMP/symlink-ancestor/redirect"
package=$(extract_package "$TMP/symlink-ancestor/extract")
if HOME="$TMP/symlink-ancestor/fake-home" HERDR_APP_HOME="$TMP/symlink-ancestor/redirect/app-home" "$package/install.sh"; then
  fail "install followed a symlinked app-home ancestor"
fi
[ ! -e "$outside/app-home/layouts/spaces-tree.json" ] || fail "symlinked app-home ancestor wrote outside target"

for parent in layouts mods mods/customer-tabs; do
  home="$TMP/symlink-$parent/app-home"
  outside="$TMP/symlink-$parent/outside"
  seed_home "$home"
  mkdir -p "$home/$parent"
  mv "$home/$parent" "$outside"
  ln -s "$outside" "$home/$parent"
  package=$(extract_package "$TMP/symlink-$parent/extract")
  if HOME="$TMP/symlink-$parent/fake-home" HERDR_APP_HOME="$home" "$package/install.sh"; then
    fail "install followed symlinked $parent parent"
  fi
  [ ! -e "$outside/spaces-tree.json" ] && [ ! -e "$outside/customer-agents" ] || fail "symlinked $parent parent wrote outside target"
done

printf '%s\n' 'PASS: customer layout package round trip is isolated and preserves user state'
