# Round 26 · Application agent tools declare what they read of orchestration (application-agent-tools <-> application-orchestration)

## Document Status

- Status: **Approved** (SR-001, 2026-12-20) by the Solution Designer within the user's standing direction for Task 98 ("you decide, same approach, slowly and steady"; 2026-12-16: "Let's continue") and Task autobyteus-132's saved text. No decision needs the user.
- Task **autobyteus-132** (part of autobyteus-98). Requested by: /project_task_manager. Base origin/personal `d82f742a4e`.
- Evidence: investigation-notes.md E1–E17.

## Problem And Desired Outcome

- **The problem:** `application-agent-tools` and `application-orchestration` depend on each other. Orchestration drives the agent tools (E6); agent-tools' direction is two type-only imports in its gateway (E1, E2). One of them carries a member that is agent-tools' own need, declared in orchestration (E3).
- **Desired:** agent-tools declares both inputs it reads; orchestration's combined reader is built from agent-tools' type. The pair disappears at depths 1, 2 and 3, no file edge is added, and nothing the tools do changes.

## Stakeholders, Actors And Outcomes

- Agents calling application tools: the same checks and results. Maintainers: one dependency direction (orchestration → agent-tools).

## Use Cases

| ID | Kind · status | Actor and trigger | Current behavior (evidence) | Desired | Validity · basis |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Structure · Changed | Module-cycle check | Pair at d1, d2, d3 (E7) | Gone at all three; 0 new; no file edge added | Task text |
| UC-002 | Behaviour · Passing through | An agent calls an application tool | The gateway refuses an inactive application (`requireApplicationActive`), then resolves the live producer (`requireLiveApplicationToolProducer`) (E2) | Unchanged | Task text |
| UC-003 | Behaviour · Passing through | Studio checks whether a run is held by a live application | `hasLiveRunOwnership` through `hostManagement.runOwnership` (E5) | Unchanged | Task text |

### Rejected Or Unclear Scenarios

- None.

## Scope Guardrail (Mandatory)

### In Scope

