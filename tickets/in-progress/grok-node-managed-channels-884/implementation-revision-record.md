# Implementation Revision Record

## Revision Index

| Revision | Trigger | Findings | Classification | Related | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, [design-review-report.md](design-review-report.md), round 3 | N/A (baseline); includes AR-007 | Initial Baseline | SR-001–003, ARCH-REV-001–003; CRR/API-REV/DR N/A | Ready for independent code review |
| IR-002 | Code Reviewer, [failure-origin report](code-review-report.md), round 2 | APIF-001, CR-002, CR-001 | Local Fix | SR-004 requirements / SR-003 design, ARCH-REV-003, CRR-001 → CRR-002, API-REV-001, DR N/A | Implementation checks pass; return to Code Reviewer |

## Revision Entries

### IR-001 — Native Grok on image nodes and prompt outcomes

- Prior authoritative implementation result and triggering rework findings: N/A. Current: implementation checks pass on the approved SR-003 design, ARCH-REV-003. Medium / High confirmed. See [implementation-handoff.md](implementation-handoff.md) for trace and checks.
- UC-001–009, REQ-001–010, QR-001. Initial baseline from 127a5beb90: channel and restart reproductions c983047624; shared channel policy, installer, process groups, seenImage, old-layout support, GraphQL and tests 119a736370 (including AR-007); Docker level 4 and image checks 6038b946d5; fixture corrections 25b1af6a81.
- 076a81f8d7 generated types and turn reproductions; aed133d8bb failure and compaction trigger ownership; 35cf23cf52 localized node contacts and row tests. Documentation a8a502fe7d; 7a5dadc997 and 4de5735244 installer isolation, source type and fixture hygiene. 8d285a3fa8 clarifies skip behavior in comments and docs.
- IMP-01–27 (including suffixes): initial red cases and failed setup retained, applicable rechecks pass. 305 server, 39 web and 45 Python tests after deduplication. No production type errors, no baseline increase, generated client current. Preview and dependency dispositions in handoff.
- Next: Code Reviewer. No merge or push. Independent executable coverage including test helper/level mounting, actual images and both real CLI lines still required. Signed-in Docker turn not proven (RK-001); disk growth FU-001 and eventual stable transition FU-002 remain.

### IR-002 — Refresh the row when a node changes its active copy

- Trigger: [CRR-002](code-review-revision-record.md), round 2, after [API-REV-001](api-e2e-revision-record.md) APIF-001 (05c, 05p). Prior result: CRR-001 Pass superseded by CRR-002 Fail. Local Fix, unchanged Medium / High. SR-004 requirements, SR-003 design, ARCH-REV-003. DR N/A.
- CR-002 (UC-004, AC-008 with AC-006): the scheduled-check guard discarded an image adoption event. At 257eed8752 the node status suite reproduces it. At d5ea0fe881 agent-runtime-status-composition forwards the event separately. AgentRuntimeStatusService replaces the obsolete check in its original scope (versions, or versions and account), invalidating pending results via the existing generation. No row or notification from the old check, no extra click or retry. Updated agent_runtimes.md.
- CR-001 (UC-002, REQ-009, AC-011): corrected the second list of contacts in web docs/settings.md to name xAI. No web source change.
- IMP-29: three failures before the fix. IMP-30: 84/84 after it including four adoption cases and ordinary-pass controls. IMP-31–34: catalog, license, hygiene and ticket module graph pass. IMP-35/36: both type gates passed, zero production errors, no baseline increase. See [handoff](implementation-handoff.md) for all receipts, graph disposition and impact.
- Next: independent delta review, then real image adoption and status rechecks by API/E2E. No independent pass claimed. Delivery still owns AC-014/015, one beta after validation and merge; RK-001 remains unproven.
