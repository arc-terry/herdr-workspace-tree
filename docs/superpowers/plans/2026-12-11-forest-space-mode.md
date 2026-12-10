# Forest Space Mode Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a persisted Forest Space mode that follows the active native Space while leaving Machine mode unchanged.

**Architecture:** Keep the existing `customer-agents` view and derive the selected scope during each render. A small local mode value, mirrored through Herdr shared state for the popup-to-sidebar update, controls whether current grouping receives every active-machine Space or only the active Space. Reuse the existing grouping, tree, count, navigation, fold, and rail paths after supplying that scoped input.

**Tech Stack:** Herdr mod JavaScript (QuickJS/gpui), Node 24 `assert` render fixture.

**Spec:** `docs/superpowers/specs/2026-12-11-forest-space-mode-design.md`

## Global Constraints

- Default to Machine and preserve all documented v0.5.0 Machine-mode behavior.
- Space mode follows the selected native Space; do not add pinning or alter native Spaces.
- Persist the selected mode locally across restart; a fresh install starts in Machine.
- Exclude unassigned same-machine shells in Space mode; resolve bare remote labels to their qualified host IDs.
- Preserve remote-ID isolation, nested agents, counts, navigation, folds, active-path reveal, notices, and compact rail conventions.
- Do not modify `main`, native Herdr, or real terminals/machines; do not spawn agents, merge, push, tag, publish, or release-document.

## Review Focus

- A remote shell carrying bare `herdr.space: 's'` must resolve to `remote/s`, never local `s` — test in Task 1.
- A same-machine shell without `herdr.space` must remain present in Machine mode but be absent in Space mode — test in Task 1.
- A nested child without its own Space label must remain below an included Space root and cannot pull in a different-machine descendant — test in Task 1.
- Switching Space selections while Space mode is active must retain one real heading, update its name, reveal its active path, and keep folds/navigation by ID — test in Task 1.
- Restart state must restore only the recognized `space` value; missing or invalid stored data must fall back to Machine — test in Task 1.

---

### Task 1: Scope Forest by persisted mode

**Files:**
- Modify: `mods/customer-agents/main.js:39-60, 77-86, 206-244, 377-490`
- Modify: `tests/custom-tree.test.mjs:5-47, 219-244`
- Create: `docs/superpowers/specs/2026-12-11-forest-space-mode-design.md`
- Create: `docs/superpowers/plans/2026-12-11-forest-space-mode.md`

**Interfaces:**
- Consumes: Herdr `spaces()`, `machines()`, `agents()`, `terminals()`, `shared()`, `setShared()`, and the existing mode-popup props.
- Produces: local `forest.mode` (`'machine' | 'space'`), a two-option Mode popup, and a render scope of machine Spaces or exactly the native active Space.

- [ ] **Step 1: Write the failing render assertions**

Extend the fixture's local storage and shared-state stubs so a mode selection can be observed and restored. Add assertions that the initial render/menu remains Machine, then select Space and assert all of the following from the existing mixed local/remote fixture:

```js
assert.deepEqual(text(render()), [
  'Machine', 'Follows selected Space · remote',
  '✓ Space', 'Follows selected Space · remote project',
]);
assert(text(render()).includes('Forest · remote project'));
assert(!ids().includes('sub-remote/t10'));
assert(ids().includes('ag-remote/t7'));
assert(ids().includes('sub-remote/t8'));
```

Also assert Machine still includes `sub-remote/t10`; the local Space mode excludes remote IDs; the remote bare-labelled shell `sub-remote/t9` remains assigned; count values and header/tab click calls match the existing behavior; compact mode contains only qualifying agents; and a newly constructed view restores `space`, while a missing/invalid value falls back to Machine.

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `node tests/custom-tree.test.mjs`

Expected: FAIL because Space is not a menu choice, the heading remains machine-based, and unassigned shells are still present.

- [ ] **Step 3: Implement the minimal scope and mode selection in `mods/customer-agents/main.js`**

Add a small mode reader/writer around local storage that accepts only `'space'`; use `setShared('forest.mode', value)` when a popup choice changes so the open sidebar rerenders, then close the popup. Render checked Machine and Space choices with follow details. Use a single host-ID qualification helper for bare remote tab/Space labels.

In Machine mode, retain the current `spaceList`, direct-shell, heading, and compact-row inputs unchanged. In Space mode, set `spaceList` to the active Space only and admit direct shells only if their qualified `herdr.space` label equals that active Space ID. Keep `all` machine-scoped so descendants remain exactly as they are today. Select heading copy from the same mode.

- [ ] **Step 4: Run the focused test to verify it passes**

Run: `node tests/custom-tree.test.mjs`

Expected: `PASS: Forest follows the selected machine and preserves scoped navigation and counts` (or the updated equivalent that names both modes).

- [ ] **Step 5: Run the complete automated suite**

Run:

```sh
set -e
for test in tests/*.sh; do sh "$test"; done
for test in tests/*.test.mjs; do node "$test"; done
```

Expected: every script exits 0; only the documented stranded-timer warnings may appear during mod checks.

- [ ] **Step 6: Commit the scoped feature on the feature branch**

```sh
git add mods/customer-agents/main.js tests/custom-tree.test.mjs \
  docs/superpowers/specs/2026-12-11-forest-space-mode-design.md \
  docs/superpowers/plans/2026-12-11-forest-space-mode.md
git commit -m "feat: add Forest Space mode"
```

Expected: one commit on `feature/forest-space-mode`; `main` remains unchanged.
