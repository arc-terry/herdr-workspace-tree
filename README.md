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

In the running development window, select the `customer` layout. In its **Agents** panel, choose **Sort agents → Custom** to see **space → tab → terminal**. Shells are siblings of parent agents; child agents nest under their parent. Fold a space, tab, or parent agent to hide its contents. Expanded rows show terminal addresses, including the machine prefix for remote terminals. Priority and Grouped by space remain available.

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
