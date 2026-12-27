# Git Graph: find a branch or tag

In the floating Git Graph, give each branch and tag its own badge. Resolve two distinct badge colors from the active Herdr theme; keep an explicit `tag:` prefix and preserve the HEAD indicator. Local and remote-tracking branches use the branch style. Check legibility on light and dark themes.

Add a **Find branch or tag** picker over the currently loaded history (up to 300 commits). An empty query lists those refs. A case-sensitive regular expression matches the ref name, not the badge prefix, commit subject or hash: `^v0\.` matches `v0.13.0`. Results identify branch versus tag, including when names coincide. An invalid pattern shows a message rather than throwing or changing the graph. No matches shows an empty state.

Click a result or use arrow keys and Enter to close the picker, reveal its commit and highlight the row. Escape cancels without moving the graph. Never filter the graph rows: adjacent history and lanes remain visible. Selection is navigation only, not checkout. Use already loaded data; no extra Git commands, network requests or repository changes.

Verify separate badges and same-named refs, regex success/error/no matches, keyboard and pointer selection, navigation to the correct commit and unchanged read-only behavior. Preview in an isolated Herdr window before any live installation.
