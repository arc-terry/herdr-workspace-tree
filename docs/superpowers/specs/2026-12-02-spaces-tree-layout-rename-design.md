# Spaces Tree Layout Design

## Intent
Show **Spaces Tree** in Herdr Settings → Look → Layout and in the gallery, while keeping a switchable safe layout ID.

## Goals
- Keep the first `RECIPE.md` heading as `# Spaces Tree` for the gallery title.
- Use `layouts/spaces-tree.json` as the Herdr layout ID; it must be switchable by `layout.switch`.
- Set the layout root field to `"title": "Spaces Tree"`, which Herdr Settings reads as the displayed layout title.
- Update package contents, tests, and documentation for the safe ID and displayed title.
- Preserve the tab-delimited ownership records and legacy `customer` uninstaller support introduced by the prior package release.

## Non-goals
- Do not rename the four `customer-*` mod IDs, their persisted state, or their UI behavior.
- Do not preserve `customer` as a selectable compatibility layout.
- Do not change the package archive or installer ownership-record names.

## Approach
Separate the machine-safe filename from the display title. `spaces-tree.json` is the identifier passed to `layout.switch`; the top-level `title` field is the human-readable label in Settings. Keep the package’s record parser compatible with both current tab-delimited and old space-delimited records so users who received the failed spaced-ID package can safely upgrade.

## Compatibility
This intentionally replaces the `customer` layout ID with `spaces-tree`. Existing installations must uninstall the old package before installing the new one; the new uninstaller accepts both old `customer` records and records written by the transient `Spaces Tree.json` package.
