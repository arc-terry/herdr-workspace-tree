#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT HUP INT TERM

HERDR_APP_HOME="$TMP/home" "$ROOT/scripts/sync-dev.sh"
python3 - "$TMP/home/layouts/spaces-tree.json" <<'PY'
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


def values(value):
    if isinstance(value, dict):
        for key, nested in value.items():
            yield key
            yield from values(nested)
    elif isinstance(value, list):
        for nested in value:
            yield from values(nested)
    else:
        yield value

with open(sys.argv[1]) as layout_file:
    layout = json.load(layout_file)

sidebar_lists = find(layout, "sidebar-lists")
assert sidebar_lists is not None
children = sidebar_lists["children"]
assert [child["id"] for child in children] == ["machines", "spaces", "agents"]
assert children[0]["content"] == {"mod": "customer-machines"}
assert children[0]["size"] == {"weight": 1}
assert children[0]["min"] == 72
assert children[1]["content"] == {"mod": "customer-spaces"}
assert children[2]["content"] == {"mod": "customer-agents"}
for child in children[1:]:
    assert child["size"] == {"weight": 1}
    assert child["min"] == 90
assert find(layout, "brand")["content"] == {"mod": "workspace-chrome"}
assert find(layout, "sidebar-footer")["content"]["mod"] == "workspace-chrome"
assert find(layout, "tabs")["content"] == {"mod": "customer-tabs"}
panel_body = find(layout, "panel-body")
assert [child["id"] for child in panel_body["children"]] == ["changes"]
assert panel_body["children"][0]["content"] == {"mod": "changes"}
assert "customer-panel" not in set(values(layout))
PY
HERDR_APP_HOME="$TMP/home" herdr-app check "$TMP/home/mods/customer-machines"
HERDR_APP_HOME="$TMP/home" herdr-app check "$TMP/home/mods/customer-spaces"
HERDR_APP_HOME="$TMP/home" herdr-app check "$TMP/home/mods/customer-agents"
printf '%s\n' 'PASS: customer Machine/Spaces/Agents layout and mod load'
