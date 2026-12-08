# Forest Heading Status Counts Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show counted blocked, unseen-done, and working markers on expanded Forest space headings.

**Architecture:** Replace the current working-space `Set` in `Agents.render()` with an attributed per-space status-count map. Reuse `Agents.tree()` and `kidStatus()` so the heading uses exactly Forest's existing child and done semantics, then render only nonzero markers in stable blocked/done/working order.

**Tech Stack:** Herdr JavaScript mod, Node 24 assert render harness, shell layout suite.

**Spec:** `docs/superpowers/specs/2026-12-08-forest-heading-status-counts-design.md`

## Global Constraints

- Change only `mods/customer-agents/main.js`, `tests/custom-tree.test.mjs`, and these approved design/plan documents.
- Count only agents Forest can attribute through a listed root's `AgentInfo.space`; preserve exact remote IDs.
- A done count is host-transient and must disappear when the host reports idle; do not persist completion history.
- Preserve navigation, folds, compact rail, and native Spaces. Do not touch the native Herdr home, package/release files, merge, push, or start agents.

## Review Focus

- Mixed blocked/done/working agents in one space render all three counts, not a priority summary; test in Task 1.
- A pane-less live working child counts under its blocked parent's space; test in Task 1.
- A pane-less child reporting done remains idle under existing attribution semantics; test in Task 1.
- A kept child with an `agents()` row contributes its own done count exactly once; test in Task 1.
- A remote root agent's exact remote space ID receives only its own count; test in Task 1.

---

### Task 1: Attribute and render Forest heading status counts

**Files:**
- Modify: `tests/custom-tree.test.mjs`
- Modify: `mods/customer-agents/main.js`

**Interfaces:**
- Consumes: `agents()`, `terminals()`, `Agents.tree(all, address)`, `kidStatus(child, listed)`, and `AgentInfo.space`.
- Produces: one nonzero `!<count>`, done-dot-plus-count, and spinner-plus-count on an expanded `sp-<space-id>` Forest heading, ordered blocked, done, working.

- [ ] **Step 1: Write failing render assertions in `tests/custom-tree.test.mjs`**

  Make the existing heading-status fixture contain two attributed blocked agents, one done listed child, and three working agents (including a pane-less child). Assert that `sp-s` contains the blocked marker/count, done marker/count, a working spinner/count, in that order; assert remote attribution stays isolated; assert the pane-less done child adds no done count.

- [ ] **Step 2: Run the focused test to verify it fails**

  Run: `node tests/custom-tree.test.mjs`

  Expected: FAIL because Forest currently renders only a working spinner and no heading counts.

- [ ] **Step 3: Implement per-space counts in `Agents.render()` in `mods/customer-agents/main.js`**

  Derive a `Map<string, { blocked: number, done: number, working: number }>` from each rendered root and its live descendants. Deduplicate descendant addresses, use the root's space ID for descendants, and use `kidStatus()` for child status. Replace `workingSpaces` with this map and render each nonzero marker/count on non-tab headers in blocked/done/working order. Keep heading rendering absent in compact mode.

- [ ] **Step 4: Run the focused test to verify it passes**

  Run: `node tests/custom-tree.test.mjs`

  Expected: `PASS: Workspace tree navigates by host IDs and folds independently`

- [ ] **Step 5: Run the full layout suite**

  Run:
  ```sh
  (
    set -e
    for test in tests/*.sh; do sh "$test"; done
    for test in tests/*.test.mjs; do node "$test"; done
  )
  ```

  Expected: all shell and Node layout tests pass.

- [ ] **Step 6: Commit the focused change**

  ```sh
  git add mods/customer-agents/main.js tests/custom-tree.test.mjs \
    docs/superpowers/specs/2026-12-08-forest-heading-status-counts-design.md \
    docs/superpowers/plans/2026-12-08-forest-heading-status-counts.md
  git commit -m "feat: count Forest heading agent statuses"
  ```

## Self-review

- **Spec coverage:** Task 1 covers counted simultaneous markers, exact root/child/remote attribution, host-transient done, and compact-mode preservation. No gaps.
- **Step scan:** Each step is a single test-first, implementation, verification, or commit action.
- **Type consistency:** The count map and its three named status counts are defined and consumed within Task 1.
- **Review focus:** Every listed mixed/child/remote failure mode has a named test assertion in Task 1.
- **Proportion:** One focused task matches the small, two-source-file implementation.
