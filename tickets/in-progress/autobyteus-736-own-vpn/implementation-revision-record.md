# Implementation Revision Record — autobyteus-736 (Your VPN, the provider switch)

The current code and `implementation-handoff.md` remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, the approved package after ARCH-REV-002 (pass) | N/A | `Initial Baseline` | SR-001, SR-002, ARCH-REV-001, ARCH-REV-002 | Implemented: core (routed kind, contract v2, switch), web (UIS-001…007), the extension package, docs; to Code Review |

## Revision Entries

### IR-001 — The routed provider kind, Your VPN, and the provider switch

- Triggering role, report path, and round: Solution Designer; `design-spec.md` (Ready, SR-002) with `design-review-report.md` (ARCH-REV-002 Pass); round 1.
- Triggering finding IDs: N/A
- Classification: Initial Baseline
- Prior authoritative result: N/A
- Current authoritative result: the design implemented in full (Change Sequence 1–7). Local checks pass (see the handoff's Checks Run).
- Related solution revision IDs: SR-001, SR-002
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline is recorded: the first implementation handoff.
- Approved behavior or requirement IDs affected: REQ-001…REQ-008; C-1…C-6 (C-2a); DS-1…DS-6; DEC-736-01, DEC-736-03.
- Implementation delta:
  - Core VPN facts and routes.
  - Contract version 2.
  - The routed branch of the role, admission, responder, scanner, FoundNodes, access code, pairing, connector and peer store.
  - `ProviderSwitch`, its REST routes and the GraphQL additions.
  - The web UI per the UI/UX spec.
  - The `private-network-own-vpn` package and its tests in `autobyteus-extensions`.
  - The docs.
- Changed files or areas: listed in the handoff's Key Files. Commits `9c6631a471` (code) and `9d163b59b6` (test-only: NAS-64…67 test names, the demo operation list, a spec mock type and the VIS-039 case); extensions `5638867`.
- Local validation and result: listed in the handoff's Checks Run.
- Next recipient or routing: Code Reviewer (Large / High).
- Remaining limitations or risks:
  - Windows route reading is unproven on a real Windows VPN.
  - A node restart during a switch's wait loses the hold and the result.
  - The extension page cannot tell "off" from "standby" (an extension that is off answers no action).
