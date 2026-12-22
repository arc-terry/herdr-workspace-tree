# Spaces row agent-status design

## Intent

Show the agent state for each Space where the person selects that Space, without changing its name into status text or including shell activity.

## Approved UI

On a wide Spaces-panel Space row, place nonzero agent groups after the Space name, in this fixed order:

```text
project   !2  ⟳3  ○1
          blocked  working  idle
```

- **Blocked:** `!` followed by its count, in the blocked theme color.
- **Working:** the existing Forest spinner followed by its count, in the working theme color.
- **Idle:** a stationary hollow circle followed by its count, in the idle/muted theme color.
- Omit a group whose count is zero. The row contains no visible status words; each indicator has a hover tooltip naming its status and count.
- The compact native Spaces rail has no Space name, so it remains unchanged.

## Attribution

Count agent terminals only; never count shells.

- A listed root agent belongs to its exact `AgentInfo.space` ID.
- Count live agent descendants below an included root under that same root Space, including remote-qualified IDs. A descendant is not a second root.
- Do not infer a Space from a child terminal's own label or from a shell label.
- Use the same child distinction Forest uses: a listed/kept child has its listed agent status; an unlisted child is a live terminal descendant. Its `error` is blocked and its raw `done` is idle.
- Count only blocked, working, and idle. A listed root reporting `done` has no approved group and is omitted; no completion history is stored or synthesized.

## Boundaries

- Preserve native Space selection, creation, reorder, machine/worktree presentation, git-tail refresh, and narrow-rail behavior.
- Do not modify the shipped `spaces` mod or a live installation.
- The status source must be per-agent attribution, not `SpaceInfo.status`, which is only an aggregate and cannot preserve mixed counts.

## Integration decision

**Decision: an explicit customer-owned replacement for this Spaces Tree layout only.** The current layout references the shipped `spaces` mod (`layouts/spaces-tree.json`), which has no row-extension seam. Add a package-owned `customer-spaces` module and point only this layout at it; do not edit the native `spaces` mod or affect other layouts.

This replacement inherits the shipped view's selection, reorder, remote-group, worktree, compact-rail, and git-refresh behavior. Preserve upstream copyright/license attribution in the copied source and distribution notices. This is a maintained fork: report a concrete host compatibility gap rather than silently dropping native behavior.
