# Code Review Revision Record — autobyteus-816

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, IR-002 first source review | N/A | Pass, 10.0/10 | None |
| CRR-002 | `code-review-report.md` | Implementation Review, IR-003 (SR-005 / DEC-008 styling) | Pass (CRR-001) | Pass, 10.0/10 | None |
| CRR-003 | `code-review-report.md` | Implementation Review, IR-005 (SR-009a consolidated design and approved UI) | Pass (CRR-002) | Pass, 10.0/10 | None |

## Revision Entries

### CRR-001 — First full review of the refused-installs view and Proofline 0.3.0

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` (IMP-01..IMP-20)
- Relevant solution revision IDs: SR-001..SR-004
- Relevant architecture-review revision IDs: ARCH-REV-001..003
- Relevant implementation revision IDs: IR-001, IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: `Pass`, overall 10.0/10, all categories 10.
- What changed in the review result and why: first result. Reviewed commits:
  - AutoByteus `fea66302fa..d8fb4c5915` (source through `4e2190f44a`);
  - Proofline `c61d41b..546bdc0` (product through `1106f5a`).

  Every Words row and UC-001..006/012/013 was traced to code. Removal and update stay on the existing owners. The listing join goes by registry record. The phone gives guidance only. Module cycles: 0 new pairs (IMP-20).
- Supported product scenario / material-premise basis changes: none. C-1..C-8 were rejected (see the report).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: none
- Material score or classification changes: N/A
- Recommended recipient: `/api_e2e_engineer`; informational to `/implementation_engineer`
- Remaining risks or uncertainty: the real-package refusal kind, data and secret continuity, and the fresh-start build are left to API/E2E. IMP-07 was not one clean Nuxt exit.

### CRR-002 — Targeted delta review of the greyed refused card (SR-005 / DEC-008)

- Canonical review report updated: `code-review-report.md` (meta, "Round 2 Delta", latest result)
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`
  - Production change is CSS classes only, in the two refused-app components. No data, spine, interface or contract change.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` IR-003 (IMP-21..23)
- Relevant solution revision IDs: SR-005 (DEC-008, DEC-009)
- Relevant architecture-review revision IDs: ARCH-REV-003 (stands)
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001 (in progress; its e2e scripts are not part of this review)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Pass` (CRR-001)
- Current authoritative result: `Pass`, overall 10.0/10, scores carried from CRR-001
- What changed in the review result and why: reviewed `4e95fe42c2..7a0ec4479d` (`6568f0a3dc`, `7a0ec4479d`) at HEAD `c43bb18e91`.
  - Each class matches the design spec's "Visual State Of A Refused App".
  - The card and row roots carry no opacity. The reason and Update stay at full strength.
  - Specs pin the muted and unmuted classes.
  - IMP-22 R03 viewed. Computed contrast is ≥4.5:1.
  - IMP-23 cycles found 0 new pairs.
- Supported product scenario / material-premise basis changes: none

#### Prior Finding Resolution

None (CRR-001 had no findings).

- New or remaining finding IDs: none
- Material score or classification changes: none. The delta is Small / Low; the package stays Medium / High.
- Recommended recipient: `/api_e2e_engineer` (refresh the card and phone-row visual checks); informational to `/implementation_engineer`
- Remaining risks or uncertainty: a Product Team styling may still arrive as SR-006, which would be a new round

### CRR-003 — Full re-audit of IR-005 (SR-009a: Reinstall, listing direction and minimum, final refused-card UI)

- Canonical review report updated: `code-review-report.md`, rewritten to the round 3 result.
- Review entry point and round: Implementation Review, round 3
- Review scope: `Full Re-Audit`
  - The change crosses the listing service, the GraphQL shapes (C/C2, D), shared web components (⋯ trigger, Install dialog, Available card) and the card/row rewrite.
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md` IR-005 (IMP-27..30)
- Relevant solution revision IDs: SR-006..SR-009a (DEC-010..018)
- Relevant architecture-review revision IDs: ARCH-REV-005, ARCH-REV-006, ARCH-REV-007 (Pass at `95ba38c263`)
- Relevant implementation revision IDs: IR-004 (superseded), IR-005
- Relevant API/E2E revision IDs: API-REV-001 (in progress; its e2e scripts are excluded here)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Pass` (CRR-002)
- Current authoritative result: `Pass`, overall 10.0/10, all categories re-scored at 10
- What changed in the review result and why:
  - Reviewed `1ec804085f..40c363cd75` (`64580edf06`, `b30fa4b989`, `47f37ffb6d`, `f3252b7a22`) and Proofline `bc136f4` (draft only).
  - Rows 1–9 of the decision table were traced to `decide` (`ApplicationUnavailableCard.vue:126-141`), owner and non-owner.
  - `reinstall` uses the existing in-place `updateListedPackage`. The integration test proves the same package, data, setting and vault entry.
  - `runnabilityHere` implements C2; the minimum is exposed only for newer entries, and `updateNeedsNewer` follows the corrected flag (AR-005).
  - The words match the design's en/zh-CN table, and the old keys are removed.
  - My own `pnpm check:module-cycles --ticket` at `40c363cd75` found 0 new pairs.
