# Implementation Revision Record — autobyteus-1070

## Revision Index

| Revision ID | Triggering role / report / round | Finding IDs | Classification | Related revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, [report](design-review-report.md), round 2 Pass | N/A | Initial Baseline | SR-002, ARCH-REV-002; CRR, API-REV, DR: N/A | Ready for Code Review |

## IR-001 — Carry every eligible notice with the input, including a wake

- Prior result: N/A. Current: implemented in `codex/autobyteus-1070-notices-together` through `7ea05b8506`; [implementation handoff](implementation-handoff.md) and source are authoritative. Initial baseline, no triggering findings.
- Reason: the restored run received at most one waiting notice per message and none with a restart wake. REQ-001–005, QR-001, UC-001–009, AC-001–008 (including the clarified AC-007).
- Delta: `d3ac8c3199` reproduces it. `72b6ca2319` changes the core tag, native ingest order and old-pair replay rule together. `b7d3173523` changes AgentRun input, ordered take/settle, row ledger, poster metadata and configured member handling. Tests and fixtures plus module/catalog docs through `7ea05b8506`; no migration or separate first turn.
- Local validation: IMP-01 failed all three targeted cases before the fix; IMP-06 passed all 81 including those cases. Fixture failures in IMP-05 and IMP-14 corrected and rerun in IMP-06 and IMP-16. Fixed-time replay covered on both writers, conversation-order 85 passed, native accepted history 2 passed, builds, both baseline typechecks and project gates passed. See the linked checks for commits and evidence.
- Next: Code Review (Medium / High). R-1 and AC-007 app inspection remain for API/E2E: real runtime first input and restart, not just backend doubles, writers or harnesses.
