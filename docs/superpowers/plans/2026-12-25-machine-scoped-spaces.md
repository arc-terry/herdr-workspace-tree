# Machine-scoped Spaces Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show one machine’s peer Spaces, with individual blocked and native unseen-finished agents beneath each wide row.

**Architecture:** Derive scope from the complete render snapshot. Keep host order and global indices, and derive attention from the same ownership pass as the badges. Machines continues to select through `space.select`.

**Tech Stack:** Herdr JS mods, gpui-base/kit, Node 24 render fixtures, POSIX shell.

**Spec:** [Machine-scoped Spaces](../specs/2026-12-25-machine-scoped-spaces-design.md)

## Global Constraints

- Owner and t2s authorized this revised scope. Preserve existing commits in this worktree.
- No new preference, keybinding, layout, dependency or host change. No Forest changes. No all-host fallback.
- Below 160 px keep global numbers and glyphs. Use exact machine identity, not a label or ID prefix.
- No live app, install, terminals, display automation, release or publication; parent owns merge and cleanup.

## Review Focus

1. A remote named `local` must not match null or absent `machine`.
2. No active Space, a stale remote or a pending Git lookup must not reveal another host.
3. Worktrees must stay where dragged. Attention rows affect scroll offsets, not host indices or shortcut numbers.
4. Listed descendants with another Space or a remote address must resolve once, to the right root and focus target.
5. Raw child `done` must not revive a native result already seen; clicking must not clear it locally.

---

### Task 1: Scope independent peer Spaces and their actions

**Files:** `tests/customer-spaces.test.mjs`, `mods/customer-spaces/main.js`.

**Interfaces:** `Spaces.render()` reads `spaces()`, `machines()` and `panes()` once for the list. Replace `ordered()` with `rows(sp, ps)` returning `{w,i,g}[]` in host order; `i` is the original zero-based index. Replace `grouped` with a flat list of GPUI children. Reuse `row`, `compact`, `menu` and `scroll_to_item`.

- [ ] Add `activate(id)` and `visibleIds()` to the fixture, expose mutable machine layouts, record scroll/overlay calls and model local as ready. Switch explicitly for the existing remote badge assertions. With no agents and `[local, remote/project, quiet, local/r]` on `[absent, 'remote', null, 'local']`, assert at 268, 160 and 76 px:

```js
activate('quiet'); assert.deepEqual(visibleIds(), ['local', 'quiet']); assert.equal(view.activeAt, 1);
activate('local/r'); assert.deepEqual(visibleIds(), ['local/r']); assert.equal(view.activeAt, 0);
activate(null); assert.deepEqual(visibleIds(), []); assert.equal(view.activeAt, -1);
```

- [ ] Assert no unrelated headers, login instructions or create controls. Test selected loading, missing, unavailable, login and rebuilt states with stale Spaces; assert no rows or +, correct notice and selected-only recovery. Withhold a newly active row from `shown`; verify its ready siblings remain, or loading if none. Check hidden color overrides and counts survive switching.
- [ ] Assert `text(row('local/r'))` is `['4','·']` at 76 px for a quiet Space; clicking selects its full ID. Assert local → quiet drag sends `['space.move',{id:'local',index:3}]`; switching host mid-drag sends nothing. Check right-click menu target and visible scroll. Replace the existing branch-icon expectation. With `[remote/project, linked, main]` on two hosts assert `visibleIds()` equals `['linked','main']` locally, equal left padding, no branch SVG, Git tail `feature`, `↑2`, and zero moves across redraws and host switches. Drag linked onto main: expect only `['space.move',{id:'linked',index:3}]`; simulate host echo and verify no corrective move. Include equal repo paths on different machines.
- [ ] Trigger header + at both widths; assert `['space.new',{machine:''}]`, `{machine:'remote'}` and `{machine:'local'}` respectively, and no command from stale controls.
- [ ] Run `node tests/customer-spaces.test.mjs`; see the new scope assertion fail on extra rows before product edits.
- [ ] Implement the scoped render in `mods/customer-spaces/main.js`. Gate rows and creation on active identity and ready layout. Remove group folds including the fallback refresh gate; retain selected-host help. Drop worktree grouping, automatic `space.move`, `orderingDue` and retry state, and tree styling. Preserve the existing Git readiness delay. Keep Git refresh and manual moves. Compute `activeAt` from actual children. Recheck drag and + targets on dispatch. Preserve native shortcuts.
- [ ] Run `node tests/customer-spaces.test.mjs && node tests/custom-tree.test.mjs && node tests/machine-panel.test.mjs`; expect three passes.

### Task 2: Add wide attention rows without duplicating attribution

**Files:** `tests/customer-spaces.test.mjs`, `mods/customer-spaces/main.js`. Reuse `panelSnapshot()` from `tests/panel-status.mjs` unchanged. Use Forest’s `Agents.subRow` and `render` as references only.

