# Read-only Pi todo inspector

Use the selected Option A: in a Herdr terminal, pi-pier can publish the current Pi list as `pier.todo.v1` alongside the unchanged `pier.todo` summary. This avoids the RPC helper and lifecycle of Core documents and the access controls required by editable IPC. Pi owns the list. This is not a task editor or a global dashboard.

Expose full text only with `PI_HERDR_TODO_LABEL=1`: terminal metadata is visible to other Core clients. JSON contains `version: 1`, a publisher-local numeric `revision` and `items` (content, status, optional phase and blocker). Clear the label on empty, disabled, oversized or shutdown; cap at 16 KiB UTF-8, never truncate JSON. Keep summary behavior for old clients. Never read session files from the mod.

Spaces Tree shows Todos and progress next to Git Graph for a valid snapshot. A draggable window follows the focused terminal by full address unless pinned. Group by phase, show blocker reasons, distinguish abandoned from completed, and clear stale content when unavailable. Use theme colors plus text/symbols, with scrolling and a close control. No live install, branch, remote fork, or modification of user todo lists.
