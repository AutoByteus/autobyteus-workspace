# Design Spec · Round 23 · The run lifecycle event states its own run subject

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–003, REQ-001–005, AC-001–004, DEC-001–005). Task autobyteus-122.
- Evidence: investigation-notes.md E1–E14. Design: SR-002, 2026-12-15 UTC, Solution Designer.
- Authorities read: design-principles.md (whole), repository `DESIGN.md` (whole), ticket-scope.md, TESTING.md (in-repository applications); precedents Rounds 21–22.

## Current-State Read

- `ObservedRunLifecycleEvent` (`S/src/runtime-management/domain/observed-run-lifecycle-event.ts:10–16`) types `runtimeSubject` as `ApplicationAgentBindingRecord["runtime"]["subject"]` (:1, :11), i.e. `"AGENT_RUN" | "TEAM_RUN"` (models.ts:49, :54). The run services write it (agent-run-service.ts:259–300, team-run-service.ts:354–375); application orchestration reads it (E4).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One source file, types only; two test assertions.
- **architectural_risk: Low.** No runtime change (emitted JS identical, E9); type equal (E8); nothing stored.
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported |
| --- | --- | --- | --- |
| E1–E3 | event.ts:1, :11; models.ts:49, :54 | One back import, for a two-literal union | State the field |
| E4–E5 | run services; SDK events :35 | Writers unchanged; the SDK writes the same inline | Inline union, no new named type |
| E6–E10 | SD-01 | d1 85→84, review no finding; typecheck baseline; probe holds, control fails; JS identical; Brief Studio test needs a built bundle | Shape confirmed on this base |
| E11 | lifecycle tests | Subject not pinned | Two assertions |
| E12 | git grep | `ObservedRunLifecyclePhase` exported, imported nowhere | Drop its `export` |

## Data Contract

- The in-memory event keeps its fields and values; no stored or wire shape changes (the app-facing SDK event is unchanged). Persisted data: **Not Affected**.

## Intended Change

### 1. `autobyteus-server-ts/src/runtime-management/domain/observed-run-lifecycle-event.ts`

```diff
-import type { ApplicationAgentBindingRecord } from "../../application-orchestration/domain/models.js";
-
 /**
  * A bound run's lifecycle as its observer sees it. …
  */
-export type ObservedRunLifecyclePhase = "ATTACHED" | "WORKING" | "WAITING" | "TERMINATED" | "FAILED";
+type ObservedRunLifecyclePhase = "ATTACHED" | "WORKING" | "WAITING" | "TERMINATED" | "FAILED";
 
 export type ObservedRunLifecycleEvent = {
-  runtimeSubject: ApplicationAgentBindingRecord["runtime"]["subject"];
+  /** Which kind of run this is: a standalone agent run or a team run. */
+  runtimeSubject: "AGENT_RUN" | "TEAM_RUN";
```

The trial diff (without the `export` change, which the measurement checked separately in E12) is in `evidence/SD-01-measure.log`. Nothing else in the file changes.

### 2. Two assertions in existing tests (REQ-003)

- `S/tests/unit/agent-execution/agent-runs/agent-run-lifecycle-observation.test.ts:68`: `expect.objectContaining({ phase: "ATTACHED" })` → `expect.objectContaining({ runtimeSubject: "AGENT_RUN", runId: "run-1", phase: "ATTACHED" })`.
- `S/tests/unit/agent-team-execution/teams/team-run-service.test.ts:228`: add `runtimeSubject: "TEAM_RUN"` to the `ATTACHED` matcher.
- The implementer owns the exact wording; commit them before the type change, or run them against both versions (AC-003).

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `S/src/runtime-management/domain/observed-run-lifecycle-event.ts` | Modify: import removed, field type, doc comment, dead `export` | REQ-001, REQ-002, REQ-004 |
| `S/tests/unit/agent-execution/agent-runs/agent-run-lifecycle-observation.test.ts` | Modify: one matcher | REQ-003 |
| `S/tests/unit/agent-team-execution/teams/team-run-service.test.ts` | Modify: one matcher | REQ-003 |

Deliberately left alone (Keep, on the spines): `agent-run-service.ts`, `team-run-service.ts`, `application-bound-run-lifecycle-gateway.ts`, `application-run-observer-service.ts`, `application-execution-scope-contracts.ts`, `models.ts`, the SDK contracts. Follow-ups found during design: FU-001 (the run-subject vocabulary has no named owner).

## Terminology

- No new word. "Run subject" (`AGENT_RUN` / `TEAM_RUN`) as used today; FU-001 covers giving it one named owner.

## Use Cases And Production Paths (Mandatory)

