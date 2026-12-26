# Design Review Report (autobyteus-97)

**Result: `Fail` · `Design Impact` · 9.7/10 (lowest: Design Walk, 7).** One High finding (AR-001: a failed turn of a team member can be told more than once), one Low (AR-002). Everything else holds, and the correction is small: one rule of the team reporter.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (approved at `SR-001`)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (`SR-002`, commit `0530e63095`)
- Supplemental Task Artifacts Reviewed: `evidence/reproduction.test.ts.txt`, `follow-ups.md`
- Relevant Solution Revision IDs: `SR-001`, `SR-002`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: `Architecture Design Complete` from `/solution_designer`
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- Current-State Evidence Basis: base `a7fef927d4` (still `origin/personal`). All cited code opened. The design's rules written into a scratch copy exactly as the spec states them and run: `evidence/architecture-review/review-r1.test.ts.txt`, `review-r1-results.txt`. No real node was run.

## Routing Classification Review

- Task size: `Medium`; architectural risk: `High`
- Classification rationale reviewed: admission of tool calls and the run lifecycle told to application backends, from interleaved events
- Independent Architecture Review required by the classification: `Yes`
- Correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved behavior understood: a live run keeps its application tools after any error; a mended error is no failure; a failed run that works again is `ATTACHED`; a real failure is told **once**, on every runtime, for a team as for a single agent (REQ-004).
- Existing behavior confirmed: the three faults, at the cited lines; the reproduction fails on the base and passes with the design's rules.
- Scope guardrail confirmed: yes. Findings traceable to approved requirements: `Yes`. Remaining ambiguity: none. Use cases missing: none.
- Statements about existing code: all opened ones hold, except the walk "UC-003, Codex … Fails again → again one `FAILED`" (AR-001).