- `S/src/application-agent-tools/domain/application-agent-tool-route.ts` (the producer reader declared).
- `S/src/application-agent-tools/services/application-agent-tool-gateway.ts` (both orchestration imports removed; inputs typed with agent-tools' types).
- `S/src/application-orchestration/services/application-run-ownership-service.ts` (the combined reader built from the producer reader).
- The two test stubs (E10).

### Out Of Scope

- Any behaviour; `LiveApplicationRunOwnershipReader` and its users; the platform's runtime contracts and wiring (E5); `ApplicationAvailabilityService`; docs beyond a delivery-owned sync sentence (E17); rule files; `app-data-migrations/frozen/`.

### Non-Goals

- application-engine <-> application-orchestration (16 host-service methods; not a one-step cut). Other pairs, one per round.

### Preserved Behavior Boundary

- Emitted JavaScript of the three source files identical (E12).

### Prerequisites

- None.

### Review Authority

- Standing user rule: architecture review, then an independent code review.

## Requirements

| ID | Use cases | Requirement | Basis |
| --- | --- | --- | --- |
| REQ-001 | UC-001 | application-agent-tools imports nothing from application-orchestration. The route domain file declares and exports `ApplicationAgentToolProducerReader` = exactly `requireLiveApplicationToolProducer(identity: ApplicationAgentToolExecutionIdentity): Promise<ApplicationAgentToolCaller>`. The gateway types `ownership` with it and `availability` with a module-private input of exactly `requireApplicationActive(applicationId: string): Promise<void>`. | E1–E3, E8 · DEC-002 |
| REQ-002 | UC-001, UC-003 | Orchestration's `ApplicationRunOwnershipReader` is `LiveApplicationRunOwnershipReader & ApplicationAgentToolProducerReader`, imported from the route file; the service still implements it. | E3–E5 · DEC-002 |
| REQ-003 | UC-002, UC-003 | No behaviour change: emitted JavaScript of the three source files identical (ES modules); the old and new types equal (probe with a negative control); the two test stubs lose only the member the gateway never calls. | E10–E12 · DEC-003 |
| REQ-004 | All | The pair is gone at d1/d2/d3 (totals 81/223/257) with 0 new pairs; no file edge added. Typecheck at its baseline; declaration emit 0 errors; the affected suites pass; the fresh-start proof passes (DEC-004). | E7–E9, E13, E15 |

## Acceptance Criteria

| ID | Requirement · use case | Condition → expected outcome | Verification intent |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-004 · UC-001 | `grep -rn "application-orchestration/" S/src/application-agent-tools` is empty. `check.mjs --ticket` reports the pair gone at d1 and the services pair gone at d2/d3, totals 81/223/257, 0 new pairs, review "no finding". | Grep, cycle check |
| AC-002 | REQ-001–003 · UC-002, UC-003 | Emitted JavaScript (`ts.transpileModule`, `module: ESNext`, comments removed) of the three source files equals the base, byte for byte. Declaration emit 0 errors. A type probe shows the old and new reader, the producer member and the availability input equal, with a negative control. The source diff touches only the three files; the test diff only the two stub lines. | Emitted-JS comparison, probe, diff |
| AC-003 | REQ-004 · UC-002, UC-003 | Typecheck at its baseline (production 0; tests 848 in 275). The affected suites pass: the 13 test files listed in E13 (the 7 naming a touched file's path, `tests/unit/application-agent-tools`, the 4 naming the touched types, and `brief-studio-imported-package.integration.test.ts`), with the Brief Studio bundle (TESTING.md `:54`) and the server's `dist/` built (an unbuilt bundle is an environment cause, recorded as such). | Typecheck, suites |
| AC-004 | REQ-004 · UC-001 | Fresh-start build (DEC-004): on a fresh clone of the implementation commit, after `pnpm install --frozen-lockfile` alone, `pnpm -C autobyteus-server-ts typecheck` (baseline), `pnpm -C autobyteus-server-ts build` and `pnpm -C autobyteus-web typecheck` (baseline) pass. Desktop packaging, the Docker image and the build-only release run: not run, not required. | Fresh clone, runs |

## UI, Interaction, And Experience Requirements

- None.

## Quality And Non-Functional Requirements

- Each new type carries a doc comment saying what it is and who supplies it.

## Data Continuity And Acceptable Loss

- Nothing stored changes.

## External Contracts And Dependencies

- The SDK's `ApplicationAgentToolCaller` is reused unchanged (E15).

## Supplemental Artifacts

None behaviour-defining. Evidence: SD-01.

## Assumptions

- None.

## Decisions

| ID | Reasoning and decision | Owner · status |
| --- | --- | --- |
| DEC-001 | The user's standing Task 98 rule: the Solution Designer chooses each round; one cut per round. | User · Applies |
| DEC-002 | The producer reader lives in agent-tools' route domain file, next to `ApplicationAgentToolExecutionIdentity`, the input it takes: agent-tools owns that need (E3), its sibling member already lives with its consumer's side (E4), and both the gateway and the ownership service already import that file, so no file edge is added (E8). The gateway file was trialled first: it would add an edge from orchestration's service to agent-tools' gateway. The availability input stays module-private in the gateway: one user, one method. Orchestration composes its reader from the two ports instead of re-stating the member (E16). | Solution Designer · Decided |
| DEC-003 | The two test stubs drop `hasLiveRunOwnership`: the gateway never called it, and with the narrower input it is an excess property (E10). No new test: the change is type-only (E12) and the gateway's tests already exercise both inputs. | Solution Designer · Decided |
| DEC-004 | The route file's new `@autobyteus/application-sdk-contracts` import is a build input (TESTING.md `:335`; DESIGN.md rule 12), as in Round 25 (its DEC-005). Proof: fresh-start server typecheck, server build, web typecheck (AC-004). The desktop packaging, the Docker image and the build-only release run are not required: no item of `RELEASE.md` "Build-only release run" changes, and the release paths compile this file only through those commands after the same frozen install. | Solution Designer · Decided |
| DEC-005 | Standing user rules: architecture review, code review, finalization without asking, no release (the #882 release hold also stands). Tell the Project Task Manager the merge commit. | User · Applies |

## Traceability

- UC-001 → REQ-001, REQ-002, REQ-004 → AC-001, AC-003, AC-004
- UC-002, UC-003 → REQ-001–003 → AC-002, AC-003

## Architecture Phase Input

- DEC-002–004, E2–E17.

## Readiness Check

### Content Ready For Approval

- Yes.

### Approved Basis Ready For Design

- Yes. SR-001.
