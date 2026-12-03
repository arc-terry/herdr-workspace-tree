# Safe Spaces Tree Layout ID Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make Spaces Tree switchable as `spaces-tree` while displaying `Spaces Tree` in Herdr Settings.

**Architecture:** The filename is the machine-facing layout ID and must contain no spaces. The layout root’s `title` field supplies the human-facing Settings label; package paths and tests use the filename while user documentation uses the title.

**Tech Stack:** JSON, POSIX shell, Markdown, Node.js tests.

**Spec:** `docs/superpowers/specs/2026-12-02-spaces-tree-layout-rename-design.md`

## Global Constraints

- Gallery title remains exactly `Spaces Tree`.
- Layout ID is exactly `spaces-tree`; Settings title is exactly `Spaces Tree`.
- Preserve `customer-*` mod IDs and legacy uninstall support.
- Install the corrected package into `~/.config/herdr-app` and switch the live app to `spaces-tree`.

## Review Focus

- `layout.switch --name spaces-tree` changes native app status to `spaces-tree`.
- The package archive contains `layouts/spaces-tree.json`, never the spaced filename.
- The packaged JSON root has `title: "Spaces Tree"`.
- Existing old and tab-delimited package records still uninstall; existing package test covers both.
- Every documented Settings selection uses `Spaces Tree`, but source paths and status IDs use `spaces-tree`.

---

### Task 1: Replace the invalid layout ID

**Files:**
- Rename: `layouts/Spaces Tree.json` → `layouts/spaces-tree.json`
- Modify: `package/inventory.sh`, `package/manifest.txt`, `tests/layout-package-test.sh`, `tests/custom-agents-test.sh`

- [ ] **Step 1: Write failing archive and JSON-title expectations**

Change the package test to expect `layouts/spaces-tree.json` and assert its parsed root `title` is `Spaces Tree`.

- [ ] **Step 2: Run `sh tests/layout-package-test.sh` and verify failure**

Expected: archive assertion fails because the source still has the spaced filename.

- [ ] **Step 3: Rename the layout and add its root `title` field**

Use `git mv`; update the package inventory and manifest to the safe filename.

- [ ] **Step 4: Run `sh tests/layout-package-test.sh` and verify pass**

### Task 2: Update references and install the correction

**Files:**
- Modify: `DEVELOP.md`, `NOTICE.md`, `RECIPE.md`, `docs/layout-package.md`, `package/README.md`, `tests/custom-agents-test.sh`

- [ ] **Step 1: Change source paths and status IDs to `spaces-tree`; retain the displayed title `Spaces Tree`**
- [ ] **Step 2: Run `sh tests/custom-agents-test.sh` and the full suite**
- [ ] **Step 3: Build, safely replace the native package, and run `herdr-app do layout.switch --name spaces-tree`**
- [ ] **Step 4: Verify `herdr-app status` reports `"layout": "spaces-tree"` and commit**

```bash
git add layouts package tests README.md DEVELOP.md NOTICE.md RECIPE.md docs
git commit -m "use a safe Spaces Tree layout ID"
```
