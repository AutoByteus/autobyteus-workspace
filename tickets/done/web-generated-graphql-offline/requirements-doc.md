# Round 17 · The generated-GraphQL check runs offline where the pinned pnpm is present

## Document Status

- Status: **Approved** (SR-001, 2026-12-15). Approved by the Solution Designer under the user's standing "urgent first" rule (DEC-001). The user has been told and may say no.
- Task **autobyteus-112** (part of autobyteus-98). Base origin/personal `a4048795bb`.
- Evidence: investigation-notes.md E1–E5.

## Problem And Desired Outcome

- **The problem:** the check that `autobyteus-web/generated/graphql.ts` is current fails offline. The cause is a test defect, not the network (E2, E3). The check runs with a scratch `HOME`, which hides the caller's corepack cache, so corepack re-downloads the pinned pnpm even where the machine has it.
- **Desired:**
  - The check runs wherever the pinned pnpm is present, online or offline: in the isolated build container and on an ordinary machine.
  - A stale generated file and a changed schema still fail it.
  - Where the pinned pnpm is truly missing and there is no network, it fails with the cause named, not silently skipped.

## Stakeholders, Actors And Outcomes

- Every role running the server suite.
- The user's rule that a stale generated file must still fail somewhere.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Test · Changed | Server suite offline, pinned pnpm cached (build container, a laptop offline) | Fails: corepack tries to download (E2, E3) | Passes | Supported Normal Scenario · 112 done-when (1) |
| UC-002 | Test · Preserved | Server suite online | Passes, downloading into scratch each run | Passes, using the caller's cache | Supported Normal Scenario |
| UC-003 | Test · Preserved | Stale generated file, or a changed schema | Fails "out of date" (online only) | Fails, online and offline | Supported Normal Scenario · 112 done-when (2) |
| UC-004 | Test · Preserved | Offline, pinned pnpm not present | Fails: download error | Fails with corepack's message naming the cause | Environment limit · DEC-003 |

### Rejected Or Unclear Scenarios

- **Skipping when offline:** the check can run offline, so a skip would weaken it.
- **Changing the pin or the codegen script:** forbidden or out of scope. The script is the developers' `codegen:check` too.
- **Dropping the scratch `HOME`:** that isolation from user config is kept.

## Scope Guardrail (Mandatory)

### In Scope

- `autobyteus-server-ts/tests/architecture/others/web-generated-graphql-current.test.ts`

### Out Of Scope

- `autobyteus-web/scripts/codegen-local.mjs`, any src file, pins, lock files, workflows and rule files.

### Non-Goals

- Unifying the two pnpm pins (FU-001).

### Preserved Behavior Boundary

- Every existing `expect` stays. Only the child's environment gains corepack's cache folder and network switch.

### Prerequisites

- None (`prisma generate` and `prepare:shared`, as at the base).

### Review Authority

- Standing user rule (DEC-004): architecture review and independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001–003 | The check's child environment gets `COREPACK_HOME`, computed from the caller's environment by corepack's own rule: `COREPACK_HOME`, else `XDG_CACHE_HOME`/`LOCALAPPDATA`/`~/.cache` (`AppData/Local` on Windows) + `node/corepack`. It also gets `COREPACK_ENABLE_NETWORK` when the caller set it. `HOME` and `TMPDIR` stay scratch. A comment states why. | E2, E4 · DEC-002 |
| REQ-002 | UC-003, UC-004 | No skip. The case's two halves (current passes; changed schema fails "out of date") are unchanged. Where the pinned pnpm cannot be had, the case fails with the child's output, which names the cause. | E4 · DEC-003 |
| REQ-003 | All | No src, script, pin or lock change. Every existing assertion is unchanged. | Task constraints |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001 · UC-001 | Offline (`unshare --net`) as root here: passes ≥ 3 runs; base fails with corepack's download (recorded). Offline as uid 65534 without capabilities, with its own cache holding pnpm 10.28.1: passes, once with the cache under `HOME` and once under `XDG_CACHE_HOME` only. In the isolated validation runner with its corepack cache primed: passes. | Offline runs |
| AC-002 | REQ-001 · UC-002 | Online: passes. | Run |
| AC-003 | REQ-002 · UC-003, UC-004 | Offline with the generated file made stale (reverted): fails "out of date". Offline with an empty `COREPACK_HOME`: fails with corepack's message in the assertion output. The changed-schema half is asserted in every passing run. | Mutation; runs |
| AC-004 | REQ-003 | `git diff --stat` against the integrated base lists only the test file and ticket records, with 0 src, script, pin or lock paths. No existing `expect` is altered. The server typecheck stays at its baseline. The unit suite equals the base apart from this case (other known reds listed by name). Module-cycle check: 0 new pairs. | Diff, suites, graph |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- The comment names the cause (scratch `HOME` hides the corepack cache).

## Data Continuity And Acceptable Loss

Not applicable.

## External Contracts And Dependencies

- Corepack's cache-folder rule (0.36.0). If corepack changes it, the forwarded `COREPACK_HOME` still points where the caller's corepack looked before. A changed default would show as an offline red, not a false pass.

## Supplemental Artifacts

None.

## Assumptions

- As in investigation-notes.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | Standing user rule "urgent first": the case is red on the base. Task autobyteus-112's direction, constraints and done-when are adopted verbatim. The answer to "test fix or environment limit" is: a test fix, with the environment limit only where the pinned pnpm is truly absent offline. | User; Task 112 · Decided |
| DEC-002 | Pass corepack's cache folder and network switch through, computed by corepack's rule. The scratch `HOME` (isolation from user config) is kept. | Solution Designer · Decided |
| DEC-003 | No skip when offline. The check can run offline, and the user's rule says a stale generated file must still fail. Where it truly cannot run, an honest red naming the cause is better than a silent skip. | Solution Designer · Decided |
| DEC-004 | Standing user rule: architecture review and code review, "no matter how small". | User · Applies |
| DEC-005 | Standing user rule: finalize without asking once reviews and validation pass; no release. Per Task 112: re-fetch before the merge, and tell the Project Task Manager the merge commit so autobyteus-16 can be updated. | User; Task 112 · Applies |

## Traceability

- UC-001 → REQ-001 → AC-001
- UC-002 → REQ-001 → AC-002
- UC-003, UC-004 → REQ-002 → AC-003
- All → REQ-003 → AC-004

## Architecture Phase Input

- DEC-002, DEC-003, E4.

## Readiness Check

### Content Ready For Approval

- The cause is shown, and the fix is shown feasible (E4).

### Approved Basis Ready For Design

- Yes. SR-001.
