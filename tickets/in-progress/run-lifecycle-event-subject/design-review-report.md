# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/run-lifecycle-event-subject/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/run-lifecycle-event-subject/investigation-notes.md` (E1–E14)
- Upstream Solution Revision Record: `tickets/in-progress/run-lifecycle-event-subject/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/run-lifecycle-event-subject/design-spec.md` (SR-002, commit `87534c4e86`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md` (FU-001), `evidence/SD-01-measure.log`
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/run-lifecycle-event-subject/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Architecture Design Complete. Task autobyteus-122 (Task 98 Round 23), Small/Low, reviewed under the standing user rule.
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis:
  - base `origin/personal` `bc38f3d7e6`;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/run-lifecycle-event-subject`, HEAD `87534c4e86` (ticket documents only);
  - my own reproduction in a throwaway worktree (removed): the design's change, including the `export` removal, applied as one commit, plus the two test matchers;
  - S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed: one source file, types only, plus two matchers in existing tests. The emitted JavaScript is identical.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

### Current code (verified)

**The edge.** `observed-run-lifecycle-event.ts:1` is runtime-management's only import of application-orchestration, used at `:11`.

**The reverse direction is the main line** (E2): application-orchestration observes runs through runtime-management's contracts.

**The event's own doc** says "A bound run's lifecycle as its observer sees it".

**The flow:**
- The application side chooses how to observe by the **binding's** subject (`application-bound-run-lifecycle-gateway.ts:28`, on `BoundRunRuntimeDescriptor`, `models.ts:39–40`).
- The run services write the event's subject: `agent-run-service.ts` writes `"AGENT_RUN"`, and `team-run-service.ts` writes `"TEAM_RUN"`.
- The readers pass it through. None of them depends on the derivation.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (structure) | Changed | Pass | Pass (E1, E2, E6, reproduced) | Pass | Confirmed | None |
| UC-002 / UC-003 (events reach observers) | Passing through | Pass | Pass (E4, E8, E11; matchers) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-measure.log` | Pass | Pass (E6–E10, E12) | Pass | Pass, reproduced | Pass | None |
| `follow-ups.md` FU-001 | Pass | Pass (E13) | Pass | See AR-001 (one sentence to add) | Pass (not urgent) | AR-001 |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | A runtime contract borrowed its field type from an application record, against the main line | None |
| Decision explicit | Pass | DEC-002, DEC-003, DEC-004 | None |
| Decision supported | Pass | E1–E14, reproduced | AR-001 (overlap reasoning) |

## Data Contract Verdict

`N/A`. This is an in-memory event, and the type is unchanged (the probe).

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Application observer → gateway (chooses by the binding's subject) → agent or team execution `observe…RunLifecycle` → run service emits `{ runtimeSubject, runId, phase, … }` → observer | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

`Pass`. Producers and readers are unchanged.

## Existing Capability / Subsystem Reuse Verdict

`Pass`. No named run-subject type exists in runtime-management or the application domain (E13; my own grep). The typed declarations are each written inline: `models.ts:49/54` and `:39–40`, `application-execution-scope-contracts.ts:55/60`, and the SDK at `application-agent-bindings.ts:25/40` and `application-agent-events.ts:35`.

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| The run-subject vocabulary `"AGENT_RUN" \| "TEAM_RUN"` | None named. It is written inline in several typed declarations | "Two records sharing a vocabulary, not one fact"; owner is FU-001 | **Partly**. See below | AR-001 (Low, writing) |
| `ObservedRunLifecycleEvent` | runtime-management | Unchanged | Pass | None |

### The point to judge: DEC-002 and the overlap check

**DEC-002's outcome holds; its overlap reasoning does not quite.**

**What holds.** Deriving the runtime event's field from an application record was the misplaced piece: a runtime contract depended on an application record, against the main line (Principle 11). Removing that is right. With no named owner of the vocabulary to import, and the Task's explicit direction that naming it is a separate job, the inline union is the in-scope choice.
- The SDK's own event writes the field the same way.
- The probe proves the type is unchanged.
- Drift fails at compile time, not silently. A producer writing a new subject would not type-check against the event, and a binding with a new subject would not reach the gateway's two observation calls without a code change.

**What does not hold.** "Two records sharing a vocabulary, not one fact" fails Principle 10's own test.
- The test asks for a plausible requirement change that would touch one owner and not the other.
- The event is, by its own doc, "a bound run's lifecycle". The observation is chosen by the binding's subject (gateway `:28`).
- So the event's subject set is the set of run kinds an application can bind and observe. A requirement such as "applications can bind Org runs" changes both together.
- So the vocabulary is one fact, the kinds of bindable run, with no owner. This round trades a derivation in the wrong direction for one more inline copy. It does not separate two facts.

**Consequence for this ticket:** none blocking. The Scope Guardrail puts naming the vocabulary out of scope by the Task's direction, it is not a prerequisite, and FU-001 records it. But the overlap verdict as written could lead FU-001's designer to keep the event's set separate from the binding's. Hence AR-001: the reasoning is to be corrected in writing, while the design and its outcome stay.

## Dependency Graph Verdict

**Reproduced** (project checker):
- `check.mjs --ticket`: d1 85 → 84, with only `application-orchestration <-> runtime-management` gone. D2 stays at 224 and d3 at 258, with 0 new pairs.
- The review reports "no finding".

**The edge removed:** `runtime-management/domain/observed-run-lifecycle-event.ts → application-orchestration/domain/models.ts`.

**The edge added:** none. The file now imports nothing.

**Kept, not extended.**
- runtime-management still reaches application-orchestration through third folders (`runtime-management -> credential-proxy -> api -> application-orchestration`).
- Its remaining d1 pairs are `agent-execution <-> runtime-management` and `llm-management <-> runtime-management`.
- These remain on Task 98's list.

**Import claim checked:** the grep is empty on the candidate. `Pass`.

**Rule 12 not triggered:** `Pass`.

## Interface Boundary Verdict

`Pass`. `runtimeSubject: "AGENT_RUN" | "TEAM_RUN"` equals the old derived type, by my own probe in the build project:
- `Equal<…, ApplicationAgentBindingRecord["runtime"]["subject"]>` holds, with no diagnostic;
- the negative control fails with exactly one TS2322.

## Subsystem / Capability-Area Allocation Verdict

`Pass`.

## Reusable Owned Structures Verdict

`N/A` this round (FU-001).

## Shared Structure Tightness Verdict

`Pass`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/src/runtime-management/domain/observed-run-lifecycle-event.ts` | Pass | Pass | Pass | Pass | |
| The two lifecycle test files (one matcher each) | Pass | Pass | N/A | Pass | |

## Subsystem / Folder / File Placement Verdict

`N/A`.

## Removal / Decommission Completeness Verdict

`Pass`.
- **DEC-004 holds.** `ObservedRunLifecyclePhase` is named nowhere else in the tracked tree, outside its file (`git grep -lw`, whole repository). It is used at `:13`.
- **Declarations.** Declaration emit with the build tsconfig (`declaration: true`) has 0 errors.
- **Whole-folder check.** Every export of `runtime-management/domain/*.ts` has an outside reader, apart from this one.

## Legacy / Backward-Compatibility Verdict

`Pass`.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Matchers first → type change → cycle check after the commit → typecheck → probe → suites, with Brief Studio on a built bundle → emitted JS | Pass | Pass (none) | Pass | Pass |

## Example Adequacy Verdict

`Pass`.

## Design Walk Verdict

`Pass`. My walk, with my own runs:
- **The two matchers.** I added them as the design states:
  - agent `:68`: `runtimeSubject: "AGENT_RUN", runId: "run-1"`;
  - team `:228`: `runtimeSubject: "TEAM_RUN"`.
  
  They pass on the base and on the candidate: 2 files, 25 of 25 tests each. They have teeth: flipping the team matcher to `"AGENT_RUN"` fails it.
- **The readers' tests:** 4 files, 27 of 27 tests pass.
- **Brief Studio:** not run here, because it needs a built bundle. The design gives the build steps (TESTING.md). The SD-01 finding that it fails with the base file too, without a bundle, stands.
- **The typecheck error set** is identical at the base and the candidate, with production at 0.
- **The emitted JavaScript** is identical (`export {};`).

## Material Premise Validation

None.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`.

## Findings

### AR-001 — Low (writing): the overlap verdict says "not one fact"; the code says one fact without an owner

- **Protects:** the Ownership Overlap Check record (Principle 10), and FU-001's later design.
- **Where:**
  - design-spec, Ownership Overlap Check: "two records sharing a vocabulary, not one fact: different writers …, different lifecycles";
  - DEC-002: "a different record that happens to share the vocabulary".
- **What the code shows:**
  - The event is "a bound run's lifecycle".
  - The observation is chosen by the binding's subject (`application-bound-run-lifecycle-gateway.ts:28`).
  - So the two sets change together under a plausible requirement such as "applications can bind Org runs".
  
  "Different writers" alone is not a reason under Principle 10.
- **The structure is not in question.** Removing the wrong-direction derivation is right, and the inline union is the scoped choice the Task directs.
- **Proportionate response, while implementing.** No design change and no re-review are needed. Correct the wording:
  - **Overlap Check:** state "one vocabulary (the run kinds an application can bind and observe) without an owner. This round removes a wrong-direction derivation and adds one inline copy, by the Task's scope. FU-001 gives it one owner."
  - **FU-001:** add that the event now holds one more inline copy, and that runtime-management, the lower module that application-orchestration already imports, is a natural candidate owner for the design to weigh.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | N/A | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 9.5 | AR-001 (Low, writing) |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **9.95 / 10** (10 applicable categories). Every category is at least 9.5.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, with AR-001's wording fixed in passing by whoever owns the records, then an independent code review before merge. An informational note goes to `/solution_designer`.

## Residual Risks

- **The run-subject vocabulary has no owner** (FU-001, not urgent). This round adds one more inline copy, by the Task's scope. Drift fails at compile time.
- **runtime-management still reaches application-orchestration through third folders.** Those existing pairs remain on Task 98's list.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.95/10; category 5 is at 9.5 (AR-001, Low, writing)
- Notes:
  - DEC-002's outcome holds: the wrong-direction derivation is removed and the type is unchanged (probe). Its overlap reasoning needs AR-001's correction.
  - DEC-003 holds: the matchers pass on both versions and fail when mutated.
  - DEC-004 holds.
