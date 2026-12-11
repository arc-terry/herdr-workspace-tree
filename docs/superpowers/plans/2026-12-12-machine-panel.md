# Machine Panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a packaged Machine sidebar panel that lists every host and switches a ready host to its remembered Space.

**Architecture:** A new `customer-machines` Herdr mod owns only machine row rendering and a small local-storage map of last-active Space IDs. The layout gives that mod a top sibling block ahead of native Spaces and Forest; existing package inventory drives all archive/install ownership.

**Tech Stack:** Herdr mod JavaScript (QuickJS/gpui), Node 24 `assert` render fixtures, POSIX shell package tests.

**Spec:** `docs/superpowers/specs/2026-12-12-machine-panel-design.md`

## Global Constraints

- Preserve native Spaces, Forest, both Forest modes, existing controls, and behavior.
- Do not copy or modify Herdr-shipped Spaces/Machines UI, native Herdr, real machines, settings, or active-layout state.
- List the local host and every `machines()` remote, including ready, loading, and unavailable states.
- A machine row navigates only through `run("space.select", { id })`; never invent a `machine.select` call.
- A ready row selects the validated remembered Space for its machine, falling back to the first current matching Space; loading, unavailable, and empty-ready rows stay disabled.
- Refresh remembered Space IDs from each native active-Space snapshot; use a stable local-host storage key distinct from remote names.
- Keep Spaces and Forest at their existing 90 px minima; add Machine above them at 72 px minimum with equal-weight siblings.
- Add no dependency and do not create a preview image without a permitted disposable live acceptance pass.
- Package `customer-machines` through the existing inventory/manifest contract and update exact customer-mod counts in tests/docs.

## Review Focus

- A null/absent `space.machine` must map only to the local row, while a remote name must not match local or another remote; cover in Task 1 fixture assertions.
- A stale remembered ID must be revalidated before `space.select` and fall back to the first current same-machine Space; cover in Task 1 click assertions.
- Loading, unavailable, and ready-but-empty machines must render but never invoke navigation; cover in Task 1 click assertions.
- The latest Space selected outside the Machine panel must become that machine's remembered target; cover by changing the active fixture snapshot in Task 1.
- The archive must own the new mod and uninstall must leave no new generated check artifacts; update Task 2's archive mod list and preservation regex.

---

### Task 1: Build and test the customer Machine mod

**Files:**
- Create: `mods/customer-machines/main.js`
- Create: `mods/customer-machines/mod.json`
- Create: `tests/machine-panel.test.mjs`

**Interfaces:**
- Consumes: `machines()` rows `{ name: string | null, layout?: string }`, `spaces()` rows `{ id: string, machine?: string | null, active?: boolean }`, `layout()`, `theme()`, and `run(name, args)` from `herdr`.
- Produces: default `Machines extends View`, rendered row IDs `machine-local` and `machine-<remote name>`, and localStorage key `machines.last-space` containing a machine-key-to-Space-ID object.

- [ ] **Step 1: Write the failing render fixture in `tests/machine-panel.test.mjs`**

Use the existing `custom-tree.test.mjs` proxy-element/import-hook pattern. Stub one local ready machine, ready remote(s), a loading remote, an unavailable remote, and a ready remote with no Spaces. Assert that local is labeled `This computer`; all states render; only a ready row with a candidate Space receives a click navigation; the active row gets selected styling; a remote active-Space snapshot is remembered; a click uses that remembered ID; a stale saved ID falls back to the first matching current Space; and narrow layout retains accessible stateful rows.

- [ ] **Step 2: Run the focused test to verify it fails**

Run: `node tests/machine-panel.test.mjs`

Expected: FAIL because `mods/customer-machines/main.js` does not exist.

- [ ] **Step 3: Implement `Machines` in `mods/customer-machines/main.js` and add its manifest**

Use the established `View` plus `v_flex`/`h_flex` render pattern. Derive a machine key using a fixed local sentinel and the remote name otherwise. Read `machines.last-space` defensively as a plain object; overwrite the active Space's entry on render. For each host, filter `spaces()` by exact local/remote membership, resolve a valid saved ID or first candidate only when `layout === "ready"`, and have a clickable row call `run("space.select", { id })`. Render `Loading`, `Unavailable`, or `No spaces` as applicable without a click handler. Use sidebar width `< 160` for the compact styling while retaining an accessibility label with host name, state, and availability.

