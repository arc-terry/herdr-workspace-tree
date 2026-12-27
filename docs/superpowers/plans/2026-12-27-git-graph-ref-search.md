# Git Graph ref picker implementation plan

**Goal:** Jump to a branch or tag in the existing 300-commit graph without changing Git state.
**Spec:** `docs/superpowers/specs/2026-12-27-git-graph-ref-search-design.md`.
**Architecture:** Parse full decorations from the existing Git log into typed labels. Use retained native GPUI input and virtual-list scroll handles for the picker and commit graph. Keep picker state local to the overlay and reset it on repository changes. No extra subprocess or dependency.

- [x] Extend `tests/customer-git-graph.test.mjs` with a same-name branch and tag, distinct theme colors, HEAD, regex error/no-match, mouse and keyboard jumps, Escape and unchanged history/read count. Observe RED.
- [x] Update `mods/customer-git-graph/main.js`: one badge per ref, search names (not subjects), center/highlight target and keep graph lanes intact. Make results scrollable and reset selection on a new query or folder. Observe GREEN.
- [x] Update README and RECIPE. Run the whole suite, validate the mod and smoke-test the rendered window in an isolated app/Core. No live deployment or main merge.

Verified: eight scripts, six packaged mod checks, isolated light/dark picker renders and a synthetic tag jump. Scratch-only automation drove preview selection; keyboard and pointer handlers were exercised by tests, not manual input.
