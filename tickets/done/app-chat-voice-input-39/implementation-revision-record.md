# Implementation Revision Record — autobyteus-39 (app chat voice)

The current code and `implementation-handoff.md` are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | `/architecture_reviewer`, design review passed (round 2) | N/A | Initial Baseline | SR-001, SR-002, ARCH-REV-002 | Implemented; ready for code review |
| IR-002 | `/code_reviewer`, `code-review-report.md`, round 1 (Fail) | CR-001, CR-002, CR-003 | Local Fix | CRR-001; SR-002, ARCH-REV-002 | Fixed; back to code review |
| IR-003 | `/delivery_engineer`, `release-deployment-report.md`, round 1 (Blocked) | `MSP-39-1` on the merged tree | Local Fix | DR-001, CRR-003, API-REV-001 | Fixed; to code review |

## Revision Entries

### IR-001 — Dictation in the shared app agent chat

- Triggering role, report path, and round: `/architecture_reviewer`, `design-review-report.md`, round 2 (Pass)
- Triggering finding IDs: `N/A` (L-003, Low, passed with the design)
- Classification: Initial Baseline
- Prior authoritative result: `N/A`
- Current authoritative result: implemented; implementation checks IMP-00 to IMP-13 as listed in the handoff
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: first implementation of the approved design
- Approved behavior or requirement IDs affected: UC-001 to UC-010; REQ-001 to REQ-012; AC-001 to AC-014
- Implementation delta: two additive iframe events; SDK voice service, chat panel microphone and per-conversation drafts; host dictation, frame and surface wiring, microphone notice; the three link rules moved to shared owners; docs, tests, a browser probe and a phone case
- Changed files or areas: `autobyteus-application-sdk-contracts`, `autobyteus-application-frontend-sdk`, `autobyteus-web`, `docs/`, `GLOSSARY.md`; see the handoff's Key Files. Commits on the branch from `a9d6fa8088`
- Local validation and result: contracts, SDK and web specs, server architecture tests, typechecks, gates, fresh-clone builds, browser and phone probes and the Lead Radar journey pass. Recorded failures, none from product code of this change: the links probe's own assertions (FU-004), the node-access scenario-name guard (at the base too), one stale devkit test (FU-006) and one devkit key test that failed once and passed alone
- Next recipient or routing: Code Review (Medium, architectural risk High)
- Remaining limitations or risks: no real phone, packaged desktop or real transcription; the app's name is cut in the phone notice, as the requirement allows; follow-ups FU-001 to FU-006

### IR-002 — One owner for the host window's target origin

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md`, round 1 (CRR-001, Fail)
- Triggering finding IDs: `CR-001` (Medium), `CR-002` (Low), `CR-003` (Low)
- Classification: `Local Fix`
- Prior authoritative result: `Fail` (CRR-001, 9.7/10, on IR-001 at `27f807e6ea`)
- Current authoritative result: all three fixed at `583e0a3717`; reached checks rerun
- Related solution revision IDs: `SR-002`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: code review findings
- Approved behavior or requirement IDs affected: none changes; UC-009 and UC-010 (the message a page sends the host) are what CR-001 protects
- Implementation delta:
  - CR-001: `resolveApplicationHostTargetOrigin` beside `doesApplicationHostOriginMatch` in the contracts package; `application-voice-input.ts` and `application-external-links.ts` use it, and both local constants are gone. Listed in the contracts README; two assertions in the contract test. No new import edge
  - CR-002: `autobyteus-web/docs/applications.md` names the three rules dictation shares with outside links
  - CR-003: the assertion that could not fail is removed from `ApplicationFullModeHost.spec.ts`
- Changed files or areas: the seven files of commit `583e0a3717`
- Local validation and result: see the handoff's Checks Run (rows updated for the rerun). With the rule broken on purpose, exactly the two senders' `file://` tests fail. The known failures are the same as before (FU-004's closing count; the NAS-83..89 guard, at the base too)
- Next recipient or routing: Code Review, targeted check of the three findings
- Remaining limitations or risks: unchanged from IR-001 (no real phone, packaged desktop or real transcription; nothing run on the merged tree); FU-007, added by code review, is not fixed here

### IR-003 — MSP-39-1 opens Applications the merged way

- Triggering role, report path, and round: `/delivery_engineer`, `release-deployment-report.md`, round 1 (DR-001, Blocked)
- Triggering finding IDs: none numbered; `MSP-39-1` fails on the merged tree (`evidence/DEL-03-merged-phone-cases.log`)
- Classification: `Local Fix`
- Prior authoritative result: delivery `Blocked`
- Current authoritative result: fixed at `ff7a9bb2e5`; `MSP-39-1` passes on the merged tree
- Related solution revision IDs: `SR-002`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review revision IDs: `CRR-002`, `CRR-003`
- Related API/E2E revision IDs: `API-REV-001`
- Related delivery revision IDs: `DR-001`
- Why this baseline or implementation revision is recorded: a test case of this ticket no longer matched the merged phone UI
- Approved behavior or requirement IDs affected: none changes; AC-007 and AC-012 on the phone rest on this case
- Implementation delta: `autobyteus-web/tests/e2e/phone/mobile-applications-39-cases.mjs` clicks `mobile-menu-button`, then `mobile-menu-applications`, instead of the removed `mobile-applications-button`. No product source changed
- Changed files or areas: that one file
- Local validation and result: server and phone bundle built from the merged tree; `MSP-39-1` Pass (the rest of the case ran unchanged)
- Next recipient or routing: Code Review (Local Fix on a Medium, architectural risk High package)
- Remaining limitations or risks: unchanged (no real phone, packaged macOS or Windows, or physical microphone)