- Supported product scenario / material-premise basis changes:
  - Added S-2 (Reinstall) and S-4 (direction and minimum).
  - Candidates C-9..C-15 were rejected. C-9: the stale-offer suppression orders row 5 before row 3, consistent with the rule "a button only when its click acts now".

#### Prior Finding Resolution

None (CRR-001 and CRR-002 had no findings).

- New or remaining finding IDs: none
- Material score or classification changes: none. Still Medium / High.
- Recommended recipient: `/api_e2e_engineer`; informational to `/implementation_engineer`
- Remaining risks or uncertainty:
  - Real-package data continuity, the real Reinstall journeys (listing, folder, file Replace) and the Update AutoByteus routes in real windows are left to API/E2E.
  - The listing checker and signer accepting `minimumAutoByteus` are checked at the listing PR (delivery).
  - Web docs sync (`autobyteus-web/docs/applications.md`) is left to delivery.

### CRR-004 — Failure-origin review of API-REV-001 (broad-suite failures F-01..F-04)

- Canonical review report updated: `code-review-report.md`, new top section "Failure-Origin Round (CRR-004)" and the latest result. The CRR-003 implementation review and its scorecard are kept unchanged.
- Review entry point and round: API/E2E Failure-Origin Review
- Review scope: the four failures only. There is no source re-audit, because no production source changed after CRR-003 (`40c363cd75..1946b92890` changes only tests and docs).
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` API-REV-001 (`cf10c3ea37`), F-01..F-04 (API-02 server e2e, API-03 phone probe)
- Relevant solution revision IDs: SR-009a
- Relevant architecture-review revision IDs: ARCH-REV-007
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: `Pass` (CRR-003)
- Current authoritative result: failure origin is **pre-existing, unrelated to this change**. CRR-003 still stands for the implementation.
- What changed in the review result and why:
  - F-01 (`TEST_SERVER_STOP_TIMEOUT` stretch): cause not found. It is outside the change: 816 touches no shutdown or harness path, and the same built server stopped cleanly in about 30 other files and in 13 rerun closes. → FU-006.
  - F-02 (API-21/22): Measured. The fake-clock advance fires the 30 s `agy models` bound inside a 28.4 s real file. It is a recurring test race. → FU-007.
  - F-03 (MSP-16/11/17): Read. The file viewer loads Monaco from jsDelivr, and the loader caches the rejected load for the tab. → FU-008, a product defect.
  - F-04 (MSP-83-1): Read. The probe samples once after a fixed 1 s, but the reset time is read asynchronously. → FU-009.
  - Green reruns are not used as causes.
- Supported product scenario / material-premise basis changes: none. No failing case represents a ticket-816 behavior, and AC-012 is not blocked.

#### Prior Finding Resolution

None (no findings in CRR-001..003).

- New or remaining finding IDs: none. Follow-ups FU-006..FU-009 were added, all urgent under TESTING.md rule 9.
- Material score or classification changes: none. Still Medium / High.
- Recommended recipient: `/api_e2e_engineer`, to record F-01..F-04 as out of scope under FU-006..FU-009; urgent rows to `/solution_designer`.
- Remaining risks or uncertainty: F-01's cause is open. FU-006 asks for stop diagnostics in the helper so that the next occurrence names it.

### CRR-005 — Proportional test-code review after API-REV-002 Pass

- Canonical review report updated: `api-e2e-test-review-report.md` (new; round 1)
- Review entry point and round: Successful API/E2E Test-Code Review, round 1
- Review scope: the four durable API/E2E paths in `fea66302fa..1946b92890`:
  - `application-listing-contract-cut.e2e.test.ts` (added);
  - `application-listing-lifecycle.e2e.test.ts` (+1 owner-gate row);
  - `mobile-applications-816-cases.mjs` (added);
  - `mobile-shell-probe.mjs` (+4 registration).
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md` API-REV-002 (`0af3261b41`); API-816-1/2, API-46-10, MSP-816-1/2
- Relevant solution revision IDs: SR-009a
- Relevant architecture-review revision IDs: ARCH-REV-007
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: API-REV-001, API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: CRR-003 implementation `Pass`; CRR-004 failure origin pre-existing (FU-006..009)
- Current authoritative result: test-code review `Pass`
- What changed in the review result and why:
  - The assertions prove Contract A (`detail` null for a paired caller) and Contract D. A stale Reinstall offer is refused with the files and vault unchanged, and the same version then restores in place.
  - They also prove the phone row is name + reason only, with no launch or listing request.
  - The tests reuse the listing harness and the probe's `runCase`, and run on isolated nodes.
  - The evidence matches: `API-02-listing.log` 21/21, and `API-03-focused`/`default` MSP-816-1/2 `Pass`.
  - No rerun was needed.
- Supported product scenario / material-premise basis changes: none. UC-001/003/007/013/014 are reproduced through the DEC-007 stand-in for the pre-cut state.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: none. Non-blocking note N-1: the probe's case index calls MSP-816-1 "guidance only", which is stale against the Phone Row's "no instruction".
- Material score or classification changes: none. Still Medium / High.
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - FU-006..009 still name the broad-suite failures.
  - AC-010/011/013 and the docs sync (`autobyteus-web/docs/applications.md`) belong to delivery.
