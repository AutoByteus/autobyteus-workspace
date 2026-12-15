# Round 14 · The unreadable-folder and system-folder tests stop depending on the machine

## Document Status

- Status: **Approved** (SR-001, 2026-12-15). Approved by the Solution Designer within the user's standing "urgent first" rule (DEC-001); the user is informed and may say no.
- Task **autobyteus-109** (part of autobyteus-98). Base origin/personal `6e92767800`.
- Evidence: investigation-notes.md E1–E5.

## SR-003 Amendment (2026-12-15, base moved) — supersedes the rows it names below

- **Fact.** origin/personal moved to `21ca4244b7` (autobyteus-27, Computer Engine on Linux). Its commit `71f7cdc9c0` (verified on personal) already changed `tests/unit/computers/computer-folder-refusals.test.ts`: the real `/System` assertion runs only on macOS (`if (process.platform === "darwin") …`, :88), and the platform policy, including macOS's `/System` exclusion, is tested on simulated folders through its own `vi.mock("node:fs/promises")` (:12–14, :103–133). `src/computers/computer-folder-refusals.ts` is unchanged by it. At the tip the file passes 10/10 here (implementer IMP-15b, IMP-15e).
- **REQ-002 / UC-002:** satisfied by the base; no change by this ticket. The real case keeps its tests (done-when (2)): `/dev` refused everywhere, real `/System` on macOS, the macOS never-list on simulated folders.
- **AC-003:** dropped (its old-base evidence stays in the ticket as history).
- **AC-004** now reads: `git diff --stat` against the integrated base lists only `tests/unit/agent-package-definitions/unreadable-package-root.test.ts` plus ticket records; 0 src paths; every pre-existing `expect` in it unchanged; `tests/unit/agent-package-definitions` and `tests/unit/computers` pass; the server unit suite equals the base apart from that file's 2 cases (other known reds by name); module-cycle check 0 new pairs.
- **AC-001, AC-002, REQ-001, REQ-003, DEC-002** unchanged. **DEC-003** withdrawn (no `/System` stand-in).
- Approved by the Solution Designer within the same rule: the Task's done-when is met with less change; no intended behavior changes.

## Problem And Desired Outcome

Two test files read facts of the machine: one makes a folder unreadable with `chmod`, which root ignores (E1); the other expects macOS's `/System` to exist (E3). They fail as root and on Linux respectively.

Desired: each test stands in its machine fact only where the machine lacks it; both pass in the build container (root, Linux) and on an ordinary machine; the real cases keep running where the machine has them; no src change.

## Stakeholders, Actors And Outcomes

- Every role running the server unit suite.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Test · Changed | Unit suite as root | unreadable-package-root 2 fail (E1) | Pass, with an EACCES stand-in | Supported Normal Scenario · 109 done-when |
| UC-002 | Test · Changed | Unit suite on Linux | computer-folder-refusals `/System` fails (E3) | Pass, with a `/System` stand-in | Supported Normal Scenario · 109 done-when |
| UC-003 | Test · Preserved | Unit suite as an ordinary user / on macOS | Real chmod; real `/System` | Unchanged (stand-ins inactive) | Supported Normal Scenario · E4 |

### Rejected Or Unclear Scenarios

- Skipping the cases as root or on Linux: the done-when asks them to pass with a stand-in.
- Any change to the refusal or unavailability rules: excluded.

## Scope Guardrail (Mandatory)

### In Scope

- `tests/unit/agent-package-definitions/unreadable-package-root.test.ts`, `tests/unit/computers/computer-folder-refusals.test.ts`, and test support they use (a new helper under `tests/helpers/` is acceptable).

### Out Of Scope

