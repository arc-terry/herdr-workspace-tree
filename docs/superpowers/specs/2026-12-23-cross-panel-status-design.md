# Spaces Tree: cross-panel status badges

**Status:** Visual design approved. Implementation proposal awaits owner review. Base: local `main` at `407b2f4`.

## Intent and approved behavior

A person scanning the sidebar should be able to follow work from a machine to a Space to its Forest heading without learning different symbols or seeing conflicting totals. The machine can be ready even if an agent is blocked.

```text
Machines
[T] This computer   Ready       !2  ⟳3  ○1  ✓ Finished 2
Spaces
[P] Project                     !1  ⟳2  ○1  ✓ Finished 1
[D] Docs                        !1  ⟳1      ✓ Finished 1
Forest · This computer
[P] Project                     !1  ⟳2  ○1  ✓ Finished 1  ▾
[D] Docs                        !1  ⟳1      ✓ Finished 1  ›
```

Schematic, not a width prescription. Wide rows show **blocked, working, idle, Finished** in that order. Omit each zero group, including an empty strip. Use the existing themed `!N`, animated working spinner and stationary hollow idle ring, each with a count and count-aware tooltip. Only working spins. `✓ Finished N` is one stationary, rounded, muted green pill with readable text, not a lifetime total. Its tooltip explains how many results are unseen. Replace the old Forest Space-heading dot/count; do not change individual agent dots, tabs or compact glyphs.

- **Machines** replaces the panel title **Machine**, not Forest's **Machine** mode. Wide machine rows gain a stable colored first-letter badge like Spaces. Local is `This computer`; remote names and the local identity remain distinct. Preserve separate `Ready`, `Loading`, `Unavailable`, `No spaces` text, enabled/disabled state, focus, selection and remembered-Space fallback. Summarize across all current Spaces on that machine, not just the active or expanded Space.
- **Spaces and Forest** show the same avatar and counts for a given Space, even when folded. Respect Space color overrides and leading emoji. Keep worktree nesting, git information, selection, menus and drag reorder. Only real Forest Space headings get these badges, not tabs, synthetic headings, or the panel title. Preserve both modes, separate fold and navigation targets, focus reveal, pinning, peek and shell behavior.
- Keep the existing rail below 160 px, sidebar sizing, themes, layout and mod IDs, and other layouts. No new settings, dependencies, host changes, or release work.

## One attribution rule

Given the same host snapshot, compute per-Space counts **before** applying view filters. Use exact `AgentInfo.space` and full addresses, including machine prefixes. Use `SpaceInfo.machine` (null or absent means local) to roll up those counts; never infer identity from labels, display names or the selected machine. Do not count a Space's aggregate status.

Count each listed root and its live agent descendants once at the root's Space, even for a pinned or listed child with its own pane or a different Space. Follow same-machine parent links through agent children only. Exclude shells, non-live terminal descendants, unrelated terminals and cross-machine edges. A listed child's `AgentInfo.status` wins. For unlisted children, Forest's raw `error` means blocked and raw `done` means idle. Do not promote a kept descendant to a second counted root when Forest filters out its ancestor. Counts do not depend on the tree being rendered.

**Finished means `agents()` reports `done` now.** Herdr can mark a result seen when focus is restored, explicitly directed, or changed in another client. Reflect the next snapshot, including `done → idle`, even if the raw terminal still says `done`. Do not infer acknowledgement from a click, suppress it, or keep a second unread tracker. For this feature this supersedes the explicit-focus-only goal in the 2026-12-08 host-boundary note. Existing elapsed-time and preference storage are not completion sources.

## Approaches and proposed details

1. **Recommended: independent snapshot reads and matching small helpers, tested against one shared fixture.** Herdr resolves local JS within each mod; the gallery and installer ship standalone `main.js`/`mod.json` pairs. Reuse Spaces' visual conventions and Forest's status interpretation. Limited duplication is the cost; render parity tests guard it. Keep Forest's row tree separate from summary attribution.
2. Generate mod-local copies from one source. Reduces repeated logic but adds build/sync, gallery, inventory and upgrade concerns to a renderer change. Do not assume sibling imports work.
3. Have one mod publish totals for others. Avoids repeated computation but introduces rendering order, stale snapshots and shared writes. Reject for native unseen state. Spaces remains the sole writer of its existing `space.colors` preference.

Proposed copy: `1 unseen result` / `2 unseen results`. Use a deterministic machine identity → Spaces palette mapping, not row order. Preserve the branch marker beside a worktree avatar. Prioritize readable names, availability, counts and reachable folds over long git tails. Check dense rows at the default 268 px and near the rail boundary; bring any necessary layout change back to the owner rather than silently hiding groups.

## Acceptance and safety

After plan approval: demonstrate RED then GREEN in the real render fixtures, run the full shell and Node suite, and inspect a disposable preview with synthetic terminals and isolated Core **and** app home. Separate CLI/static evidence from interactive checks of motion, hover, focus and navigation. Report unverified behavior explicitly. No live install or edits, merge, tag, push or publication.