- UC-002: an application's bound agent run → `AgentRunService.observeAgentRunLifecycle` listener (`agent-run-service.ts:252–300`) sends `{ runtimeSubject: "AGENT_RUN", runId, phase, occurredAt[, errorMessage] }` → `ApplicationBoundRunLifecycleGateway.observeBoundRun` (:24–31) → `ApplicationRunObserverService` (:189, :204) → the application's observer. Unchanged.
- UC-003: the same through `TeamRunService.observeTeamRunLifecycle` (`team-run-service.ts:351–375`) with `"TEAM_RUN"`. Unchanged.

## Task Design Health Assessment (Mandatory)

- Change posture: refactor (dependency direction). Root cause: a runtime contract borrowing its field type from an application record (Principle 11, misplaced piece). Refactor needed now: yes, this is the round.

## Spines

- Unchanged (Use Cases above). The return/event spine from the run services to the observers keeps its owners.

## Ownership Map

- runtime-management owns the event contract; the run services write it; application orchestration observes it and owns its binding record.

## Ownership Overlap Check (Principle 10)

- One pass. The event's `runtimeSubject` and the binding record's `runtime.subject` are **one vocabulary, the bindable run kinds**: the event is a bound run's lifecycle, and the gateway chooses the observation by the binding's subject (`application-bound-run-lifecycle-gateway.ts:28`), so a requirement such as "applications can bind Org runs" would change both together (corrected by ARCH-REV-001 AR-001; my first wording, "two records sharing a vocabulary, not one fact", failed Principle 10's requirement-change test). That vocabulary has no owner today: it is written inline across the server and the SDK (E13). Deriving the event's type from the binding record did not give it an owner; it made the runtime contract depend on an application record. This round removes that wrong-direction derivation and, by the Task's scope, adds one more inline copy, pinned to the old type by the probe (E8) so drift fails at compile time. Giving the vocabulary one owner is FU-001. Nothing else found.

## Existing Capability / Subsystem Reuse Check

- Searched runtime-management and application-orchestration/domain for a named run-subject type (`Subject`, `RunKind`, `"AGENT_RUN"`): none; the literals are inline everywhere (E13).

## Dependency Rules

- runtime-management must not import application-orchestration (this round's outcome); the cycle check enforces it.
- Removed edge: `observed-run-lifecycle-event.ts → application-orchestration/domain/models.ts`. No edge added.
- Kept: application-orchestration → runtime-management (E2), the main line.

## Interface Boundary Mapping / Check

- The event's field keeps its exact type (E8); every writer and reader compiles unchanged (typecheck baseline, E7).

## Empty Indirection Check (Principle 8)

- No new layer.

## Folder Boundary Check

- 0 new pairs; review "no finding" (E6).

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: runtime-management's type import of application-orchestration.
- Dead code in the touched file, checked import by import and export by export (E12): the `export` of `ObservedRunLifecyclePhase` (imported nowhere; the type is used at :13 and stays). `ObservedRunLifecycleEvent` has 8 importers. The only import is the one removed.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Derive from the SDK contract's event | Couples runtime-management to the application SDK |
| Introduce a named run-subject type now | A separate vocabulary job (Task direction; FU-001) |

## Change / Refactor Sequence

1. Add the two assertions; run them (pass on the base file).
2. The type change in one commit.
3. Cycle check (commit first) including its review block; typecheck; the equality probe (scratch); the affected test files with a built Brief Studio bundle; emitted-JS comparison.

## DESIGN.md Rule 12 Obligations

- Not triggered.

## Key Tradeoffs / Risks

- One more inline copy of a two-literal union until FU-001 names the vocabulary; the probe pins it to the old type.

## Design Walk (Mandatory)

- UC-001: grep empty; d1 84, 0 new, review no finding (measured).
- UC-002/UC-003: producers unchanged, same literals; the gateway's `bindingRuntime.runtimeSubject === "AGENT_RUN"` (:28) reads the binding, not the event, unchanged; observers receive the same objects (JS identical); the new assertions pin the subject.
- Dependencies: the removed edge has no remaining use; no new edge.

## Guidance For Implementation

- Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared` (from `autobyteus-server-ts`). Never commit `dist/`.
- The Brief Studio integration test needs a built bundle: TESTING.md's in-repository applications row (`pnpm -C autobyteus-server-ts build`, `pnpm --filter "@autobyteus/application-devkit..." run build`, `pnpm install --frozen-lockfile --offline`, then `pnpm -C applications/brief-studio build`). Do not commit build output.
- The cycle check reads committed trees: commit first, then `node scripts/module-cycles/check.mjs --ticket`; read its review block.
- Equality probe and emitted-JS comparison: SD-01 method; keep the probe out of the repository.
- No user nodes or real data; no release, publish, version or tag. Do not touch `codex/user-file-stale-etag`, its worktree, or `app-data-migrations/frozen/`.
