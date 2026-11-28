# Herdr Customer Flavor Bootstrap Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create a version-controlled customer-flavor workspace that develops and validates Herdr mods in an isolated app home.

**Architecture:** Keep customer artifacts in `mods/`, `layouts/`, and `themes/`. POSIX shell scripts copy those artifacts to `.herdr-dev/` (or `HERDR_APP_HOME`) and invoke the installed Herdr CLI; no JavaScript build tooling or dependencies are added.

**Tech Stack:** Git, POSIX shell, rsync, installed `herdr-app` CLI.

**Spec:** `docs/superpowers/specs/2026-11-28-customer-flavor-design.md`

## Global Constraints

- Do not modify `~/.config/herdr-app` during development.
- Do not edit generated Herdr declarations or shipped mods.
- `herdr-app check` is required after every mod change.
- Future mod `init()` side effects must be guarded with `checking()`.
- Use no package manager, build system, or UI-test framework.

## Review Focus

- `HERDR_APP_HOME` must override the project-local `.herdr-dev/` default; test this with a temporary home.
- Sync must delete stale customer artifacts from the development home; test a stale file is absent after sync.
- A module name containing a path separator must be rejected before constructing its target path; test `../outside` fails.
- A missing module manifest must fail before invoking `herdr-app check`; test the fake CLI receives no call.
- A successful validation must invoke `check`, `status`, and `shot` against the isolated home; test the fake CLI call log.

---

## File Structure

```text
herdr-app-customer/
├── .gitignore                         # excludes runtime output
├── README.md                          # setup and daily workflow
├── mods/.gitkeep                      # customer-owned mod root
├── layouts/.gitkeep                   # customer-owned layout root
├── themes/.gitkeep                    # customer-owned theme root
├── scripts/
│   ├── sync-dev.sh                    # source artifacts -> isolated app home
│   ├── dev.sh                         # sync then launch isolated Herdr
│   └── check-mod.sh                   # sync and validate one module
└── tests/
    ├── scripts-test.sh                # CLI-contract regression tests
    └── fixtures/customer-test-mod/mod.json
```

### Task 1: Create the Repository Skeleton and Isolated-Home Scripts

**Files:**
- Create: `.gitignore`
- Create: `README.md`
- Create: `mods/.gitkeep`
- Create: `layouts/.gitkeep`
- Create: `themes/.gitkeep`
- Create: `scripts/sync-dev.sh`
- Create: `scripts/dev.sh`
- Create: `scripts/check-mod.sh`

**Interfaces:**
- Consumes: environment variable `HERDR_APP_HOME`; when absent, scripts use `<repo>/.herdr-dev`.
- Produces: `scripts/sync-dev.sh`, `scripts/dev.sh`, and `scripts/check-mod.sh <module-name>` executable entry points.
- `sync-dev.sh` copies and deletes stale content for `mods/`, `layouts/`, and `themes/`.
- `dev.sh` syncs then execs `herdr-app` with the selected app home.
- `check-mod.sh` accepts exactly one simple directory name, verifies `mods/<name>/mod.json`, syncs, then calls `herdr-app check <home>/mods/<name>`, `herdr-app status`, and `herdr-app shot <repo>/.artifacts/<name>.png`.

- [ ] **Step 1: Initialize Git and write the failing script-contract test in `tests/scripts-test.sh`**

Create a temporary `HERDR_APP_HOME` and fake `herdr-app` executable that records its argument list. Assert the five Review Focus behaviors, including stale-file deletion and the exact successful command sequence.

- [ ] **Step 2: Run the script-contract test to verify it fails**

Run: `sh tests/scripts-test.sh`

Expected: FAIL because the scripts do not exist.

- [ ] **Step 3: Add the minimal project roots, ignore rules, and executable scripts**

Use POSIX shell. `.gitignore` must ignore `.herdr-dev/` and `.artifacts/`. `sync-dev.sh` uses `rsync -a --delete` for each artifact directory. `check-mod.sh` accepts only a nonempty basename without `/`, rejects invalid names and missing manifests on stderr with nonzero exit, and creates `.artifacts/` before `shot`.

- [ ] **Step 4: Write `README.md` with the bootstrap and daily commands**

Document `./scripts/dev.sh`, `./scripts/sync-dev.sh`, and `./scripts/check-mod.sh <name>`; explain that `.herdr-dev/` is disposable and `HERDR_APP_HOME` overrides it. Include the required `checking()` guard for future mod side effects.

- [ ] **Step 5: Run the script-contract test to verify it passes**

Run: `sh tests/scripts-test.sh`

Expected: PASS with all assertions satisfied and no files written below `~/.config/herdr-app`.

- [ ] **Step 6: Commit the bootstrap**

```bash
git add .gitignore README.md mods layouts themes scripts tests docs/superpowers
git commit -m "feat: bootstrap customer Herdr flavor workspace"
```

### Task 2: Verify the Real Herdr Integration

**Files:**
- Modify: `README.md` only if the installed CLI behavior differs from the documented commands.

**Interfaces:**
- Consumes: Task 1 scripts and an installed `herdr-app` binary.
- Produces: evidence that the isolated home can start and a selected customer mod passes Herdr validation.

- [ ] **Step 1: Create a throwaway minimal customer mod in the ignored development home or a temporary source module**

Use a `mod.json` with `"place": "none"` and a `main.js` that default-exports a minimal `View`. Do not add it to the customer product unless a customer feature is requested.

- [ ] **Step 2: Run the selected-mod validation against the isolated home**

Run: `HERDR_APP_HOME="$PWD/.herdr-dev" ./scripts/check-mod.sh customer-test-mod`

Expected: `check passed` and `status` has no mod-load error.

- [ ] **Step 3: Launch the isolated app and inspect one screenshot**

Run: `HERDR_APP_HOME="$PWD/.herdr-dev" ./scripts/dev.sh` and, in another terminal, `HERDR_APP_HOME="$PWD/.herdr-dev" herdr-app shot /tmp/herdr-app-customer.png`.

Expected: the screenshot comes from the isolated instance; inspect it before recording success.

- [ ] **Step 4: Commit any documentation correction**

```bash
git add README.md
git commit -m "docs: verify customer flavor workflow"
```

## Self-Review

- **Spec coverage:** Task 1 provides source-controlled artifact roots, isolation, sync, validation, runtime inspection, screenshots, and documentation. Task 2 verifies the installed CLI behavior in a real isolated home.
- **Step scan:** Each script behavior is named at its public boundary; implementation details are limited to required CLI calls and validation rules.
- **Type consistency:** The same artifact roots, app-home environment variable, and `check-mod.sh <module-name>` interface are used throughout.
- **Review Focus:** All five listed risks are covered by the Task 1 shell contract test.
- **Proportion:** Two tasks cover scaffold/contract and real integration; no customer UI is invented.
