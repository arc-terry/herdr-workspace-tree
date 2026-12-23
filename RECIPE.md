# Spaces Tree

A Herdr Desktop layout for switching between agents and shells without losing the context of their space, tab, or folder. The left tree stays visible while you browse files in a floating window over the terminal.

![Customer Workspace showing the Atlas demo project and floating Files](preview.png)

## What you see

Start with a titlebar-free horizontal row on the theme’s canvas. On the left, a 268 px sidebar contains the 46 px workspace brand, a vertically divided **Machines** panel above maintained customer **Spaces** and a scrolling **Forest** tree, and the 69 px workspace footer. The panels begin at equal weight, with a 72 px Machines minimum and 90 px minima for Spaces and Forest; they have separate scrollbars, and the dividers resize only their heights. On the right, stack a 42 px tab bar, the active tab’s panes, and a 28 px status bar. Frame terminals with an always-visible 30 px pane header, a rounded border and an accent focus outline. Use Herdr theme colors and the user’s fonts; no custom theme or keybindings are required.

Machines lists This computer and every remote host, including loading and unavailable ones. Wide rows use stable colored initials and keep availability separate from totals across the machine’s Spaces. A ready row selects its most recently active Space, falling back to its first current Space; unavailable, loading, and empty rows do not navigate. `customer-spaces` is the maintained replacement for Herdr's shipped Spaces view: it retains machines, worktrees, drag reorder, and new-space controls while showing the same avatar and agent counts as the corresponding Forest Space heading. Forest follows the selected Space. **Mode ▾** offers **Machine** (the default), which names the machine and shows all its spaces, and **Space**, which names and shows only the active space. Both show the visible spaces’ real tabs, even if empty. Selecting a mode saves it across restarts and closes the menu. In each tab show root agents, their live child agents, and sibling shells. For example, a lead and a shell can share a tab; folding the lead hides the reviewer below it, not the shell. Show the full terminal address (including a remote prefix) in bold using the theme accent alongside `name · folder`; direct shells also show the elapsed suffix since Forest first observed their host status. Use the last component of that terminal’s live pane cwd, or its own foreground cwd if available. Omit the suffix rather than guessing from its parent or launch folder.

## How it behaves

- Selecting a different Space expands its Forest space and active tab, collapses other Forest space branches, and scrolls the selected path into view. An empty space reveals its space heading; a loading snapshot defers until its path returns. Re-clicking the already active Space does not reset Forest. A Forest heading name selects its space or tab by ID; a separate chevron folds without navigating. In Machine mode, group unassigned same-machine shells under fallback headings. In Space mode, show only shells whose Space label resolves to the selected Space. If the machine is loading or unavailable, show that state instead of stale rows. With no selection, prompt for a Space rather than assuming this computer. **+ New space** stays in customer Spaces.
- Wide Machines and Spaces rows and real Forest Space headings (even folded) show nonzero counts in order: blocked (`!`), working (spinner), idle (hollow circle) and a stationary muted green `✓ Finished N` pill. Hover for the count and status, including how many results are unseen. Count agents once in the root agent’s Space, never shells. Use Herdr’s current `done` status, not completion history: restoring focus can mark a result seen.
- Clicking a terminal with a pane focuses it. A child without a pane opens in Herdr’s peek view. When focus moves to an in-scope terminal, unfold its Forest path and scroll to its exact row. Manually folding that path stays in effect on passive redraws. The compact rail follows focus only when it has a matching row. A pinned child is still drawn only once. Show working agents with a spinner, blocked agents with a needs-attention mark, done with a dot and idle with a ring. An unlisted child’s error counts as blocked and its done as idle. Below 160 px, customer Spaces and Forest both use their compact rails; Forest shows only the scoped agent rail, without headings or a Mode control.
- **Files** toggles one keyed, nonmodal 520 × 640 window: the first top-bar click opens it and the second closes it. Its keyed host placement persists across restarts, while it stays closed until clicked again. Use a 36 px draggable header and an explicit **×** close button. Stop press propagation on the close control and browser body so browsing does not drag the window. Browse folders and read bounded, read-only previews; never resize the underlying terminal.
- Leave **Changes** as the only child of the initially hidden 368 px dock. Its toolbar control respects Herdr’s enabled panels. Switching tabs or layouts must not rename anything to make labels match.

## Built from

Use `layouts/spaces-tree.json` and these six sibling modules under `mods/`:

| Mod | Responsibility and host interfaces |
|---|---|
| `customer-machines` | Render local and remote `machines()` rows, aggregate `agents()` and live `terminals()` descendants across each machine’s Spaces, retain each machine’s active `spaces()` ID in local storage, and use `run("space.select", { id })` only for a ready host with a current Space. |
| `customer-spaces` | Maintain the Herdr Spaces replacement with native selection, reorder, machine/worktree, git-refresh, and compact-rail behavior plus per-Space agent-status markers; see `NOTICE.md` for source attribution. |
| `customer-agents` | Scope `spaces()`, `panes()`, `agents()` and `terminals()` by the selected machine or Space; persist the mode in local storage and use `machines()` for layout availability. Use `focused()` for selection, `run()` for navigation, pin, peek and sidebar sizing, local fold/status state, and `ScrollHandle` to reveal the active host path. |
| `customer-tabs` | Draw the tabs and toolbar. Use keyed `openOverlay()` / `closeOverlay()` plus shared open state for Files, and layout show/select/hide commands for Changes. |
| `customer-files-window` | Draw the Files header, reuse the shipped file icon, and close **×** with `closeOverlay(props().overlay)` while clearing the shared open state. |
| `customer-files` | Render the focused folder; list it with `sh` or PowerShell and annotate entries with read-only Git commands via `exec`. Use `readTextFile` for previews and `watchFolder` for local changes. Remote operations target the selected machine. |

Reuse the shipped `workspace-chrome`, `pane`, `workspace-status` and `changes` blocks, and shipped icon assets. Do not copy them or overwrite the shipped `main` layout; package `customer-spaces` as the attributed maintained replacement while leaving the host's native `spaces` module untouched and unbundled. The checked-in layout and runtime mod files are sufficient for the gallery entry; the optional local installer records ownership for uninstall.

## Watch out

Files reads outside the mod directory by design: it shows the focused terminal’s folder, including on a remote machine. It limits listings to 500 entries per folder and 5,000 total, and truncates long text previews. The floating window moves and retains its dropped position but does not resize until the separate native capability is available. The top tab bar can show a program’s live title while the sidebar shows the stored tab name; this is intentional.

## Done when

1. In a disposable Herdr home, the `Spaces Tree` layout loads with Machines above customer Spaces above Forest and `herdr-app check` passes for all six customer mods. Check the matching Space avatars and counts, machine totals and availability, and the unseen-result tooltip before and after Herdr acknowledges a result.
2. In Machine mode, select a different Space from customer Spaces: its Forest path expands, other Forest spaces collapse, and the path scrolls into view. Fold a parent: its child disappears, its sibling shell stays visible. A shell changing folder updates only its own folder suffix. Switch to Space mode using the keyboard, select different local and disposable remote Spaces, and confirm only the active Space is shown and named. Confirm the mode survives restart and unassigned same-machine shells are hidden only in Space mode.
3. Click Files to open it and again to close it. Read a file, move the window, reopen it after restart to confirm its position returns, and confirm the terminal beneath kept its size. Changes still docks when enabled.
4. Uninstall the archive in the disposable home: installed layout and unchanged mod sources disappear; pre-existing files and user edits survive.
