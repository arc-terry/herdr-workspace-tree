# Customer layout package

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

The package includes only `layouts/customer.json` and `mods/customer-agents/`. Herdr-shipped mods remain references and are not bundled or changed. Uninstall removes only unchanged files installed by this package; edited and extra user files remain.
