# Code Review Revision Record — autobyteus-1016

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review / IR-001 | N/A | Fail, Local Fix | CR-001, CR-002, CR-003, CR-004 |
| CRR-002 | `code-review-report.md` | Implementation Review / IR-002 | Fail, Local Fix | Pass | CR-001, CR-002, CR-003, CR-004 (all resolved) |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-001, API-F-001 | Pass | Fail, Design Impact | CR-005 |
| CRR-004 | `code-review-report.md` | Implementation Review / IR-003 | Fail, Design Impact | Pass | CR-005 (resolved) |
| CRR-005 | `api-e2e-test-review-report.md` | API/E2E Test-Code Review / API-REV-002 | Pass | Fail, Local Fix | CR-006 |
| CRR-006 | `api-e2e-test-review-report.md` | API/E2E Test-Code Review / API-REV-003 | Fail, Local Fix | Pass | CR-006 (resolved) |

## Revision Entries

### CRR-001 — First source review: the strip misses the agent he just left

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md`, no finding IDs
- Relevant solution revision IDs: SR-013
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail
- What changed in the review result and why: initial baseline on `268d5fa91b`. The strip's badge leaves out the last selected agent instead of the one on the screen (CR-001, High). Planned tests for the senders without a draft and for opening at the card are missing (CR-002, Medium). Two comments and two documents are stale (CR-003 and CR-004, Low).
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

None

- New or remaining finding IDs: CR-001, CR-002, CR-003, CR-004
- Material score or classification changes: initial score 9.5/10 overall; category 1 at 7, category 11 at 8, categories 8 and 10 at 9.5. Large / High confirmed.
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: live, two-node, phone and restart checks are with API/E2E; `docs/design-cases.md` conflicts with `origin/personal` over Case 98.

### CRR-002 — The four findings are fixed; source review passes

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md`, CR-001 to CR-004
- Relevant solution revision IDs: SR-013
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-001)
- Current authoritative result: Pass
- What changed in the review result and why: all findings are resolved in `e597300efe`. A new test also showed that the feed went back to the old place when he scrolled while an older page was read; that correction is right and touches only a chat with an open request.
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open, High | Resolved | IR-002 | `LeftSidebarStrip.vue` leaves the agent out only while `isWorkspacesActive`; `LeftSidebarStrip.waiting.spec.ts` mounts the real strip and stores and failed before the fix (IMP-15) |
| CR-002 | Open, Medium | Resolved | IR-002 | `draft: null` with four outcomes in the single-agent, Team, Org and peer specs; the feed places the card once, goes two pages back, keeps the reader's place and keeps the pages on the arrow (IMP-16, IMP-17) |
| CR-003 | Open, Low | Resolved | IR-002 | The comment stands above `returnDraft`; `acknowledge` says who shows a refusal; the import is tidy |
| CR-004 | Open, Low | Resolved | IR-002 | Both documents name the tool, its instructions and the exception for applications, as the code does |

- New or remaining finding IDs: None
- Material score or classification changes: categories 1, 8, 10 and 11 to 10; overall 10/10. Large / High unchanged.
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: live, two-node, phone and restart checks are with API/E2E; `docs/design-cases.md` conflicts with `origin/personal` over Case 98; `AgentConversationFeed.vue` is at 500 lines.

