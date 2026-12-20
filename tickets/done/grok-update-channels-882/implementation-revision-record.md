# Implementation Revision Record — autobyteus-882

## Revision Index

| Revision ID | Trigger | Findings | Classification | Related IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, initial [handoff](handoff.md) | N/A | Initial Baseline | SR-001, SR-002 | Medium / Low; direct API/E2E |
| IR-002 | Solution Designer, [user revision](solution-revision-record.md) at d29fddc2ee | N/A | Requirement Gap | SR-003, SR-004 | Medium / Low; direct API/E2E |
| IR-003 | Solution Designer SR-010/011, ARCH-REV-003 and CRR-001 | CR-001 | Requirement Gap | SR-006–012 | Medium / High; full Code Review |
| IR-004 | Code Reviewer, CRR-002 | CR-002, CR-003 | Local Fix | SR-010–012, ARCH-REV-003 | Medium / High; Code Review recheck |
| IR-005 | Solution Designer SR-014, ARCH-REV-004 | None in this delta | Design completion | SR-010/014, CRR-003, API-REV-002, CRR-004 | Medium / High; Code Review of AC-025 |
| IR-006 | API/E2E, Code Reviewer, Solution Designer and Architecture Reviewer | APIF-001 / CR-004; AR-011, CR-005 | Design Impact, revised requirements | SR-015–017, ARCH-REV-005–007, CRR-004/005, API-REV-002 | Medium / High; Code Review of AC-022 |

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

## IR-003 — Restore agent runs after the Grok switch

- Prior: IR-001/002 merged in 346594bde1; independent [CRR-001](code-review-report.md) Fail, CR-001 High Requirement Gap. Current: implemented, ready for full code review; no independent pass or release. P-1 guard ca72345964, P-2 [before-change result](evidence/API-08-base.txt) 5905e6adb4, P-3 no SDK output tracked.
- Basis: [SR-006–012](solution-revision-record.md), approved SR-010 and design SR-011; [ARCH-REV-003](design-review-report.md) Pass after rounds 1–2, AR-008 accepted. Task now Medium / High. Part-two API-REV and DR N/A. REQ-009–017, UC-013–024, AC-017–031; REQ-008 release hold preserved.
- Cause and change: 2.x never sent the old server status message. c09a8543ca observes our own tool-list response, restores meta/options and effort, records uncounted turn totals, fixes readers, negotiates limits and updates fakes. 17d8ebd2cf and 364de51129 require named real-version smoke rows. aa9e2d7a34 through 9613ab06ae cover the views, docs, corrected fixtures, retry and Claude controls and shrink the server type baseline. No change to Switch.
- [Checks and limits](implementation-handoff.md#checks-run): IMP-31 and IMP-32 initially failed; corrected and passed IMP-37 and IMP-33. Production type errors zero, selected unit cases green, rendered component evidence IMP-39. Real-version validation, integration, signed-in questions and release remain downstream. No user account accessed.

## IR-004 — Report Grok stopping during activation

- Trigger: [Code Reviewer round 2](code-review-report.md), [CRR-002](code-review-revision-record.md), Fail on IR-003. CR-002 High and CR-003 Low, Local Fix. Current: fixed locally, pending reviewer recheck. SR-010/011, SR-012 hold; ARCH-REV-003. No new API-REV or DR.
- REQ-010 / UC-017 / AC-021: pending SDK requests hid the session's terminal error. 0eae05e15d reproduces this during initialize, session/new and session/set_config_option, with explicit release as a control. 1225b13b79 retains that error in AcpAgentSession and selects it in AcpSessionLauncher.open; a deliberate shutdown uses the caller's cancellation reason. The same launcher handles restore and reopen.
- Cleanup: corrected token-usage-run-record-state and removed the obsolete GitHub skills harness comment; removed the unused factory test option and shrank that test baseline (9188a65dad).
- [Checks](implementation-handoff.md#ir-004-checks--cr-002003): IMP-44 four red cases before the fix; IMP-45 69 passed; IMP-46 production types clean, test baseline down one; IMP-47 catalog OK. Return to Code Reviewer. CR-001 and real 1.x/2.x evidence still pending; release hold unchanged.

## IR-005 — Read Grok 2.x plan limits

- Trigger: [SR-014](solution-revision-record.md), [ARCH-REV-004](design-review-report.md) Pass, evidence-driven completion of the design. Requirements SR-010 unchanged (REQ-014, UC-020, AC-025). No new local finding. Medium / High.
- Prior [CRR-003](code-review-revision-record.md) Pass on IR-004. API-REV-002 and CRR-004 Fail (APIF-001 / CR-004, Design Impact on AC-022) remain separate. CR-001 stays open. DR-001/002 relate to part one; no release authorized by this round.
- b45ba86821: invented fixture values following the sanitized signed-in plan shape, parser and fake ACP tests. 4dcbd1db93: parseGrokAccountUsage and Grok's runtime docs row. Require an explicit null partialFailure, known period and numeric values, preserve reset milliseconds and decide exhaustion on the raw percentage. Ignore on-demand spend and plan identity.
- [Checks](implementation-handoff.md#ir-005-checks--sr-014): IMP-48 red on valid plans, IMP-49 51 green, IMP-50–54 project checks. Ready for Code Reviewer on this delta only. DEC-016: actual percentage scale U-3 still to be compared with the CLI text before tag; signed-in checks U-4/U-6 downstream.

## IR-006 — End Grok's own turns and join messages to them

- Trigger: [API-REV-002](api-e2e-revision-record.md) Fail, APIF-001, [CRR-004](code-review-revision-record.md) Fail (CR-004 High, Design Impact). [CRR-005](code-review-report.md) Pass on IR-005 only, CR-005 Low monthly test names. [SR-015–017](solution-revision-record.md), approved SR-017 REQ-012/015, UC-018, AC-022 / DEC-018. [ARCH-REV-005/006](architecture-review-revision-record.md) identified AR-009/010; ARCH-REV-007 Pass with AR-011 Low. Part-two DR N/A.
- Why: 2.x uses two names for the same prompt and sends its note separately; waiting to send a message until a goal turn ends can miss successive turns. 48b8be8e45 normalizes prompt identities in the Grok profile and joins messages through the ACP backend and AcpAgentSession. AcpTurnPrompts replaces separate end rules; Stop covers each prompt. CR-005 names and AR-011 reopen test updated. ca9b94df6b adds fake process replays and guards the completion discriminator. d516e3fa5a → bb105d85a1 covers and fixes a wake during instruction publication; AR-011 input comments and a254021cdd docs corrected. No AgentRun behavior, data or web change.
- [Checks](implementation-handoff.md#ir-006-checks--sr-017): IMP-55–62. Red IMP-57b now green in IMP-58. 306 unique passing unit cases, both type gates within unchanged baselines, repository checks pass. No real CLI, user data or paid calls. Ready for Code Reviewer, Medium / High. CR-004 and CR-001 await independent results. Real 1.x/2.x evidence, updated E2E assertions and DEC-016 signed-in questions downstream. Hold releases from personal through checks and merge.
