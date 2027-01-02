# Maintaining Customer Workspace

The repo root is the gallery entry; there is no separate export repo. Keep `Spaces Tree` and its six runtime mod IDs stable for existing installations. `package/inventory.sh` and `package/manifest.txt` must agree with the actual runtime dependencies. The installer is optional; the implementation lives in `layouts/` and `mods/`, not in `dist/`.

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

Mod checks may warn about a stranded timer; they don’t exercise every later UI interaction. Git Graph needs `/usr/bin/env` and system Git with `--no-lazy-fetch`. Test only against synthetic repositories. The project uses the user’s theme; the sync script still supports a future `themes/` directory, but the package contains no themes.

### Disposable live release check

For a live smoke test or preview capture, isolate both Herdr Core and the app home. Herdr Core’s test guidance requires a separate `HC_SESSION` and scratch XDG paths. Use a short `/tmp` root and a short unique session name because Unix socket paths are limited; run every `hc` and `herdr-app` command below in this same shell:

```sh
root=$(mktemp -d /tmp/herdr-release.XXXXXX)
export HOME="$root/home"
export XDG_CONFIG_HOME="$root/xdg"
export XDG_RUNTIME_DIR="$root/run"
export HC_SESSION="r$$"
export HERDR_APP_HOME="$root/app"
mkdir -p "$HOME" "$XDG_CONFIG_HOME" "$XDG_RUNTIME_DIR"

hc server status --json # starts or reaches only this scoped core
# Start the disposable app, select Spaces Tree, and run the live smoke test.
# Before removing $root, stop only this scoped core in this same shell:
hc server stop
rm -rf "$root"
```

Use only synthetic files and terminals in this environment. Confirm its terminal list before creating demo data; never point this procedure at a user core, native app home, or real terminal. A first-run welcome frame may need manual dismissal in the disposable window; never use display automation or capture that frame as the gallery preview. Do not use pointer/key automation on a user display.

## Versioning and releases

Use annotated source tags in the form `vMAJOR.MINOR.PATCH`. The tag is the release provenance; do not add a version file or version the ignored local `dist/` archive. After the release gate below passes, the first public release is `v0.1.0`.

Before `v1.0.0`, use PATCH for backward-compatible fixes or documentation changes that preserve the documented contract, and MINOR for features or any break. From `v1.0.0`, use SemVer: MAJOR for breaking changes, MINOR for backward-compatible features, and PATCH for backward-compatible fixes. A break includes changing or removing the `spaces-tree` layout ID, a `customer-*` mod ID, a packaged path, installer/uninstaller collision or preservation behavior, a required Herdr host capability, or a documented interaction.

Tag only a clean, reviewed release commit after:

1. the full automated suite above;
2. a disposable-home package build, install, all six `herdr-app check` calls, and uninstall/preservation check;
3. a live smoke test in a disposable Herdr environment covering layout selection, Spaces/Forest navigation and folds, Git Graph toggling and moving without resizing terminals, a ref search that jumps to a synthetic tagged commit without changing HEAD, and Pier Todos following focus, pinning and clearing with synthetic `pier.todo.v1` labels; and
4. a release-note record of the exact `herdr-app --version`, `hc --version` when used, OS/architecture, and test date.

A tested host version is a known-good observation, not an implied supported range or minimum. State a minimum only after testing that minimum. Keep release notes concise:

```md
## v0.1.0 — initial public Spaces Tree layout

- Adds the Spaces + Forest layout, floating Git Graph, and safe local install/uninstall.
- Tested with: Herdr Desktop <exact `herdr-app --version`>; hc <exact version if used>; <OS/architecture>; <date>.
- Validation: full suite; disposable-home package/install/check/uninstall; live smoke test.
- Upgrade: select another layout, uninstall any prior package, then install. Edited files are preserved and can require manual collision resolution.
```

## Before making this repo public

- Review the **full history that will be pushed**, author emails, old plans, screenshots and paths for disclosure. Consolidating docs in the current tree does not erase older commits. If customer approval does not cover history, do not push it.
- Confirm redistribution of the Herdr-derived files and license/notice coverage; see [NOTICE.md](../NOTICE.md). Original contributions are licensed under [Apache-2.0](../LICENSE).
- Keep `README.md`, `RECIPE.md`, and `preview.png` at the root with `layouts/` and `mods/`. The preview is a real Herdr frame with a disposable Atlas workspace, demo terminals, and no customer data. Use a separate test core **and** app home when recapturing it; do not use a screenshot of the user’s real window.
- After the owner approves publication, push the approved tree to a public GitHub repo with the topic **`herdr-layout`**. No archive upload is needed. See [Gallery → Share yours](https://herdr.dev/gallery/#share). No publish or deploy is part of the build.

### Owner decisions before publication

- [x] Owner approved the existing public history and notices, including disclosure.
- [x] Owner confirmed redistribution of Herdr-derived material and authority to license original contributions under Apache-2.0.
- [ ] Approve the release-note compatibility wording and the exact tested-host record; do not turn a tested version into an unsupported version range.
- [ ] Approve creating the annotated tag, any GitHub release, and publication only after the release gate passes.
