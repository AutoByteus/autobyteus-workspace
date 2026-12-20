# Implementation Revision Record — autobyteus-882

## Revision Index

| Revision ID | Trigger | Findings | Classification | Related IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, initial [handoff](handoff.md) | N/A | Initial Baseline | SR-001, SR-002 | Medium / Low; direct API/E2E |

## IR-001 — Distinguish the installed channel from an optional switch

- Prior result: N/A. Current: implemented, self-reviewed, ready for independent executable validation. ARCH-REV, CRR, API-REV and DR: N/A.
- Why: the installed runtime's check could be current on its channel without being the newest Grok across channels. Scope: REQ-001–006, UC-001–010, AC-001–010.
- Delta: 3f675ad8ea changes the strategy/installer reading, shares the status comparison, exposes the nullable facts through GraphQL and updates unit tests and network-safe fixtures. 552ad1183f updates the operation, generated client, localized row and component cases. d84bb0d968 explains channels, sign-in and the manual switch.
- Evidence: [implementation handoff](implementation-handoff.md#checks-run). The scripted reproduction went from a bare version to two separate channel facts. Previewed and interacted with the real row using synthetic window and server responses. No API/E2E sign-off, real Grok, account, paid run or release here. See [follow-ups](follow-ups.md) for node installs and signed-in testing.
