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

Upgrading from the older agents-only or five-mod package? Switch to `main` in Herdr first. Run this package’s `uninstall.sh` and then `install.sh` against the same app home. An edited file is preserved; if it blocks reinstallation, back it up and resolve the collision rather than overwriting it. Select `Spaces Tree` under **Settings → Look → Layout** after installation.

The runtime payload is `layouts/spaces-tree.json` plus `customer-agents`, `customer-machines`, `customer-spaces`, `customer-tabs`, `customer-files-window`, and `customer-files` under `mods/`. `customer-spaces` is the maintained replacement for Herdr's shipped Spaces view; its upstream attribution is in `NOTICE.md`. The shipped `spaces` module and other Herdr modules remain references and are not bundled or changed. Uninstall removes only unchanged files installed by this package; edited and extra user files remain.