| UC ID | UC Status | Design Alignment | Trigger And Evidence | Spines; Target Path | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-002 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-003 | Changed | Pass | Pass | Fail (AR-001) | Confirmed | AR-001 |
| UC-004 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-005 | Changed | Pass | Pass | Fail (AR-001) | Confirmed | AR-001 |
| UC-006 | Passing through | Pass | Pass | Fail (AR-001) | Confirmed | AR-001 |
| UC-007 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-008 | Changed | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear | Linked | Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/reproduction.test.ts.txt` | Pass | Pass | Pass | Pass | Pass | None. It sends one terminal `ERROR` per failed turn; Codex sends more, so it could not show AR-001 |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Present; root cause explicit | Pass | Two copies of the working rule (`team-run-service.ts:366-382`, `agent-run-lifecycle-observer.ts:27-40`) | — |
| Refactor decision explicit and supported | Pass | One small owner; the team reporter leaves the run service | — |

## Data Contract Verdict

| Record | Fields | Lifecycle | Flows Walked | Checked Against Reality | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `ObservedRunLifecycleEvent` (no new field or value; `ATTACHED` gets one more occasion) | Pass | Pass | Pass | Pass: `handleAttached` stores, clears the error, and sends nothing when no launch waits | Pass | Pass |

## Persisted-Data Transition Verdict

| Stored Subject | Decision | Evidence | Proportionate | Migration Safety | Verdict |
| --- | --- | --- | --- | --- | --- |
| Binding status | `Directly Usable — No Migration` | Pass | Pass | N/A | Pass |

## Spine Inventory Verdict

| Spine | Readable, Clear, Named | One Owner Per Node, In Call Order | Attached | Verdict |
| --- | --- | --- | --- | --- |
| DS-001 (primary) | Pass | Pass | N/A | Pass |
| DS-002, DS-003 (return/event) | Pass | Pass | Pass: the run's owner, at each event | Pass |

## Boundary Encapsulation Verdict

| Boundary | Verdict | Notes |
| --- | --- | --- |
| Tool gate | Pass | Admits `ATTACHED` and `FAILED` only. All other checks stay (application, binding, producer, live Team member). A single agent whose program is gone has no tool session left (`agent-run-manager.ts`, `releaseLocalSessions`) |
| Observer service | Pass | Remains the only writer of `ATTACHED` / `FAILED` |

**No `ATTACHED` after an end:** confirmed. Stop, delete, idle shutdown, switch and recovery each detach the observer, which waits for the event in work, before the end is written (`application-orchestration-host-service.ts` `endBinding`; `application-run-binding-continuation-service.ts` `endAsIdle`; recovery `markBindingOrphaned`). After a reported `TERMINATED` the registration is released, so later queued events are dropped.

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision | Verdict |
| --- | --- | --- | --- |
| Works / failed / works again | Pass | New owner replaces two copies | Pass |
| "Is it live" for a tool call | Pass | `NONTERMINAL_STATUSES` holds `TERMINATING`, rightly not reused | Pass |

## Ownership Overlap Verdict

| Item | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- |
| "The run is working" | One owner | Pass | — |
| "This turn failed": `AgentTurnFailures`; what to tell once: the reporters | Separate | Pass | The split is right; the team's rule for "once" is incomplete (AR-001) |
| Agent and team failure rules | Separate | Pass | Different event forms; a paused compaction is the change that would touch one only |

## Dependency Graph Verdict

Module graph at `a7fef927d4`, type-only imports included (TypeScript parser): 62 mutual pairs, cyclic groups of 79 and 2 modules. With the design: the same. The new files use only the edges `agent-execution → runtime-management` and `agent-team-execution → runtime-management`, which exist; `runtime-management` imports nothing from `agent-team-execution`, and the new owner imports only the event type beside it.

The planned graph is explicit: `Pass`

| Common Dependency Break | Added Or Extended? | Verdict |
| --- | --- | --- |
| Cycle | No | Pass |
| Edge against a spine | No | Pass |
| Lower module on a higher one | No (forbidden in the design; the status is a string) | Pass |
| Boundary bypass | No | Pass |
| Hidden dependency | No | Pass |
| Unused or missing edge | No | Pass |

Claims about imports: `Pass`

## Interface Boundary Verdict

| Interface | Subject, Responsibility, Identity | Generic Risk | Verdict |
| --- | --- | --- | --- |
| `ObservedRunLifecycle` | Pass: one run, its agents by run id | Low | Pass |
| `observeRootTeamRunLifecycle` | Pass | Low | Pass |

Empty indirection check: `Pass` (it holds state and a rule).

## Allocation, Structures, Files, Placement

| Item | Verdict | Notes |
| --- | --- | --- |
| Subsystem allocation | Pass | The shared rule sits beside its event type |
| Reusable and shared structures | Pass | One event builder; readers of the status listed with a decision each |
| Vocabulary | Pass | `FAILED` defined; no new domain word |
| File responsibilities and placement | Pass | The team reporter mirrors the agent's file |

## Removal, Legacy, Change Safety, Examples

| Area | Verdict | Notes |
| --- | --- | --- |
| Removal | Pass | Both copies, `close()` at a failure, the test that asserts it |
| Legacy / compatibility | Pass | None |
| Change sequence | Pass | |
| Example adequacy | Pass | The phase order example is right |

**Order of `ATTACHED` and `WORKING`:** confirmed: the status is stored before `WORKING` makes the windows read again.

## Design Walk Verdict

`Fail` (AR-001). Repeated by running the rules:

| Walk | Result |
| --- | --- |
| Reproduction, 4 cases | Pass |
| Single agent: Codex, AutoByteus and Claude turns that fail one after the other | One `FAILED` each |
| Team, AutoByteus runtime | One `FAILED` each, with text |
| Team, Codex: `error`, then `turn/completed` (failed) | **Two `FAILED` for one turn** |
| Team, late usage-limit classification after a second failure | **Two `FAILED` more, for turns told before** |
| Rejected message after a failure (`rollbackCommand` returns to `error`) | Silent, right: no text |
| Tests that meet the change | Only the ones the design names fail; build type check clean |

## Material Premise Validation

### `MP-001` — a failed Codex turn reaches the reporter as two or more terminal errors

- Requirement: REQ-004, AC-003, AC-006. Use cases: UC-003, UC-005, UC-006
- Initiating basis: `System`: a Codex turn that fails for good (usage limit, refused key, lost connection after its retries)
- Path: Codex sends `error` (`willRetry: false`), optionally `thread/status/changed`, and `turn/completed` with status `failed`. The first ends the active turn (`codex-thread.ts` `markTurnFailed`), so the check for a stale turn lets the others pass (`codex-thread-notification-handler.ts:21-28`: no active turn is not "stale"), and each becomes an `ERROR` `turn/terminal` of the same turn (`:91-107`, `codex-turn-event-converter.ts:73-81`). The lifecycle owner says so itself: "Codex sends three for one failure" (`agent-turn-failures.ts`, class comment).
- Consequence: run through the real `CodexThread`, converter and transformer, the design tells the failure twice. Reachability: `Reachable`

### `MP-002` — a usage-limit classification arrives after the next turn has failed too

- Requirement: REQ-004. Use cases: UC-003, UC-005
- Initiating basis: `System`: a team member with two waiting messages (ordinary between team members) reaches a used-up limit on Claude, Grok or Antigravity
- Path: the first turn fails, the next message starts at once and fails at once. The runtime's limits are read after each failure (`late-usage-limit-classification.ts`, 0-token read through the runtime), so the first answer can come after the second failure. `AgentTurnFailures.classify` then repeats `TURN_FAILED` for the first turn.
- Consequence: the design remembers only the turn told last. The first turn's repeat is taken as a new failure at the next status `error`, which comes in the same batch; it is then "told last", so the second turn's repeat is told as well. The base tells two, the design four: **a regression**. Timing not measured; on Claude the read starts a query of its own, while a refused turn ends in about the time of one request.
- Reachability: `Reachable`

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`

