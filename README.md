# Herdr Customer Flavor

Customer-owned Herdr mods, layouts, and themes live here. The scripts use a disposable, project-local app home by default, so they do not modify `~/.config/herdr-app`.

## Develop

```sh
./scripts/dev.sh
```

This syncs customer artifacts to `.herdr-dev/` without deleting Herdr’s own default mods or layouts, then starts Herdr with `HERDR_APP_HOME=.herdr-dev`.

Use another isolated home when needed:

```sh
HERDR_APP_HOME=/tmp/herdr-customer ./scripts/dev.sh
```

## Customer layout

In the running development window, select the `customer` layout. Its single **Workspace** panel shows **space → tab → terminal**. Click a space or tab name to switch to it; click its chevron to fold without switching. Shells are siblings of parent agents, child agents nest under their parent, and expanded rows show the current folder name when Herdr reports it, alongside full terminal addresses, including remote machine prefixes. Use **+ New space** to create a space even when the tree is empty. The top-bar **Files** button opens one movable, nonmodal window over the layout; drag its title bar and use **×** to close it. It follows the focused terminal's folder without resizing or switching that terminal. **Changes** remains docked. Sort, Priority, Grouped by space, reordering, and machine-management controls are intentionally omitted.

## Package the customer layout

Build an opt-in local archive with `./scripts/package-layout.sh`. It never activates the layout; installation and isolated-target uninstall commands are in [the package guide](docs/layout-package.md).

## Sync and validate

Start the isolated app with `./scripts/dev.sh`, then use another terminal:

```sh
./scripts/sync-dev.sh
HERDR_APP_HOME="$PWD/.herdr-dev" ./scripts/check-mod.sh customer-agents
```

`check-mod.sh` syncs the source, runs `herdr-app check`, requests `herdr-app status`, and writes a screenshot to `.artifacts/customer-agents.png`. It requires the isolated app to be running because `status` and `shot` connect to its app-home socket.

Run the tests (the render test uses Node.js 24):

```sh
sh tests/scripts-test.sh
sh tests/custom-agents-test.sh
node tests/custom-tree.test.mjs
node tests/customer-tabs.test.mjs
node tests/customer-files-window.test.mjs
```

## Writing a module

Create `mods/<name>/mod.json` and `main.js`. Do not edit shipped Herdr mods or generated declarations. `herdr-app check` runs `init()` for real, so guard side effects:

```js
import { checking } from "herdr";

init(_props, cx) {
  if (checking()) return;
  // timers, exec(), writes, and other live-only work
}
```
