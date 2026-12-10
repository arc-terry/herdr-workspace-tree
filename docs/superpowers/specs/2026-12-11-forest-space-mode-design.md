# Forest Space mode design

## Intent

Let a person narrow Forest from every Space on the selected machine to the one native Space they selected, without changing native Spaces. This is useful when the other local/remote projects are noise.

## Goals

- Add **Space** alongside **Machine** in Forest's existing Mode menu.
- Keep **Machine** as the default and exactly retain its v0.5.0 machine-scoped behavior.
- In **Space** mode, follow the selected native Space and show only that Space's tabs, agents, nested descendants, and shells explicitly assigned to it.
- Change the wide heading to `Forest · <space name>` in Space mode; Machine remains `Forest · <machine name>`.
- Persist the chosen mode across restart. A fresh installation starts in Machine mode.
- Preserve remote-ID isolation, blocked/done/working counts, selection navigation, folds, active-path reveal, and compact-rail conventions.

## Non-goals

- No pinned Space, Space picker, or behavior changes to native Spaces.
- No change to Machine mode, packaging, release docs, version tag, or native Herdr installation.
- No unassigned same-machine shells in Space mode.

## Approaches

1. **Follow the selected native Space (selected).** Space mode derives its target on every render from the native active Space. It stays in sync with normal navigation and needs no stale/deleted-target behavior.
2. **Pin a Space explicitly.** This would need a picker plus empty/deleted/remote availability behavior and would no longer follow native navigation. It is intentionally excluded.

The approved approach is option 1. Machine mode is selected initially; mode changes are stored locally and restored on restart.

## UI

Wide Forest in Machine mode:

```text
Forest · remote                 Mode ▾
                                  ✓ Machine
                                    Follows selected Space · remote
                                  Space
                                    Follows selected Space · remote project
```

Wide Forest in Space mode:

```text
Forest · remote project         Mode ▾
                                  Machine
                                    Follows selected Space · remote
                                  ✓ Space
                                    Follows selected Space · remote project
```

The compact rail continues to omit the heading and Mode menu. It shows the current mode's qualifying agent rows only, as it does today.

## Data and interaction rules

- Machine mode keeps filtering by the active Space's machine, including its other Spaces and same-machine unassigned shells.
- Space mode first retains the active Space only, then includes root agents assigned to it and on its machine. Descendants remain nested beneath those roots only; remote-qualified and bare host IDs must not leak across machines.
- A shell appears in Space mode only when its resolved `herdr.space` label equals the active Space ID. An unassigned shell, even on the same machine, is omitted.
- The existing Space and tab headings remain the real native targets: their clicks select by ID and their chevrons fold. The active path reveal and status counts operate over the one retained Space.
- Loading, unavailable, and no-selected-Space notices retain their current safety behavior and never show stale rows.

## Verification scope

Extend the render test with RED-to-GREEN cases for initial/persisted mode selection, both menu choices, heading text, one-Space filtering, unassigned-shell exclusion, remote isolation, descendants, counts, navigation, folds, and compact rail. Then run the full suite and, if the permitted disposable tooling is available without touching real terminals or machines, a disposable live check.
