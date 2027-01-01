# Implementation Revision Record — autobyteus-1070

## Revision Index

| Revision ID | Triggering role / report / round | Finding IDs | Classification | Related revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, [report](design-review-report.md), round 2 Pass | N/A | Initial Baseline | SR-002, ARCH-REV-002; CRR, API-REV, DR: N/A | Ready for Code Review |
| IR-002 | Code Reviewer, [report](code-review-report.md), CRR-001 | CR-001 | Local Fix | SR-002, ARCH-REV-002, CRR-001; API-REV, DR: N/A | Ready for re-review |

## IR-001 — Carry every eligible notice with the input, including a wake

- Prior result: N/A. Current: implemented in `codex/autobyteus-1070-notices-together` through `7ea05b8506`; [implementation handoff](implementation-handoff.md) and source are authoritative. Initial baseline, no triggering findings.
- Reason: the restored run received at most one waiting notice per message and none with a restart wake. REQ-001–005, QR-001, UC-001–009, AC-001–008 (including the clarified AC-007).
- Delta: `d3ac8c3199` reproduces it. `72b6ca2319` changes the core tag, native ingest order and old-pair replay rule together. `b7d3173523` changes AgentRun input, ordered take/settle, row ledger, poster metadata and configured member handling. Tests and fixtures plus module/catalog docs through `7ea05b8506`; no migration or separate first turn.
- Local validation: IMP-01 failed all three targeted cases before the fix; IMP-06 passed all 81 including those cases. Fixture failures in IMP-05 and IMP-14 corrected and rerun in IMP-06 and IMP-16. Fixed-time replay covered on both writers, conversation-order 85 passed, native accepted history 2 passed, builds, both baseline typechecks and project gates passed. See the linked checks for commits and evidence.
- Next: Code Review (Medium / High). R-1 and AC-007 app inspection remain for API/E2E: real runtime first input and restart, not just backend doubles, writers or harnesses.

## IR-002 — A busy skill post and a preface cannot take the same change

- Trigger: Code Reviewer, [report](code-review-report.md) and [record](code-review-revision-record.md), CRR-001 / CR-001 High, scenario SC-1. Local Fix on IR-001. SR-002, ARCH-REV-002; API-REV and DR N/A.
- Prior: Fail on IR-001 (`613a8f5c8b`). Current: ready for independent re-review. UC-003 / AC-004 and UC-005 / AC-006, REQ-003. One save starts both passes. Previously each could compute the same diff before either reserved it, even if the other had fully settled by the time the read finished.
- Delta from `bcc057f7e8`: `3e4a622f34` reproduces the duplicate and lost edits, `d6caa10ba1` shares a claim before reads and a single settlement in SkillUpdateNoticeService. Rotate the pending set before reading so a second edit to the same skill survives. Merge back failures and returns. `e7b4f606b9` strengthens the two integration suites (tool-list-update-service, skill-update-notice-service). No changes outside that service, its tests and ticket documents.
- Validation: IMP-26 reproduced all three failures. IMP-28 passed 90 tests, including the busy save, both idle and busy follow-on edits and retries. IMP-29 reran the reviewer's two new-behavior probe variants: exactly one tool and one skill in 100/100 immediate and 100/100 delayed appends, compared with 78 and 72 duplicates before. See the [handoff](implementation-handoff.md) for gates and reuse.
- Next: Code Review, Medium / High confirmed. Probe uses a fake runtime; R-1 and real app inspection still require API/E2E.
