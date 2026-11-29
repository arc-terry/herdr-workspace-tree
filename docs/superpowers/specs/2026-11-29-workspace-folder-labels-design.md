# Workspace terminal folder labels

Show the last component of each terminal’s reported current working directory in its expanded Workspace row. Example: `zsh · scripts` with the existing `t2j` address alongside. Apply the same rule to root agents, nested agents, and shells, including remote terminals. A new cwd on the next host update replaces the previous suffix. If no current folder is known, show the original label with no separator.

Keep terminal names and addresses distinct. Only the label truncates; the compact rail remains address-only. Do not rename tabs, change the hierarchy, send commands to terminals, poll, or touch the native configuration.

**Approach:** use Herdr’s existing render snapshots, keyed by full terminal address. A pane’s `cwd` is documented as live. A pane-less child can use its own foreground cwd if supplied; a launch directory or the parent agent’s folder is not evidence of the child’s current directory. Appending the basename keeps the row useful without exposing a full path or adding a second line.
