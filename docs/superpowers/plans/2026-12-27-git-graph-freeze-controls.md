# Git Graph freeze controls implementation plan

**Spec:** `docs/superpowers/specs/2026-12-27-git-graph-freeze-controls-design.md`

## Constraints

- Work only in this worktree and keep Git history reads local/no-fetch.
- Use active theme colors and existing GPUI APIs; do not add dependencies.
- Preserve title-bar dragging outside controls.

## Tasks

1. **RED — reference metadata and badges**
   - Extend `tests/customer-git-graph.test.mjs` with local-vs-remote ref assertions in the graph and picker, plus tag/HEAD regression coverage.
   - Run `node tests/customer-git-graph.test.mjs`; confirm failure for missing remote distinction.
   - Update `mods/customer-git-graph/main.js` to retain ref kind and theme badge styling.
   - Re-run the focused test; commit only after green.

2. **RED — frozen repository selection**
   - Add A/B focus, invalid-focus, stale-read, manual-refresh, and close/reopen tests to `tests/customer-git-graph.test.mjs`.
   - Run the focused test; confirm failure.
   - Add instance-only frozen cwd state and make read selection follow frozen cwd or valid active local focus.
   - Re-run focused test; commit only after green.

3. **RED — title-bar controls**
   - Add tests for Freeze/Unfreeze labels, keyboard activation, disabled state, focus/pressed styles, tooltip/a11y, and drag prevention.
   - Run the focused test; confirm failure.
   - Factor the smallest local title-bar control helper and render Refresh, Freeze/Unfreeze, Close through it.
   - Re-run focused test; commit only after green.

4. **Verification and review**
   - Run every `tests/*.sh` via `sh`, every `tests/*.test.mjs` via `node`, then `npm run check` and package checks.
   - Review the diff for no network/remote operations and both theme paths.
   - Commit the verified tracked-source changes and report commit hash, preview, results, and remaining gaps.

## Review focus

Ensure async reads cannot overwrite a newer selected repository; frozen invalid focus preserves the existing graph; unfreeze invalid focus clears it; all references use theme-derived colors; controls remain keyboard accessible and do not steal title-bar dragging.
