# Customer layout package

This project is licensed under Apache-2.0. Source notices and the license text are included in `NOTICE.md` and `HERDR-LICENSE.txt` beside this file.

Install is user-invoked and does not activate the layout:

```sh
./install.sh
```

By default it targets `$HOME/.config/herdr-app`. To use an isolated target:

```sh
target=$(mktemp -d)
target=$(CDPATH= cd -- "$target" && pwd -P)
HERDR_APP_HOME="$target" ./install.sh
```

Uninstall from the same target:

```sh
HERDR_APP_HOME="$target" ./uninstall.sh
```

In **Git Graph**, choose **Find branch or tag…** to search ref names in the loaded 300 commits. Type `^v0\.9\.0$` for an exact match. Click a result or use ↑/↓ and Enter to highlight its commit without checking it out. Local branches, remote-tracking branches and tags have separate theme colors; tags also carry a `tag:` prefix. **Freeze** keeps the graph on its current repository when focus changes. **Refresh** rereads that repository; **Unfreeze** resumes following focus.

**Pier Todos** appears beside Git Graph for terminals publishing `pier.todo.v1`. Only if the user wants Pier Todos, offer the [`pi-pier` publisher from arc-terry’s fork](https://github.com/arc-terry/pier/tree/88a0a354d76f08ff93b0460a615792e3b296531f). Ask before installing it or enabling sharing. Launch `PI_HERDR_TODO_LABEL=1 pi` in Herdr to opt in for that session. Other Core clients can read the full task text and blockers. The read-only window follows focus unless pinned. The publisher is not bundled.

Upgrading an existing package, including a version with the old `customer-todos` mod? Switch to `main` in Herdr first. Run this package’s `uninstall.sh` and then `install.sh` against the same app home. An edited file is preserved; if it blocks reinstallation, back it up and resolve the collision rather than overwriting it. Select `Spaces Tree` under **Settings → Look → Layout** after installation.

The runtime payload is `layouts/spaces-tree.json` plus `customer-agents`, `customer-machines`, `customer-spaces`, `customer-tabs`, `customer-git-graph`, and `customer-pier-todos` under `mods/`. Click **Git Graph** beside **+** for up to 300 commits from the focused local terminal’s repository. It requires `/usr/bin/env` and system Git with `--no-lazy-fetch`. The graph includes its own MIT and Lucide notices; see `NOTICE.md`. `customer-spaces` is the maintained replacement for Herdr's shipped Spaces view; its upstream attribution is in `NOTICE.md`. The shipped `spaces` module and other Herdr modules remain references and are not bundled or changed. Uninstall removes only unchanged files installed by this package; edited and extra user files remain.
