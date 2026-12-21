# Implementation Revision Record

## Revision Index

| Revision | Trigger | Findings | Classification | Related | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, [design-review-report.md](design-review-report.md), round 3 | N/A (baseline); includes AR-007 | Initial Baseline | SR-001–003, ARCH-REV-001–003; CRR/API-REV/DR N/A | Ready for independent code review |
| IR-002 | Code Reviewer, [failure-origin report](code-review-report.md), round 2 | APIF-001, CR-002, CR-001 | Local Fix | SR-004 requirements / SR-003 design, ARCH-REV-003, CRR-001 → CRR-002, API-REV-001, DR N/A | Implementation checks pass; return to Code Reviewer |
| IR-003 | Architecture Reviewer, [design review](design-review-report.md), round 6 | user decisions DEC-012/013, AR-008/009 | Revised requirements and design | SR-005–008, ARCH-REV-004–006, CRR-003, API-REV-001/002 checkpoint, DR N/A | Ready for independent source review; compiled iOS demo check pending safe load |
| IR-004 | Delivery Engineer, [DR-001](release-deployment-report.md) | Five conflicts; CR-003/004/005 | Local Fix | SR-007–009, ARCH-REV-006, CRR-004/005, API-REV-003, DR-001 | Ready for independent integration review; FU-006 reported |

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

### IR-003 — One active runtime, no previous-version action

- Trigger: [ARCH-REV-006](architecture-review-revision-record.md) Pass on design SR-008 after AR-009 in ARCH-REV-005. Prior implementation IR-002 passed CRR-003. The user changed scope after that pass: [SR-006/007](solution-revision-record.md), DEC-012 and DEC-013. Medium / High unchanged. API-REV-001 APIF-001 repair preserved; API-REV-002 paused for scope, not a validation result. DEC-011/SR-005 mandatory evidence unchanged. DR N/A.
- UC-002/003/004/009, REQ-003/006/012/013, AC-004–006/012/016: tests 6614eb7324; server 03442bd20e removes the second Grok path, prior copy/action and image memory from the catalog, node installer, state reader/writer, installer port, status and GraphQL. Only a failed check skips Update. The command queue prunes obsolete folders before an install and at startup, protecting the initially active store copy. A replaced Node-runner folder delays private Node removal, including with another active runner and changed pin (AR-009).
- 5d7a771792 and aa38fcb49d remove the action from the web row, manager, presentation, composable, texts, operations, generated client, demo and docs. 4a30371c3e comment. API/E2E adapted its container helper and suite at 9a8fb125bc. No old npm fixture. No implementation change to the Docker build, turn paths or user-install commands.
- [Implementation checks](implementation-handoff.md#checks-run) IMP-37–56: 23 red before → 156 server, 38 web, 8 demo source and 1 schema check green, keyboard and layout checked at both widths. Type and repository gates pass. Pending compiled iOS demo build at safe load (IMP-56), independent review, real image recreation and remaining API/E2E checks. RK-001 and FU-004 still apply. No merge or release. UC-010/REQ-011/AC-014–015: one beta after validation and merge, new user-action text and published image checks in handoff.

### IR-004 — Integrate the authentication changes with the runtime row

- Delivery [DR-001](delivery-revision-record.md), [integration report](release-deployment-report.md): Local Fix after [CRR-004/005](code-review-revision-record.md) and [API-REV-003](api-e2e-revision-record.md) passed before the base refresh. SR-007 user scope, SR-008 design, ARCH-REV-006 Pass. SR-009 clarifies DEC-015 only. Medium / High unchanged. No revised design or persisted-data rule.
- eda121ce6c integrates 673baca1f7 into the ticket, preserving auth selection, async status reads and Switch while removing the previous-version action and preserving failed checks (UC-002–004/008/009, REQ-003/004/006/012 and AC-004–006/008/012). 4ac3a41ebc addresses CR-003–005 (dead import, Computers doc, catalog). No other product change after the merge.
- [Integration plan and results](implementation-handoff.md#ir-004-integration-plan-and-results), IMP-57–80: affected implementation checks, types, strict graph, generated client, compiled demo and rendered controls pass. One unrelated architecture assertion fails for incoming NAS-83–89 (FU-006; IMP-62/63, sent to Task Manager). No waiver. No real CLI, Docker, live account or API/E2E validation here.
- Next: independent delta review, then integrated affected executable checks by API/E2E. RK-001 remains unproven. No push, target merge or release. Delivery retains both-architecture pre-merge build_only and the single beta with its published-image checks (REQ-011, AC-014/015).
