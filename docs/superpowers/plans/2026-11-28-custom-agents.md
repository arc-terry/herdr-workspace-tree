# Custom Agents View Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the customer panel with a customer-owned Agents view that offers a terminal-inclusive Custom sort.

**Architecture:** Clone the shipped `agents` module into `customer-agents` while changing only its module identity and Custom sort path. The customer layout removes `customer-panel` and points its single Agents block to the clone; non-agent direct terminals use the existing sub-row renderer.

**Tech Stack:** Herdr modules, GPUI JavaScript, JSON layouts, POSIX shell, Python 3 JSON parser.

**Spec:** `docs/superpowers/specs/2026-11-28-custom-agents-design.md`

## Global Constraints

- Do not modify the shipped `agents` mod or normal `main` layout.
- Remove `customer-panel` from `layouts/customer.json`.
- Use mod name `customer-agents` and add `Custom` to Sort agents.
- Custom direct-terminal rows show their address and use sub-agent row styling.
- `herdr-app check` must pass for `customer-agents`.

## Review Focus

- Customer layout must contain no `customer-panel` block or module reference; test parsed JSON.
- Customer layout must use `customer-agents` in its sole Agents block; test parsed JSON.
- The cloned sort popup must target `customer-agents`, not shipped `agents`; inspect source and live popup.
- Only live direct non-agent terminals belong in Custom; inspect live Custom view with active `zsh` terminals.
- Every custom row must expose its terminal address; inspect the live screenshot.

---

## File Structure

```text
layouts/customer.json              # Spaces + customer-owned Agents block
mods/customer-agents/mod.json      # cloned mod metadata
mods/customer-agents/main.js       # Agents copy plus Custom sort
 tests/custom-agents-test.sh        # layout contract and mod-load integration test
```

### Task 1: Replace the Customer Panel with Custom Agents

**Files:**
- Delete: `mods/customer-panel/main.js`
- Delete: `mods/customer-panel/mod.json`
- Modify: `layouts/customer.json`
- Create: `mods/customer-agents/mod.json`
- Create: `mods/customer-agents/main.js`
- Create: `tests/custom-agents-test.sh`

**Interfaces:**
- Consumes: Herdr `agents()`, `terminals()`, `spaces()`, and `run("pane.focus", {terminal})`.
- Produces: layout mod `customer-agents` and sort id `custom`.

- [ ] **Step 1: Write the failing integration test**

Create `tests/custom-agents-test.sh`. Sync to a temporary `HERDR_APP_HOME`; parse `layouts/customer.json` with Python 3; assert `sidebar-lists` contains only `spaces` then `agents`, `agents.content.mod == "customer-agents"`, and no JSON value is `customer-panel`; then run `herdr-app check <temporary-home>/mods/customer-agents`.

- [ ] **Step 2: Run the test to verify it fails**

Run: `sh tests/custom-agents-test.sh`

Expected: FAIL because the layout still contains `customer-panel` and no custom module exists.

- [ ] **Step 3: Clone the Agents view and add Custom sorting**

Copy only the shipped Agents module source into `mods/customer-agents/main.js`; set `mod.json` title to `Agents`. Add sort `{ id: "custom", label: "Custom", icon: "layers" }`, target `customer-agents` for its sort popup, and use Custom's grouped path to append live direct non-agent terminals as `subRow`-style rows under their labelled space or `Other terminals`. Add the terminal address to every full agent row in Custom.

- [ ] **Step 4: Replace the customer layout panel**

Remove the `customer-panel` block and its module files. Change the remaining Agents block's content mod to `customer-agents` and keep its existing flexible size.

- [ ] **Step 5: Run the integration test to verify it passes**

Run: `sh tests/custom-agents-test.sh`

Expected: parsed layout assertions pass and `herdr-app check` reports `check passed`.

- [ ] **Step 6: Run existing tests**

Run: `sh tests/scripts-test.sh && sh tests/customer-panel-test.sh && sh -n scripts/*.sh tests/*.sh`

Expected: PASS.

- [ ] **Step 7: Verify live Custom sort**

Start the isolated app, switch to `customer`, select Custom in Sort agents, then capture status and `/tmp/custom-agents.png`.

Expected: no status errors; Customer panel is absent; normal `zsh` terminals appear with terminal addresses in the Agents view.

- [ ] **Step 8: Commit**

```bash
git add -A mods/customer-agents layouts/customer.json tests/custom-agents-test.sh docs/superpowers
git commit -m "feat: add custom terminal-aware agents view"
```

## Self-Review

- **Spec coverage:** Task 1 replaces the layout, removes the old module, adds Custom behavior, validates mod loading, and checks the live UI.
- **Step scan:** The layout contract independently asserts the replacement name and old-panel removal; live data is verified in the app.
- **Type consistency:** `customer-agents` and `custom` are fixed across source, layout, and tests.
- **Review Focus:** JSON/module identity is automated; terminal grouping and addresses are live-inspected.
- **Proportion:** One cloned view is the minimum safe alternative to editing Herdr's shipped mod.
