# Handoff Summary: extension-tools-and-skills

State at `DR-003`: **released and verified.** AutoByteus `v1.5.21-beta.13`, Desktop Control 2.0.0, its catalog entry and
the Computer Use Operator are published. Task size `Large`, architectural risk `High`, reviewed route. Results are in
`release-deployment-report.md`.

## What is delivered

Extension contract 8: a package declares agent tools and carries skills, and only an agent that ticks the extension gets
them. Desktop Control's six tools left AutoByteus; Desktop Control 2.0.0 brings them; the Computer Use Operator ticks it.

## Integrated state

Core `86e6955ef8` contains `origin/personal` `6a9444ac13` (`v1.5.21-beta.12`); extensions `899aae1` and agents `d9fab51`
are current with their `main`.

## Verification

Evidence `Sufficient`: AC-001 to AC-011 and AC-013 proven (API/E2E rounds 1 and 2, 95%); log lines and all 28 pictures
checked (test desktop and rendered pages only). AC-012 proven after the release on published nodes
(`evidence/AC-012-published-nodes.json`).

## Known and accepted

macOS, Windows, the packaged app and a physical desktop were not tried. The upgrade and desktop journeys ran before the
base merge; an upgrade from beta.11 or beta.12 was not run by itself (the base added no migration and changed no
extension or definition code). Follow-ups FU-001 to FU-005 (none urgent) are in `follow-ups.md`.

## What a user does

In this order: update AutoByteus; update Desktop Control under **Settings → Extensions**; update the agent package under
**Settings → Agent Packages**. Until all three are done the Computer Use Operator has no desktop tools.
