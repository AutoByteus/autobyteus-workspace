# Round 16 · The user-file ETag cases stop depending on the timestamp tick; the stale-ETag question answered

## Document Status

- Status: **Approved** (SR-001, 2026-12-15). Approved by the Solution Designer under the user's standing "urgent first" rule (DEC-001). The user has been told and may say no.
- Task **autobyteus-111** (part of autobyteus-98). Base origin/personal `ef1543f079`.
- Evidence: investigation-notes.md E1–E6.

## Problem And Desired Outcome

- **The flake:** the seven "same-size, same-mtime rewrite gets a new ETag" route cases fail at random. Their in-place step is told apart only by the change time, which the kernel sets in ticks, so two steps in one tick look identical (E1, E2).
- **The question:** real rewrites in one tick can give the same ETag, and a client can then get 304 for stale bytes (E3). That defect was reported at once and is **autobyteus-113** (E4).

Desired:
- the route cases pass every time;
- each part of the version that tells rewrites apart is pinned with times the test sets;
- the same-tick case is left to autobyteus-113, named in the test, not hidden;
- no src change.

## Stakeholders, Actors And Outcomes

- Every role running the server unit suite.
- The user, through autobyteus-113.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Test · Changed | Unit suite, any machine | Route ETag cases flaky (E1) | Pass every time: the in-place step leaves the tick of the version before | Supported Normal Scenario · 111 done-when (1) |
| UC-002 | Test · Added | Unit suite | No case pins each version part alone (E5) | A test-built stat proves that mtime, ctime and inode each change the ETag | Supported Normal Scenario · 111 done-when (1), (2) |
| UC-003 | Test · Preserved | Unit suite | A changed file gets a new ETag, in place or replaced, through every route | Unchanged assertions | Supported Normal Scenario · 111 done-when (2) |
| UC-004 | Product question | Records | Unanswered | Answered YES with evidence; reported as autobyteus-113 | 111 done-when (3) · E3, E4 |

### Rejected Or Unclear Scenarios

- **Fixing the same-tick defect here:** forbidden by the Task. It is autobyteus-113.
- **A stand-in that makes same-tick rewrites look distinct:** it would hide 113.
- **Retries or skips:** they do not make the cases deterministic.

## Scope Guardrail (Mandatory)

### In Scope

- `autobyteus-server-ts/tests/unit/api/rest/user-files/user-file-routes.test.ts`

### Out Of Scope

- Any src file (113 owns the product change).
- Other tests, including `user-file-ranges.test.ts`.
- Rule files.

### Non-Goals

- Choosing 113's fix.

### Preserved Behavior Boundary

- Every existing `expect` in the file stays. Only how the in-place step reaches a later tick changes, plus one added case.

### Prerequisites

- None beyond `pnpm exec prisma generate` and `pnpm prepare:shared`, as at the base.

### Review Authority

- Standing user rule (DEC-004): architecture review and independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001, UC-003 | In the route cases, the in-place rewrite keeps the test's whole-second mtime. It repeats `utimes` until the file's change time differs from the version before. The wait is bounded by a deadline and followed by an assertion that the change time moved. The replaced step is unchanged. A comment names the tick fact and autobyteus-113 for the same-tick case. | E2, E6 · DEC-002 |
| REQ-002 | UC-002 | One added case serves the file through the real `sendUserFile` with a stat the test builds. The same stat gives the same ETag. A change of `mtimeMs`, of `ctimeMs` or of `ino` alone gives a new ETag. | E5, E6 · DEC-003 |
| REQ-003 | UC-003, UC-004 | No src change. Every existing assertion is unchanged. The records answer the question with evidence and name autobyteus-113. | E3, E4 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 · UC-001 | The file alone passes ≥ 30 consecutive runs here, where the base failed 1–4 per run (recorded). The whole server unit suite, run ≥ 3 times, has none of the file's cases among its reds. | Repeated runs |
| AC-002 | REQ-001–002 · UC-001 | On an ordinary machine: the file passes repeatedly where times are fine-grained (here, a temporary folder on the workspace mount through `TMPDIR`). It also passes as an unprivileged uid with no capabilities. Both are recorded. | Runs |
| AC-003 | REQ-001–002 · UC-002, UC-003 | The `versionOf` mutations, each reverted, are caught in every run of 3: without ctime, without inode, without mtime. Removing the wait brings the flake back (recorded). | Mutations |
| AC-004 | REQ-003 · UC-004 | `git diff --stat` against the integrated base lists only the test file and ticket records, with 0 src paths. The diff removes or alters no existing `expect`. `tests/unit/api/rest/user-files` passes. The server typecheck stays at its baseline. The unit suite equals the base apart from these cases (other known reds listed by name). Module-cycle check: 0 new pairs. The records cite SD-01 and autobyteus-113. | Diff, suites, graph |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- Comments name the tick fact and autobyteus-113.

## Data Continuity And Acceptable Loss

Not applicable.

## External Contracts And Dependencies

None.

## Supplemental Artifacts

None.

## Assumptions

- As in investigation-notes (the deadline on second-granularity filesystems).

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | Standing user rule "urgent first": the file is red on the base. Task autobyteus-111's direction, constraints and done-when are adopted verbatim. The question was answered first and reported at once (autobyteus-113). | User; Task 111 · Decided |
| DEC-002 | Route cases: the in-place step waits until the real change time leaves the tick of the version before. User space cannot set ctime, so this is the only way real files become tell-apart without a stat stand-in. It keeps the route cases on real files and every route, and it does not pretend that same-tick rewrites differ. | Solution Designer · Decided |
| DEC-003 | Add one case with a test-built stat through the real `sendUserFile`: "the timestamps controlled by the test" in full. It pins each version part deterministically, which the route cases cannot do for the inode (E5). | Solution Designer · Decided |
| DEC-004 | Standing user rule: architecture review and code review, "no matter how small". | User · Applies |
| DEC-005 | Standing user rule: finalize without asking once reviews and validation pass; no release. Per Task 111: re-fetch before the merge, and tell the Project Task Manager the merge commit so autobyteus-16 can be updated. | User; Task 111 · Applies |

## Traceability

- UC-001 → REQ-001 → AC-001, AC-002
- UC-002 → REQ-002 → AC-003
- UC-003 → REQ-001, REQ-003 → AC-003, AC-004
- UC-004 → REQ-003 → AC-004

## Architecture Phase Input

- DEC-002, DEC-003, E6.

## Readiness Check

### Content Ready For Approval

- The question is answered and reported. The fix is shown feasible (E6).

### Approved Basis Ready For Design

- Yes. SR-001.
