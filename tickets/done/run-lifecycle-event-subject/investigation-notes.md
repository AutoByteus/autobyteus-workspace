# Investigation Notes · autobyteus-122 (Task 98 Round 23) · run-lifecycle-event-subject

## Investigation Meta

- Date: 2026-12-15 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/run-lifecycle-event-subject`, branch `codex/run-lifecycle-event-subject`, created right after `git fetch origin personal` from origin/personal `bc38f3d7e60bd83edf323e40351dea663ed0bae0` (includes Round 22, autobyteus-121).
- S = `autobyteus-server-ts`.
- Authorities read (this conversation, 2026-12-15): solution-designer SKILL.md, requirements-engineering.md, ticket-scope.md, design-principles.md (whole), repository `DESIGN.md` (whole), TESTING.md (the in-repository applications row). Precedents: Rounds 21–22 (`tickets/done/launch-unusable-reason-owner/`, `tickets/done/collaboration-org-definition-type/`).

## Initial Request And Clarifications

- **User:** "Yesss let's only work on dependency ticket let's continue with the next round" (2026-12-15). Standing rule: I choose each round, one cut at a time. I proposed this cut to the Project Task Manager after autobyteus-121 was delivered.
- **Task autobyteus-122** (part of 98), IN_PROGRESS, depends on 121. My run cannot read part Tasks; the text is as the Project Task Manager pasted it (2026-12-15).
- **DIRECTION, as saved:** "The same approach as 106, 114, 115, 116, 121 (type-only leaf). Your change is an idea for the worker to check; the worker verifies and decides the exact shape: the event states its own field, `runtimeSubject: "AGENT_RUN" | "TEAM_RUN"`, with a doc comment, and the import is removed. `ObservedRunLifecyclePhase` loses its `export` if nothing imports it (as in Round 22). Producers (agent-run-service, team-run-service) and readers stay as they are. Naming the AGENT_RUN / TEAM_RUN vocabulary is a separate job: record it as a non-urgent follow-up of this round, not part of it. Not pursued this round (your checks): agent-team-execution -> launch-preferences; agent-collaboration <-> agent-team-definition (several rounds). Re-measure on the newest base and build the Brief Studio bundle for validation."
- **CONSTRAINTS, as saved:** standing rules for 98 (architecture and code review, then finalization without asking, no release); re-fetch before the merge and tell the Project Task Manager the merge commit; no rule-file change without the user's yes on the exact wording; no publish, version or tag; no node touched; nothing against the user's node or real data; bounded testing; nobody pauses without the founder's permission; do not disturb `codex/user-file-stale-etag` or its worktree; autobyteus-117 stays parked.
- **DONE WHEN, as saved:**
  1. runtime-management/ no longer imports application-orchestration/ (type imports included); the cycle check shows application-orchestration <-> runtime-management removed at depth 1 with 0 new pairs; depths 2 and 3 as they are unless a measured change is reported with its cause; the file-level cyclic group is not enlarged.
  2. Behaviour unchanged: the event carries the same values to the same observers, shown by the existing tests (including the Brief Studio integration test run on a built bundle) or a direct one if none pins it; the field type equals the old derived one (the probe); the emitted JavaScript of the changed file is the same apart from erased types.
  3. Server typecheck at its baseline; the affected suites pass.
  4. Merged on origin/personal, docs synced where they name the module, worktree and branches cleaned up, follow-ups recorded (including the naming of the AGENT_RUN / TEAM_RUN vocabulary), the Project Task Manager told the merge commit.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | runtime-management's only import of application-orchestration is `S/src/runtime-management/domain/observed-run-lifecycle-event.ts:1` `import type { ApplicationAgentBindingRecord }`, used once, at :11 (`runtimeSubject: ApplicationAgentBindingRecord["runtime"]["subject"]`). The ranking scan (statement regex over the whole folder, multi-line imports included) and `grep -rn "application-orchestration/" src/runtime-management` both find only this line. | grep, scan |
| E2 | The other direction is the main line: 8 application-orchestration files import runtime-management (`runtime-kind-enum.js` ×3, `domain/application-owned-run.js` ×3, `domain/observed-run-lifecycle-event.js` ×2: `application-run-observer-service.ts`, `application-bound-run-lifecycle-gateway.ts`). Application orchestration observes runs through runtime-management's contracts. | grep |
| E3 | The derived type is `"AGENT_RUN" | "TEAM_RUN"`: `ApplicationAgentBindingRecord.runtime` is a union whose `subject` is `"AGENT_RUN"` (`S/src/application-orchestration/domain/models.ts:49`) or `"TEAM_RUN"` (:54). | Read |
| E4 | **The event's writers and readers.** Writers: `agent-run-service.ts:259–260, :286, :300` (`"AGENT_RUN"`), `team-run-service.ts:354–375` (`"TEAM_RUN"`). Readers / pass-through: `application-bound-run-lifecycle-gateway.ts:26`, `application-run-observer-service.ts:35, :189, :204, :282, :309`, `application-platform/execution/application-execution-scope-contracts.ts:17, :87, :120`. None changes. | grep |
| E5 | The SDK's app-facing event writes the same field inline: `autobyteus-application-sdk-contracts/src/application-agent-events.ts:35` `runtimeSubject: "AGENT_RUN" | "TEAM_RUN";`. | grep |
| E6 | **Measured on this base** (evidence/SD-01-measure.log; throwaway worktree on `bc38f3d7e6`, which is this worktree's base, removed after): `check.mjs --ticket` → depth 1 85→84, only `application-orchestration <-> runtime-management` gone; depths 2/3 224/258 unchanged; 0 new pairs; review **no finding**. | Run |
| E7 | Same candidate: typecheck production 0, tests 848 in 275 files = baseline, PASS. | Run (SD-01) |
| E8 | **Type equality:** a scratch probe in the build project checks `Equal<ObservedRunLifecycleEvent["runtimeSubject"], ApplicationAgentBindingRecord["runtime"]["subject"]>` = true with no diagnostic; its negative control (`Equal<…, "AGENT_RUN">` = true) fails with exactly one diagnostic, on the control line (SD-01). | Run |
| E9 | **Emitted JavaScript** of the changed file (`ts.transpileModule`, comments removed): identical before and after (11 bytes, the module marker; the file is type-only). | Run (SD-01) |
| E10 | **Tests.** The 6 test files naming the event or its readers: 5 pass; `S/tests/integration/application-backend/brief-studio-imported-package.integration.test.ts` fails 3/3 **with the base file too**: "Expected Brief Studio bundle to be discoverable from the importable package root" (:494). The fresh worktree had no built Brief Studio bundle (install with `--ignore-scripts`). TESTING.md's in-repository applications row says how to build it (server build, devkit with its workspace dependencies, `pnpm install --frozen-lockfile --offline`, then the app's `build`). Environment, not this change. | Run (SD-01) |
| E11 | **What pins the carried values today:** the lifecycle tests pin phases and run IDs (`S/tests/unit/agent-execution/agent-runs/agent-run-lifecycle-observation.test.ts:57, :67–71, :97`; `S/tests/unit/agent-team-execution/teams/team-run-service.test.ts:228–229`) but **not `runtimeSubject`**: no test asserts the subject a producer sends (`grep runtimeSubject` in tests finds only fakes that construct events, e.g. `application-orchestration-host-service.test.ts:141–143`, and the Brief Studio test's descriptors). | grep, Read |
| E12 | **Whole-file dead-code check** of the touched file (every import and export; `git grep -w` over S/src and S/tests, frozen copies excluded, and the whole repository outside `tickets/`): `ObservedRunLifecycleEvent` is imported by 8 files; `ObservedRunLifecyclePhase` is **exported but imported nowhere** (used only at :13 of the file). The one import is the one this change removes. | git grep (SD-01) |
| E13 | **The run-subject vocabulary has no named owner** (counted with `git grep -l` over `S/src`, frozen copies excluded, on `bc38f3d7e6`): 19 files contain the literal `"AGENT_RUN"`, 14 contain `"TEAM_RUN"`, 12 contain both, 21 contain either; no file writes them on the same line (before this change). Plus the SDK contracts (E5, and `application-agent-bindings.ts:25`). Out of scope (Task direction): follow-up FU-001. | git grep |
| E14 | Docs: no Markdown outside `tickets/` names `observed-run-lifecycle-event` or `ObservedRunLifecycle`. | git grep |

## Persisted Data And State Facts

- Nothing stored changes: an in-memory event between run services and observers. Not Affected.

## Supplemental Artifact Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-01-measure.log` | Candidate diff, cycle check, typecheck, equality probe with negative control, tests, emitted-JS comparison, whole-file export check | Evidence only |

## Assumptions, Unknowns And Risks

- None. Type-only change; emitted JS identical (E9); type equality proven (E8).

## Requirement Implications

- One modified source file (types only); two assertions added to existing lifecycle tests (E11).

## Notes For Architecture Design

- A piece in the wrong module (design principle 11): the run lifecycle event, owned by runtime-management and written by the run services, borrows its field type from an application binding record. Stating the field itself removes the back edge.
