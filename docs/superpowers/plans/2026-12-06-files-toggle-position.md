# Files Toggle and Position Persistence Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Toggle the floating Files browser from the top bar while preserving its dropped position across restarts.

**Architecture:** Keep the existing keyed Herdr overlay, which already persists its dropped position. Track the active overlay ID in `CustomerTabs` and coordinate top-bar and header closes with one shared open-state key. Do not use `keep`, because persistence applies to geometry, not automatic reopening.

**Tech Stack:** Herdr JavaScript mods, Node assert test harness.

**Spec:** `docs/superpowers/specs/2026-12-06-files-toggle-position-design.md`

## Global Constraints

- Work only in the isolated `files-toggle-position` worktree.
- Do not change the native Herdr app, resize behavior, default `520 × 640` dimensions, Files browser behavior, or docked Changes behavior.
- Use the existing keyed `customer-files-window` overlay so Herdr owns position persistence.
- Do not set overlay `keep`; a manually closed Files window must remain closed after restart.
- Do not push, merge, release, or start further subagents.

## Review Focus

- The first Files click opens the window without selecting the docked panel; test it.
- The second click closes the returned overlay ID instead of reopening/replacing it; test it.
- Header × clears the same state, so the next top-bar click opens; test it.
- The overlay retains its stable key and initial dimensions; test it.
- Changes remains docked and unchanged; preserve its existing test.

---

### Task 1: Toggle and persist the Files overlay position

**Files:**
- Modify: `tests/customer-tabs.test.mjs`
- Modify: `tests/customer-files-window.test.mjs`
- Modify: `mods/customer-tabs/main.js`
- Modify: `mods/customer-files-window/main.js`
- Modify: `README.md`
- Modify: `RECIPE.md`

**Interfaces:**
- Consumes: Herdr `openOverlay(spec) -> id`, `closeOverlay(id)`, `shared(key)`, and `setShared(key, value)`.
- Produces: The existing `customer-files-window` keyed overlay opens on first Files click and closes on second click or header ×; its host-owned dropped position is reused on later opens and restarts.

- [ ] **Step 1: Write failing top-bar assertions** in `tests/customer-tabs.test.mjs` with mocked `closeOverlay`, `shared`, and `setShared`: first click opens the unchanged keyed `520 × 640` window, second click closes its returned ID and clears the open state, and Changes still runs its current docked-panel commands.
- [ ] **Step 2: Run `node tests/customer-tabs.test.mjs`** and confirm the toggle assertions fail because Files always calls `openOverlay`.
- [ ] **Step 3: Write a failing header assertion** in `tests/customer-files-window.test.mjs` that clicking × both closes `props().overlay` and clears the shared Files-open state.
- [ ] **Step 4: Run `node tests/customer-files-window.test.mjs`** and confirm it fails because the header does not update shared state.
- [ ] **Step 5: Implement coordinated close state** in `mods/customer-tabs/main.js` and `mods/customer-files-window/main.js`: retain the ID returned by `openOverlay`, use one shared Files-open key, call `closeOverlay` on a second top-bar click, and clear the key from either close path. Preserve the existing overlay key, layout, dimensions, and omitted `keep` field.
- [ ] **Step 6: Run both focused tests** with `node --test tests/customer-tabs.test.mjs tests/customer-files-window.test.mjs` and confirm they pass.
- [ ] **Step 7: Update `README.md` and `RECIPE.md`** to state that Files toggles from the top bar, its dropped position persists, and it remains fixed-size until the separate native capability exists.
- [ ] **Step 8: Run the full suite** with `set -e; for test in tests/*.sh; do sh "$test"; done; for test in tests/*.test.mjs; do node "$test"; done`.
- [ ] **Step 9: Commit** the implementation, tests, documentation, design, and plan.
