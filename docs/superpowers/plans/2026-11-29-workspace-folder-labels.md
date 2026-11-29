# Workspace Terminal Folder Labels Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Show `existing label · folder` on each expanded terminal row with a known current directory.

**Architecture:** Extend the existing labels in `row` and `subRow`, not the tree structure. Resolve live cwd by full terminal address from the existing `panes()` and `terminals()` snapshots once per render.

**Tech Stack:** Herdr JavaScript mod, gpui-kit, Node 24 render fixture.

**Spec:** [Workspace terminal folder labels](../specs/2026-11-29-workspace-folder-labels-design.md)

## Global Constraints

Keep addresses, row actions, tab names, and the collapsed rail unchanged. No per-row CLI calls, polling, extra dependencies, or native installation. Do not include unrelated packaging changes.

## Review Focus

- Two terminals in one tab can have different folders; remote and local addresses must not collide.
- A shell changing folder updates its label on the next render, not its siblings’ labels.
- A pane-less child must not be assigned its parent’s cwd or a stale launch directory.
- POSIX and Windows paths, roots and trailing separators should produce readable labels.
- Long labels may truncate; the address must remain available and compact mode must stay address-only.

### Task 1: Display and verify the current folder

**Files:** `mods/customer-agents/main.js`, `tests/custom-tree.test.mjs`, and the Customer layout paragraph of `README.md`.

- [ ] Extend the existing real-render fixture with per-address cwd values. Assert `ag-t1` shows `Pi · project`, a nested child with reported foreground cwd shows `Pi · review`, and `sub-t3` shows `zsh · scripts`. Change only the shell’s pane cwd to a path ending in `/tests/`; rerender and assert only that label changes. Assert a remote Windows path yields the last folder, `/` remains `/`, a drive root remains readable, and missing live cwd leaves no suffix. Assert the narrow rail still shows the agent address without its folder. Keep the existing focus, folding, and address assertions.
- [ ] Run `node tests/custom-tree.test.mjs` on Node 24; confirm it fails because the suffix is absent.
- [ ] In `main.js`, reuse `terminalPanes` and the terminal snapshot. Prefer `pane.cwd`, then the same terminal’s `foreground?.cwd` if exposed. Do not assume raw terminal `cwd` is live unless the host contract confirms it. Use one label formatter for expanded root, nested and shell rows; put its result in the existing truncating text element, never the address element. Describe the visible change in the README.
- [ ] Rerun the render test and `sh tests/custom-agents-test.sh`. In a checkout-local `.herdr-dev` window, use a disposable project shell to change folders and verify the actual sidebar updates; inspect one narrow-width row. Report whether pane-less children expose a live cwd in this Herdr version. Do not interact with unrelated terminals.
- [ ] Commit only the mod, fixture, and README change after checks pass. Reinstalling or deploying the package is separate.