- Any src file; other tests; rule files (incl. 83 FU-014's TESTING.md idea).

### Non-Goals

- Running the suite as a non-root user.

### Preserved Behavior Boundary

- Every assertion of both files unchanged; only how the machine fact is provided changes.

### Prerequisites

- None (the unreadable file needs `pnpm prepare:shared` to load, as at the base).

### Review Authority

- Standing user rule (DEC-004): architecture review and independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001, UC-003 | The unreadable-folder test decides by a probe whether this process can read a folder with no permissions. Only then, while the folder is "unreadable", reads of that folder through `fs.promises` fail with `EACCES` as POSIX 0o000 would (listing/opening the folder or anything below; stat/lstat/access/realpath of anything below), and are restored when the test makes it readable again. Otherwise the real `chmod` decides. | E1, E2, E4 · DEC-002 |
| REQ-002 | UC-002, UC-003 | The refusals test stands in macOS's `/System` with a test-owned folder (for `realpath` and `stat`) only where the machine has no `/System`; on macOS the real folder decides. | E3, E4 · DEC-003 |
| REQ-003 | UC-001–003 | No src change; every existing assertion unchanged; the real cases (real chmod refusal for an unprivileged user; `/dev` refused on every machine; real `/System` on macOS) still run where the machine has the fact. | E4 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001 · UC-001 | As root here: unreadable-package-root 2/2; base 2 failed (recorded). Removing the stand-in makes both fail again here (mutation). | Run; base; mutation |
| AC-002 | REQ-001 · UC-003 | As an unprivileged user (e.g. API/E2E's unprivileged run, or `setpriv`/`su` to a non-root uid): 2/2 with the stand-in **inactive** (the probe says permissions work; record it), i.e. the real chmod path decides. | Run as non-root |
| AC-003 | REQ-002 · UC-002 | Here (Linux, no `/System`): computer-folder-refusals 7/7; base 1 failed (recorded); removing the stand-in fails the `/System` case again. Show the stand-in is inactive where `/System` exists (a probe or a run with a test-owned `/System` absent-check), recorded. | Run; base; mutation; probe |
| AC-004 | REQ-003 | `git diff --stat` against the base lists only the two test files (and a helper, if added) plus ticket records; 0 src paths. Every pre-existing `expect` in both files is unchanged (diff shows none removed or altered). `tests/unit/computers` and `tests/unit/agent-package-definitions` pass; server unit suite equals the base apart from the 3 fixed cases (other known reds by name). Module-cycle check: 0 new pairs. | Diff, suites, graph |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- Each stand-in has a comment naming the machine fact and where the real case runs.

## Data Continuity And Acceptable Loss

Not applicable.

## External Contracts And Dependencies

None.

## Supplemental Artifacts

None.

## Assumptions

- None beyond E5.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | Standing user rule "urgent first": tests red on the base. Task autobyteus-109's done-when and constraints adopted verbatim; the user was told and may say no. | User; Task 109 · Decided |
| DEC-002 | Unreadable folder: a probe-gated EACCES stand-in on `fs.promises`, which every reader in that code goes through (E2); the real chmod remains the decider wherever permissions work. | Solution Designer · Decided |
| DEC-003 | `/System`: a module mock of `node:fs/promises` in the refusals test (the module binds `realpath`/`stat` by name), mapping only `/System` and only where the machine has none. | Solution Designer · Decided |
| DEC-004 | Standing user rule: architecture review and code review, "no matter how small". | User · Applies |
| DEC-005 | Standing user rule: finalize without asking once reviews and validation pass; no release. Per Task 109: re-fetch before the merge; tell the Project Task Manager the merge commit, so autobyteus-16 can be updated. | User; Task 109 · Applies |

## Traceability

UC-001 → REQ-001 → AC-001; UC-002 → REQ-002 → AC-003; UC-003 → REQ-001–003 → AC-002, AC-003, AC-004.

## Architecture Phase Input

- DEC-002, DEC-003, E5.

## Readiness Check

### Content Ready For Approval

- Both causes found; both stand-ins shown feasible (E5).

### Approved Basis Ready For Design

- Yes. SR-001.
