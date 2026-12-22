# Handoff Summary — autobyteus-512

## What is delivered

`search_memory` (FU-004 of Task autobyteus-512, SR-005) now answers in two groups:

- `semantic`: what was learned, from every agent's semantic memory and the global one. At most five documents, one
  section each, each result naming its `owner`.
- `episodic`: past work, the same runs, order and fields as before.

An optional `memory_type` searches only one of the two.

- Task size `Medium`, architectural risk `High`, reviewed route (architecture review, source review CRR-003, API/E2E
  API-REV-002 at 96%, test-code review CRR-004).

## Integrated state

- Ticket branch `codex/autobyteus-512-memory-searches`; validated head `7ac93b8db1`.
- Merged `origin/personal` `2adb47d78c` as `7367f6469e`, no conflict.
- Rerun plan passed: [evidence/delivery/DLV-01-integrated-rerun.txt](evidence/delivery/DLV-01-integrated-rerun.txt).
  The only reds are the two recorded before the merge (FU-001, FU-003).

## Verification

Judged from the evidence: every critical acceptance criterion is directly proven. No user check was needed. The table is
in [release-deployment-report.md](release-deployment-report.md#verification).

## Good to know

- On a node with the embedding model, the first search starts background indexing of all semantic documents, once; about
  four minutes for this node's 1,523 sections. Searches work by words meanwhile and say so.
- With auto-approve off, Claude asks before opening another agent's lesson, as it does for an earlier journal. Codex
  does not ask.
- AC-007 (a fresh agent opens the predecessor's journal) rests on one live run of one model, plus stub runs.
- Accepted by Ryan: any agent on this node can get parts of any other agent's notes (requirements, QR-001).

## Open items

- FU-002 and FU-004 ([follow-ups.md](follow-ups.md)) are not urgent and not sent yet; the Solution Designer sends them.
  FU-001 and FU-003 are already Tasks (autobyteus-827 part B, autobyteus-894).
- Asked of Ryan by the code reviewer, not blocking: whether a search should show more than one section of the same
  document. Delivered as approved, one per document (REQ-003). A yes becomes a follow-up.

## Release

Published: beta `v1.5.20-beta.9` (tag on `29e970cd9c`), by DEC-010. No stable release and no update of running nodes.
Notes: [release-notes.md](release-notes.md). Details: [release-deployment-report.md](release-deployment-report.md).
