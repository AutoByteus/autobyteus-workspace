# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
|---|---|---|---|---|---|
| IR-001 | Architecture Reviewer / design-review-report.md / round 2 | N/A | Initial Baseline | SR-013, ARCH-REV-002 | Implemented, ready for independent source review |
| IR-002 | Code Reviewer / code-review-report.md / round 1 | CR-001, CR-002, CR-003, CR-004 | Local Fix | SR-013, ARCH-REV-002, CRR-001 | Ready for independent source re-review |
| IR-003 | API/E2E / API-REV-001; Code Reviewer / round 3; Architecture Reviewer / round 4 | API-F-001, CR-005, AR-010, AR-011 | Design Impact rework | SR-014–017, ARCH-REV-003/004, CRR-002/003, API-REV-001, DR N/A | Ready for independent source review |

## Revision Entries

### IR-001 — Ask the user in an agent’s chat

- Trigger: architecture pass, round 2 (`design-review-report.md`); no implementation rework finding. Prior authoritative result N/A.
- Classification: Initial Baseline, Large / High confirmed. Related solution SR-013 and architecture ARCH-REV-002. CRR, API-REV and DR: N/A.
- Basis: requirements UC-001–015, AC-001–018. Initial implementation on fedacb1883, code and tests 8c1c3343e5 + 0ceab1a9ea + 1fba2a056c. AR-008/009 handled per review. No change to intended behavior.
- Delta: shared action parser, server tool availability, persistence, waiting list and delegated status; web sender outcomes, answer formatting, cards, hands and history positioning. See `implementation-handoff.md` for trace, module dispositions and checks IMP-01 through IMP-14.
- Current result: implementation checks passed. Route to Code Reviewer. Limits: live provider, independent API/E2E, multi-node, real device and integrated delivery checks outstanding. No release.

### IR-002 — Waiting away from chat and reading earlier history

- Trigger: Code Reviewer, `code-review-report.md` / `code-review-revision-record.md`, implementation review round 1, Full Review, CRR-001. Prior result: IR-001 at 268d5fa91b failed source review (Local Fix).
- Classification: Large / High confirmed; SR-013, ARCH-REV-002 unchanged. API-REV and DR: N/A.
- Delta from 4295d2fe09: e597300efe. CR-001: `LeftSidebarStrip` checks which chat is visible, not just selected (UC-005 / REQ-010). CR-002: mounted strip, four no-draft senders, box non-delivery and card position tests (UC-001/003/005/006/014, AC-005/006/008/016/017). A delayed page restored the pre-scroll position; `AgentConversationFeed` now measures just before the prepend for an open request. CR-003: sender comments and feed import. CR-004: server MCP and application module references.
- Checks: IMP-15–21 in `implementation-handoff.md`. Reproduced both regressions, 210 focused tests passed across 13 files; Chrome strip and pagination checks, both typechecks, guards, ticket cycles, catalog, licensing and hygiene passed. No baseline changes.
- Current result: Local Fix ready for Code Reviewer. Limits: component previews and sender fixtures, not a live multi-device or provider run. Independent API/E2E, integration and delivery remain outstanding. No release.

### IR-003 — End requests on archive and explain group refusals

- Trigger: API/E2E round 1, `api-e2e-execution-coverage-report.md` / `api-e2e-revision-record.md`, API-REV-001, API-F-001 (`MSP-1016-10`). Code Review round 3 (`code-review-report.md` / `code-review-revision-record.md`), CRR-003, CR-005, Design Impact. Prior result: IR-002 passed CRR-002, then failed paired validation. The earlier pass was superseded.
- Basis: SR-015 and SR-016, ARCH-REV-003 → ARCH-REV-004 (`design-review-report.md`, `architecture-review-revision-record.md`, round 4 Pass). AR-010 covered by the refusal contract; AR-011 Ownership Map wording corrected, one-hop guard unchanged. Evidence decisions SR-014 and SR-017. DR: N/A. Large / High confirmed.
- Delta from 88f20f66b7: df04640a72, D-15 / DS-008. UC-006/010 (REQ-011, AC-009): `DelegatedWorkGuard` notifies `UserActionRequests` after success, including local descendants only on archive. `UserActionRequestsFeed` follows reversible remote closure; `runHistoryRetiredRuns` drops the separate waiting-list inference. UC-016 (REQ-018, AC-019): per-run agent group guard, aligned failure messages in service, GraphQL and web.
- Checks: IMP-22–29, 239 focused tests passed including the previously failing archive-to-feed test. Typechecks, codegen, compiled demo, Chrome component interactions, guards and clean ticket checks passed. No probe edits.
- Current result: rework ready for Code Reviewer. Limits: local listeners and browser fixtures are not a paired client. API/E2E still needs `MSP-1016-10` unchanged, the related Team and delegation cases and the approved real-model checks (DEC-019). FU-005 remains out of scope. No release.
