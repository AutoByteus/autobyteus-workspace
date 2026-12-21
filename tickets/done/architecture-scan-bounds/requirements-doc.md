# Whole-tree architecture scan cases get one named per-case bound sized to their measured work

## Document Status

- Status: **Approved** (SR-001, 2026-12-21; revised SR-004, 2026-12-21: the shrink-only typecheck baseline update the removal requires, IR-001 DI-001; revised SR-003, 2026-12-21: the removal of uncalled declarations in the two touched files that hold them, ARCH-REV-001 AR-001/AR-002, approved by the Solution Designer within the user's standing direction that unused code is removed and a touched file is checked as a whole file). The Solution Designer approved it within the Task's direction: the Task names the fix (a named per-case bound) and leaves the choice between a bound and a shared scan to the team. No user decision is needed.
- Task **autobyteus-144**: standalone, not part of autobyteus-98. Requested by /project_task_manager. Base origin/personal `2e9eb4e7d2`.
- Evidence: investigation-notes.md E1–E13.

## Problem And Desired Outcome

- **The problem:** architecture cases that read a whole source tree synchronously run under vitest's default 5 s case limit (E2). Their work grows with the repository and slows with the machine's load. One timed out at 18 s in a loaded round (E1), and the same case has been found three times (autobyteus-108, 111, 142). The bounds that exist are four different local forms, and most whole-tree cases have none (E3).
- **Desired:** every whole-tree architecture case carries one named bound, defined once and documented with its measurement. A loaded round no longer times out on this work, and no assertion changes.

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Test · Flaky under load | A ticket's full `test:unit` run on a loaded host | Whole-tree cases can pass 5 s and time out with no assertion failing (E1, E6: 4.8 s at normal load) | They finish within their bound; only a scan slower than 60 s times out (a case that never returns is not interrupted at any bound, E13) | Task text |
| UC-002 | Test · Changed | A developer writes a new whole-tree architecture case | Copies one of four local forms, or none (E3) | Imports the one named bound | Task direction ("named bound") |

### Rejected Or Unclear Scenarios

- A shared scan for all cases: rejected for this Task. The first case still pays the full scan, so it still needs a bound (E8). Recorded as a suite-speed follow-up (FU-001).
- Raising vitest's `testTimeout` for the whole package: rejected. It would also hide slow cases that are not scans.

## Scope Guardrail (Mandatory)

### In Scope

- A new test helper `autobyteus-server-ts/tests/helpers/whole-tree-scan-timeout.ts` exporting `WHOLE_TREE_SCAN_TIMEOUT_MS = 60_000` with its measurement comment.
- The 27 whole-tree cases in 9 files under `autobyteus-server-ts/tests/architecture/others/` get that constant as the third argument of `it()`. The cases are listed in design-spec.md.
- The two local constants it replaces are removed with their comments: `WHOLE_SOURCE_SCAN_TIMEOUT_MS` in agent-provider-composition-boundaries and `REPOSITORY_SCAN_TIMEOUT_MS` in tracked-imports.
- The two bare numbers on whole-tree cases are replaced: AFB :1736 `30_000` and AFB :2818 `15_000`. The comment above AFB :1736 that explains its bare bound (base :1735, "Scans the whole source tree: well under a second alone…", whose fact is wrong: 2–2.8 s) is removed with it.
- `autobyteus-server-ts/typecheck-baseline.json`: the two entries the removal makes stale (APC 4, AFB 1) are dropped by `pnpm -C autobyteus-server-ts typecheck:update-baseline`, in a commit of its own. The file only shrinks. The server typecheck gate fails on a lower count until the baseline is shrunk (TESTING.md, "Server typecheck"; E12).
- Whole-file dead-code check of the touched files (E11): the 30 declarations that nothing calls are removed with their leading comments.
  - `agent-provider-composition-boundaries.test.ts` (22): `AGENT_MANAGER_TESTS`, `AGENT_RUN_TESTS`, `ROOT_TEAM_RUN_TESTS`, `AGENT_RUN_SERVICE_TESTS`, `MIXED_MANAGER_TESTS`, `MIXED_BACKEND_FACTORY_TESTS`, `MIXED_HANDLE_TESTS`, `AGENT_TEAM_MANAGER_CONSTRUCTION_TESTS`, `AGENT_TEAM_MANAGER_INITIALIZATION_TESTS`, `requiredTeamBackendFactoryInitializer`, `agentTeamManagerOccurrences`, `validateSyntheticDeactivator`, `validateSyntheticFactoryOptions`, `validateSyntheticTeamManagerOptions`, `validateSyntheticAgentManagerOptions`; then, unused once those go, `AGENT_MANAGER_FIELDS`, `AGENT_TEAM_MANAGER_FIELDS`, `hasExplicitObjectProperties`, `requiredDeactivatorInitializer`, `requiredFactoryCallbackInitializer`, `isExplicitFactoryCallback`, `agentTeamManagerOccurrencesFromSource`.
  - `application-framework-boundaries.test.ts` (8): `sr013NewOccurrences`, `sr013BuilderCalls`, `sr013OccurrencePaths`, `sr013RequiredObjectProperty`; then `Sr013AstOccurrence`, `sr013SourceFiles`, `sr013RelativePath`, `sr013UnwrapExpression`.
  - The other 8 touched files have none.

### Out Of Scope

- Any production code.
- Any assertion, skip, filter or case body.
- Subfolder walks, fixture-repository cases (AFB :2285 keeps its 30_000), web-generated-graphql-current (180_000) and server-package-contents (120_000).
- vitest config.
- TESTING.md or any rule file. The proposed wording goes to the Project Task Manager.
- NAS-80 and the seven migration-order tests (Mac autobyteus-827).

### Non-Goals

- Making the architecture suite faster (FU-001).

### Preserved Behavior Boundary

- Every case checks exactly what it checked before; only its time limit changes.

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001, UC-002 | One exported constant, `WHOLE_TREE_SCAN_TIMEOUT_MS = 60_000`, in `tests/helpers/whole-tree-scan-timeout.ts`. Its doc comment says what work it bounds, why the bound belongs to the work and is not a timing assertion, and the measurement behind it. | E3, E7 |
| REQ-002 | UC-001 | Each of the 27 whole-tree cases (E4) passes that constant as its per-case timeout. Every other case keeps its bound or the default. | E4 |
| REQ-003 | UC-002 | No other per-case bound for whole-tree scans remains in `tests/architecture/`: no local constant and no bare number. | E3 |
| REQ-004 | UC-001 | No assertion that runs, case body, skip or filter changes. The diff holds only the import lines, the third arguments, the removed constants and the AFB :1735 comment, and the removed uncalled declarations of REQ-005. | Task constraint |
| REQ-005 | — | The 30 declarations nothing calls in the two touched files (In Scope) are removed. The 3 `expect` calls inside `sr013RequiredObjectProperty` go with it; no case calls it, so no assertion that runs is removed. | E11; user's standing direction |

## Acceptance Criteria

| ID | Requirement | Check |
| --- | --- | --- |
| AC-001 | REQ-001–003 | Run `grep -rn "TIMEOUT_MS\|}, [0-9_]\+);" tests/architecture` from `autobyteus-server-ts`. It should show exactly: 27 `}, WHOLE_TREE_SCAN_TIMEOUT_MS);` lines on the listed cases, plus the 9 import lines; `server-package-contents` `120_000`; `web-generated-graphql-current` `180_000`; and the fixture case AFB :2285 `30_000`. |
| AC-002 | REQ-002 | Run the architecture suite alone with `--testTimeout=1000`. The only failure is NAS-80, so every case slower than 1 s has a bound. (For contrast only, not part of the check: on base the count of timeouts depends on the run: 6 in M7, 0 and 1 in the architecture review's two runs, E9.) |
| AC-003 | REQ-002 | The full `test:unit` on the host's normal load, run alone: the only failures are the 8 known ones (827 B and C), with no timeout. |
| AC-004 | REQ-004, REQ-005 | `git diff` of `tests/architecture` changes only import, bound, removed-constant and removed-comment lines, and removes exactly the 30 listed declarations. Typecheck: production 0; tests 840 in 272. The 5 errors that go were all inside the removed code; the remaining set is identical to base's 845 in 274. APC and AFB pass. `typecheck-baseline.json` changes only by dropping the APC and AFB entries, generated by `typecheck:update-baseline`. `pnpm -C autobyteus-server-ts typecheck` exits 0. |
| AC-006 | REQ-005 | The shrunk baseline is a build input (TESTING.md "Fresh-start build"; shrink only): on a fresh clone of the branch, `pnpm install --frozen-lockfile`, then the server and web typechecks pass. No packaging. |
| AC-005 | — | TESTING.md and every other rule file are unchanged. |
