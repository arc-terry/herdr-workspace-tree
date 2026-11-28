# Custom Agents View Design

## Intent

Replace the customer layout's static Customer panel and shipped Agents view with a customer-owned Agents view that adds a Custom sort.

## Scope

- Remove `customer-panel` from the customer layout and stop using its module.
- Add `mods/customer-agents/` as a customer-owned copy of Herdr's Agents view.
- Add `Custom` to Sort agents. It follows Grouped by space, adds direct live non-agent terminals as sub-agent-style rows in their space, and shows every row's terminal address.
- Change `layouts/customer.json` to show Spaces and `customer-agents`; normal `main` and shipped `agents` remain untouched.

## Custom sort behavior

Agent rows remain grouped by space. Direct live terminals whose program is not an agent are grouped using their `herdr.space` label; unlabeled terminals appear under `Other terminals`. Normal-terminal rows use the existing sub-agent row style and focus their terminal when clicked. The full terminal address (`t7` or `machine/t7`) is shown on both agent and terminal rows.

## Non-goals

- Change Herdr's shipped `agents` mod or normal `main` layout.
- Add new terminal state, commands, network access, timers, or data persistence.
- Change Priority or Grouped by space behavior beyond using the cloned module.

## Validation

A shell integration test verifies the custom layout references only `customer-agents`, loads the cloned mod with `herdr-app check`, and validates JSON shape. A live screenshot confirms the Custom sort shows normal terminals below their space's agents with addresses visible.
