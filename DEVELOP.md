# Develop Customer Workspace

Run commands from the checkout you want to test. If you use Git worktrees, open **both terminals in the same worktree**. `git branch --show-current` tells you which branch you’re testing.

For each feature, branch from `main`, implement and verify the change in its worktree, then commit and merge the verified commit back into `main`. Pushing, tagging a release, and upgrading the installed layout are separate steps.

## 1. Edit the source

- Change [`layouts/spaces-tree.json`](layouts/spaces-tree.json) to adjust the position or size of a panel.
- Change [`mods/customer-agents/`](mods/customer-agents/) for the Workspace sidebar or [`mods/customer-tabs/`](mods/customer-tabs/) for the top bar. The floating graph, draggable header and close button are in [`mods/customer-git-graph/`](mods/customer-git-graph/). Use synthetic Git repositories for tests.
- The read-only Pier Todos inspector lives in [`mods/customer-pier-todos/`](mods/customer-pier-todos/). Herdr isolates each mod, so keep its `todoItems` checks aligned with `customer-tabs`. Run `node tests/customer-tabs.test.mjs` for synthetic labels, focus and pinning.
- Add or update the matching test in [`tests/`](tests/). For example, after changing Workspace rows, run `node tests/custom-tree.test.mjs` with Node 24. See [maintainer notes](docs/maintaining.md) for the full suite and prerequisites.

Edit the tracked files, not their generated copies in `.herdr-dev/` or `dist/`. No package install is needed to preview a change.

## 2. Test locally with `dev.sh`

**Terminal A — launch the dev window.** You need Herdr Desktop (`herdr-app` on your `PATH`) and `rsync`.

```sh
cd "$(git rev-parse --show-toplevel)"
HERDR_APP_HOME="$PWD/.herdr-dev" ./scripts/dev.sh
```

The script copies your checkout’s assets into `.herdr-dev/` and launches Herdr using that directory. Leave the window running and select **Settings → Look → Layout → Spaces Tree**. Never point `dev.sh` or `sync-dev.sh` at `~/.config/herdr-app`: these are development tools, not the native installer.

**Terminal B — sync and inspect.** From the same checkout:

```sh
cd "$(git rev-parse --show-toplevel)"
export HERDR_APP_HOME="$PWD/.herdr-dev"
./scripts/sync-dev.sh
herdr-app status
```

Repeat `./scripts/sync-dev.sh` after each source edit. The dev window reloads the synced files; you do not need to relaunch it. For a healthy session, `status` shows `"layout": "spaces-tree"` and `"errors": []`. If there is no window at the socket, make sure Terminal A is still running and both shells point to the same `.herdr-dev`.

For a mod change, the following command **also syncs**, checks the mod, queries the live window, and writes `.artifacts/customer-agents.png`. Substitute the mod you changed:

```sh
HERDR_APP_HOME="$PWD/.herdr-dev" ./scripts/check-mod.sh customer-agents
```

Finally, try the changed behavior in the window. For example, `cd` into another folder **in a disposable test shell** and check that its Workspace row updates. The dev home isolates app configuration, **not live terminals**. Close the dev window when finished; nothing needs to be uninstalled from native Herdr.
