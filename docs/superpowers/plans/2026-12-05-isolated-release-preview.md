# Isolated Release Preview Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Complete a safely isolated Herdr live smoke test and synthetic preview refresh, and document the remaining owner decisions before publishing `v0.1.0`.

**Architecture:** Use Herdr Core’s documented test isolation: a short unique `HC_SESSION` with scratch XDG paths and a disposable `HOME`; use `HERDR_APP_HOME` for a separate app home. Create only synthetic demo files and terminals in those paths, stop only that scoped core, and keep the owner approval decisions explicit in the maintainer guide.

**Tech Stack:** Markdown, Herdr Desktop CLI, herdr-core (`hc`), POSIX shell, existing test suite.

**Spec:** Parent implementation handoff in this conversation (no repository spec file).

## Global Constraints

- Do not touch the user’s native Herdr app home, live core, or terminals.
- Use a short `/tmp` root and short `HC_SESSION` because Unix socket paths are limited.
- Use synthetic demo content only; never capture a live user terminal.
- Do not create tags/releases, push, merge, rewrite history, choose a license, or assume owner approval for disclosure.
- Do not add a version file or release automation.

## Review Focus

- Every `hc` and `herdr-app` process must receive the same disposable core/app environment.
- The preview must contain only synthetic content and no personal filesystem path or user terminal.
- Core cleanup must target the disposable session only.
- Documentation must make the licensing, history/disclosure, and publication approvals owner decisions rather than claims.
- Interactive smoke must prove the documented layout behavior that automated mod checks cannot.

---

### Task 1: Document isolated live validation and owner decisions

**Files:**
- Modify: `docs/maintaining.md`
- Create: `docs/superpowers/plans/2026-12-05-isolated-release-preview.md`
- Test: no new automated test; this is Markdown-only documentation.

**Interfaces:**
- Consumes: the existing release gate and Herdr Core’s documented `HC_SESSION`/scratch-XDG test isolation.
- Produces: an explicit safe live-validation recipe and owner-decision checklist.

- [ ] **Step 1: Add a disposable core-and-app-home validation recipe**

Document short `/tmp` paths, a unique short `HC_SESSION`, scratch XDG paths, temporary `HOME`, explicit `HERDR_APP_HOME`, and the rule that every `hc`/`herdr-app` command shares that environment.

- [ ] **Step 2: Add a clear owner-decision checklist**

Require the owner to decide original-contribution licensing/redistribution terms, approve public-history and screenshot/customer-wording disclosure, and authorize tagging/release/publication only after the release gate.

- [ ] **Step 3: Check Markdown paths and policy wording**

Run: `git diff --check` and inspect the documentation diff.

Expected: no whitespace errors; no owner decision is presented as already approved.

- [ ] **Step 4: Commit documentation**

```bash
git add docs/maintaining.md docs/superpowers/plans/2026-12-05-isolated-release-preview.md
git commit -m "docs: describe isolated release validation"
```

### Task 2: Capture the synthetic isolated preview and validate it

**Files:**
- Modify: `preview.png`
- Verify only: existing `tests/*.sh`, `tests/*.test.mjs`, Herdr live status and shot commands.

**Interfaces:**
- Consumes: the documented disposable environment from Task 1.
- Produces: a current screenshot of `Spaces Tree` with only synthetic data, plus exact live-smoke evidence.

- [ ] **Step 1: Start a disposable scoped core and app**

Use one shell environment with a short temporary root, `HOME`, `XDG_CONFIG_HOME`, `XDG_RUNTIME_DIR`, a short unique `HC_SESSION`, and `HERDR_APP_HOME`; verify its terminal list is empty before creating synthetic demo data.

- [ ] **Step 2: Create synthetic demo workspace and exercise the live layout**

Launch only synthetic terminals through the disposable app, select `Spaces Tree`, and verify status has no errors. Exercise native Spaces selection, Forest path/fold navigation, Files opening once/moving/closing, and Changes docking without automating pointer input on a real user display.

- [ ] **Step 3: Capture and inspect `preview.png`**

Use the scoped app’s `shot` command, replace `preview.png` only after confirming the capture is synthetic and has no personal path or live terminal information.

- [ ] **Step 4: Run the full automated suite and commit**

Run the documented shell and Node suite, then commit the preview only with the documentation commit already made.
