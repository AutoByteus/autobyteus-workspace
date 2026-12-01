# Requirements Document

## Document Status

- Status: `Approved` for **Round A**. The later rounds' requirements are refined and approved when each round is reached.
- Current solution revision ID: SR-001.
- Requested by: `/project_task_manager`, Task autobyteus-685 (the founder: "Dispatch 685"; one Task for the small follow-ups).
- Approved by: the Solution Designer, within the Task's direction. The Task names each item's outcome, and the user is informed through the PM. Items R, F and G are the founder's decision and are not started.

## Scope Guardrail

- **In scope:** the items listed in `investigation-notes.md`, by round.
- **Out of scope:**
  - R, F and G until the founder decides;
  - 654 FU-009 (watch only);
  - the Org view's live stream (autobyteus-684);
  - any release.
- **Preserved:**
  - product behavior in the test-only rounds;
  - TESTING.md's isolation: every server under `env -i` with an allowlist, never the founder's data, test-vault keys only.

## Requirements: Round A (test code only)

| ID | Requirement | Basis |
| --- | --- | --- |
| REQ-A1 | `languageDetector.spec.ts` passes regardless of machine load: its Monaco import is not bound by the default 10 s hook timeout | 654 FU-008 |
| REQ-A2 | `remote-delegation-two-server.e2e.test.ts` RC-50 asserts the order the product defines (`participantMessageOrder`: newest first by `createdAt`, then by message id) and not the send order. It passes whether or not messages land in the same millisecond | 677 FU-004 |
| REQ-A3 | RC-12, RC-31 and RC-37 do not fail under load where their wait is load latency. RC-35 does not depend on an earlier case's state, or its dependence is named and it fails with a clear message rather than an undefined id | 677 FU-004 |
| REQ-A4 | `peer-runtime-switch-two-server.e2e.test.ts` waits for the raw trace it asserts on wherever it reads `activeRecords` right after a `receives` (PRS-01 line 349; also 420→426 and 436→446) | 677 FU-005 |

## Acceptance Criteria: Round A

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-A1 | A1 | The spec passes under induced load (load 80 or more) and quiet | A run log at the recorded load |
| AC-A2 | A2 | RC-50 passes when same-millisecond ties are forced (e.g. no spacing, or a stalled CLI), and its expectation is computed from the product's order rule | A run log; the case's code |
| AC-A3 | A3 | The whole `remote-delegation-two-server` file passes under induced load, or each remaining failure is classified by cause (TESTING.md) and recorded | Run logs with load |
| AC-A4 | A4 | PRS-01 and PRS-02 pass with 677's reproduction (the scripted CLI's answer delayed by 600 ms, an uncommitted fixture edit) and without it | Run logs |
| AC-A5 | all | No product code changes in Round A | Diff |
