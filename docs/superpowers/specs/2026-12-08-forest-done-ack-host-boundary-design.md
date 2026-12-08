# Forest unseen-done acknowledgement boundary

## Intent

Selecting a Forest space or tab must not acknowledge its agents' unseen completions. Deliberately focusing a finished agent must acknowledge only that agent. This preserves the Forest heading's per-agent done count without inventing completion history.

## Evidence

Forest derives its heading entirely from `agents()` in `mods/customer-agents/main.js`; it has no completion store. The host API defines `AgentInfo.status === "done"` as a completion that becomes `"idle"` once looked at, including through another Herdr client. `focused()` reports the resulting focus target, but not whether it came from explicit agent focus or from `space.select`/`tab.select` restoring a pane. `terminals()` has raw core status, but using it to reconstruct done after the host has acknowledged it would contradict native seen semantics and fabricate history.

A disposable `HC_SESSION` plus app home used only synthetic OSC-7501 agents. Two agents that reported `working` then `done` independently retained `done` with distinct unseen turns while their space was not selected. The non-interactive `herdr-app do` path cannot activate the window, so it cannot safely trigger the documented “looked at” transition without prohibited display automation. The API contract nevertheless establishes the missing distinction.

## Approved approach

The Herdr host owns acknowledgement causality:

1. `space.select` and `tab.select` may restore a space's selected tab and pane, but must not advance the restored agent's completion-seen watermark.
2. Deliberate `pane.focus`, `agent.focus`, and direct terminal focus acknowledge only the focused finished agent.
3. `agents()` remains the source of truth. It reports `done` until the explicit acknowledgement and then `idle`; `terminals()` stays raw diagnostic/core data.

Forest requires no status reconstruction, local persistence, or renderer-only workaround.

## Required native regression

In the Herdr host test suite, create one space whose selected tab contains a synthetic done agent and whose other tab contains another synthetic done agent. After selecting another space:

- selecting the first space leaves both agents `done` and the heading count at two;
- explicitly focusing the first finished agent changes only it to `idle`, leaving the other done and the heading count at one;
- blocked and working agents retain their counts; and
- nested children and remote-address attribution remain unchanged.

## Scope and release gate

This repository cannot implement the acknowledgement distinction because its public mod APIs lack both the selection cause and a supported per-agent seen override. Do not change `mods/customer-agents/main.js` to cache or synthesize done statuses. Do not claim or publish v0.4.1 until a tested Herdr host supplies the approved behavior; then add the minimal layout regression and update the public behavior/release documentation with the exact tested host version.
