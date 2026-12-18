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

## Integration decision required

The current layout references the shipped `spaces` mod (`layouts/spaces-tree.json`), while this repository's packaging and recipe explicitly require shipped mods to remain references and not be copied or changed. Its documented customer-owned integration point is a new custom module referenced by the layout.

There is no supported extension seam that adds content to a shipped Space row. Therefore, implementation requires one owner choice:

1. **Native Herdr support:** request this feature upstream and keep the layout's `"mod": "spaces"` reference unchanged. This repository has no implementation work until that host feature exists.
2. **Explicit customer replacement:** authorize a new, package-owned `customer-spaces` module that replaces the layout reference and ports the shipped view's behavior. This is a maintained fork/replacement, not a patch to shipped files; it expands the package and regression surface.

This design records the approved UI and attribution rules, but it does not authorize either integration path. The plan remains blocked until the owner selects one.
