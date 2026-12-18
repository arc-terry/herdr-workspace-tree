# Spaces row agent-status implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add grouped blocked, working, and idle agent counts to each wide Spaces-panel Space row without counting shells.

**Architecture:** This is blocked on the owner choosing the integration path in the accompanying design. If the owner authorizes a customer replacement, add a package-owned `customer-spaces` mod, point the layout at it, and carry forward the shipped Spaces behavior while deriving per-Space counts from `agents()` plus live agent descendants from `terminals()`. Keep the shipped `spaces` module untouched.

**Tech Stack:** Herdr JavaScript mod (QuickJS/gpui), Node 24 `assert` render fixture, shell package tests.

**Spec:** `docs/superpowers/specs/2026-12-19-spaces-row-agent-status-design.md`

## Global Constraints

- Do not edit, package, or install the shipped `spaces` mod.
- Count roots by exact `AgentInfo.space` and live agent descendants under their root; never count shells.
- Render nonzero groups only, in blocked, working, idle order, with hover tooltips and no visible status words.
- Keep the compact rail, native Space interactions, and live installation unchanged.
- Do not implement until the owner approves this plan and explicitly chooses the integration path.

## Review Focus

- Mixed blocked/working/idle agents in one Space retain all three groups in the fixed order; test in Task 2.
- A pane-less `done` child becomes idle and a pane-less `error` child becomes blocked; test in Task 2.
- A listed child appears and counts once, not once as a root and again as a descendant; test in Task 2.
- Remote roots and descendants count only under their exact remote Space ID; test in Task 2.
- Shells, even with Space labels, never affect a Space-row count; test in Task 2.

## Blocking decision

The current layout uses the host-owned `spaces` module. Repository policy (`RECIPE.md`, `docs/layout-package.md`, and `docs/spaces-forest-sidebar-assessment.md`) says shipped modules are read-only references and must not be copied or changed. The supported customer integration mechanism is a different custom module selected by `layouts/spaces-tree.json`.

Before Task 2, the owner must choose one:

- **Native Herdr support:** stop this repository plan; request a host-provided row extension or native implementation.
- **Customer replacement:** explicitly authorize the maintained `customer-spaces` replacement described below.

## File structure after customer-replacement authorization

- `mods/customer-spaces/main.js` — package-owned replacement for the Spaces view; preserves existing Space UI and renders attributed status groups.
- `mods/customer-spaces/mod.json` — declares the replacement mod.
- `layouts/spaces-tree.json` — changes only the Spaces block from `spaces` to `customer-spaces`.
- `tests/customer-spaces.test.mjs` — isolated render fixture for status attribution, markers, tooltips, and unaffected row interactions.
- `package/inventory.sh`, `package/manifest.txt`, `package/README.md`, `tests/layout-package-test.sh`, `tests/custom-agents-test.sh`, `RECIPE.md`, and `docs/layout-package.md` — recognize exactly one additional customer-owned mod and no shipped-mod mutation.

### Task 1: Confirm the integration path

**Files:**
- Modify: none

**Interfaces:**
- Consumes: the two choices in the approved design.
- Produces: either an upstream/native request with no repository implementation, or explicit authorization for the `customer-spaces` replacement.

- [ ] **Step 1: Obtain the owner's explicit choice**

Record whether this repository must wait for Native Herdr support or may maintain a replacement `customer-spaces` module.

- [ ] **Step 2: Stop on Native Herdr support**

Expected: no production, package, or test files change in this repository.

- [ ] **Step 3: Continue to Task 2 only after customer-replacement authorization**

Expected: the owner has accepted the additional fork maintenance and package surface.

### Task 2: Add and verify the customer-owned Spaces replacement

**Files:**
- Create: `mods/customer-spaces/main.js`
- Create: `mods/customer-spaces/mod.json`
- Create: `tests/customer-spaces.test.mjs`
- Modify: `layouts/spaces-tree.json`

**Interfaces:**
- Consumes: `spaces()`, `agents()`, `terminals()`, and the shipped Spaces view's existing selection/reorder/machine/worktree behavior.
- Produces: `customer-spaces`, a layout-referenced view that renders counts `{ blocked, working, idle }` for each wide Space row.

- [ ] **Step 1: Write failing render assertions in `tests/customer-spaces.test.mjs`**

