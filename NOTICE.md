# Upstream notices

This is a customer layout for [Herdr Desktop](https://herdr.dev/), not a distribution of the Herdr application. `layouts/spaces-tree.json` adapts the shipped main layout. The following JavaScript files adapt shipped mods:

- `mods/customer-agents/main.js`: Agents, changed to the Forest space/tab/terminal tree with folder labels, shell elapsed time, and active-space accordion reveal.
- `mods/customer-spaces/main.js`: Spaces, maintained replacement adapted from Herdr's shipped Spaces mod with grouped per-Space agent-status markers.
- `mods/customer-tabs/main.js`: Tabs, changed to open Files as a floating window and keep Changes docked.
- `mods/customer-files/main.js`: Files, changed to keep browser interactions from dragging the window.

`customer-spaces` retains the required Herdr source attribution; [HERDR-LICENSE.txt](HERDR-LICENSE.txt) reproduces the Apache License 2.0 text bundled with Herdr Desktop 0.1.18 for that upstream material. The host's shipped `spaces` module, other shipped mods, icons, and host UI components remain references from the installed app and are not copied into this package. Original contributions to this project are licensed under the Apache License 2.0; see [LICENSE](LICENSE). This notice does not imply endorsement by Herdr.
