# Forest heading status counts design

## Intent
Let a Forest user see both active work and mixed agent outcomes on each expanded space heading.

## Decision
Show a marker and count for every non-idle agent status attributed to a Forest space, in stable order: blocked, unseen done, working.

```
project   !2  •1  ⟳3
          blocked  unseen-done  working
```

The blocked marker is `!`, done is the existing done-color dot, and working is the existing spinner. Each has its adjacent count and is omitted when zero.

## Attribution and lifecycle
- Count each listed root agent by its `AgentInfo.space` ID and count its existing live agent descendants under that same space; do not guess ownership for an unlinked child.
- Preserve the existing child semantics: a pane-less child without an `agents()` row treats raw `done` as idle because its parent owns the completion news; a kept child with its own row retains its own status.
- Match remote space IDs exactly as supplied by the host.
- Host `done` means an agent finished while unseen. It becomes `idle` when viewed in any Herdr client, so the done count disappears then. Do not persist or synthesize completion history.
- Do not use `SpaceInfo.status`: its urgency aggregate (`blocked > done > working > idle`) loses mixed-status information.

## Boundaries
Only expanded Forest space headings change. Keep Forest navigation, folds, compact rail behavior, and native Spaces unchanged. Do not alter the user’s native Herdr home, packaging, release artifacts, or other customer mods.

## Approaches considered
- One priority glyph was rejected because it hides simultaneous working and completed/blocked agents.
- Simultaneous markers without counts was rejected because the user asked to see how many agents occupy each state.
- Counted simultaneous markers was selected because it preserves the mixed state with the smallest focused UI change.
