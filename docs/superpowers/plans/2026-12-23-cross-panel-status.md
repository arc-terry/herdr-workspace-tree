# Spaces Tree Cross-Panel Status Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Machines totals and matching Spaces/Forest rows show where agents need attention, are working, are idle or have unseen results.

**Architecture:** Derive counts from each mod's host snapshots, before Forest visibility filters. Mirror small attribution and rendering helpers inside the three standalone mods, with one shared set of render fixtures to catch drift. No cross-mod imports, generated assets, or runtime publisher; only Spaces assigns `space.colors`.

**Tech Stack:** Herdr JS mods, `gpui-kit`, `gpui-base`, Node 24 `registerHooks` render tests, shell package checks and disposable Herdr App/Core.

**Spec:** [Approved visual design and proposed implementation](../specs/2026-12-23-cross-panel-status-design.md)

## Global Constraints

- **Await owner approval before Step 1.** Work only on `feat/cross-panel-status` in `.worktrees/cross-panel-status`, based on local `main` (`407b2f4`). No live install or edits, merge, tag, push or publication.
- Wide: nonzero blocked, working, idle, Finished in order. Only working spins. No second unread tracker. Keep the existing rail below 160 px, sidebar sizing, themes, layout and mod IDs, and other layouts.
- Preserve Forest child semantics and navigation. `Machine` remains the Forest mode. No new settings, dependencies, host changes, or release work.
- Run the three existing Node panel tests as baseline; stop on unexpected failures. For each change save the intended RED failure before GREEN, never a harness/import error. Commit only named paths.

## Review Focus

1. A kept child is listed before its parent under another Space: count only at the root, even in Space mode (Tasks 1–3).
2. Same local and remote suffixes, a remote named `local`, and a foreign child pointing at a local parent: never mix identities (Tasks 1–3).
3. Listed status becomes idle but raw terminal stays done: remove only that unseen result; no focus inference (Tasks 1–3).
4. Folded worktree with an emoji and a custom color: preserve its whole avatar, nesting and controls (Tasks 1–2).
5. Four groups, long names, git divergence and a small sidebar: keep availability, labels, counts and folds usable (Tasks 1–3 and preview).

---

### Task 1: Establish the counts and wide-row contract in Spaces

**Files:** Create `tests/panel-status.mjs`; modify `tests/customer-spaces.test.mjs`, `mods/customer-spaces/main.js`.

**Interfaces:** `panelSnapshot()` returns fresh `{spaces, agents, terminals}`. Test-only `assertBadges(row, expected)` reads the existing element proxies' `items`, `source`, `calls`, checking visible groups **and** tooltips/styles. Expected markers are keyed by status in display order; absent keys must not render. Runtime `agentCounts(agentSnapshot, terminalSnapshot)` → `Map<spaceId, {blocked, working, idle, done}>`; `badges(counts, t)` → GPUI element or null. These are local functions, not new public exports.

- [ ] **RED — mixed snapshot and native acknowledgement.** Use current fixture IDs `local`, `quiet`, `remote/project`. In `local` put a listed blocked root, live unlisted working child with a listed done grandchild assigned to `quiet` (list it first), unlisted `error` and raw `done` children; add a separate listed done root to `quiet`. Include a labelled shell, exited child and `remote/…` child pointing to a local parent. Give `remote/project` a qualified working root with the same suffix as the local root. Use this same snapshot in Tasks 2–3. Assert these ordered marker strings, counting the spinner and ring separately from their text:

```js
assertBadges(row('local'), {blocked: '!2', working: '1', idle: '1', done: '✓ 1'});
assertBadges(row('quiet'), {done: '✓ 1'});
assertBadges(row('remote/project'), {working: '1'});
// Change only the kept grandchild's AgentInfo.status to idle; terminal.status remains 'done'.
assertBadges(row('local'), {blocked: '!2', working: '1', idle: '2'});
assertBadges(row('quiet'), {done: '✓ 1'});
```

