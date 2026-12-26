# Handoff Summary — autobyteus-951, connecting a phone over AutoByteus VPN

## Summary Meta

- Ticket: autobyteus-951 (Project Task), `task_size=Large`, `architectural_risk=High`, reviewed route
- Delivery revision: `DR-002`
- Validated code: workspace `1b482c607b` (branch head `77f23edef9`), extensions `1689baa`, program `00d00b5`
- Integrated: workspace `2cf0e04a0d` (with `origin/personal` `41c3abd729`); extensions `1689baa` and program `00d00b5`
  already held their `main`
- Released: `vpn-v0.2.0`; AutoByteus `v1.5.21-beta.14`; the extension `private-network-autobyteus` 1.1.1 and its catalog
  entry (1.1.0's release failed on a test and published nothing). No stable release. Details:
  `release-deployment-report.md`

## What Changes For A User

- A phone is added to the VPN on the VPN's own page: one code, with the name of the app that scans it, and the page
  goes on by itself. Phone Setup then shows only AutoByteus's code.
- Scanning the WireGuard code with AutoByteus says what it is and what to do. "Can't reach" advice fits how the saved
  computer is reached.
- An AutoByteus VPN owner updates the extension to 1.1.1 after updating AutoByteus.

## Evidence Judgement

The evidence proves the change (release/deployment report, "Verification"). `AC-012` (the published parts) was
checked after publishing (report, section 6). Only the user can check `AC-011`: connecting his own phone.

## Known Limits

No real phone, iPhone on a VPN, router, domain provider or connection from outside was used.

## Follow-ups

`follow-ups.md`, `FU-001` to `FU-008`. `FU-007` and `FU-008` (older extension tests that fail now and then, which can
fail a package release) are urgent and not yet marked as sent.

## Open, His To Decide

- Trying the beta with his phone (`AC-011`).
- The stable release, only on his word.
