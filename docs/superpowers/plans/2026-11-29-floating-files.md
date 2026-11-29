# Floating Files Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the customer top-bar Files control open one movable, closable nonmodal Files window without resizing terminals, while retaining docked Changes.

**Architecture:** Replace the customer layout's shipped tab bar with a customer-owned copy that opens a keyed `window` overlay containing a title-bar mod and a minimally adapted copy of Files. The Files copy stops pointer presses from reaching the window drag handler; the title bar intentionally does not, while its close control does.

**Tech Stack:** Herdr layouts/mods, GPUI JavaScript, Node 24 fixture tests, POSIX shell.

**Spec:** `docs/superpowers/specs/2026-11-29-floating-files-design.md`

## Global Constraints

- Work only in the customer layout and customer-owned mods; never edit shipped assets or the personal app home.
- Open one keyed nonmodal `window` overlay, not a dock or drawer; it must be movable by its title bar and explicitly closable.
- Keep Files' focused-terminal-folder behavior and prevent Files clicks from beginning a window drag or moving terminal focus.
- Keep Changes docked and otherwise unchanged.
- Use only this checkout's absolute `.herdr-dev` home for any live validation; do not operate unrelated sessions.

## Review Focus

1. A second Files click replaces/raises the same keyed window rather than creating stacked copies — `customer-tabs.test.mjs` asserts one keyed window spec.
2. Files controls do not propagate their pointer press to the movable overlay — `customer-files-window.test.mjs` asserts the Files root stops it.
3. The title bar remains draggable but its close button does not start a drag — `customer-files-window.test.mjs` asserts title-bar and close handlers separately.
4. Changes still selects and shows the docked panel, and Files never selects it — `customer-tabs.test.mjs` asserts both action paths.
5. Customer layout has no second hidden Files copy that would continue polling — `custom-agents-test.sh` asserts the panel stack contains Changes only.

---

### Task 1: Specify the customer overlay and top-bar action

**Files:**
- Create: `tests/customer-tabs.test.mjs`
- Modify: `tests/custom-agents-test.sh`
- Modify: `layouts/customer.json`
- Create: `mods/customer-tabs/mod.json`
- Create: `mods/customer-tabs/main.js`

**Interfaces:**
- Consumes: Herdr `openOverlay({layout, kind: "window", key, width, height})`, existing tabs/Changes behavior.
- Produces: `customer-tabs` renders `panel-files` to open `{kind:"window", key:"customer-files-window"}` and preserves `panel-changes` dock actions.

- [ ] **Step 1: Write failing layout and renderer tests**

Assert the layout uses `customer-tabs`, its `panel-body` children are exactly `changes`, a Files click creates one overlay layout containing `customer-files-window` and `customer-files`, and a Changes click runs `layout.select(panel-body, changes)` then `layout.show(panel)`.

- [ ] **Step 2: Run the new renderer and layout tests to verify failure**

Run: `node tests/customer-tabs.test.mjs && sh tests/custom-agents-test.sh`

Expected: FAIL because the customer tab bar and overlay modules do not exist and Files remains docked.

- [ ] **Step 3: Implement the smallest customer-owned tab bar and layout change**

Copy shipped `tabs` into `mods/customer-tabs/main.js`; replace only Files' dock toggle with `openOverlay` using a stable key and an inline two-block overlay layout (header then browser). Retain Changes' existing enabled/persistence/dock behavior. Update `layouts/customer.json` to load `customer-tabs` and retain only `changes` under `panel-body`.

- [ ] **Step 4: Run the Task 1 checks**

Run: `node tests/customer-tabs.test.mjs && sh tests/custom-agents-test.sh`

Expected: PASS.

### Task 2: Make the overlay draggable only by its header

**Files:**
- Create: `tests/customer-files-window.test.mjs`
- Create: `mods/customer-files-window/mod.json`
- Create: `mods/customer-files-window/main.js`
- Create: `mods/customer-files/mod.json`
- Create: `mods/customer-files/main.js`

**Interfaces:**
- Consumes: overlay prop `overlay`, `closeOverlay(id)`, and the shipped Files implementation.
- Produces: `customer-files-window` leaves its title-bar press unhandled, stops the close button press, and closes its own overlay; `customer-files` preserves shipped Files behavior while stopping root left presses.

- [ ] **Step 1: Write failing header/browser event tests**

Use a GPUI fixture to assert that the title bar has no mouse-down stopper, the close button stops propagation then calls `closeOverlay(props().overlay)`, and the customer Files root stops left mouse propagation.

- [ ] **Step 2: Run the feature test to verify failure**

Run: `node tests/customer-files-window.test.mjs`

Expected: FAIL because the two customer-owned mods do not exist.

- [ ] **Step 3: Implement header and minimally adapted Files browser**

Render a Files title bar and explicit `×` close control in `customer-files-window`. Copy shipped `files/main.js` to `customer-files/main.js` unchanged except for a root left mouse-down propagation stop; retain its existing focused-pane location, file browsing, watches, limits, and read-only previews.

- [ ] **Step 4: Run the feature test and mod checks**

Run: `node tests/customer-files-window.test.mjs && HERDR_APP_HOME="$(pwd)/.herdr-dev" herdr-app check mods/customer-tabs && HERDR_APP_HOME="$(pwd)/.herdr-dev" herdr-app check mods/customer-files-window && HERDR_APP_HOME="$(pwd)/.herdr-dev" herdr-app check mods/customer-files`

Expected: PASS.

### Task 3: Document, validate, and commit the accepted feature

**Files:**
- Modify: `README.md`
- Modify: `docs/superpowers/specs/2026-11-29-floating-files-design.md`
- Modify: `docs/superpowers/plans/2026-11-29-floating-files.md`

**Interfaces:**
- Consumes: completed customer layout/mods and test suite.
- Produces: documented Files-window behavior and a local feature commit.

- [ ] **Step 1: Update the README and accepted design**

Document Files as a movable, nonmodal customer window with explicit close and retained focused-terminal-folder behavior; state Changes remains docked. Record the needed Files copy as the drag-propagation consequence of the host window contract.

- [ ] **Step 2: Run all project and feature checks**

Run: `sh tests/scripts-test.sh && sh tests/custom-agents-test.sh && node tests/custom-tree.test.mjs && node tests/customer-tabs.test.mjs && node tests/customer-files-window.test.mjs`

Expected: every command prints its PASS line or exits 0.

- [ ] **Step 3: Perform only safe live validation**

Run `HERDR_APP_HOME="$(pwd)/.herdr-dev" ./scripts/dev.sh` and, from another terminal using that same absolute home, validate the customer layout with `herdr-app status` and a screenshot only if doing so cannot operate unrelated sessions. Otherwise record the omitted live check.

- [ ] **Step 4: Commit the validated change locally**

```bash
git add README.md docs/superpowers layouts/customer.json mods/customer-tabs mods/customer-files mods/customer-files-window tests
git commit -m "feat: float Files in customer window"
```
