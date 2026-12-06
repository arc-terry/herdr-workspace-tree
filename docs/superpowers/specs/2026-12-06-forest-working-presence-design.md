# Forest working-presence design

## Intent
Show at a glance which Forest spaces have agents actively working, without changing navigation or compact mode.

## Decision
Each expanded Forest space heading gets one existing working spinner when any of its root `agents()` entry, or a live `program.agent` descendant that Forest can attribute through that root's existing `terminals()` parent tree, has `status === "working"`. It is a presence signal, not a count. The spinner remains on a folded space heading. Compact Forest keeps omitting space headings.

## Boundaries
Use `AgentInfo.space` to match `SpaceInfo.id`, including host-normalized remote IDs. Never use `SpaceInfo.status`: its urgency aggregation can conceal working. Never guess ownership for an unmapped child-parent relationship.

## Non-goals
No count, status badge for blocked/idle/done, compact-rail indicator, or change to native Spaces.
