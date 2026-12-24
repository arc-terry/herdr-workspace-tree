# Machine-scoped Spaces in Spaces Tree

Owner approved the design and plan, including the separate + for ready empty machines. Base: `v0.10.0` (`05d3b67`)

## Intent and approaches

Machines selects; Spaces lists that machine’s Spaces; Forest keeps its two modes. A switch from a machine button, a shortcut, Forest or another client must produce the same sidebar on the next active Space snapshot.

**Selected:** follow the active Space and filter the rows after global ordering. A stored machine choice could disagree with navigation elsewhere. Filtering the input to ordering would turn global positions into visible positions and risk incorrect moves. No new preference, keybinding, layout, dependency or host change.

```text
Machines                         Spaces (rail below 160 px)
  This computer    Ready          +
▸ build            Ready          2 ·
  staging          No spaces  +   4 ●
Spaces                        +
  API              !1
  └─ fix           ✓ 1
```

## Scope and actions

- Find the active Space in the complete `spaces()` snapshot **before** checking whether Git has made its row drawable. Only for an existing Space, normalize a missing/null `machine` to null. Match exact names: the remote `local` is not This computer. Never infer from IDs, labels, saved state or the first host.
- At both widths show matching rows only, with no other host headings, controls or guidance. Remove the duplicate host list and its folds; old folds must not hide rows or suppress Git refresh. Keep the selected remote’s applicable login, reconnect and logout guidance; manage other hosts outside Spaces. No automatic host repair.
- No active Space: show “Select a machine” (or “Loading spaces…” during startup), no rows or header +. Do not infer selection from Machines’ existing local highlight. A selected loading, missing or disconnected host shows loading or unavailable instead of stale rows or creation. Compact notices have full accessible labels/tooltips. A ready scope awaiting its first drawable row shows loading, not another host or a false empty state.
- The Spaces **+** targets only the active ready machine: `space.new` with `{ machine: "" }` locally or the exact remote name. Name the target in the accessible label and tooltip. A stale action must not create on a different or unavailable host.
- **First Space:** a truly empty host cannot own the active Space. Its current “New space there” would disappear with the old groups. Show a separate focusable **+** beside only ready `No spaces` rows in Machines, including the first local Space. Keep the row itself nonselectable. No change to remembered selection, availability, totals or Forest. Leaving Machines untouched would require switching layouts for first creation.

## Ordering and verification

Keep global color maintenance, agent attribution, machine-qualified Git keys, worktree nesting and existing full-list move reconciliation. Filtering alone must not issue moves. Preserve IDs for selection and menus, one-based global drag targets and rail numbers (gaps are intentional), native keyboard navigation across hosts, and compact status glyphs without counts. Scroll by visible child position only. Cancel stale drags on scope loss or change.

After approval, test the actual mod renders first, then run all eight scripts and six mod checks. Review with synthetic data in an isolated app home **and** Core. Report automated, CLI and interactive evidence separately. No live app, install, terminals, display automation, release or publication; parent owns merge and cleanup.
