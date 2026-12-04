# Release Readiness Versioning Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Document a lightweight source-tag release policy and remove current-tree machine-specific assessment paths without changing runtime behavior.

**Architecture:** Keep release policy beside the existing maintainer verification and gallery guidance in `docs/maintaining.md`; tags remain the release source of truth, with no version file or automation. Generalize only the checked-in absolute paths in the implementation assessment, retaining its factual host observation as a non-release-development note.

**Tech Stack:** Markdown, POSIX shell, existing Herdr/Node test suite.

**Spec:** Parent implementation handoff in this conversation (no repository spec file).

## Global Constraints

- Use annotated `vMAJOR.MINOR.PATCH` tags but do not create a tag, GitHub release, or automation.
- State `v0.1.0` as the first public boundary only after the release gate passes.
- Document pre-1.0 patch/minor rules and normal SemVer from `v1.0.0`.
- Record exact tested Herdr host information in release notes without claiming an untested range.
- Do not choose a license, assume owner approval for disclosure, rewrite history, touch a native Herdr home, or capture live user terminals.
- Refresh `preview.png` only if a separate disposable Herdr core and app home can be established; otherwise leave it unchanged and report the limitation.

## Review Focus

- A reader must not mistake `NOTICE.md`'s upstream-license version or the assessment's development observation for a release compatibility promise.
- A release must be reproducible from its annotated source tag without versioning the ignored local archive.
- Breaking installation identifiers, payload paths, or preservation behavior must be visible in the version rule.
- The current tree must not retain developer-specific absolute macOS home paths; history remains an owner decision.
- Preview recapture must not touch the user's core/app home or include a live terminal.

---

### Task 1: Document release policy and sanitize current assessment paths

**Files:**
- Modify: `docs/maintaining.md`
- Modify: `docs/spaces-forest-sidebar-assessment.md: Discovery`
- Test: no new automated test; these are Markdown-only changes with no runtime behavior.

**Interfaces:**
- Consumes: the existing maintainer test/gallery guidance and `Spaces Tree`/`customer-*` installation contract.
- Produces: a release checklist and release-note template that maintainers can follow before creating `v0.1.0`.

- [ ] **Step 1: Add a `Versioning and releases` section to `docs/maintaining.md`**

Document annotated `vMAJOR.MINOR.PATCH` source tags, `v0.1.0` as the first public release after the gate, pre-1.0 PATCH/MINOR behavior, post-1.0 SemVer behavior, and the contract changes treated as breaking.

- [ ] **Step 2: Add the release gate and compact release-note template**

Require the documented automated suite, disposable-home package/install/check/uninstall verification, live smoke testing, a clean reviewed commit, and exact `herdr-app`/`hc` versions plus OS/architecture/date in the release note. State that a tested version is not an implied range or minimum.

- [ ] **Step 3: Replace absolute developer paths in the assessment**

Describe the native reference generically and label its `herdr-app 0.1.20`/`hc 0.1.23` values as a development observation, not release compatibility evidence.

- [ ] **Step 4: Inspect the diff for policy accuracy and remaining absolute developer paths**

Run:

```sh
git diff --check
python3 - <<'PY'
from pathlib import Path

needle = "/" + "Users/"
assert not any(needle in path.read_text() for path in Path("docs").rglob("*.md"))
PY
```

Expected: no whitespace errors and no current documentation path match.

- [ ] **Step 5: Commit**

```bash
git add docs/maintaining.md docs/spaces-forest-sidebar-assessment.md docs/superpowers/plans/2026-12-05-release-readiness-versioning.md
git commit -m "docs: add release readiness policy"
```

### Task 2: Verify release readiness in isolation

**Files:**
- Verify only: existing `tests/*.sh`, `tests/*.test.mjs`, `scripts/sync-dev.sh`, `scripts/check-mod.sh`
- Optional refresh: `preview.png` only after verified separate disposable Herdr core and app home.

**Interfaces:**
- Consumes: the release gate added in Task 1 and existing isolated-app-home scripts.
- Produces: exact automated-test and disposable-home smoke evidence, or a documented preview/core-isolation limitation.

- [ ] **Step 1: Run the full documented automated suite from the feature worktree**

Run:

```bash
(
  set -e
  for test in tests/*.sh; do sh "$test"; done
  for test in tests/*.test.mjs; do node "$test"; done
)
```

Expected: every test reports PASS; the ignored archive is generated only inside the feature worktree.

- [ ] **Step 2: Run a disposable-app-home smoke check without launching or operating a user terminal**

Use a fresh `mktemp -d` path as `HERDR_APP_HOME`; sync the worktree, run `herdr-app check` on every customer mod, and query status only if a separately launched disposable-core Herdr instance exists. Record the exact host versions and whether a live window was safely available.

- [ ] **Step 3: Determine whether preview recapture can use a separate disposable Herdr core and app home**

Inspect supported host controls before launching anything. If a separate core cannot be positively configured, do not recapture `preview.png`; record that no safe preview refresh was feasible.

- [ ] **Step 4: Commit verification-only generated-file cleanup if needed**

Do not commit ignored `dist/`, `.artifacts/`, `.herdr-dev/`, or temporary files. No code commit is needed unless a safe preview replacement was actually made.
