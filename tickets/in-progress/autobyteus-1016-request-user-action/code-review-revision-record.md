# Code Review Revision Record — autobyteus-1016

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review / IR-001 | N/A | Fail, Local Fix | CR-001, CR-002, CR-003, CR-004 |
| CRR-002 | `code-review-report.md` | Implementation Review / IR-002 | Fail, Local Fix | Pass | CR-001, CR-002, CR-003, CR-004 (all resolved) |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review / API-REV-001, API-F-001 | Pass | Fail, Design Impact | CR-005 |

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
