# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
|---|---|---|---|---|---|
| IR-001 | Architecture Reviewer / design-review-report.md / round 2 | N/A | Initial Baseline | SR-013, ARCH-REV-002 | Implemented, ready for independent source review |
| IR-002 | Code Reviewer / code-review-report.md / round 1 | CR-001, CR-002, CR-003, CR-004 | Local Fix | SR-013, ARCH-REV-002, CRR-001 | Ready for independent source re-review |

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
