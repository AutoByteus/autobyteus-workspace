# Code Review Report — autobyteus-122 / Task 98 Round 23 `run-lifecycle-event-subject`

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1.
- **Scope:** `Full Review` of `bc38f3d7e6..ec776a5484` outside this ticket's folder. Three paths, +5 −6:
  - `f98de4c797`: two test assertions, committed first
  - `0d8dcabe35`: the type change
- **Trigger:** the user's standing rule (DEC-005) requires an independent code review, even though Small/Low work would normally go straight to API/E2E.
- **What I read:**
  - Ticket documents: `requirements-doc.md` (SR-001), `design-spec.md` (SR-002, with SR-003's corrected overlap wording), ARCH-REV-001 (Pass 9.95, AR-001 Low writing, fixed in SR-003), `follow-ups.md` FU-001, `implementation-handoff.md` (IR-001), and the evidence IMP-02/03/05/10/11.
  - Code:
    - the full diff
    - every producer of the event: `agent-run-service.ts:260, :286, :300` and `team-run-service.ts:355, :364, :375`
    - every importer of the event: the gateway, the observer service, the execution-scope contracts, and three integration tests
    - the binding record's subject (`application-orchestration/domain/models.ts:49, :54`)
- **Classification:** Small / Low. Confirmed: types only and two assertions, no runtime change.

### Use Cases And Behavior Basis

- **UC-001, the dependency.**
  - The event no longer imports `ApplicationAgentBindingRecord`. `git grep "application-orchestration/" src/runtime-management` finds nothing.
  - The cycle check passes (IMP-03): 85→84 / 224 / 258, only `application-orchestration <-> runtime-management` is gone, 0 new pairs, `review: no finding`. The commits after `0d8dcabe35` change only ticket records.
- **UC-002 and UC-003, events sent to observers.**
  - The type is unchanged. The binding's subject is `"AGENT_RUN" | "TEAM_RUN"` (`models.ts:49, :54`). The scratch probe (IMP-11) confirms the two types are equal, and its negative control (agent-only) fails with the single expected TS2322.
  - The JavaScript output is identical to the base, including the actual build (IMP-10).
  - All six producers send literals that fit the union.
  - No reader uses `event.runtimeSubject`. The observer service reads `phase`, `occurredAt` and `errorMessage`. The gateway chooses what to observe from the binding's own `runtimeSubject` (`:28`), not from the event.
- **REQ-003, test pins.**
  - The agent ATTACHED event now asserts `runtimeSubject: "AGENT_RUN", runId: "run-1"`, and the team ATTACHED event asserts `runtimeSubject: "TEAM_RUN"`.
  - Committed before the type change, they passed 25/25 on the base source (IMP-02), and 81/81 across the eight affected files after the change (IMP-05), including the Brief Studio integration test on a built bundle (IMP-04d).
- **REQ-004, the removed export.** `ObservedRunLifecyclePhase` has no importer in the repository. The observer's `isWorkingPhase` uses `ObservedRunLifecycleEvent["phase"]` instead. The type stays, used inside the file.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | One more inline copy of the run-subject vocabulary, which has no owner (Principle 10) | Reject (follow-up already recorded) | FU-001 records it with its evidence: 21 server files plus the SDK. Naming an owner is a separate job by the Task's direction and does not block this ticket. The new copy is in runtime-management, which FU-001 names as a candidate owner. Removing the derivation in the wrong direction is the right first step |
| C-2 | The design says the type is "pinned to the old type by the probe so drift fails at compile time", but the probe is scratch-only, not a test kept in the repository | Reject | The outcome still holds. If the binding gains a kind (for example `ORG_RUN`), the producer that sends it fails to compile, because its literal is not in the event's union, until someone widens the event on purpose. Nothing reads the event's subject, so the two types cannot silently disagree at runtime. Only the stated reason in the design is imprecise; the code is correct |
| C-3 | Only the ATTACHED event of each producer is pinned. The other four literals (FAILED, TERMINATED, WORKING) are not | Reject | The type and the literals are unchanged from the base. The ticket adds coverage that did not exist before, and every literal fits the union |

### Structural Checks

- **Runtime correctness (category 1): Pass.** The type is equal to the old one, the JavaScript is identical to the base, and the tests pin the subject each producer sends.
- **Data contract (category 2): Pass.** In-memory event only. Persisted data: Not Affected.
- **Spines (category 3): Pass.** Unchanged.
- **Ownership (category 4): Pass.** runtime-management owns its event, and the run services remain its only writers. The vocabulary's owner is FU-001, as C-1 explains.
- **Dependencies (category 5): Pass.** One edge pointing the wrong way is removed and nothing is added.
- **Interfaces, files and naming (categories 6–8): Pass.** The field states its own two values and carries a doc comment.
- **Legacy and cleanup (categories 9–10): Pass.** The dead export is removed, and the file's only import is gone.
- **Tests and readiness (category 11): Pass.**
  - The assertions are committed first, so they show behavior is preserved.
  - Typechecks are at baseline: server 0 production / 848 in 275 test files; web 85 in 35.
  - The test catalog and the licensing, hygiene and secret checks pass.

Source size: one file, 16 lines, +3 −4.

### Review Scorecard

All 11 categories score 10. Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added. FU-001 (Solution Designer, not urgent) stands. I checked it is outside this ticket: the ticket works without it, it spans 21 files and the SDK, and the Task directs it as a separate job.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
