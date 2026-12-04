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

## Versioning and releases

Use annotated source tags in the form `vMAJOR.MINOR.PATCH`. The tag is the release provenance; do not add a version file or version the ignored local `dist/` archive. After the release gate below passes, the first public release is `v0.1.0`.

Before `v1.0.0`, use PATCH for backward-compatible fixes or documentation changes that preserve the documented contract, and MINOR for features or any break. From `v1.0.0`, use SemVer: MAJOR for breaking changes, MINOR for backward-compatible features, and PATCH for backward-compatible fixes. A break includes changing or removing the `spaces-tree` layout ID, a `customer-*` mod ID, a packaged path, installer/uninstaller collision or preservation behavior, a required Herdr host capability, or a documented interaction.

Tag only a clean, reviewed release commit after:

1. the full automated suite above;
2. a disposable-home package build, install, all four `herdr-app check` calls, and uninstall/preservation check;
3. a live smoke test in a disposable Herdr environment covering layout selection, Spaces/Forest navigation and folds, Files opening once/moving/closing, and Changes docking; and
4. a release-note record of the exact `herdr-app --version`, `hc --version` when used, OS/architecture, and test date.

A tested host version is a known-good observation, not an implied supported range or minimum. State a minimum only after testing that minimum. Keep release notes concise:

```md
## v0.1.0 — initial public Spaces Tree layout

- Adds the Spaces + Forest layout, floating Files, and safe local install/uninstall.
- Tested with: Herdr Desktop <exact `herdr-app --version`>; hc <exact version if used>; <OS/architecture>; <date>.
- Validation: full suite; disposable-home package/install/check/uninstall; live smoke test.
- Upgrade: select another layout, uninstall any prior package, then install. Edited files are preserved and can require manual collision resolution.
```

## Before making this repo public

- Review the **full history that will be pushed**, author emails, old plans, screenshots and paths for disclosure. Consolidating docs in the current tree does not erase older commits. If customer approval does not cover history, do not push it.
- Confirm redistribution of the Herdr-derived files and license/notice coverage; see [NOTICE.md](../NOTICE.md). The owner must decide the terms for original contributions. Do not assume publishing source grants a blanket license.
- Keep `README.md`, `RECIPE.md`, and `preview.png` at the root with `layouts/` and `mods/`. The preview is a real Herdr frame with a disposable Atlas workspace, demo terminals, and no customer data. Use a separate test core **and** app home when recapturing it; do not use a screenshot of the user’s real window.
- After the owner approves publication, push the approved tree to a public GitHub repo with the topic **`herdr-layout`**. No archive upload is needed. See [Gallery → Share yours](https://herdr.dev/gallery/#share). No publish or deploy is part of the build.
