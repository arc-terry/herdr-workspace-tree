# Git Graph freeze controls

## Approved behavior

- Freeze is instance-only: it pins the currently displayed valid local repository while the Git Graph is open.
- While frozen, changes to terminal focus (including remote or invalid focus) do not replace the graph.
- Refresh remains available and reruns the existing local, no-fetch Git history command for the pinned repository.
- Unfreeze immediately follows the current local focus. If it is invalid, show the normal empty-focus state.
- Closing the graph discards frozen state. Reopening follows the current focus.

## Presentation

- Local branches use `theme().accent`; remote-tracking branches use a different active-theme ANSI color; tags retain their tag color; `HEAD →` remains in the label text.
- The title bar has compact Refresh, Freeze/Unfreeze, and Close controls, leaving its flexible middle section for window dragging.
- Controls have hover, pressed, visible focus, disabled, keyboard, tooltip, and accessibility-label behavior. Their pointer-down handler stops propagation so controls do not drag the title bar.

## Scope and safety

Only `mods/customer-git-graph/` and its tests change. History remains strictly local: no fetch, remote command, transport helper, inherited Git config, or network operation.
