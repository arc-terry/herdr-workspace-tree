# Maintaining Customer Workspace

The repo root is the gallery entry; there is no separate export repo. Keep `Spaces Tree` and its four runtime mod IDs stable for existing installations. `package/inventory.sh` and `package/manifest.txt` must agree with the actual runtime dependencies. The installer is optional; the implementation lives in `layouts/` and `mods/`, not in `dist/`.

## Verify from a clean checkout

Use Herdr Desktop (`herdr-app` and `hc`), Node 24, Python 3 and the shell tools used by the scripts (`rsync`, `tar`, `cksum`). With these on PATH:

```sh
(
  set -e
  for test in tests/*.sh; do sh "$test"; done
  for test in tests/*.test.mjs; do node "$test"; done
)
```

The package test builds the archive, installs into a fresh temporary app home, runs Herdr’s mod checks, uninstalls, and compares original paths, contents and symlinks. For a live check, run `./scripts/dev.sh`, select `Spaces Tree`, and run `HERDR_APP_HOME="$PWD/.herdr-dev" herdr-app status` from another shell in the same checkout. Always set the app home explicitly, including for `scripts/check-mod.sh`: its `status` and `shot` commands inherit the caller’s environment. Use `sync-dev.sh` only in a disposable home; name collisions there can overwrite assets. Never operate an unrelated live terminal just because it appears in the dev window.

Mod checks may warn about a stranded timer; they don’t exercise every later UI interaction. Files can move but not resize on the tested Herdr host. The project uses the user’s theme; the sync script still supports a future `themes/` directory, but the package contains no themes.

## Before making this repo public

- Review the **full history that will be pushed**, author emails, old plans, screenshots and paths for disclosure. Consolidating docs in the current tree does not erase older commits. If customer approval does not cover history, do not push it.
- Confirm redistribution of the Herdr-derived files and license/notice coverage; see [NOTICE.md](../NOTICE.md). The owner must decide the terms for original contributions. Do not assume publishing source grants a blanket license.
- Keep `README.md`, `RECIPE.md`, and `preview.png` at the root with `layouts/` and `mods/`. The preview is a real Herdr frame with a disposable Atlas workspace, demo terminals, and no customer data. Use a separate test core **and** app home when recapturing it; do not use a screenshot of the user’s real window.
- After the owner approves publication, push the approved tree to a public GitHub repo with the topic **`herdr-layout`**. No archive upload is needed. See [Gallery → Share yours](https://herdr.dev/gallery/#share). No publish or deploy is part of the build.