Create `mods/customer-machines/mod.json` with `{"place":"none","title":"Machine"}` to match the customer mod convention.

- [ ] **Step 4: Run the focused test to verify it passes**

Run: `node tests/machine-panel.test.mjs`

Expected: `PASS: Machine panel lists host states and selects validated remembered Spaces`.

- [ ] **Step 5: Commit the focused mod and test**

```bash
git add mods/customer-machines tests/machine-panel.test.mjs
git commit -m "feat: add Machine panel"
```

### Task 2: Integrate the panel into the layout, package, and docs

**Files:**
- Modify: `layouts/spaces-tree.json`
- Modify: `package/inventory.sh`
- Modify: `package/manifest.txt`
- Modify: `tests/custom-agents-test.sh`
- Modify: `tests/layout-package-test.sh`
- Modify: `README.md`
- Modify: `RECIPE.md`
- Modify: `docs/layout-package.md`
- Modify: `docs/maintaining.md`

**Interfaces:**
- Consumes: Task 1's customer mod ID `customer-machines` and its files.
- Produces: layout child sequence `machines`, `spaces`, `agents`; package inventory that lists all five customer mods and archive tests that accept only those files.

- [ ] **Step 1: Extend integration/package expectations before product configuration**

In `tests/custom-agents-test.sh`, expect `sidebar-lists` children `machines`, `spaces`, `agents`; assert Machine uses `customer-machines`, appears before Spaces, has equal-weight sizing and a 72 px minimum, and check the new mod in the disposable home.

In `tests/layout-package-test.sh`, add `customer-machines` to its expected archive/install mod list and preservation-artifact regular expression so package round-trip proves ownership and leaves only the five allowed generated mod directories/artifacts.

- [ ] **Step 2: Run integration tests to verify they fail**

Run: `sh tests/custom-agents-test.sh && sh tests/layout-package-test.sh`

Expected: FAIL because the layout and inventory do not yet include `customer-machines`.

- [ ] **Step 3: Add the Machine layout block and package inventory entries**

Add the first `sidebar-lists` child in `layouts/spaces-tree.json`:

```json
{
  "id": "machines",
  "type": "block",
  "size": { "weight": 1 },
  "min": 72,
  "content": { "mod": "customer-machines" }
}
```

Keep existing Spaces and Forest children in that order afterward with their 90 px minima. Add `customer-machines` to `customer_mods` in `package/inventory.sh` and add its `main.js` and `mod.json` lines to `package/manifest.txt` at the matching sorted module location.

- [ ] **Step 4: Update user and package documentation**

Describe the new Machine panel in `README.md` and `RECIPE.md`: it is above Spaces, lists all machine states, and selects its remembered/current fallback Space only when ready. Update the four-mod package/check wording in `docs/layout-package.md` and `docs/maintaining.md` to five. Do not claim a live check or modify `preview.png`; `NOTICE.md` lists only adapted upstream modules, so it does not need this original mod.

- [ ] **Step 5: Run integration tests to verify they pass**

Run: `sh tests/custom-agents-test.sh && sh tests/layout-package-test.sh`

Expected: both PASS; `herdr-app check` runs in disposable homes only and may emit the existing stranded-timer warnings.

- [ ] **Step 6: Commit layout, package, tests, and docs**

```bash
git add layouts/spaces-tree.json package/inventory.sh package/manifest.txt \
  tests/custom-agents-test.sh tests/layout-package-test.sh README.md RECIPE.md \
  docs/layout-package.md docs/maintaining.md
git commit -m "feat: integrate Machine panel"
```

### Task 3: Run the complete regression suite

**Files:**
- Verify only: `tests/*.sh`, `tests/*.test.mjs`

**Interfaces:**
- Consumes: completed Tasks 1–2.
- Produces: regression evidence for the branch; no product change.

- [ ] **Step 1: Run the full clean-checkout command**

```bash
set -e
for test in tests/*.sh; do sh "$test"; done
for test in tests/*.test.mjs; do node "$test"; done
```

Expected: every command exits 0, including the new Machine render test and package round trip. Existing Herdr stranded-timer warnings are acceptable only where `herdr-app check` already produces them.

- [ ] **Step 2: Inspect the finished branch state**

Run: `git status --short --branch && git log --oneline main..HEAD`

Expected: the feature branch is clean; output contains the design commit and both implementation commits, with no main edits, merge, push, or tag.
