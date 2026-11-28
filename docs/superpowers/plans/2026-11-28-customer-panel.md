# Customer Panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a static Customer panel between Spaces and Agents in a customer-owned Herdr layout.

**Architecture:** A `customer-panel` GPUI view renders only a title. `customer.json` is a copy of the installed main layout with one fixed-height block inserted in `sidebar-lists`, leaving the normal layout untouched.

**Tech Stack:** Herdr modules, GPUI JavaScript, JSON layouts, POSIX shell, Python 3 JSON parser.

**Spec:** `docs/superpowers/specs/2026-11-28-customer-panel-design.md`

## Global Constraints

- Do not modify `~/.config/herdr-app/layouts/main.json`.
- Panel has no data, actions, network access, or polling.
- The panel is between Spaces and Agents, has `id` and mod name `customer-panel`, `size.px` 160, and `min` 90.
- `herdr-app check` must pass for the panel.

## Review Focus

- Layout must contain the panel only in the customer-owned layout; test the normal layout is not a project artifact.
- `sidebar-lists` child order must be `spaces`, `customer-panel`, `agents`; test the parsed JSON order.
- The panel must remain visually bounded at 160 px rather than consuming remaining sidebar space; test `size.px` is 160.
- The mod must load in a fresh temporary app home; test with `herdr-app check`.
- The copied layout must retain the existing frame and work-area blocks; inspect the live screenshot after switching layouts.

---

## File Structure

```text
mods/customer-panel/
├── mod.json                 # undocked Customer panel metadata
└── main.js                  # static GPUI Customer title
layouts/customer.json        # main layout plus panel block
 tests/customer-panel-test.sh # sync, parsed-layout, and mod-load integration test
```

### Task 1: Add and Validate the Customer Panel

**Files:**
- Create: `mods/customer-panel/mod.json`
- Create: `mods/customer-panel/main.js`
- Create: `layouts/customer.json`
- Create: `tests/customer-panel-test.sh`

**Interfaces:**
- Consumes: `scripts/sync-dev.sh`, the installed `herdr-app` CLI, and the standard `main` layout shape.
- Produces: mod name `customer-panel` and layout name `customer`.

- [ ] **Step 1: Write the failing integration test**

Create `tests/customer-panel-test.sh`. It must sync to a temporary `HERDR_APP_HOME`, parse `layouts/customer.json` with Python 3, assert the `sidebar-lists` child IDs are exactly `spaces`, `customer-panel`, `agents`, assert the inserted block has `size.px == 160` and `min == 90`, then run `herdr-app check <temporary-home>/mods/customer-panel`.

- [ ] **Step 2: Run the test to verify it fails**

Run: `sh tests/customer-panel-test.sh`

Expected: FAIL because the customer layout and panel module do not exist.

- [ ] **Step 3: Add the static `customer-panel` module and customer layout**

`mod.json` contains `{ "place": "none", "title": "Customer" }`. `main.js` default-exports `CustomerPanel extends View` and renders a theme-colored `Customer` heading only. Copy the installed `main.json` to `layouts/customer.json`, then insert the fixed panel block after `spaces` and before `agents` under `sidebar-lists`.

- [ ] **Step 4: Run the integration test to verify it passes**

Run: `sh tests/customer-panel-test.sh`

Expected: the parsed layout assertions pass and `herdr-app check` reports `check passed`.

- [ ] **Step 5: Run the existing scaffold suite**

Run: `sh tests/scripts-test.sh && sh -n scripts/*.sh tests/*.sh`

Expected: PASS.

- [ ] **Step 6: Verify in a live isolated app**

Run `HERDR_APP_HOME="$PWD/.herdr-dev" ./scripts/dev.sh`, switch to the `customer` layout with `herdr-app do layout.switch '{"name":"customer"}'`, then run `HERDR_APP_HOME="$PWD/.herdr-dev" herdr-app status` and `HERDR_APP_HOME="$PWD/.herdr-dev" herdr-app shot /tmp/customer-panel.png`.

Expected: no status errors; screenshot shows Customer between Spaces and Agents.

- [ ] **Step 7: Commit**

```bash
git add mods/customer-panel layouts/customer.json tests/customer-panel-test.sh docs/superpowers
git commit -m "feat: add customer sidebar panel"
```

## Self-Review

- **Spec coverage:** Task 1 creates the panel, customer-only layout, parsed layout contract, mod-load check, and live visual verification.
- **Step scan:** The test defines layout order and dimensions independently; implementation has one required view and one layout insertion.
- **Type consistency:** `customer-panel` is used as the mod name, layout block id, and test target throughout.
- **Review Focus:** All executable risks have Task 1 assertions; the retained layout shape is checked visually.
- **Proportion:** A single task fits the one-panel scope and introduces no customer workflow behavior.