- [ ] **RED — appearance and controls.** Keep the existing zero, selection, drag and rail tests. Extend the original mixed row to include `✓ 1`. Check all three panels stay inline at 232 px and wrap mixed counts at 160 px. Check `spin(900)` only on working, idle `border(1.5)` without fill, count-aware tooltips, a rounded green tint with foreground text and no animation on Finished. With `🧑‍💻 Project`, `state.shared['space.colors'] = {local: '#345678'}` and linked git data, assert the entire emoji, exact fill, branch marker and git tail survive together. Run `node tests/customer-spaces.test.mjs`; expect missing Finished/incorrect foreign attribution before changes.
- [ ] **GREEN — attribution.** Adapt `agentCounts` and `childStatus`. Index live agent terminals by full address and parent once. Follow same-machine live agent links to determine the highest listed ancestor before crediting any listed child; ignore non-agent links and unmatched unlisted terminals. Use visited addresses to prevent repeats; avoid a terminal scan per node. Use full Space IDs, never split them. Listed statuses win, unlisted `error → blocked`, `done → idle`. Ignore unknown statuses. Produce no empty group. Use only one `agents()` and `terminals()` read per wide render.
- [ ] **GREEN — rendering.** Reuse Spaces' `MARK`, `spaceAvatar`, `shared('space.colors')`, `ansi6` fallback and 18 px avatar, including beside the linked-worktree marker. Keep the existing three badges and append a nonshrinking rounded `✓ ${n}` with low-alpha `t.ansi2` green background and `t.foreground` text. Use `${n} unseen result${n === 1 ? '' : 's'}` as tooltip and accessible description. Keep names and git tail flexible, not counts. Do not modify `compact`, git refresh or input handlers.
- [ ] Run `node tests/customer-spaces.test.mjs`; expect PASS including the unchanged compact `['1', '·']`.
- [ ] Commit: `git add -- tests/panel-status.mjs tests/customer-spaces.test.mjs mods/customer-spaces/main.js && git commit -m 'Show native unseen results and attributed agent counts in Spaces' -- tests/panel-status.mjs tests/customer-spaces.test.mjs mods/customer-spaces/main.js`.

### Task 2: Match real Forest Space headings without changing the tree

**Files:** Modify `mods/customer-agents/main.js`, `tests/custom-tree.test.mjs`.

**Interfaces:** Reuse Task 1's fixture and assertions with `state.agentRecords`, `state.terminalRecords`, `state.spaces`. Local `agentCounts(agentSnapshot, terminalSnapshot, listed)` takes Forest's existing status map as a third argument; `badges` follows Task 1; `kidStatus(k, listed)` stays authoritative for child rows. `header(g, isTab)` consumes `g.spaceId` and `g.label`.

- [ ] **RED.** Update `headingCounts` to recognize Finished, not avatar text. In the existing `sp-s` mixed test assert `assertBadges(find(render(), 'sp-s'), {blocked: '!2', working: '3', idle: '1', done: '✓ 1'})` open and folded. Assert no old `size(6)` completion dot on that heading and no summary on `tab-a`, `other-terminals` or `unassigned-*`. Retain the individual done dot. Run the Task 1 snapshot assertions against `sp-${id}` in each visible scope, including `quiet` alone in Space mode and the idle transition. Verify the same `🧑‍💻`/`#345678` and named `ansi6` → `#22a99a` fallback; clicking the heading still selects, clicking its chevron stops propagation and only folds.
- [ ] Run `node tests/custom-tree.test.mjs`; expect old dot/order, absent idle/Finished or missing avatar, not a fixture error.
- [ ] **GREEN.** Replace only the `headingCounts` accumulation with Task 1 semantics on full snapshots, before filtering by mode. Reuse existing `this.listed` and `kidStatus` rather than duplicating status conversion. Leave `tree`, `listedDescendants`, pinning, fold/reveal, `withKids`, shell grouping, mode menu and `status()` responsible for their current rows. In `header` guard changes with `!isTab && g.spaceId`. Read Spaces' existing avatar data without writing it. Replace all old heading indicators with the strip; keep the label truncatable and chevron independent.
- [ ] Run `node tests/custom-tree.test.mjs && node tests/customer-spaces.test.mjs`; expect both PASS, including remote scoping, fold events, focus, modes and rails.
- [ ] Commit: `git add -- mods/customer-agents/main.js tests/custom-tree.test.mjs && git commit -m 'Match Space avatars and status groups on Forest headings' -- mods/customer-agents/main.js tests/custom-tree.test.mjs`.

### Task 3: Machines title, stable badges and machine totals

**Files:** Modify `mods/customer-machines/main.js`, `mods/customer-machines/mod.json`, `tests/machine-panel.test.mjs`, `README.md`, `RECIPE.md`.

**Interfaces:** Task 1 counts + current `sameMachine` candidates → `machineCounts(candidates, bySpace)` returning the same four counters or no group. `machineAvatar(name, t)` → GPUI avatar using the full nullable name as identity. Existing selection and storage contracts stay intact.

