# Workspace panel — approved design

Decision: replace the two lists in the **customer** sidebar with one Workspace tree. Use the same place to switch spaces or tabs and to see their live terminals. The brand, footer and top tab bar stay in place.

```text
WORKSPACE                 [+ New space]
▾ herdr-app-customer
  ▾ Development ●
    ▾ Project lead                  t24
      └ Reviewer                    tXX
      Shell                         t25
    Review
▸ another-project
```

- List spaces and tabs in host order even when empty. `Review` above is an empty, selectable tab with no fold control. Mark the active tab in the active space. Use the stored tab name (existing fallback for automatic numbers); do not rename tabs to match live titles.
- Click a space or tab name to switch; click its chevron to fold without switching. Keep agent folding, status, and existing focus/peek actions. Shells sit alongside root agents in their tab, not underneath agents. Show full local or remote terminal addresses.
- Offer `+ New space` even with no spaces. No sort menu, Priority view, Grouped view, space reordering or machine-management controls in this panel.

## Approaches

Keeping the two lists under a shared header would still show each space twice. Removing Spaces and using Custom unchanged would hide empty spaces and tabs and leave no way to select them. Use the customer-owned Custom renderer as the single list instead, adding navigation and creation; do not edit shipped mods or the normal Herdr layout.

## Verification and boundaries

Exercise the real renderer with host snapshots and click handlers; check the customer layout and module in an isolated home. Live checks use the implementing checkout's `.herdr-dev` only. Configuration isolation does not isolate live terminals. This decision neither fixes nor closes the separate sync/validation audit findings.
