# Forest Working Presence Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mark each Forest space heading with one spinner whenever an attributed live agent is actively working.

**Architecture:** Reuse `Agents.tree(all, address)` to find the same live agent descendants Forest already renders. Build a set of root `AgentInfo.space` IDs with a working root or descendant, then render the existing spinner in matching non-tab headers. This deliberately avoids the host's urgency aggregate.

**Tech Stack:** Herdr JavaScript mods, Node assert test harness.

**Spec:** `docs/superpowers/specs/2026-12-06-forest-working-presence-design.md`

## Global Constraints

- Work only in the isolated `feat/forest-working-spinner` worktree.
- Do not touch the native Herdr home, push, merge, release, or use subagents.
- Preserve compact Forest behavior and existing status semantics.

## Review Focus

- Pane-less live working child inherits its rendered root's space; test it.
- A blocked root plus working child still shows working presence; test it.
- A blocked aggregate without working agents stays quiet; test it.
- A folded space heading retains its spinner; test it.
- Remote normalized space IDs match exactly; test it.

---

### Task 1: Forest space working indicator

**Files:**
- Modify: `tests/custom-tree.test.mjs`
- Modify: `mods/customer-agents/main.js`
- Modify: `README.md`

**Interfaces:**
- Consumes: `agents()`, `terminals()`, existing `Agents.tree(all, address)` and `AgentInfo.space`.
- Produces: one existing working spinner per qualifying expanded Forest space header.

- [ ] **Step 1: Write failing render assertions** for a working root, a pane-less working child of a blocked root, a blocked/no-working space, a folded heading, and a remote space ID.
- [ ] **Step 2: Run `node tests/custom-tree.test.mjs`** and confirm the new assertions fail because headings contain no spinner.
- [ ] **Step 3: Derive a working-space ID set** from each listed root and its existing live agent descendants; render the existing spinner only in matching non-tab headers.
- [ ] **Step 4: Run `node tests/custom-tree.test.mjs`** and confirm it passes.
- [ ] **Step 5: Document** the Forest heading working indicator in `README.md` without exposing implementation details.
- [ ] **Step 6: Run the full suite** with `set -e; for test in tests/*.sh; do sh "$test"; done; for test in tests/*.test.mjs; do node "$test"; done`.
- [ ] **Step 7: Commit** the implementation, tests, documentation, design, and plan.
