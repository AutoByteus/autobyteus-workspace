# Handoff Summary: extension-environment (autobyteus-94)

State when written: **verified from the evidence, releasing (DEC-009).** `task_size` `Medium`, `architectural_risk`
`High`, reviewed route. Release results are in `release-deployment-report.md`.

## What is delivered

An extension can say in `extension.json` which desktop it needs (`requires.desktop`). Where the node's user has no
fitting desktop, it is listed without Install and says why; Install and Update are refused. Desktop Control 2.0.1
declares GNOME 48 or newer with Wayland. No new contract version.

## Integrated state

AutoByteus `codex/autobyteus-94-extension-environment` on `origin/personal` `a7fef927d4`; extensions `c22e863` on
`origin/main` `ae4dba9`. Neither target had advanced, so nothing reran.

## Verification

Evidence `Sufficient`: AC-001 to AC-011 and AC-013 proven (API/E2E round 1, 95.7%; source review CRR-001, test review
CRR-002). AC-012 is delivery's, after the release.

## Known and accepted

The Windows app itself was not run (no Windows here); its rule ran in the built Windows archive and the card was
rendered for its window. KDE and GNOME 50 were real desktops in a virtual machine, GNOME 46 to 49 containers.
No follow-ups in the ticket.
