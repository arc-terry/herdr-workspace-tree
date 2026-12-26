# Upstream notices

This is a customer layout for [Herdr Desktop](https://herdr.dev/), not a distribution of the Herdr application. `layouts/spaces-tree.json` adapts the shipped main layout. The following JavaScript files adapt shipped mods:

- `mods/customer-agents/main.js`: Agents, changed to the Forest space/tab/terminal tree with folder labels, shell elapsed time, and active-space accordion reveal.
- `mods/customer-spaces/main.js`: Spaces, maintained replacement adapted from Herdr's shipped Spaces mod with grouped per-Space agent-status markers.
- `mods/customer-tabs/main.js`: Tabs, changed to toggle a floating Git Graph instead of docked panels.

`mods/customer-git-graph/` includes `lanes.js` and adapts the path drawing in `main.js` from [Herdr Git Graph](https://github.com/rabeeh-ta/herdr-git-graph/tree/285dc20788e5e0a0d4383d758bfff80e9286f738), Copyright (c) 2026 Rabeeh T A, [MIT](mods/customer-git-graph/LICENSE). The `graph.svg` icon from that revision is covered by the [Lucide license](mods/customer-git-graph/LICENSE-lucide.txt). Both license texts ship in the mod directory.

`customer-spaces` retains the required Herdr source attribution; [HERDR-LICENSE.txt](HERDR-LICENSE.txt) reproduces the Apache License 2.0 text bundled with Herdr Desktop 0.1.18 for that upstream material. The host's shipped `spaces` module, other shipped mods, icons, and host UI components remain references from the installed app and are not copied into this package. Original contributions to this project are licensed under the Apache License 2.0; see [LICENSE](LICENSE). This notice does not imply endorsement by Herdr.
