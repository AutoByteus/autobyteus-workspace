# Design Review Report (autobyteus-97)

**Result: `Pass` · 10/10.** SR-003 corrects both findings of round 1: a member's turn is told once (AR-001), and the gate's own paragraph is in the document list (AR-002). No open finding. Nothing was run again in this round: the evidence is round 1's run with every told turn remembered.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (approved at `SR-001`)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (`SR-003`, commit `95a93af895`)
- Supplemental Task Artifacts Reviewed: `evidence/reproduction.test.ts.txt`, `follow-ups.md`, `docs/design-cases.md` Case 80
- Relevant Solution Revision IDs: `SR-001`, `SR-002`, `SR-003`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: `SR-003` from `/solution_designer`, correcting AR-001 and AR-002
- Prior Review Round Reviewed: 1 (`ARCH-REV-001`, `Fail`)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: base `a7fef927d4` (still `origin/personal`). All cited code opened. In round 1 the design's rules were written into a scratch copy and run, as SR-002 stated them and with every told turn remembered (the rule SR-003 adopts, without its limit of 32): `evidence/architecture-review/review-r1.test.ts.txt`, `review-r1-results.txt`. Round 2 compared the whole difference from SR-002 with the code by reading. No real node was run.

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
- Statements about existing code: all opened ones hold.

| UC ID | UC Status | Design Alignment | Trigger And Evidence | Spines; Target Path | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-002 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-003 | Changed | Pass | Pass | Pass (was AR-001) | Confirmed | — |
| UC-004 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-005 | Changed | Pass | Pass | Pass (was AR-001) | Confirmed | — |
| UC-006 | Passing through | Pass | Pass | Pass (was AR-001) | Confirmed | — |
| UC-007 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-008 | Changed | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear | Linked | Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/reproduction.test.ts.txt` | Pass | Pass | Pass | Pass | Pass | None. It sends one terminal `ERROR` per failed turn; Codex sends more; `evidence/architecture-review/` covers that, and the design now names both |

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
| "This turn failed": `AgentTurnFailures`; what to tell once: the reporters | Separate | Pass | The split is right; the team's reporter now remembers the told turns, which is its own fact: `AgentTurnFailures` does not know what an application was told |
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

`Pass`. The first six rows were run in round 1; the last three were walked by reading in round 2.

| Walk | Result |
| --- | --- |
| Reproduction, 4 cases | Pass |
| Single agent: Codex, AutoByteus and Claude turns that fail one after the other | One `FAILED` each |
| Team, AutoByteus runtime | One `FAILED` each, with text |
| Team, Codex: `error`, `turn/completed` (failed), also with another member at work | One `FAILED` for each turn (SR-002: two) |
| Team, late usage-limit classification after a second failure | Nothing more is told (SR-002: two more) |
| Tests that meet the change | Only the ones the design names fail; build type check clean |
| A terminal `ERROR` without a turn while a turn is active | `TURN_FAILED` declared that turn; the `ERROR` tells it once, and the turn counts as told |
| A terminal `ERROR` without a turn and nothing declared (cannot start, refused event) | Told at every try, as today |
| The limit of 32 told turns | Enough: `AgentTurnFailures` can repeat only the turns in its own map of 32 failed turns, and every told turn that can repeat is one of those |

## Material Premise Validation

### `MP-001` — a failed Codex turn reaches the reporter as two or more terminal errors

- Requirement: REQ-004, AC-003, AC-006. Use cases: UC-003, UC-005, UC-006
- Initiating basis: `System`: a Codex turn that fails for good (usage limit, refused key, lost connection after its retries)
- Path: Codex sends `error` (`willRetry: false`), optionally `thread/status/changed`, and `turn/completed` with status `failed`. The first ends the active turn (`codex-thread.ts` `markTurnFailed`), so the check for a stale turn lets the others pass (`codex-thread-notification-handler.ts:21-28`: no active turn is not "stale"), and each becomes an `ERROR` `turn/terminal` of the same turn (`:91-107`, `codex-turn-event-converter.ts:73-81`). The lifecycle owner says so itself: "Codex sends three for one failure" (`agent-turn-failures.ts`, class comment).
- Consequence: run through the real `CodexThread`, converter and transformer, SR-002 told the failure twice. SR-003 tells it once. Reachability: `Reachable`

### `MP-002` — a usage-limit classification arrives after the next turn has failed too

- Requirement: REQ-004. Use cases: UC-003, UC-005
- Initiating basis: `System`: a team member with two waiting messages (ordinary between team members) reaches a used-up limit on Claude, Grok or Antigravity
- Path: the first turn fails, the next message starts at once and fails at once. The runtime's limits are read after each failure (`late-usage-limit-classification.ts`, 0-token read through the runtime), so the first answer can come after the second failure. `AgentTurnFailures.classify` then repeats `TURN_FAILED` for the first turn.
- Consequence in SR-002, corrected by SR-003: it remembered only the turn told last. The first turn's repeat was taken as a new failure at the next status `error`, which comes in the same batch; it was then "told last", so the second turn's repeat was told as well: four instead of the base's two. Timing not measured; on Claude the read starts a query of its own, while a refused turn ends in about the time of one request.
- Reachability: `Reachable`

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

No open finding.

| ID | Severity | Status | Verified in SR-003 |
| --- | --- | --- | --- |
| AR-001, a failed turn of a team member told more than once | High | `Resolved` | "Team reporter: what is a failure": a terminal `ERROR` and a repeated `TURN_FAILED` of any told turn tell nothing; an `ERROR` without a turn is told. Walks corrected; the late classification and "another member at work" added; the tests to have use Codex's events through its real thread and converter |
| AR-002, the gate's own paragraph missing from the document list | Low | `Resolved` | Change inventory names `application_orchestration.md:343-346` and its new content |

Full text of both: this report at commit `48bba23a31`.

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
| 11 | `Design Walk` | 10 | — |

Overall: 10/10. Categories 1 to 10 are carried from round 1: base and those parts of the design are unchanged.

## Classification

None (`Pass`). Task size `Medium`, architectural risk `High`, unchanged.

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

- A reopened single agent whose last turn failed, and whose next try fails before its turn begins and without any text, is not told (`left` needs a text). The text is what separates it from a rejected message, so the rule is reasonable. Accepted.
- One member fails while another is inside a long, silent step: the binding reads `FAILED` until that member's next event. Tools work meanwhile (gate). Accepted by the design.
- No real node was run by the design or this review; the real-node proof in the design's guidance stays necessary.
- The timing of a late classification (MP-002) was not measured; the rule does not depend on it. The limit of 32 was judged by reading.
- autobyteus-98 builds on `ObservedRunLifecycle` and waits for this merge (its design, step 4). SR-003 does not touch what it relies on.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; no category below 10; no open finding
