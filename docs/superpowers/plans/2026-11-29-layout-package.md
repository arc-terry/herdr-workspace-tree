# Customer Layout Package Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a portable local archive that safely installs and uninstalls the merged customer layout and its only customer-owned runtime mod.

**Architecture:** A POSIX shell build script stages exactly `layouts/customer.json` and `mods/customer-agents/` with self-contained installer scripts. The installer preflights every target collision and symlink before copying files and records checksums only for files it created; uninstall removes only byte-identical owned files and uses non-recursive directory removal.

**Tech Stack:** POSIX shell, `tar`, `cksum`, Node.js test runner, existing `herdr-app check` test stub.

**Spec:** `docs/layout-package.md`

## Global Constraints

- Build only on `feature/layout-package`; do not use child agents, merge, push, publish, or deploy.
- Never install in, write to, copy from, or test against the real Herdr app home.
- Default install target is `$HOME/.config/herdr-app`; `$HERDR_APP_HOME` explicitly overrides it.
- Package only `layouts/customer.json` and `mods/customer-agents/`; reference shipped mods without copying or editing them.
- Do not invoke `sync-dev.sh`, `herdr-app`, or any active-layout command as a production installer action.
- Refuse collisions and symlink traversal before any target write; uninstall never recursively deletes user data.
- Install/uninstall are user-invoked and never activate `customer`.

## Review Focus

- Existing `layouts/customer.json`, `mods/customer-agents`, or installer metadata must stop install before any target path changes.
- A symlink at app-home, `layouts`, or `mods` must stop install without following it outside the requested target.
- Edited installed files and user-added files must survive uninstall; only byte-identical package files may be removed.
- Existing files, bytes, and symbolic links outside owned package paths must compare exactly before versus after a round trip.
- App-generated layout state is deliberately neither packaged nor removed.

---

### Task 1: Package round-trip test

**Files:**
- Create: `tests/layout-package-test.sh`

**Interfaces:**
- Consumes: `scripts/package-layout.sh`, archive `dist/customer-layout.tar.gz`, package `install.sh` and `uninstall.sh`.
- Produces: disposable-home regression coverage for package build, install, `herdr-app check`, uninstall, collision, edit, extra-file, and symlink behavior.

- [ ] **Step 1: Write the failing test**

Create a shell test that creates a temporary fake `HOME` and `HERDR_APP_HOME`, seeds settings, ordinary layouts/assets, an unrelated mod, and an internal symlink; snapshots paths/bytes/link targets; builds and extracts the archive; installs it; asserts the archive contains only the customer layout and customer mod as runtime artifacts; runs a stubbed `herdr-app check` on the installed `customer-agents`; uninstalls; and compares the snapshot plus absence of `.herdr-customer-layout`.

Add isolated cases proving a pre-existing layout/mod collision leaves no partial install, an edited `main.js` survives uninstall, an extra mod file survives uninstall, and symlinked app-home/parent paths are rejected.

- [ ] **Step 2: Run test to verify it fails**

Run: `sh tests/layout-package-test.sh`

Expected: FAIL because `scripts/package-layout.sh` does not exist.

- [ ] **Step 3: Commit the failing test**

```bash
git add tests/layout-package-test.sh
git commit -m "test: cover customer layout package round trip"
```

### Task 2: Archive builder and safe installer

**Files:**
- Create: `scripts/package-layout.sh`
- Create: `package/install.sh`
- Create: `package/uninstall.sh`
- Create: `package/manifest.txt`
- Create: `package/README.md`

**Interfaces:**
- Consumes: current `layouts/customer.json`, `mods/customer-agents/main.js`, `mods/customer-agents/mod.json`.
- Produces: `dist/customer-layout.tar.gz`, whose root directory is `customer-layout/` and whose scripts accept `HERDR_APP_HOME`.

- [ ] **Step 1: Implement `scripts/package-layout.sh`**

Stage the listed customer-owned files and package support files under `customer-layout/`; reject source symlinks; produce a gzip tar archive without running Herdr or development synchronization.

- [ ] **Step 2: Implement `install.sh` and `uninstall.sh`**

Preflight all destination paths and symlink boundaries before writing. Install exact regular files and a record with `cksum` values. On uninstall, compare each owned file against its recorded checksum, remove only equal files, use `rmdir` only for directories, then remove normal metadata.

- [ ] **Step 3: Run the focused test to verify it passes**

Run: `sh tests/layout-package-test.sh`

Expected: PASS with all test cases using only temporary directories.

- [ ] **Step 4: Commit implementation**

```bash
git add scripts/package-layout.sh package tests/layout-package-test.sh
git commit -m "feat: package customer layout safely"
```

### Task 3: Document package use

**Files:**
- Create: `docs/layout-package.md`
- Modify: `README.md`

**Interfaces:**
- Consumes: archive command and install/uninstall contract from Task 2.
- Produces: cited design and exact ordinary/isolated-target commands.

- [ ] **Step 1: Add a README link to `docs/layout-package.md`**

Describe the local package as opt-in and state it does not activate the layout.

- [ ] **Step 2: Run documentation-command checks**

Run: `sh tests/layout-package-test.sh && grep -F 'docs/layout-package.md' README.md`

Expected: package test passes and README contains the documentation link.

- [ ] **Step 3: Commit documentation**

```bash
git add README.md docs/layout-package.md docs/superpowers/plans/2026-11-29-layout-package.md
git commit -m "docs: describe customer layout package"
```

### Task 4: Full verification

**Files:**
- Modify: none

- [ ] **Step 1: Run all baseline and package tests**

Run: `sh tests/scripts-test.sh && sh tests/custom-agents-test.sh && node tests/custom-tree.test.mjs && sh tests/layout-package-test.sh`

Expected: all four commands pass; tests use only temporary app homes.

- [ ] **Step 2: Verify archive contents and clean worktree**

Run: `tar -tzf dist/customer-layout.tar.gz && git status --short`

Expected: archive contains only the documented layout, customer mod, and package support files; no generated artifact is tracked.
