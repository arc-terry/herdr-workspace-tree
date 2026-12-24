# Machine-scoped Spaces Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show only the active Space’s machine in wide and compact Spaces without changing the host’s navigation order.

**Architecture:** Derive scope from the complete render snapshot. Keep global bookkeeping and project the ordered rows into a single visible list. Machines continues to select through `space.select`.

**Tech Stack:** Herdr JS mods, gpui-base/kit, Node 24 render fixtures, POSIX shell.

**Spec:** [Machine-scoped Spaces](../specs/2026-12-25-machine-scoped-spaces-design.md)

## Global Constraints

- Wait for owner and t2s approval, including the empty-host decision. Use this existing worktree only.
- No new preference, keybinding, layout, dependency or host change. No Forest changes. No all-host fallback.
- Below 160 px keep global numbers and glyphs. Use exact machine identity, not a label or ID prefix.
- No live app, install, terminals, display automation, release or publication; parent owns merge and cleanup.

## Review Focus

1. A remote named `local` must not match null or absent `machine`.
2. No active Space, a stale remote or a pending Git lookup must not reveal another host.
3. Interleaved hosts require global indices for moves and rail numbers but visible indices for scrolling.
4. A host switch mid-drag or before activating + must not move or create on the wrong host.
5. Empty and loading hosts must not be mistaken for each other, even at rail width.

---

### Task 1: Scope the list and its actions

**Files:** `tests/customer-spaces.test.mjs`, `mods/customer-spaces/main.js`.

**Interfaces:** `Spaces.render()` reads `spaces()` and `machines()`. Pass the full `SpaceInfo[]` to `ordered(sp)` returning existing `{w,i,g,tree}[]`; `i` is the original zero-based index. Replace `grouped` with one list of GPUI children. Reuse `row`, `compact`, `agentCounts`, `menu`, `orderingDue` and `scroll_to_item`.

- [ ] Add `activate(id)` and `visibleIds()` to the fixture, expose mutable machine layouts, record scroll/overlay calls and model local as ready. Switch explicitly for the existing remote badge assertions. With `[local, remote/project, quiet, local/r]` on `[absent, 'remote', null, 'local']`, assert at 268, 160 and 76 px:

```js
activate('quiet'); assert.deepEqual(visibleIds(), ['local', 'quiet']); assert.equal(view.activeAt, 1);
activate('local/r'); assert.deepEqual(visibleIds(), ['local/r']); assert.equal(view.activeAt, 0);
activate(null); assert.deepEqual(visibleIds(), []); assert.equal(view.activeAt, -1);
```

- [ ] Assert no unrelated headers, login instructions or create controls. Test selected loading, missing, unavailable, login and rebuilt states with stale Spaces; assert no rows or +, correct notice and selected-only recovery. Withhold a newly active row from `shown`; verify its ready siblings remain, or loading if none. Check hidden color overrides and counts survive switching.
- [ ] Assert `text(row('local/r'))` is `['4','·']` at 76 px for a quiet Space; clicking selects its full ID. Assert local → quiet drag sends `['space.move',{id:'local',index:3}]`; switching host mid-drag sends nothing. Check right-click menu target and visible scroll. With `[remote/project, linked, main]` on two hosts expect just `['space.move',{id:'main',index:2}]` for nesting, matching branch marker and Git tail, no new move on scope switch before retry. Include equal repo paths on different machines.
- [ ] Trigger header + at both widths; assert `['space.new',{machine:''}]`, `{machine:'remote'}` and `{machine:'local'}` respectively, and no command from stale controls.
- [ ] Run `node tests/customer-spaces.test.mjs`; see the new scope assertion fail on extra rows before product edits.
- [ ] Implement the scoped render in `mods/customer-spaces/main.js`. Gate rows and creation on active identity and ready layout, keep global inputs intact, remove group folds including the fallback refresh gate, and retain relevant selected-host help. Compute `activeAt` from actual children. Recheck action targets on dispatch. Preserve native shortcut handling.
- [ ] Run `node tests/customer-spaces.test.mjs && node tests/custom-tree.test.mjs && node tests/machine-panel.test.mjs`; expect three passes.

### Task 2: Preserve first creation with the owner-approved separate +

**Files:** `tests/machine-panel.test.mjs`, `mods/customer-machines/main.js`.

**Interfaces:** `Machines.render()` uses current layout and matching candidates; `Button.new` invokes `run('space.new', {machine: name ?? ''})` without selecting or writing a preference.

- [ ] At 268 and 76 px assert the empty row stays inert and its separate labeled button sends `['space.new',{machine:'empty'}]`. Repeat with zero Spaces for null and `'local'`; expect `''` and `'local'`. Assert no such action for populated/loading/unavailable hosts and no stale dispatch after layout changes.
- [ ] Run `node tests/machine-panel.test.mjs`; expect failure on missing button.
- [ ] Add the separate button only for ready empty hosts; preserve row ID, state, focus, memory and counts.
- [ ] Rerun `node tests/machine-panel.test.mjs`; expect PASS.

### Task 3: Document and verify the complete change

**Files:** `README.md`, `RECIPE.md`. **Interfaces:** existing disposable setup in `docs/maintaining.md` and `scripts/sync-dev.sh`.

- [ ] Document scope, no-selection and recovery behavior, creation, compact gaps and native keyboard behavior. Keep historical release notes unchanged.
- [ ] In a dedicated shell with a fresh short `/tmp` root, scratch `HOME`, `XDG_CONFIG_HOME`, `XDG_RUNTIME_DIR`, `HERDR_APP_HOME` and unique `HC_SESSION`, exclude inherited live socket overrides. Confirm `hc server status --json` is isolated and terminal inventory empty before any synthetic setup. Stop if isolation is uncertain.
- [ ] Run `(set -e; for f in tests/*.sh; do sh "$f"; done; for f in tests/*.test.mjs; do node "$f"; done)`; expect eight passes. Run `./scripts/sync-dev.sh` then `(set -e; for m in "$HERDR_APP_HOME"/mods/customer-*; do herdr-app check "$m"; done)`; verify six successes and record warnings.
- [ ] Launch only the isolated app; verify `herdr-app status` reports `spaces-tree` and no errors. Check synthetic navigation and screenshots where possible. Separately request manual checks of machine buttons, keyboard host switches, both widths, +, menu, drag, scroll, counts and Forest. Record unavailable remote and interactive coverage honestly. Close only that app and stop only that Core before removing scratch data.
- [ ] Review the branch diff against `05d3b67`, run `git diff --check`, resolve findings and repeat affected gates. Commit only verified paths on `feat/machine-scoped-spaces`; send t2s the commit, evidence by verification type and remaining gaps. No merge, branch removal, tag or push.
