# Spaces + Forest sidebar assessment

## Recommendation

Use the shipped `spaces` mod unchanged as the upper **Spaces** panel and retain the customer-owned `customer-agents` mod as the lower **Forest** panel. This is the smallest complete design: the host already supplies the native Spaces view, its state management, scrolling, machine/worktree presentation, and drag/reorder behavior. Do not copy it into the package or merge its code into the Forest tree.

```
workspace chrome / drag bar       46 px
──────────────────────────────────────
Spaces                         +
native space list (own scroll)
══════════ draggable divider ═════════
Forest
space → tab → agents/shells (own scroll)
──────────────────────────────────────
workspace footer                  69 px
```

## Discovery

- Before this feature, `layouts/spaces-tree.json` had a `sidebar-lists` column containing only `customer-agents`; the implemented layout now adds native `spaces` above it.
- Forest implementation: `mods/customer-agents/main.js` creates the space/tab/agent/shell tree, terminal navigation, compact rail, direct-shell elapsed suffixes, its own vertical scroller (`ag-list`), and accordion reveal of the active native-space path. Its visible heading is `Forest`.
- Native reference: `/Users/terryyu/.herdr-dev/mods/spaces/main.js` (also installed at `/Users/terryyu/.config/herdr-app/mods/spaces/main.js`) and native `layouts/main.json`. Host versions observed: `herdr-app 0.1.20`, `hc 0.1.23`.
- The native main layout already demonstrates the exact structural split: `sidebar-lists` contains `spaces` then `agents`, both `{ "size": { "weight": 1 }, "min": 90 }`. The native Spaces mod owns its own header and scrollbar.

## Exact implementation scope

### Product/runtime files

1. **`layouts/spaces-tree.json`**
   - Add the upper block before `agents`:
     ```json
     {
       "id": "spaces",
       "type": "block",
       "size": { "weight": 1 },
       "min": 90,
       "content": { "mod": "spaces" }
     }
     ```
   - Keep the existing `agents` block as the lower block with the same weight/minimum and `content.mod: "customer-agents"`.
   - Add a one-pixel `border`-color divider to `sidebar-lists` only if the desired visual divider is not supplied by the host's default split boundary. Do **not** set `resizable: false`: a row/column split is resizable by default, which is the native-main behavior. The retained `sidebar` outer `resizable: false` continues to mean the sidebar width is changed by its rail/toggle behavior, not by this vertical splitter.

2. **`mods/customer-agents/main.js`**
   - Rename the expanded-panel heading to `Forest`.
   - Track direct shell status alongside agents so its elapsed suffix uses the existing formatter.
   - On an active space/tab path change, open that Forest path, fold other space branches, and reveal the matching tab header (or space header with no tab) using `ScrollHandle`. Reset reveal state while space data is loading; fold newly loaded non-active spaces.

### Tests

3. **`tests/custom-agents-test.sh`**
   - Change the layout assertion from one child (`agents`) to ordered children `spaces`, `agents`.
   - Assert their content mods, equal weight sizing, and 90 px minimums. Keep the `herdr-app check` for `customer-agents`; `spaces` is a host-owned mod and is deliberately not copied or checked as a package payload.

4. **`tests/custom-tree.test.mjs`**
   - Assert the `Forest` heading, direct-shell `<1m` suffix, active tab/empty-space reveal index, accordion collapse, manual-fold preservation, and loading/new-space behavior.
   - Retain coverage for stable navigation IDs, child-agent folds, and the narrow rail.

5. **Manual dev-window acceptance (no current automation covers it)**
   - In `scripts/dev.sh`'s disposable home, select `Spaces Tree`, create enough spaces and Forest rows to overflow both panels, drag their divider, and confirm each list scrolls independently.
   - Select/reorder a space in Spaces, then select a space/tab in Forest; both selections must follow the same host `spaces()` model. Fold a native machine group and a Forest space/tab/agent independently. Verify the <160 px rail still exposes native compact spaces above compact Forest agents.
   - Capture a replacement `preview.png` if the visual change is released/gallery-facing.

### Documentation/release files

6. **`README.md` and `RECIPE.md`**
   - Describe the two panels and distinguish their roles: native Spaces selects/reorders spaces; Forest navigates the detailed space/tab/terminal tree.
   - `RECIPE.md` currently promises one scrolling `Workspace` tree, so it must be corrected. If the visible label changes, use `Forest` consistently.

7. **`NOTICE.md` and `docs/layout-package.md`**
   - Update the native-reference description to include the shipped `spaces` mod. `NOTICE.md` currently describes `customer-agents` as the combined space/tab/terminal tree; that becomes the Forest detail tree.

