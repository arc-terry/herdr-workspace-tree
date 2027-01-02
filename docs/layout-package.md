# Customer layout package

## Intent

Create a portable local distribution of the `spaces-tree` layout. It must install only the customer-owned layout and runtime mods, leave Herdr's shipped mods as references, and never select a layout or edit ordinary user settings.

## Sources

- [Herdr desktop Layouts](https://herdr.dev/layouts), consulted 2026-11-29: a layout is a whole window; the share shape is `layouts/<name>.json` with needed `mods/`.
- Herdr desktop `AGENTS.md`, **Layouts** and **Layouts and mods other people made** (read-only, consulted 2026-11-29): shipped layouts and mods are read-only; add a layout alongside existing layouts; copy only the layout and required mod folders; do not overwrite; validate mods with `herdr-app check`.

## Design

`./scripts/package-layout.sh` creates `dist/customer-layout.tar.gz`. The archive contains:

- `layouts/spaces-tree.json`
- `mods/customer-agents/`, `mods/customer-machines/`, `mods/customer-spaces/`, `mods/customer-tabs/`, `mods/customer-git-graph/`, `mods/customer-pier-todos/` (`main.js` and `mod.json` for each, plus `lanes.js`, `graph.svg`, `LICENSE` and `LICENSE-lucide.txt` for the graph)
- `install.sh`, `uninstall.sh`, `inventory.sh`, `manifest.txt`, and `README.md`
- `LICENSE`, `NOTICE.md` and `HERDR-LICENSE.txt` (distribution documentation, not installed into the app home)

The layout packages `customer-spaces`, the maintained replacement adapted from Herdr's shipped `spaces` mod; `NOTICE.md` and `HERDR-LICENSE.txt` preserve its required attribution and license terms. The host's shipped `spaces`, `workspace-chrome`, `pane`, and `workspace-status` modules, and shipped icon assets, remain references and are not copied, edited, or bundled. No settings, active-layout state, layout click state, or app-generated state is packaged.

`install.sh` targets `$HERDR_APP_HOME` when set, otherwise `$HOME/.config/herdr-app`. It refuses an existing package installation, any destination collision, a symlinked target or parent, unsafe archive layout, or invalid package content before it creates directories or writes files. A successful install writes an owned checksum record under `.herdr-customer-layout/` in the selected app home.

`uninstall.sh` uses that record and removes only installed files whose bytes still match the recorded checksums. It removes directories only with `rmdir`; edited files, added files, unrelated mods, links, layouts, settings, and all app-owned state remain. The normal uninstall removes the owned record too. If a record or installed file was manually altered, it remains rather than risking user data; the command reports that state.

## Usage

Build locally:

```sh
./scripts/package-layout.sh
```

Unpack and install into the ordinary app home (user-invoked; does not activate the layout):

```sh
tar -xzf dist/customer-layout.tar.gz
./customer-layout/install.sh
```

Use an explicit isolated target instead (the physical path avoids symlinked system temp aliases):

```sh
target=$(mktemp -d)
target=$(CDPATH= cd -- "$target" && pwd -P)
HERDR_APP_HOME="$target" ./customer-layout/install.sh
```

Uninstall from the same target:

```sh
HERDR_APP_HOME="$target" ./customer-layout/uninstall.sh
```

For an upgrade from the five-mod Git Graph package, the six-mod Files package or earlier five-mod or agents-only packages, first select `main`, run the newly extracted `uninstall.sh` against the old install, then run `install.sh` against the same home. Resolve any preserved-file collisions manually. After installation, choose `Spaces Tree` in **Settings → Look → Layout** (not Theme). The package intentionally does not run `herdr-app`, `layout.switch`, or `sync-dev.sh`.

## Validation scope and limit

Package round-trip tests use disposable temporary directories with fake `HOME` and `HERDR_APP_HOME`. They seed ordinary assets, settings, an unrelated mod, and links; install from the built archive; run `herdr-app check` against all six installed customer mods; then uninstall and compare the original tree's paths, bytes, and links. They also prove the native `spaces` mod is absent, old five- and six-mod records uninstall safely, and edited Git Graph and retired Files sources survive the upgrade; collision refusal, edited-file preservation, extra-file preservation, and symlink refusal remain covered.

Herdr can generate `layouts/.state/`, `view.json`, `shared.json`, `data/`, `installed.json`, `window.json`, and `windows.json` after a user selects or runs a layout. `herdr-app check` also generates `gpui-kit.d.ts` and `jsconfig.json` in a checked mod folder. The package neither installs nor removes those files, so app-generated state is outside this package's ownership and uninstall scope.
