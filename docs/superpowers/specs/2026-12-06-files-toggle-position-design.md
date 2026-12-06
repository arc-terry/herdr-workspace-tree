# Files toggle and position persistence design

## Intent
Make the top-bar Files control a predictable toggle without changing the browser's read-only, nonmodal, focused-folder behavior or the docked Changes panel.

## Decision
The first Files click opens the existing keyed `customer-files-window`; the second closes that same overlay. The keyed window continues to use its existing `520 × 640` first-open dimensions. Herdr's `key` capability remembers the position where the user last dropped it, including after an app restart. Do not set `keep`: the Files window should not reopen automatically after an app restart.

The header × remains available. It clears the same open state as the top-bar close action, so the next Files click opens rather than attempting a second close.

## Boundaries
This layout work only uses the public `openOverlay`, `closeOverlay`, `shared`, and `setShared` APIs. It neither adds a native overlay API nor simulates resizing. Native resizable-window support belongs to the separate Herdr-app workstream.

## Non-goals
No Files resize control, custom persisted geometry store, change to the default dimensions, automatic reopen, browser/content change, or Changes-panel change.