**Interfaces:** Replace `agentCounts` with `agentSummaries(agentSnapshot, terminalSnapshot) → Map<spaceId, {counts, attention}>`. `counts` retains exactly the four numeric fields consumed by `wrapBadges` and `badges`; each attention entry contains the full address, effective status and agent/terminal metadata. `attentionRow(entry, pane, t)` returns one GPUI button. Use full addresses for pane lookup and IDs.

- [ ] Extend the fixture with `Button.new`, mutable panes and `listIds()` reading only direct list children. With the shared snapshot and `quiet` active, assert at 160 and 268 px:

```js
assert.deepEqual(listIds(), ['space-local', 'attention-t1', 'attention-t4', 'attention-t3', 'space-quiet', 'attention-t6']);
assert.equal(view.activeAt, 4);
assertBadges(row('local'), {blocked:'!2', working:'1', idle:'1', done:'✓ 1'});
```

- [ ] Assert `!`/`✓`, full address, meaningful truncated label with full accessible text, indentation and focus style. No duplicates for kept `t3` in quiet’s pane; no raw-done `t5`, dead, shell, working, idle or cross-host row. At 159 px assert only numbered Space cells and glyphs, no attention or count strips.
- [ ] Give `t1` pane `p1`; click and expect only `['pane.focus',{pane:'p1'}]`. Clicking unlisted `t4` sends `['terminal.peek',{terminal:'t4'}]`; with a pane it focuses that pane. Make `remote/t1` listed and blocked with no pane ID; after switching, assert `['pane.focus',{terminal:'remote/t1'}]`, no local row. Verify no Space drag/select command from these buttons.
- [ ] Click `t3`, rerender unchanged and assert it remains. Change `agents()` status to idle while raw `done` persists: remove `attention-t3`, update badges and scroll quiet to 3. Clear `t4`’s error: remove it and scroll to 2. Confirm local → quiet drag still targets global index 2 in this fixture.
- [ ] Run `node tests/customer-spaces.test.mjs`; confirm missing attention rows fail before changing the mod.
- [ ] In the existing owner-resolution pass, collect only effective blocked/done entries beside their counts. Append separate blocked then finished buttons after every visible wide Space. Use Forest’s label fallbacks and focus/peek commands. Keep `activeAt` aligned with emitted children. Do not store acknowledgement or change compact, Machines counts or Forest.
- [ ] Rerun the three Node checks from Task 1; expect three passes.

### Task 3: Preserve first creation with the owner-approved separate +

**Files:** `tests/machine-panel.test.mjs`, `mods/customer-machines/main.js`.

**Interfaces:** `Machines.render()` uses current layout and matching candidates; `Button.new` invokes `run('space.new', {machine: name ?? ''})` without selecting or writing a preference.

- [ ] At 268 and 76 px assert the empty row stays inert and its separate labeled button sends `['space.new',{machine:'empty'}]`. Repeat with zero Spaces for null and `'local'`; expect `''` and `'local'`. Assert no such action for populated/loading/unavailable hosts and no stale dispatch after layout changes.
- [ ] Run `node tests/machine-panel.test.mjs`; expect failure on missing button.
- [ ] Add the separate button only for ready empty hosts; preserve row ID, state, focus, memory and counts.
- [ ] Rerun `node tests/machine-panel.test.mjs`; expect PASS.

### Task 4: Document and verify the complete change

**Files:** `README.md`, `RECIPE.md`. **Interfaces:** existing disposable setup in `docs/maintaining.md` and `scripts/sync-dev.sh`.

- [ ] Document scope, no-selection and recovery behavior, creation, peer worktrees, attention vs counts, focus/peek, native seen rules, compact gaps and keyboard behavior. Keep historical release notes unchanged.
- [ ] In a dedicated shell with a fresh short `/tmp` root, scratch `HOME`, `XDG_CONFIG_HOME`, `XDG_RUNTIME_DIR`, `HERDR_APP_HOME` and unique `HC_SESSION`, exclude inherited live socket overrides. Confirm `hc server status --json` is isolated and terminal inventory empty before any synthetic setup. Stop if isolation is uncertain.
- [ ] Run `(set -e; for f in tests/*.sh; do sh "$f"; done; for f in tests/*.test.mjs; do node "$f"; done)`; expect eight passes. Run `./scripts/sync-dev.sh` then `(set -e; for m in "$HERDR_APP_HOME"/mods/customer-*; do herdr-app check "$m"; done)`; verify six successes and record warnings.
- [ ] Launch only the isolated app; verify `herdr-app status` reports `spaces-tree` and no errors. Check synthetic navigation and screenshots where possible. Separately check interactively with the owner: machine buttons, keyboard host switches, both widths, +, menu, independent worktree drag, scroll, counts, attention focus/peek and disappearance after native acknowledgement, and intact Forest. Record unavailable remote and interactive coverage honestly. Close only that app and stop only that Core before removing scratch data.
- [ ] Review the branch diff against `05d3b67`, run `git diff --check`, resolve findings and repeat affected gates. Commit only verified paths on `feat/machine-scoped-spaces`; send t2s the commit, evidence by verification type and remaining gaps. No merge, branch removal, tag or push.