### CRR-003 — Archiving leaves the form open on a second device; the design is the origin

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 3
- Review scope: `N/A`
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md`, API-F-001, `MSP-1016-10`
- Relevant solution revision IDs: SR-013, SR-014
- Relevant architecture-review revision IDs: ARCH-REV-002
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-002)
- Current authoritative result: Fail, `Design Impact`
- What changed in the review result and why: AC-009 asks that the form goes on both devices after an archive. The design lets only the row go, and the code follows it. The review rounds before this one marked UC-010 `Confirmed` without looking at archive; that was visible in the source.
- Supported product scenario / material-premise basis changes: UC-010 is not met for archive

#### Prior Finding Resolution

CR-001 to CR-004 stay resolved.

- New or remaining finding IDs: CR-005 (High)
- Material score or classification changes: category 1 from 10 to 7. Large / High unchanged.
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: Team and Org runs and stopped runs below an archived one follow from the code and were not tested; the real-model cases wait for DEC-019.

### CRR-004 — Archive ends the request on every device; source review passes

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 4
- Review scope: `Full Re-Audit`
- Triggering role, report path, and finding or case IDs: implementation engineer, `implementation-handoff.md`, CR-005
- Relevant solution revision IDs: SR-015, SR-016; SR-014 and SR-017 (evidence decisions)
- Relevant architecture-review revision IDs: ARCH-REV-003, ARCH-REV-004
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, `Design Impact` (CRR-003)
- Current authoritative result: Pass
- What changed in the review result and why: the design now ends a request when its run is put away, and the code does it at the one guard that every archive and delete passes. "Archive all runs" of an agent uses the same guard and says why a run stays.
- Supported product scenario / material-premise basis changes: UC-010 is met again for archive; UC-016 is new

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-005 | Open, High | Resolved in the source; the paired check is still to run | SR-015, SR-016, ARCH-REV-004, IR-003 | `DelegatedWorkGuard.guard` tells `runsPutAway` after a successful archive (the run and its subtree) or delete (the run); `UserActionRequests` drops them and the feed sends the shorter list. All callers of the catalogs' archive and delete pass the guard. `user-action-requests-feed.test.ts` failed before and passes now for Agent, group, Team and Org (IMP-22) |

CR-001 to CR-004 stay resolved.

- New or remaining finding IDs: None
- Material score or classification changes: category 1 from 7 to 10; overall 10/10. Large / High unchanged.
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: `MSP-1016-10` unchanged and its Team and stopped-delegate variants; the real-model round (DEC-019); FU-005; `docs/design-cases.md` conflicts with `origin/personal`.

### CRR-005 — The new tests prove the behavior; their phone cases are not described

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: Proportional API/E2E test-code review, round 1
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md`, API-REV-002
- Relevant solution revision IDs: SR-016; SR-014 and SR-017 (evidence decisions)
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001, API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-004, source review)
- Current authoritative result: Fail, `Local Fix` owned by API/E2E
- What changed in the review result and why: first review of the durable tests of both API/E2E rounds. Assertions, isolation, placement and catalog pass. The 14 `MSP-1016-*` cases have no description, unlike the other tickets' cases.
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

CR-005 is confirmed resolved at run time: `MSP-1016-10`, unchanged, and `MSP-1016-12` to `-14` pass in API-REV-002. CR-001 to CR-004 stay resolved.

- New or remaining finding IDs: CR-006 (Low)
- Material score or classification changes: None; the source review's Pass (10/10) stands. Large / High unchanged.
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: None in the tests. `MSP-1016-5` shares its stack with the 996 cases; run together they pass (`evidence/CRR-005-996-stack.txt`).

### CRR-006 — The phone cases are described; the test review passes

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: Proportional API/E2E test-code review, round 2
- Triggering role, report path, and finding or case IDs: API/E2E engineer, `api-e2e-execution-coverage-report.md`, API-REV-003, CR-006
- Relevant solution revision IDs: SR-016; SR-014 and SR-017 (evidence decisions)
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-002, API-REV-003
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail, `Local Fix` (CRR-005)
- Current authoritative result: Pass
- What changed in the review result and why: the headers of the four phone files now say what each of the 14 cases proves. Only comments changed.
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-006 | Open, Low | Resolved | API-REV-003 | Diff `ccab142446..923de8af4b` adds comment lines only; each description compared with its case and AC |

CR-001 to CR-005 stay resolved.

- New or remaining finding IDs: None
- Material score or classification changes: None. Large / High unchanged.
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: FU-005; `docs/design-cases.md` conflicts with `origin/personal` (`28b6700cb9`), where Case 98 is already another case.