- [ ] **RED.** Teach the machine fixture `agents`, `terminals`, `svg`, theme tokens and `.when` as in Spaces. Assert `Machines` in title and metadata, `T` for This computer and `R` for remote, unchanged fills after reversing machine order and recreating the view. Preserve a distinct remote named `local`. With Task 1's snapshot, keep `Ready` separate and assert:

```js
assertBadges(find(render(), 'machine-local'), {blocked: '!2', working: '1', idle: '1', done: '✓ 2'});
assertBadges(find(render(), 'machine-remote-remote'), {working: '1'});
// Same kept-child change as Task 1; the other Space still has one unseen result.
assertBadges(find(render(), 'machine-local'), {blocked: '!2', working: '1', idle: '2', done: '✓ 1'});
```

- [ ] Verify plural `2 unseen results`, empty groups, disabled states, no new rail badges, and existing accessible labels, keyboard focus and remembered targets. Run `node tests/machine-panel.test.mjs`; expect title or missing summary failure.
- [ ] **GREEN.** Rename the panel and metadata only. Use an order-independent deterministic hash of the tagged identity (`null` vs remote name) into the six Spaces colors and uppercase the first display glyph. Compute counts once per wide render, sum only exact candidate Space IDs, and render the strip independently of availability and selection. Keep availability nonshrinking, preserve `Button` semantics and include counts in wide accessible labels. Do not change `machines.last-space`, row IDs or `space.select` logic.
- [ ] Update current usage and acceptance text in README and RECIPE, including native restored-focus acknowledgement and the distinction between Space-heading pills and agent dots. Leave historical release notes, layout, package inventory and `preview.png` alone.
- [ ] Run `node tests/machine-panel.test.mjs && node tests/customer-spaces.test.mjs && node tests/custom-tree.test.mjs`; expect three PASS lines.
- [ ] Commit: `git add -- mods/customer-machines/{main.js,mod.json} tests/machine-panel.test.mjs README.md RECIPE.md && git commit -m 'Show per-machine agent totals separately from availability' -- mods/customer-machines/{main.js,mod.json} tests/machine-panel.test.mjs README.md RECIPE.md` (bash).

### Verification and handoff — no release action

- [ ] **Full suite:** from the feature root, run `git diff --check 407b2f4..HEAD` and `(set -e; for test in tests/*.sh; do sh "$test"; done; for test in tests/*.test.mjs; do node "$test"; done)`. Expect exit 0 for all, including isolated package/install, six mod checks and uninstall/preservation. Record warnings and actual versions; do not treat mod checks as interaction tests.
- [ ] **Isolation:** use [the disposable procedure](../../maintaining.md#disposable-live-release-check) in one dedicated shell. First unset inherited `HC_TERMINAL_ID HC_TERMINAL_SOCKET HC_SCOPE HC_SOCKET`; set fresh short `HC_SESSION`, scratch `HOME`, `XDG_CONFIG_HOME`, `XDG_RUNTIME_DIR` and `HERDR_APP_HOME` under a new `/tmp` root. Verify `hc server status --json` and `hc ls --json` identify an isolated, empty Core before creating synthetic Spaces or terminals. Stop on any doubt. Run `./scripts/dev.sh &` from the feature root in that shell, keeping that environment for all preview commands.
- [ ] **CLI/static:** use `herdr-app do layout.switch --name spaces-tree`, `herdr-app ls`, `herdr-app status` and `herdr-app shot "$root/status.png"` in that scope. Expect `spaces-tree`, `errors: []` and only synthetic content. Use synthetic OSC 7501 agents including two background `working → done` results, idle and blocked, plus shells. Inspect light/dark, selected and folded, dense names and git tail at 268 px, 160 px and rail widths. Report clipping rather than hiding groups or changing the approved design. Never replace the gallery image.
- [ ] **Interactive only:** with the owner in the disposable window, verify tooltips, spinner motion vs stationary Finished, keyboard/mouse selection, reorder, fold vs navigate, both Forest modes, and native focus/restore acknowledgement. Observe whether the host changes `done → idle`; all panels should follow it. No display automation. If the welcome screen, activation or human interaction blocks a check, record it as unverified, not passed.
- [ ] Close only the disposable app and stop only its Core per the maintainer instructions. Remove only the verified scratch root. Back in the original context, report branch, commits, test evidence, CLI vs interactive results and gaps to the owner and `t2s`. Leave the worktree for review.
