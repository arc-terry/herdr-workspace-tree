# Spaces Tree Layout Rename Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rename the gallery and Herdr Settings layout from `customer` to `Spaces Tree` while keeping the package round trip safe.

**Architecture:** Herdr derives the Settings label from the layout JSON filename, so rename the source to `layouts/Spaces Tree.json`. The package manifest carries that path; make installer records tab-delimited so the uninstall validator and remover keep the full path intact.

**Tech Stack:** POSIX shell, Node.js test suite, JSON layout files, Markdown.

**Spec:** `docs/superpowers/specs/2026-12-02-spaces-tree-layout-rename-design.md`

## Global Constraints

- Gallery title is the first `RECIPE.md` heading: exactly `Spaces Tree`.
- Herdr layout ID is intentionally breaking: exactly `Spaces Tree`.
- Keep all `customer-*` mod IDs and installer/archive ownership names unchanged.
- No compatibility `customer` layout or migration is required.
- Package install/uninstall must safely preserve layout paths containing spaces.

## Review Focus

- A tab-delimited installer record whose layout path contains spaces must validate and uninstall cleanly; exercised by `tests/layout-package-test.sh`.
- Package-manifest tampering must still fail before any target mutation; existing negative test runs with the renamed path.
- An existing `layouts/customer.json` must not be overwritten or removed; intentional breaking rename is documented, not migrated.
- All instructions for choosing the layout must say `Spaces Tree`; checked by repository search in the final verification.
- The generated archive must contain only `layouts/Spaces Tree.json`, not the old layout file; exercised by the archive assertion.

---

### Task 1: Rename the layout and its package contract

**Files:**
- Rename: `layouts/customer.json` → `layouts/Spaces Tree.json`
- Modify: `RECIPE.md:1,22,39`
- Modify: `package/inventory.sh:5`
- Modify: `package/manifest.txt:1`
- Modify: `tests/layout-package-test.sh:70-110,130-145`

**Interfaces:**
- Produces: `layouts/Spaces Tree.json`, whose filename is the Herdr Settings layout name.
- Consumes: `layout_files()` emits the exact ordered package manifest.

- [ ] **Step 1: Change the package test expectations to `layouts/Spaces Tree.json`**

Update the archive and installed-file assertions while leaving the source layout file unchanged.

- [ ] **Step 2: Run the package test to verify it fails**

Run: `sh tests/layout-package-test.sh`

Expected: FAIL because the package has no `layouts/Spaces Tree.json` or its manifest is incomplete.

- [ ] **Step 3: Rename the layout source and update the recipe/package manifest contract**

Use `git mv` for the layout file; set the recipe heading to `# Spaces Tree` and replace its source/validation layout references. Make `layout_files()` and `manifest.txt` emit `layouts/Spaces Tree.json`.

- [ ] **Step 4: Run the package test to expose path-record handling**

Run: `sh tests/layout-package-test.sh`

Expected: FAIL during uninstall validation because the current space-delimited record splits `layouts/Spaces Tree.json`.

### Task 2: Preserve spaced paths in package ownership records

**Files:**
- Modify: `package/install.sh:68-73`
- Modify: `package/uninstall.sh:41-64`
- Test: `tests/layout-package-test.sh`

**Interfaces:**
- Consumes: one path per `manifest.txt` line, including `layouts/Spaces Tree.json`.
- Produces: `$RECORD/files` as `path<TAB>checksum<TAB>size` per line; uninstall accepts only that format and removes unchanged files by the full path.

- [ ] **Step 1: Write the failing record-format assertion**

In the package round-trip test, assert the install record contains exactly one tab-delimited `layouts/Spaces Tree.json` entry with numeric checksum and size fields.

- [ ] **Step 2: Run the package test to verify it fails**

Run: `sh tests/layout-package-test.sh`

Expected: FAIL because the installer writes a space-delimited record.

- [ ] **Step 3: Write and parse tab-delimited record lines**

Have `install.sh` write the three fields with `\t`. In `uninstall.sh`, use a literal tab as the `awk` field separator and shell `IFS`, validate three fields, compare the extracted path list with `layout_files`, and traverse/delete each full path without a word-splitting `for` loop.

- [ ] **Step 4: Run the package test to verify it passes**

Run: `sh tests/layout-package-test.sh`

Expected: PASS.

### Task 3: Update user-facing layout selection references

**Files:**
- Modify: `README.md:17`
- Modify: `DEVELOP.md:7,22,33`
- Modify: `NOTICE.md:3`
- Modify: `docs/layout-package.md:16,56`
- Modify: `docs/maintaining.md:3,17`
- Modify: `package/README.md:25,27`

**Interfaces:**
- Consumes: new layout filename/ID `Spaces Tree`.
- Produces: instructions that point to the renamed source file and Settings entry; technical `customer-*` mod IDs remain unchanged.

- [ ] **Step 1: Replace layout-file and Settings-selection references**

Change only uses of `customer` that identify the layout file or the selection name. Retain mod IDs, archive names, and installer record names.

- [ ] **Step 2: Run targeted reference checks**

Run: `git grep -n -E 'layouts/customer\.json|Layout → customer|"layout": "customer"|the `customer` layout'`

Expected: no matches.

- [ ] **Step 3: Run the complete regression suite**

Run: `for test in tests/*.sh; do sh "$test"; done && for test in tests/*.test.mjs; do node "$test"; done`

Expected: all tests pass.

- [ ] **Step 4: Commit**

```bash
git add layouts RECIPE.md package tests README.md DEVELOP.md NOTICE.md docs
git commit -m "rename layout to Spaces Tree"
```
