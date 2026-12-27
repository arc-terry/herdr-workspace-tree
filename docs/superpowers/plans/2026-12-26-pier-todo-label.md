# Pi todo label and inspector implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Check the focused Pi session's todos without typing a command.

**Architecture:** Publish `pier.todo.v1` at pi-pier's existing mirror boundary. Consume only the selected terminal's label in a Herdr floating window. The two checkouts share a wire format, not runtime code.

**Tech Stack:** Node 24, TypeScript, Herdr Core 0.1.23, Herdr App 0.1.21 mod API, GPUI JavaScript, POSIX shell.

**Spec:** `docs/superpowers/specs/2026-12-26-pier-todo-label-design.md`

## Global Constraints

Read-only inspector. Explicit `PI_HERDR_TODO_LABEL=1` opt-in, 16 KiB UTF-8 ceiling. Use synthetic fixtures, no installs, no branches or live session reads/writes. Keep source edits uncommitted.

## Review Focus

- Empty, disabled, or oversized lists must not leave sensitive stale metadata.
- Rapid writes and shutdown must not resurrect an older snapshot.
- Invalid labels must not break tabs or show stale items.
- Remote and local terminals can share a short ID; switching focus must not mix their tasks.
- Packaging must still recognize the previous Git Graph installation.

### Task 1: Producer in `../pier/packages/pier-ext/`

- [ ] Add `test/todo-label.test.ts` with synthetic snapshots, testing exact schema, field filtering, UTF-8 size, opt-in, clears and ordering. Run `node --test test/todo-label.test.ts` and confirm red.
- [ ] Add `src/todo-label.ts` and wire `src/index.ts` at `mirrorTodos()` and shutdown. Preserve `pier.todo`; serialize updates using the existing `setLabels` client. Document opt-in and privacy in `README.md`.
- [ ] Re-run focused tests, then `npm test` from `../pier` if available; report dependency gaps without installing.

### Task 2: Read-only inspector and packaging here

- [ ] Extend `tests/customer-tabs.test.mjs` with synthetic labels for the toolbar, window, phases, blocking, focus/pin, invalidation and close. Test old and new inventories in `tests/layout-package-test.sh`. Verify failures before changing runtime files.
- [ ] Update `mods/customer-tabs/main.js`, add `mods/customer-todos/{main.js,mod.json}`. Use `focused()`, `terminals()` and a keyed `openOverlay` window. Validate the wire format without rendering unrelated labels.
- [ ] Update `package/{inventory.sh,manifest.txt,uninstall.sh}`, README and guides. Verify old files are preserved and the new mod ships. Run `node tests/customer-tabs.test.mjs`, all Node fixtures and shell checks against disposable homes; only use synthetic terminals for Core verification.
