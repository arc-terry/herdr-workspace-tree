# Floating Files window — accepted design

## Intent

Open Files without resizing or docking beside terminals: one movable, nonmodal window above the customer layout. It retains the shipped Files browser's focused-terminal-folder behavior.

## Goals

- The customer top-bar Files button opens the window, or brings up the same window if it already exists.
- The window drags only from its title bar and has an explicit close button.
- File clicks browse; they do not initiate window dragging or unexpectedly change terminal focus.
- Changes remains docked and otherwise keeps its current behavior.

## Non-goals

- No drawer, docked Files panel, terminal resizing, changes redesign, shipped-asset edits, or personal app-home edits.

## Approaches

1. Layout floating drawer: rejected because the approved interaction is a movable nonmodal window, not a drawer.
2. Customer top bar opens a window overlay: selected. `openOverlay({ layout, kind: "window", key, ... })` provides one keyed, movable window, and a customer-owned overlay header supplies title-bar drag affordance and explicit close.
3. Customer Files copy: required. A host window drags on any press a mod does not stop; shipped Files rows do not stop press propagation. The customer copy preserves the shipped browser and adds only a root press stop, so file clicks browse instead of dragging.

## Implementation call

Use a customer-owned `customer-tabs` clone for the top-bar Files control and a customer-owned overlay layout containing a header mod plus the minimally adapted `customer-files` browser. Give the overlay a stable key so repeated opens replace/reuse the same window and let the host remember its position. Keep the existing customer layout's Changes panel and remove only Files from its docked stack.

## Proof points

Add static layout and renderer regression coverage for the overlay request and retained Changes panel. Validate customer mods with `herdr-app check`; live validation, if safe, is scoped to this checkout's absolute `.herdr-dev` home.
