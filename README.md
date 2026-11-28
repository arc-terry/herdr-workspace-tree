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

## Sync and validate

Start the isolated app with `./scripts/dev.sh`, then use another terminal:

```sh
./scripts/sync-dev.sh
./scripts/check-mod.sh customer-sidebar
```

`check-mod.sh` syncs the source, runs `herdr-app check`, requests `herdr-app status`, and writes a screenshot to `.artifacts/customer-sidebar.png`. It requires the isolated app to be running because `status` and `shot` connect to its app-home socket.

Run the shell contract test with:

```sh
sh tests/scripts-test.sh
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