8. **`preview.png`**
   - Replace only after visual acceptance; it is a release asset, not a runtime dependency.

No changes are expected in `mods/customer-agents/mod.json`, the other three customer mods, package scripts, `package/inventory.sh`, or `package/manifest.txt`.

## Required behavior contract

### Split and size

- The content area starts with a 1:1 weighted split, bounded at 90 px per panel, matching native Herdr. Dragging the internal horizontal boundary redistributes the two panels; the width and rail behavior of `sidebar` remain unchanged.
- The Spaces panel is above Forest. Brand and footer remain fixed. A very short sidebar is constrained by the two 90 px minima; this is existing native-main behavior.

### Scrolling

- Each mod keeps a separate vertical scrollbar and scroll state. Scrolling over Spaces must not move Forest, and vice versa.
- Native Spaces keeps its active space visible with `ScrollHandle` and responds to size changes. Forest uses its own `ScrollHandle` to bring the active native-space tab path into view after a selection change or panel resize.

### Folding and compact rail

- Spaces keeps native folding: machine groups fold and persist in its own `localStorage` key (`machines.folded`); worktree nesting and native space ordering remain native behavior.
- Forest keeps in-memory folds for spaces, tabs, and parent agents. On a native active-space/tab change, Forest opens that path and folds all other spaces; otherwise manual folds remain. A Forest heading selects; its chevron folds without selecting. Re-clicking the already active native space is not observable through current Herdr APIs and does not reset Forest.
- Below 160 px, both mods use their shipped/current compact behavior: Spaces becomes its compact space rail; Forest omits space/tab headings and retains the compact agent rail. Do not invent a new combined compact view.

### Navigation

- Spaces remains the canonical native space selector: click selects; right-click opens its native space menu; drag reorders only within a machine; its plus control creates a space.
- Forest remains detailed navigation: space/tab headings call `space.select`/`tab.select`; terminal rows focus a pane or peek a pane-less child. Both read and act on the same host space/tab IDs, so selection synchronizes without shared customer state.

## Native interfaces relied on

No new API is required. The layout only needs the existing mod reference `{"mod":"spaces"}`. The shipped Spaces mod uses the established Herdr interfaces:

- `spaces()` and `panes()` for space/tab snapshots and current folder placement;
- `machines()`, `hc()`, `exec()`, and `watchFolder()` for native machine and Git decoration;
- `run("space.select" | "space.new" | "space.move", ...)` for interaction;
- `layout()` to enter compact mode and `ScrollHandle`/`track_scroll()` for active-space visibility.

Forest already uses `spaces()`, `panes()`, `agents()`, `terminals()`, `focused()`, `layout()`, and `run()`; it needs no adaptation to coexist in a sibling block.

## Migration and packaging impact

- **No user data migration:** no space, tab, terminal, shared-state, or installer-record format changes. Native Spaces may create/update its own existing local mod state (for example `machines.folded` and `space.colors`) once rendered; that state is app-generated and already outside package ownership.
- **No new customer runtime payload:** `spaces` stays a host reference, as do `workspace-chrome`, `pane`, `changes`, and `workspace-status`. Do not add `mods/spaces/` to the archive, inventory, or manifest.
- **Existing installations:** an upgrade replaces the tracked layout JSON through the existing uninstall/reinstall path. Edited package files continue to be preserved and can block reinstall exactly as today; document no special migration.
- **Compatibility:** the packaged layout now depends on the installed Herdr host providing the native `spaces` mod. The observed 0.1.20 host does. The release notes/docs should state the minimum supported Herdr version after verifying the oldest version the package promises to support; do not add a fallback copy of Spaces merely to support an unverified older host.

## Difficulty: S (small)

The implemented change remains small: one layout child plus Forest label, shell elapsed tracking, active-path reveal/accordion state, and focused tests. The native main layout is a directly matching precedent; the added reveal uses the host's existing `spaces()` snapshot and `ScrollHandle`.

Risks:

1. **Product ambiguity:** two panels both expose spaces; without a clear role, users may see Forest as redundant rather than as terminal-level navigation.
2. **Vertical capacity:** minimum heights and fixed headers reduce Forest's first-screen density, especially in short windows or when Spaces has many remote-machine groups.
3. **Host dependency:** a host missing or behaviorally changed `spaces` will fail to render the upper panel; the package deliberately does not vendor it.
4. **Visual regression:** the shipped preview and one-tree documentation become inaccurate unless refreshed with the release.

## One product decision still needed

**Resolved product decision:** the lower panel is visibly named **Forest**, distinguishing native Spaces selection from detailed tab/agent/shell navigation. The remaining deliberate limitation is that a same-space native re-click cannot reset Forest without replacing the shipped Spaces mod or adding an upstream click-event API.
