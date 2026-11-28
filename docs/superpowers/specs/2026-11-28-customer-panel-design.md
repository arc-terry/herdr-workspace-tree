# Customer Panel Design

## Intent

Add a customer-owned panel between Herdr's Spaces and Agents panels without changing the normal `main` layout.

## Scope

- Add `mods/customer-panel/`, a static GPUI view titled `Customer`.
- Add `layouts/customer.json`, copied from the installed `main` layout and changed only to insert the panel between `spaces` and `agents` in `sidebar-lists`.
- Give the panel a fixed 160 px height and 90 px minimum height.

## Non-goals

- Customer data, actions, settings, network access, or polling.
- Modifying `~/.config/herdr-app/layouts/main.json`.
- Replacing Spaces or Agents.

## Validation

A shell integration test will sync the project into a temporary app home, assert the layout child order, and run `herdr-app check` for the panel. A live isolated Herdr window and screenshot will confirm the panel appears between Spaces and Agents.
