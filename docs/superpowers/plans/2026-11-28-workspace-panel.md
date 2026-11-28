# Workspace Panel Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Navigate spaces, tabs and terminals in one Custom-only Workspace sidebar.

**Architecture:** Keep the customer-owned `customer-agents` module ID; no asset migration or second renderer. Build headings from the space snapshot, not terminal presence. Bind navigation and folding independently.

**Tech Stack:** Herdr mod JavaScript, gpui-kit, JSON layout, POSIX sh, Node 24 render fixture.

**Spec:** `docs/superpowers/specs/2026-11-28-workspace-panel-design.md`

## Global Constraints

- Customer layout only; no changes to shipped assets, personal app home, top tab bar, brand or footer. Keep existing compact/expand affordance. No new dependencies.
- Keep full addresses, stored tab labels and the distinction between selecting and folding. Preserve the fallback grouping for live terminals without a known tab or space.

## Review Focus

1. Empty workspace still offers creation; empty spaces/tabs remain selectable (Tasks 1–2).
2. Clicking a chevron never changes the active space/tab (Task 2).
3. Clicking a tab in another space selects the right tab even with duplicate names (Task 2).
4. A parented shell and pinned child agent each appear once, with different nesting (Task 1).
5. A remote address and a shell without a tab remain reachable (Task 1).

---

### Task 1: Make the Custom tree complete

**Files:** `mods/customer-agents/main.js`, `tests/custom-tree.test.mjs`. **Interface:** `customSections(spaces, roots, shells, panes)` returns ordered space groups with ordered tab groups. Groups for real spaces/tabs carry host IDs separately from row IDs; synthetic fallback groups have no navigation target.

- [ ] Extend the render fixture with an empty space, an empty tab, a parented shell and an unassigned remote shell. Assert row IDs and order, full displayed addresses, pinned child deduplication, and that folding the parent hides the child agent but not the shell. Keep empty real groups; omit empty synthetic ones.
- [ ] Run `node tests/custom-tree.test.mjs` on Node 24 and confirm the missing or misplaced rows fail the assertions.
- [ ] In the Custom path build from all real spaces/tabs, place live shells by pane then labels, and keep only agents in the nested rows. Do not duplicate nested listed agents as roots.
- [ ] Rerun the render test; commit the green tree and fixture together.

### Task 2: Replace both lists and wire the interactions

**Files:** `layouts/customer.json`, `mods/customer-agents/main.js`, `tests/custom-agents-test.sh`, `tests/custom-tree.test.mjs`, `README.md`. **Interface:** consume Task 1 groups. Use host actions `space.select`, `tab.select` (by ID), and `space.new`; preserve pane focus and terminal peek.

- [ ] Change the layout test to expect one list block loading `customer-agents`, no shipped Spaces list, and the original brand/footer/tabs. Extend the fixture to capture clicks, `run` calls and propagation. Assert: `+ New space` works with zero spaces; selecting a heading leaves folds alone; a fold click stops propagation and emits no navigation; switching to a same-named tab in another space targets its IDs; an empty tab has no chevron; only the current space's active tab is marked. Assert `Workspace` is present and the sort control is absent regardless of any saved sort preference.
- [ ] Run the render and layout tests; verify they fail on the old header, handlers and two-list layout.
- [ ] Replace both list blocks with one. Reuse the tree in `render`; remove obsolete sort modes/menu and preference reads. Bind selection to the heading and folding to the chevron; select the owning space before its tab when switching spaces. Keep non-navigable fallback headings foldable. Connect the header's new-space button directly to `space.new`. Update README with the click behavior and intentionally omitted controls.
- [ ] Run `sh tests/scripts-test.sh`, `sh tests/custom-agents-test.sh`, and `node tests/custom-tree.test.mjs` (Node 24). All three must pass.
- [ ] From the implementation checkout, start `HERDR_APP_HOME="$PWD/.herdr-dev" ./scripts/dev.sh`. Scope **every** live CLI call to that home. Check status and inspect the customer layout: single list, active tab, separate fold/select, compact rail and expand. Exercise navigation only with project-owned test spaces/tabs; record anything not exercised. Do not rename existing tabs, operate unrelated terminals, or edit shipped assets.
- [ ] Commit tested implementation and README; report test results and any remaining live-check limits. No automatic merge or push.
