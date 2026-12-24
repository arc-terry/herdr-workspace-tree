# Machine-scoped Spaces in Spaces Tree

Base: `v0.10.0` (`05d3b67`). Owner approved the separate + for ready empty machines and requested peer Spaces with attention rows via t2s. Owner and t2s authorized implementation of this revised scope.

## Intent and approaches

Machines selects; Spaces lists that machine’s Spaces; Forest keeps its two modes. A switch from a machine button, a shortcut, Forest or another client must produce the same sidebar on the next active Space snapshot.

**Selected direction:** follow the active Space and project the host’s global list into one machine’s rows. A stored machine choice could disagree with navigation elsewhere. Preserve each global index before filtering; visible positions are not move targets. No new preference, keybinding, layout, dependency or host change.

```text
Machines                         Spaces (rail below 160 px)
  This computer    Ready          +
▸ build            Ready          2 ·
  staging          No spaces  +   4 ●
Spaces                        +
  API              !1  ⟳2  ○1
    ! build/t1     Approve migration
  auth-fix         ✓ 1
    ✓ build/t7     Review results
```

## Scope and actions

- Find the active Space in the complete `spaces()` snapshot **before** checking whether Git has made its row drawable. Only for an existing Space, normalize a missing/null `machine` to null. Match exact names: the remote `local` is not This computer. Never infer from IDs, labels, saved state or the first host.
- At both widths show matching rows only, with no other host headings, controls or guidance. Remove the duplicate host list and its folds; old folds must not hide rows or suppress Git refresh. Keep the selected remote’s applicable login, reconnect and logout guidance; manage other hosts outside Spaces. No automatic host repair.
- No active Space: show “Select a machine” (or “Loading spaces…” during startup), no rows or header +. Do not infer selection from Machines’ existing local highlight. A selected loading, missing or disconnected host shows loading or unavailable instead of stale rows or creation. Compact notices have full accessible labels/tooltips. A ready scope awaiting its first drawable row shows loading, not another host or a false empty state.
- The Spaces **+** targets only the active ready machine: `space.new` with `{ machine: "" }` locally or the exact remote name. Name the target in the accessible label and tooltip. A stale action must not create on a different or unavailable host.
- **First Space:** a truly empty host cannot own the active Space. Its current “New space there” would disappear with the old groups. Show a separate focusable **+** beside only ready `No spaces` rows in Machines, including the first local Space. Keep the row itself nonselectable. No change to remembered selection, availability, totals or Forest. Leaving Machines untouched would require switching layouts for first creation.

## Peer Spaces and attention rows

- Every Space, including a linked worktree, is an independently selectable, draggable peer. Keep avatars, Git branch/ahead/behind details and menus. Remove worktree indentation **and** automatic worktree moves/retries: hiding the branch icon alone would still undo a manual reorder. Both widths follow host order. Preserve machine-qualified Git refresh and global color maintenance. No move on render, Git update or scope switch.
- At 160 px and above, immediately below each Space, show one indented row per blocked (`!`, needs a decision) or native unseen-finished (`✓`) agent. Show blocked first, then finished, stable within each group in snapshot order. Show the full address, including remote prefix, and a truncatable useful label (pane name, agent/terminal name, template, program or title; address as last resort). Expose the full label, address and state via tooltip and accessibility text. No tabs, shells, folds, timers or working/idle rows. Keep all four nonzero header counts and the full Forest tree.
- Derive counts and attention together before filtering, not from a second tree. Use the existing full-address, same-machine root attribution. A listed or pinned descendant appears once under its root’s Space, even if its pane is elsewhere. Listed status wins; a live unlisted agent child’s raw `error` is blocked and raw `done` is idle. No cross-host parent edges or dead/shell descendants. A change to idle/working removes the row on the next snapshot; a click alone never acknowledges or hides a result.
- Attention rows are separate focusable buttons, not Space click or drag targets. Follow Forest: focus a known pane by pane ID; focus a listed agent by terminal address when needed; peek a pane-less unlisted child by exact address. Never issue an extra Space selection. If focus changes the active Space, follow the new host snapshot.
- Preserve Space IDs, one-based global drag targets and rail numbers (gaps are intentional), native keyboard navigation across hosts, and compact status glyphs without counts or attention rows. Scroll by visible child position including preceding attention rows, even as they appear or disappear. Cancel stale drags on scope loss or change.

## Verification

After approval, test the actual mod renders first, then run all eight scripts and six mod checks. Review with synthetic data in an isolated app home **and** Core. Report automated, CLI and interactive evidence separately. No live app, install, terminals, display automation, release or publication; parent owns merge and cleanup.
