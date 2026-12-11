# Machine panel design

## Intent

Add a compact **Machine** panel above native **Spaces** and customer **Forest**. It makes the local host and every host reported by Herdr visible at once, including loading and unavailable remotes, and lets a ready row switch context by selecting one of that machine's spaces.

```text
Machine
  This computer                 Ready
  remote-build                  Loading
  remote-prod                   Unavailable
──────────────────────────────────────
Spaces                              +
  [native Herdr view]
──────────────────────────────────────
Forest · This computer         Mode ▾
  [customer space/tab/terminal tree]
```

## Goals

- Preserve native Spaces, Forest, both Forest modes, their controls, and their behavior.
- Add a top sidebar panel that lists local (`name: null`) and every remote `machines()` entry.
- Show each host's ready, loading, or unavailable state.
- Let a ready host row select its remembered Space through the supported `space.select` command.
- Remember the most recently active Space for each machine, whether it was selected through Machine, Spaces, or Forest.
- Fall back to the first current Space on that ready machine if the remembered ID is gone.
- Leave rows without a selectable Space, and loading/unavailable rows, visibly disabled.
- Package the new customer mod and cover its behavior with focused render tests.

## Non-goals

- Do not add machines, connect/login/remove machines, create Spaces, or expose remote-management controls.
- Do not copy or alter Herdr's shipped Spaces/Machines UI.
- Do not change active-layout state, user settings, native Herdr, or real machines.
- Do not change Forest grouping, filters, fold state, mode storage, or the narrow rail.
- Do not create a replacement preview image without a permitted disposable live acceptance pass.

## Constraints and host interfaces

`machines()` supplies the machine rows used here: the local host is `name: null`; remote rows have a name and a `layout` state. The existing fixtures and host bundle establish `ready` and `loading`; every other/absent layout is rendered as unavailable. Herdr exposes no `machine.select` command. The supported navigation operation is `run("space.select", { id })`, so a Machine row means “select this machine's remembered Space,” not an independent host focus.

`spaces()` supplies candidate and active spaces. A space belongs to the local host when `space.machine` is absent/null, otherwise to the remote named by `space.machine`. Machine names and space IDs stay host-provided; the panel creates no remote IDs.

## Approaches

1. **Dedicated `customer-machines` mod (selected).** A small sibling sidebar mod owns only the host list and per-machine last-space memory. It is independently testable, preserves Spaces and Forest, and meets the requested separate panel.
2. **Extend Forest.** This reuses its existing snapshots but makes the machine list part of the detailed tree rather than a new panel.
3. **Use native Spaces only.** This needs no code but does not provide the requested distinct Machine panel.

The user selected approach 1 after choosing: Machine above Spaces; all host states visible; rows navigate; and last selected Space is remembered per machine.

## UI and behavior

The layout's `sidebar-lists` children become, in order: `machines`, `spaces`, `agents`. `machines` references `customer-machines`; Spaces remains the host-owned `spaces` mod; Forest remains `customer-agents`. The three panes begin with equal weight. Existing 90 px minimums for Spaces and Forest remain; Machine receives the smallest practical 72 px minimum so its heading plus one row stay usable.

In its normal width, the Machine panel has a `Machine` heading and a scrollable list. Each row shows `This computer` for the null name or the remote name, plus a brief state label. Ready rows with an available remembered/fallback Space are clickable. The active machine row is visually selected by comparing the active Space's machine. Loading, unavailable, and empty ready-machine rows explain their state and do not call `space.select`. The panel intentionally offers no plus or menu control.

The mod maintains a small local-storage map from machine key to space ID. The local host uses a stable private key distinct from a remote name. On each render with an active Space, it refreshes that machine's remembered ID. On a ready-row click, it first validates the remembered ID against the current matching Space snapshot, otherwise chooses the first matching Space. It saves that resolved ID and invokes `space.select`. Stale entries are harmless and are overwritten on the next selection; the implementation does not need cleanup or migration.

At sidebar rail width, Machine remains a compact list of stateful machine rows rather than inventing a fourth compact navigation convention. It retains accessible labels for name, state, and whether selecting is possible.

## Scope

### Product and packaging

- Add `mods/customer-machines/main.js` and `mods/customer-machines/mod.json`.
- Add the `machines` layout block before `spaces` in `layouts/spaces-tree.json`.
- Add `customer-machines` to `package/inventory.sh` and `package/manifest.txt` so the archive, install, check, and uninstall own it.

### Tests

- Add a focused Node render test for local/remote rows, all availability states, active styling, remembered selection, stale fallback, empty-ready disablement, and compact accessibility/behavior.
- Extend `tests/custom-agents-test.sh` to validate the three-panel layout and check the new mod in its disposable app home.
- Keep the package round-trip as coverage that the new mod is archived, installed, checked, and uninstalled.

### Documentation

- Update user-facing sidebar descriptions in `README.md` and `RECIPE.md`.
- Update package/runtime inventories described in `docs/layout-package.md` and `docs/maintaining.md` if their explicit four-mod lists or check scope become stale.
- Update `NOTICE.md` only if it names the exact customer runtime mod set.

## Risks

- Selecting a host with no current Spaces cannot change host context because Herdr has no machine-selection API; its row remains disabled.
- A remembered Space can disappear between snapshots; validating before `space.select` prevents an invalid command and falls back deterministically.
- A third vertical panel reduces first-screen height for Spaces and Forest. Equal weight plus their preserved 90 px minimums keeps their existing minimum behavior, but short windows will scroll sooner.
- Native host behavior can change the shape or meaning of `machines().layout`; the focused fixture locks the states relied upon here.
