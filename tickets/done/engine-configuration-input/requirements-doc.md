# Round 25 · The application engine declares its own configuration input (application-engine <-> application-platform)

## Document Status

- Status: **Approved** (SR-001, 2026-12-15) by the Solution Designer within the user's standing direction for Task 98 ("you decide … same approach … slowly and steady"; 2026-12-15: "let's only work on dependency ticket, continue with the next round") and within Task autobyteus-126's saved direction. No decision needs the user.
- Task **autobyteus-126** (part of autobyteus-98). Requested by: /project_task_manager. Base origin/personal `c091362d25`.
- Evidence: investigation-notes.md E1–E15.

## Problem And Desired Outcome

- **The problem:** `application-engine` and `application-platform` depend on each other. The platform builds and runs the engine; the engine's direction is two type-only imports of the platform's `ApplicationConfigurationService`, used only as a Pick of the two methods the engine calls (E1, E2, E4).
- **Desired:** the engine declares the configuration input it reads; the platform's service is checked against it where the platform passes it. The pair disappears at depth 1, depths 2 and 3 are unaffected, the file-level cycle does not grow, and nothing the backend sees changes.

## Stakeholders, Actors And Outcomes

- Application backends: the same `context.configuration` answers. Maintainers: one dependency direction (application-platform → application-engine).

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | Module-cycle check | Pair at d1 (E5) | Gone at d1; d2/d3 unchanged; 0 new; file-level group not enlarged | Task done-when (1) |
| UC-002 | Behaviour · Passing through | An application backend calls `context.configuration.read()` | The host answers with `readForBackend(<host's application ID>)` (E2, E10) | Unchanged | Task done-when (2) |
| UC-003 | Behaviour · Passing through | An application backend calls `context.configuration.resolveSecret(key)` | The host answers `{ value: resolveSecretForBackend(<host's ID>, key) }`; a typed refusal passes through (E2, E10) | Unchanged | Task done-when (2) |

### Rejected Or Unclear Scenarios

- None.

## Scope Guardrail (Mandatory)

### In Scope

- `S/src/application-engine/services/application-engine-context-capability-handler.ts` (the import replaced by the engine's contract).
- `S/src/application-engine/services/application-engine-launcher.ts` (the import removed; the dependency typed with the contract).

### Out Of Scope

- Any behaviour; the platform's service and its other users; `create-application-orchestration-services.ts` (its own input keeps its Pick; E4); tests (E10); docs (E14, still true); rule files; `app-data-migrations/frozen/`.

### Non-Goals

- Other pairs, one per round; application-engine <-> application-orchestration in particular (E15).

### Preserved Behavior Boundary

- The emitted JavaScript of both files is identical (E9); the values `read` and `resolveSecret` return.

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | application-engine imports nothing from application-platform. The handler's file declares and exports `ApplicationBackendConfiguration`: exactly `readForBackend(applicationId: string): Promise<ApplicationConfigurationSnapshot>` and `resolveSecretForBackend(applicationId: string, key: string): Promise<string>`, `ApplicationConfigurationSnapshot` from `@autobyteus/application-sdk-contracts`. The handler's and the launcher's `applicationConfiguration` dependencies use it. | E1–E3, E6 · DEC-002 |
| REQ-002 | UC-002, UC-003 | No behaviour change: the emitted JavaScript of both files is identical; the platform's service fits the contract, checked by the compiler where it is passed (`create-application-orchestration-services.ts:285`); the existing handler tests pin both operations. | E4, E8–E10 · DEC-003 |
| REQ-003 | All | The pair is gone at d1 with 0 new pairs; d2/d3 stay 224/258; no file edge is added. Typecheck at its baseline; declaration emit 0 errors; the affected suites pass. | E5–E7, E11 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-003 · UC-001 | `grep -rn "application-platform/" S/src/application-engine` is empty. `check.mjs --ticket` reports `application-engine <-> application-platform` gone at d1, totals 82/224/258, 0 new pairs, review "no finding". | Grep, cycle check |
| AC-002 | REQ-001, REQ-002 · UC-002, UC-003 | Emitted JavaScript (`ts.transpileModule`, comments removed) of both files equals the base. Declaration emit 0 errors. The contract has exactly the two methods (Read; a type probe against the old Pick shows them equal, with a negative control). The diff touches no other source file. | Emitted-JS comparison, probe, diff |
| AC-003 | REQ-003 · UC-002, UC-003 | Typecheck at its baseline (production 0; tests 848 in 275 files). The affected suites pass: `tests/unit/application-engine`, `tests/unit/application-platform`, `application-run-control-service.test.ts`, `application-agent-tool-worker-invoker.test.ts`; the application-backend and application-configuration integration suites where the environment allows (a missing built bundle is an environment cause, recorded as such). | Typecheck, suites |
| AC-004 | REQ-003 · UC-001 | Fresh-start build (DEC-005; TESTING.md "Fresh-start build"): on a fresh clone of the implementation commit, after `pnpm install --frozen-lockfile` alone, `pnpm -C autobyteus-server-ts typecheck` (at its baseline), `pnpm -C autobyteus-server-ts build` and `pnpm -C autobyteus-web typecheck` (at its baseline) pass. Desktop packaging, the Docker image and the build-only release run are recorded as not run, not required. | Fresh clone, runs |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- The contract carries a doc comment saying what it is and who supplies it.

## Data Continuity And Acceptable Loss

- Nothing stored changes.

## External Contracts And Dependencies

- The SDK's `context.configuration` contract is unchanged; the engine's contract is typed by it (E3).

## Supplemental Artifacts

None behaviour-defining. Evidence: SD-01.

## Assumptions

- None.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The user's standing Task 98 rule: the Solution Designer chooses each round; one cut per round. | User · Applies |
| DEC-002 | The contract lives in the handler's file: the handler is the one that calls the two methods (E2); the launcher already imports that file (E6), so no file and no file edge is added and no engine-internal cycle can appear. A separate types file was considered: it adds a file for one type with one user and a pass-through. Exactly the two methods the engine reads; `Readonly<{…}>` as in Round 22. | Solution Designer · Decided |
| DEC-003 | No new test: the change is type-only (emitted JS identical, E9) and the handler's unit test already pins `read`, `resolveSecret` and the refusal (E10). The compiler's check at the assigning site is the fit proof. | Solution Designer · Decided |
| DEC-004 | Standing user rules: architecture review, code review, finalization without asking, no release. Tell the Project Task Manager the merge commit. | User · Applies |
| DEC-005 | (SR-003, on the implementer's question) The handler's new import of `@autobyteus/application-sdk-contracts` is a build input under TESTING.md's Fresh-start build trigger and DESIGN.md rule 12, although the server already depends on and imports that package. The proof is the fresh start of the commands through which release paths compile this file: server typecheck, server build, web typecheck (AC-004). The desktop packaging, the Docker image and the build-only release run are not required: no workflow, packaging, runner, build step or gate changes (RELEASE.md "Build-only release run" lists none of them), and both release paths compile the file only through those commands after the same frozen install. | Solution Designer · Decided |

## Traceability

- UC-001 → REQ-001, REQ-003 → AC-001, AC-003, AC-004
- UC-002, UC-003 → REQ-002, REQ-003 → AC-002, AC-003

## Architecture Phase Input

- DEC-002–003, E2–E13.

## Readiness Check

### Content Ready For Approval

- Yes.

### Approved Basis Ready For Design

- Yes. SR-001.
