# Spaces Tree for Herdr

Navigate Machines, Spaces, and the Forest tab/agent/shell tree from one sidebar. Each terminal keeps its address, current folder, and elapsed status time when available. Open **Git Graph** over the terminal without shrinking the pane.

![Spaces Tree with a floating Git Graph showing merges in the Atlas demo project](preview.png)

See the [v0.16.1 release notes](docs/releases/v0.16.1.md) for the Windows WSL Git Graph fix and upgrade instructions.

## Install

With [Herdr Desktop](https://herdr.dev/) installed, run these commands **from this checkout** in a POSIX shell:

```sh
./scripts/package-layout.sh
tar -xzf dist/customer-layout.tar.gz -C dist
HERDR_APP_HOME="$HOME/.config/herdr-app" ./dist/customer-layout/install.sh
```

In Herdr, select **Settings → Look → Layout → Spaces Tree**. Installation adds the layout alongside your existing layouts; it does not activate it or replace an existing file. Keep the extracted package for uninstall. For a test install, set `HERDR_APP_HOME` to a disposable directory instead. See the [package guide](docs/layout-package.md) for upgrades and collision handling.

## Use the workspace

- **Machines** lists This computer and every remote host. In wide rows, a colored initial identifies each machine. Its availability (Ready, Loading, Unavailable or No spaces) is separate from the agent totals across its Spaces. A ready row selects its most recently active space, falling back to its first current space; rows without a selectable space stay disabled. A separate **+** on a ready **No spaces** machine creates its first Space.
- **Spaces** follows the active Space’s machine, including after keyboard or Forest navigation. Its **+** creates there. With no active Space, choose a ready machine; while loading or unavailable, the list shows a notice instead of stale Spaces. Linked worktrees are peers: select, right-click or drag them like any other Space. The compact rail keeps Herdr’s global numbers, so gaps are normal.
- Under each wide Space, **!** marks an agent that needs a decision and **✓** marks an unseen result. Select its address and label to focus the pane or peek at a pane-less child. The row disappears when Herdr clears that status. Working and idle agents appear only in the counts here; Forest keeps the full tree.
- Each wide Space matches its Forest heading’s avatar and counts, even when folded. All three panels show only nonzero counts: `!` blocked, a working spinner, a hollow idle circle and a green `✓ N` pill for unseen results. When space is tight, counts wrap below the name. Hover for details. A child counts once in its root agent’s Space; shells don’t count. The compact Spaces rail shows only numbers and status glyphs.
- In Forest’s **Mode ▾** menu, **Machine** (the default) shows all spaces on the selected space’s machine and names that machine in the heading. **Space** shows only the selected space, names it in the heading, and hides unassigned shells. Forest follows the selected Space in both modes and remembers the mode across restarts.
- Selecting a different space reveals its active tab and folds the other visible spaces. Re-clicking the active space does not reset Forest. If the selected machine is loading or unavailable, Forest shows that status instead of another machine’s terminals.
- Forest headings select their space or tab by ID; their chevrons fold without navigating. Herdr marks results seen when you look at them, which can include restoring focus when you return to a Space. Finished counts follow Herdr; individual finished agents still use a dot. Child agents nest under their parent; shells stay alongside root agents and show the same elapsed-status suffix. Select a terminal to focus its pane, or peek if it has no pane. The narrow rail shows agent addresses only.
- When terminal focus changes, Forest reveals and scrolls to that terminal’s row if it’s in the current scope. Terminal IDs are bold and use the theme’s accent color.
- **Git Graph** beside **+** replaces Files and Changes. Focus a local terminal inside a Git repository and click to open. On Windows, this includes terminals in Herdr’s configured WSL distro. Drag the header to move it; click **×** or **Git Graph** to close. Herdr remembers the position. There’s no right dock.
- **Find branch or tag…** searches ref names in the loaded history with a case-sensitive regex. For example, `^v0\.9\.0$` finds that exact release tag. Click a result or use ↑/↓ and Enter to jump to its commit without checking it out. Escape cancels. Local branches, remote-tracking branches, and `tag:` badges use distinct theme colors.
- The graph shows up to 300 commits with branch and tag labels and subjects. It normally follows the focused folder. Click **Freeze** to keep the displayed repository while using another terminal. **Refresh** rereads that repository, even when frozen. **Unfreeze** resumes following focus; closing the graph also clears Freeze. Remote-tracking branches are local snapshots. The graph never connects to a remote machine, fetches, updates itself, shows diffs or changes the repository. It needs a POSIX host with `/usr/bin/env` and a system Git supporting `--no-lazy-fetch`.

### Optional Pier Todos

Spaces Tree works without a Pi package. If you want Pier Todos, use the [`pi-pier` publisher from arc-terry’s Pier fork](https://github.com/arc-terry/pier/tree/88a0a354d76f08ff93b0460a615792e3b296531f). **Ask before installing the fork or enabling sharing for another user.** The layout does neither. If you already use `pi-pier`, check your Pi packages first rather than loading two copies.

```sh
pi install git:github.com/arc-terry/pier@88a0a354d76f08ff93b0460a615792e3b296531f
PI_HERDR_TODO_LABEL=1 pi  # start a new Pi session in Herdr with sharing enabled
```

The fork publishes `pier.todo.v1`. **Other Core clients can read the full task text and blockers.** Leave sharing off for sensitive lists.

**Pier Todos 2/5** appears beside Git Graph when the focused terminal has a valid snapshot. Progress excludes abandoned tasks. Click to open the read-only window, drag the header, and click a phase to fold it. **Pin** keeps the window on that terminal while the toolbar follows focus. **Unpin** resumes following. Close with **×** or the toolbar button. Empty or oversized lists (over 16 KiB of UTF-8 JSON) have no snapshot; after a crash, a label may be stale. Edit tasks in Pi.

## Uninstall

Select a different layout (for example **Herdr**, ID `main`) first. Then run:

```sh
HERDR_APP_HOME="$HOME/.config/herdr-app" ./dist/customer-layout/uninstall.sh
```

The uninstaller removes unchanged package files. It preserves user edits, unrelated files, and state generated by Herdr.

## Develop

See [DEVELOP.md](DEVELOP.md) for what to edit, how to launch a checkout-local window with `scripts/dev.sh`, and how to sync and check changes without installing them into native Herdr.

The [recipe](RECIPE.md) describes how to rebuild the layout. The [maintainer notes](docs/maintaining.md) list the tests, known limitations and gallery release checks. Licensed under [Apache-2.0](LICENSE); see [notices](NOTICE.md) for upstream components.
