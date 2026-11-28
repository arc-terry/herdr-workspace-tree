#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT HUP INT TERM

HERDR_APP_HOME="$TMP/home" "$ROOT/scripts/sync-dev.sh"
python3 - "$TMP/home/layouts/customer.json" <<'PY'
import json
import sys


def find(node, node_id):
    if node.get("id") == node_id:
        return node
    for child in node.get("children", []):
        found = find(child, node_id)
        if found:
            return found
    return None

with open(sys.argv[1]) as layout_file:
    layout = json.load(layout_file)

sidebar_lists = find(layout, "sidebar-lists")
assert sidebar_lists is not None
children = sidebar_lists["children"]
assert [child["id"] for child in children] == ["spaces", "customer-panel", "agents"]
panel = children[1]
assert panel["type"] == "block"
assert panel["size"] == {"px": 160}
assert panel["min"] == 90
assert panel["content"] == {"mod": "customer-panel"}
PY
HERDR_APP_HOME="$TMP/home" herdr-app check "$TMP/home/mods/customer-panel"
printf '%s\n' 'PASS: customer panel layout and mod load'