Create a local/remote fixture containing roots, kept children, pane-less working/done/error children, and labelled/unlabelled shells. Assert the wide row for one Space contains `!2`, spinner plus `3`, and hollow-circle plus `1` in that order; zero groups are absent; tooltips name the status/count; remote IDs stay isolated; and shells add no count. Assert selection and drag/reorder controls remain present and that compact rows remain unchanged.

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `node tests/customer-spaces.test.mjs`

Expected: FAIL because `customer-spaces` does not exist.

- [ ] **Step 3: Implement `customer-spaces`**

Port the current shipped Spaces behavior into the new customer-owned module without changing shipped files. Derive counts from listed root agents and recursive live agent descendants, deduplicating address values and assigning each descendant to its included root's exact Space ID. Do not include non-agent terminals. Render the three approved groups after the wide row name, reusing `mods/workspace-chrome/spinner.svg` for working and existing theme colors; attach status/count tooltips.

- [ ] **Step 4: Point the Spaces block at the owned replacement**

In `layouts/spaces-tree.json`, change only the `spaces` block's `content.mod` to `customer-spaces`.

- [ ] **Step 5: Run the focused test to verify it passes**

Run: `node tests/customer-spaces.test.mjs`

Expected: PASS with the approved order, attribution, tooltip, and unchanged compact-row assertions.

- [ ] **Step 6: Commit the functional change**

```sh
git add mods/customer-spaces layouts/spaces-tree.json tests/customer-spaces.test.mjs
git commit -m "feat: show agent status on Spaces rows"
```

### Task 3: Package the owned replacement and run regressions

**Files:**
- Modify: `package/inventory.sh`
- Modify: `package/manifest.txt`
- Modify: `package/README.md`
- Modify: `tests/layout-package-test.sh`
- Modify: `tests/custom-agents-test.sh`
- Modify: `RECIPE.md`
- Modify: `docs/layout-package.md`

**Interfaces:**
- Consumes: the new owned `customer-spaces` module from Task 2 and the existing package inventory interface.
- Produces: an archive that owns, checks, installs, and removes `customer-spaces` without touching host files.

- [ ] **Step 1: Write failing package/layout assertions**

Extend package expectations to include `customer-spaces` and require the layout's Spaces block to reference it. Retain the existing assertions that no host-owned `spaces` payload is installed.

- [ ] **Step 2: Run package/layout tests to verify they fail**

Run: `sh tests/custom-agents-test.sh && sh tests/layout-package-test.sh`

Expected: FAIL because the owned replacement is absent from the inventory and archive expectations.

- [ ] **Step 3: Add the replacement to the customer-owned package inventory and documentation**

List exactly `customer-spaces` alongside the existing customer mods in the inventory, manifest, package test fixture, package README, recipe, and package guide. Update wording so it explicitly identifies `customer-spaces` as a maintained replacement while all other host modules remain references.

- [ ] **Step 4: Run focused regressions**

Run:

```sh
node tests/customer-spaces.test.mjs
sh tests/custom-agents-test.sh
sh tests/layout-package-test.sh
```

Expected: all three commands exit 0.

- [ ] **Step 5: Run the complete automated suite**

Run:

```sh
set -e
for test in tests/*.sh; do sh "$test"; done
for test in tests/*.test.mjs; do node "$test"; done
```

Expected: every test exits 0.

- [ ] **Step 6: Commit package and documentation coverage**

```sh
git add package tests/custom-agents-test.sh tests/layout-package-test.sh RECIPE.md docs/layout-package.md
git commit -m "chore: package customer Spaces replacement"
```

## Self-review

- **Spec coverage:** Task 2 covers the approved marker order, zero omission, tooltips, root/descendant attribution, and shell exclusion. Task 3 keeps package ownership and no-live-install boundaries explicit.
- **Step scan:** Each post-decision step has one test, implementation, verification, or commit action. Task 1 intentionally gates every implementation action on the owner's integration choice.
- **Type consistency:** The plan uses the exact host collections already consumed by Forest (`agents()`, `terminals()`, `spaces()`) and one named replacement module, `customer-spaces`.
- **Review Focus:** All five listed edge classes have an explicit Task 2 test assertion.
- **Proportion:** The plan names only the necessary replacement, layout, test, and package surfaces; it does not redesign native Spaces behavior.

## Execution handoff

This plan is blocked pending the owner's explicit integration choice and plan approval. If the customer-replacement path is approved, use the execution method specified in the plan header and keep all work in `/Users/terryyu/project/herdr-workspace-tree-layout/.worktrees/feature-spaces-row-agent-status`.
