# Implementation Revision Record — autobyteus-882

## Revision Index

| Revision ID | Trigger | Findings | Classification | Related IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, initial [handoff](handoff.md) | N/A | Initial Baseline | SR-001, SR-002 | Medium / Low; direct API/E2E |
| IR-002 | Solution Designer, [user revision](solution-revision-record.md) at d29fddc2ee | N/A | Requirement Gap | SR-003, SR-004 | Medium / Low; direct API/E2E |

## IR-001 — Distinguish the installed channel from an optional switch

- Prior result: N/A. Current: implemented, self-reviewed, ready for independent executable validation. ARCH-REV, CRR, API-REV and DR: N/A.
- Why: the installed runtime's check could be current on its channel without being the newest Grok across channels. Scope: REQ-001–006, UC-001–010, AC-001–010.
- Delta: 3f675ad8ea changes the strategy/installer reading, shares the status comparison, exposes the nullable facts through GraphQL and updates unit tests and network-safe fixtures. 552ad1183f updates the operation, generated client, localized row and component cases. d84bb0d968 explains channels, sign-in and the manual switch.
- Evidence: [implementation handoff](implementation-handoff.md#checks-run). The scripted reproduction went from a bare version to two separate channel facts. Previewed and interacted with the real row using synthetic window and server responses. No API/E2E sign-off, real Grok, account, paid run or release here. See [follow-ups](follow-ups.md) for node installs and signed-in testing.

## IR-002 — Switch on one explicit click

- Prior: IR-001 at 9adfc722dd, implementation handed off; executable validation paused for a user change before any result. Now: implementation and self-review complete, ready to resume API/E2E. No findings or review reports; ARCH-REV, CRR, API-REV and DR: N/A.
- Why: the user requested the simplest possible local switch instead of a terminal instruction. SR-003/004 affect REQ-002,004,006,007, UC-001,002,006,007,010,011 and AC-001,002,007,009–014. Preserve own-channel checks, Update, automation and other rows.
- Delta: 4a6e341e42 adds server-owned switch arguments, mutation, guard and operation through the existing vendor installer, plus unit cases and a deterministic CLI fixture. 3a078f9e85 changes the web operation, generated client, demo inventory, settings state, row, messages and page tests. abeb3fc266 updates the glossary and settings/runtime docs. 5544672581 removes an unused type. 05c0f679f7 corrects the typed notification fixture.
- [Checks](implementation-handoff.md#checks-run): IMP-14 reproduced the missing action; server and page cases now pass. IMP-20 exercised local, remote, blocked, failure and retry states. IMP-23 found a missing pair of nulls in the Claude test fixture; IMP-26 and IMP-27 pass after the fix. Both project type gates match their existing test baselines. No account, paid run or release. Integrated checks remain downstream; [FU-001/002](follow-ups.md) unchanged.
