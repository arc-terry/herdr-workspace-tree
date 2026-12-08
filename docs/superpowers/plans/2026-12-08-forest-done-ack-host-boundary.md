# Forest unseen-done acknowledgement boundary Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Preserve every Forest unseen-done contribution when a space is selected, clearing only the agent deliberately focused.

**Architecture:** Herdr host selection commands must restore panes without acknowledging completions; explicit focus remains the acknowledgement boundary. Forest continues to count only `agents()` statuses and makes no attempt to reconstruct completion history from `terminals()`.

**Tech Stack:** Native Herdr host attention model; existing JavaScript Forest renderer; Node assertion tests.

**Spec:** `docs/superpowers/specs/2026-12-08-forest-done-ack-host-boundary-design.md`

## Global Constraints

- Do not persist or synthesize done history in `mods/customer-agents/main.js`.
- Do not change or install native Herdr from this layout repository.
- Use a disposable `HC_SESSION` and app home with synthetic data only for host verification.
- Keep working/blocked counts plus child and remote attribution unchanged.
- Do not publish v0.4.1 until the tested host behavior is available.

## Review Focus

- Selecting a space whose restored active pane is a done agent must retain every done count; native-host regression in Task 1.
- Explicit focus of one finished agent must clear exactly that agent; native-host regression in Task 1.
- Multiple done agents in separate tabs must retain independent seen watermarks; native-host regression in Task 1.
- Blocked and working markers must remain unchanged after selection/focus; Forest regression in Task 2.
- Kept child agents and remote addresses must preserve current attribution; Forest regression in Task 2.

---

### Task 1: Native Herdr selection acknowledgement

**Files:**
- Modify: native Herdr host source and its attention/focus regression suite (outside this layout repository)

**Interfaces:**
- Consumes: native `space.select`, `tab.select`, `pane.focus`, `agent.focus`, and the per-terminal seen watermark.
- Produces: `agents()` preserves `done` after selection restoration and changes only explicitly focused done agents to `idle`.

- [ ] **Step 1: Write the failing native-host regression**

Create two synthetic agents in one space, move to another space, and assert that restoring the first space leaves both statuses `done`; explicitly focus one and assert `["idle", "done"]`.

- [ ] **Step 2: Run the native-host regression to verify it fails**

Run: the host attention/focus test command

Expected: FAIL because selection restoration advances the active agent's seen watermark.

- [ ] **Step 3: Separate restoration from deliberate focus in the host acknowledgement path**

Make `space.select` and `tab.select` restore focus without advancing seen state; retain the current per-terminal acknowledgement for `pane.focus`, `agent.focus`, and direct terminal focus.

- [ ] **Step 4: Run the native-host regression to verify it passes**

Run: the host attention/focus test command

Expected: PASS with selection preserving both done agents and explicit focus clearing only one.

- [ ] **Step 5: Commit the native host fix**

Commit in the native Herdr repository with its test.

### Task 2: Layout compatibility regression after host availability

**Files:**
- Modify: `tests/custom-tree.test.mjs`
- Modify: `README.md`
- Modify: `RECIPE.md`
- Create: `docs/releases/v0.4.1.md`

**Interfaces:**
- Consumes: tested host behavior from Task 1 and current `agents()` snapshots.
- Produces: Forest regression coverage and released behavior documentation tied to the exact tested host version.

- [ ] **Step 1: Add the layout regression fixture and assertion**

Model two done root agents in one space after a host space-selection snapshot, then one explicit-focus snapshot. Assert heading counts change from `['2']` to `['1']`; retain existing mixed blocked/done/working and remote-child assertions.

- [ ] **Step 2: Run the layout test to verify it fails before the expected-host fixture is represented**

Run: `node tests/custom-tree.test.mjs`

Expected: FAIL until the fixture asserts the host-preserved done snapshot.

- [ ] **Step 3: Make only the snapshot/assertion and documentation updates required by the tested host contract**

Do not alter Forest counting logic. State that selecting a space does not acknowledge completions and that explicit terminal focus does, with the exact host version tested.

- [ ] **Step 4: Run focused and full layout verification**

Run: `node tests/custom-tree.test.mjs`

Expected: PASS.

Run:
```sh
for test in tests/*.sh; do sh "$test"; done
for test in tests/*.test.mjs; do node "$test"; done
```

Expected: PASS (the known stranded-timer warnings from mod checks are non-fatal).

- [ ] **Step 5: Run the isolated synthetic repro**

Use a disposable `HC_SESSION`, scratch XDG paths, and a separate `HERDR_APP_HOME`; verify the two-agent selection/focus sequence against the tested host without display automation or user terminals.

- [ ] **Step 6: Commit the layout release preparation**

```bash
git add tests/custom-tree.test.mjs README.md RECIPE.md docs/releases/v0.4.1.md
git commit -m "fix: preserve Forest done counts on space selection"
```

## Current blocker

Task 1 cannot be executed from this checkout: the native Herdr source/API is absent, and the approved request forbids changing or installing native Herdr. No honest RED→GREEN layout-only change exists until the host behavior is available.