## Findings

### AR-001 — a failed turn of a team member is told more than once

- Type: `Design Impact`. Severity: `High`, category 11 (Design Walk). Scope: `Within Approved Scope`; changes approved behavior: `No`
- Protects: REQ-004 ("one `RUN_FAILED` per failure, on every runtime"), AC-003, AC-005, AC-006
- Problem: the team table's third row tells a failure for **every** terminal `ERROR`, without asking whether its turn was told already, and "the turn already told" is one turn only.
  1. **Codex (MP-001):** one failed turn gives two `RUN_FAILED`, three when Codex also reports the thread's status. With another member at work it alternates `FAILED`, `ATTACHED`, `FAILED`, `ATTACHED`. The base does this too, but the requirement asks for one, and the design's walk says one.
  2. **Late classification (MP-002):** turns told before are told again. The base does not do this.
- Evidence: `evidence/architecture-review/review-r1-results.txt`, "the design as written". The single agent is right in every case.
- Required update: state the rule so that each member turn is told once:
  - a terminal `ERROR` of a turn that was told tells nothing;
  - a repeated `TURN_FAILED` of an earlier turn declares nothing, also when a later turn has failed since;
  - a terminal `ERROR` without a turn stays a failure of its own (a member that cannot start, at each try; a refused event), or that of the declared turn.

  Which memory carries it is the design's choice, for example the told turns, bounded as `AgentTurnFailures` bounds its own (32), or the member's current turn and whether it was told. Remembering told turns was run: all cases give one `FAILED` per turn. Correct the Codex walk, add the late classification to the walk, and add both event sequences to the unit tests to have: Codex's through its real converter, as in the probe, since hand-written single errors hid this.
- Proportionate: one rule in the new reporter; no new owner, file or event.
- Recommended recipient: `/solution_designer`

### AR-002 — the gate's own paragraph is missing from the document list

- Type: `Design Impact`. Severity: `Low`, category 11. Scope: `Within Approved Scope`; changes approved behavior: `No`
- Protects: REQ-001
- Problem: `docs/modules/application_orchestration.md:343-346` says the gate verifies that the producer "belongs to an `ATTACHED` binding". That becomes false; the inventory names only "lifecycle ingress; bindings".
- Required update: name that paragraph in the change inventory.
- Recommended recipient: `/solution_designer`

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 10 | — |
| 2 | `Data Contract And Persisted Data` | 10 | — |
| 3 | `Data-Flow Spines` | 10 | — |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 10 | — |
| 6 | `Dependency Graph` | 10 | — |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 10 | — |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 7 | AR-001 (High), AR-002 (Low) |

Overall: 9.7/10.

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

- A reopened single agent whose last turn failed, and whose next try fails before its turn begins and without any text, is not told (`left` needs a text). The text is what separates it from a rejected message, so the rule is reasonable. Accepted.
- One member fails while another is inside a long, silent step: the binding reads `FAILED` until that member's next event. Tools work meanwhile (gate). Accepted by the design.
- No real node was run by the design or this review; the real-node proof in the design's guidance stays necessary.
- autobyteus-98 builds on `ObservedRunLifecycle` and waits for this merge (its design, step 4). The correction does not touch what it relies on.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: overall 9.7/10; Design Walk 7 (AR-001, AR-002)
