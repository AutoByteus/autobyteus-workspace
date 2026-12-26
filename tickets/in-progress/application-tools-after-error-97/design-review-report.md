# Design Review Report (autobyteus-97)

**Result: `Fail` · `Design Impact` · 9.7/10 (lowest: Use Cases, 7).** SR-004 corrects CR-001 and the paused compaction: both hold, the compaction with the real native agent. One High finding (AR-003): DEC-006 leaves out a failure that the application was told before, and rests on a premise that is not true. After that failure the member reads "working" for good and its next message is not answered. One Low (AR-004).

CR-001 was in the design I passed in rounds 1 and 2: I had checked the table's rows, not what falls under "any other". In this round every sender and every value was read.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (approved at `SR-004`)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (`SR-004`, commit `f3ffb13ef5`)
- Supplemental Task Artifacts Reviewed: `evidence/reproduction.test.ts.txt`, `follow-ups.md`, `evidence/paused-compaction-probe.test.ts.txt`, `evidence/code-review/`, `docs/design-cases.md` Cases 80 and 81
- Relevant Solution Revision IDs: `SR-001` to `SR-004`; code review `CRR-001`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: `SR-004` from `/solution_designer`, correcting CR-001 of the code review; the rest is implemented
- Prior Review Round Reviewed: 2 (`ARCH-REV-002`, `Pass`)
- Latest Authoritative Round: 3
- Current-State Evidence Basis: branch `f3ffb13ef5`. `origin/personal` moved to `402992cdf6`; its changes do not touch this area. New in this round: the rules of SR-004 run behind the real native agent, `AgentRun`, transformer and adapter, with a scripted model (`evidence/architecture-review/review-r3.test.ts.txt`, `review-r3-results.txt`). Rounds 1 and 2: `review-r1.test.ts.txt`, `review-r1-results.txt`. No real node was run by this review.

## Routing Classification Review

- Task size: `Medium`; architectural risk: `High`
- Classification rationale reviewed: admission of tool calls and the run lifecycle told to application backends, from interleaved events
- Independent Architecture Review required by the classification: `Yes`
- Correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`, except DEC-006 (AR-003)
- Approved behavior understood: a live run keeps its application tools after any error; a mended error is no failure; a failed run that works again is `ATTACHED`; a real failure is told **once**, on every runtime, for a team as for a single agent (REQ-004).
- Existing behavior confirmed: the three faults, at the cited lines; the reproduction fails on the base and passes with the design's rules.
- Scope guardrail confirmed: yes. Findings traceable to approved requirements: `Yes`. Remaining ambiguity: REQ-004 and DEC-006 contradict each other (AR-003). Use cases missing: the turn of an AutoByteus agent that stops on an internal error.
- Statements about existing code: all opened ones hold, except DEC-006 (AR-003) and the order of a paused compaction's events (AR-004).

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
| UC-009 | Passing through | Fail (AR-003): one such failure is left out | Pass | Pass for its three cases | Confirmed | AR-003 |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear | Linked | Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/reproduction.test.ts.txt` | Pass | Pass | Pass | Pass | Pass | None. It sends one terminal `ERROR` per failed turn; Codex sends more; `evidence/architecture-review/` covers that, and the design now names both |
| `evidence/paused-compaction-probe.test.ts.txt` | Pass | Pass | Pass | Fail (AR-004): events in an order the runtime does not produce | Pass | AR-004 |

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

**SR-004:**

| Walk | Result |
| --- | --- |
| `ERROR` that names no effect | Every sender read again: only Antigravity's program end and the message that was not sent. Both are failures. `Pass` |
| Paused compaction, retried, paused again, stopped (real native agent) | `FAILED` once for each pause, `ATTACHED` after each retry and after the Stop; team and single agent the same. `Pass` |
| Every `diagnostic` sender of the native runtime (13): what happens after it | The turn goes on, or it ends with an error answer (`TURN_FAILED`), or it pauses. One other: `AgentTurnRunner.Recovered` |
| `AgentTurnRunner.Recovered` (real native agent, a real file error) | **`Fail` (AR-003):** base `FAILED` with the text; SR-004 nothing; the member stays `running` |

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

### `MP-003` — an AutoByteus agent's turn stops on an internal error

- Requirement: REQ-004, REQ-002. Use case: UC-009 (left out by DEC-006)
- Initiating basis: `System`, one event by itself: the run's memory files cannot be written for a moment (disk full; a virus scanner that holds the file), or the user's compaction limits leave no room to plan a compaction. The second has really happened: `tickets/done/compaction-prompt-cache-reuse/api-e2e-execution-coverage-report.md:522` ("the run never returns to idle", the same on that ticket's base).
- Path: `agent-turn-runner.ts:113-165` catches it, sends `ERROR` `diagnostic` and settles the turn. The native agent is idle, but no `TURN_COMPLETED`, `TURN_FAILED` or `TURN_INTERRUPTED` is sent, so `AgentTurnLifecycleState` keeps the turn active: its `status` answers `running` whatever the runtime says (`agent-turn-lifecycle-state.ts`, `reconcileRuntimeSnapshot`, `observeExplicitStatus`, `status`).
- Consequence, run with the real native agent: the server reads `running` while the agent is idle; the next message was accepted, stayed `queued` and had not reached the model 15 s later. Reachability: `Reachable`

## Unresolved Approved-Behavior Or Current-State Gaps

REQ-004 against DEC-006: see AR-003.

## Review Decision

`Fail`

## Findings

### AR-003 — a member's turn that stops on an internal error is told no more, and the run then reads "working" for good

- Type: `Design Impact`. Severity: `High`, category 1. Scope: `Within Approved Scope` (REQ-004, preserved behavior); changes approved behavior: `No`
- Protects: REQ-004, UC-009; DEC-005's own reason
- Problem:
  1. REQ-004 calls a failure real when "the agent stops until somebody or something acts", "also when the runtime does not name its effect". This turn is one. DEC-006 leaves it out, so the two contradict each other.
  2. DEC-006 gives as reason that the platform "does not count that turn as failed (conversation, status, single agent)", and FU-003 that "the tools work after such an error". The status is not a decision that the turn is fine: it is stuck (MP-003). The agent does not work, takes no next message, and uses no tool.
  3. For a team this is a regression of this ticket. Base: `FAILED` and `RUN_FAILED` with the text. SR-004: `ATTACHED`, `WORKING`, and nothing more. The application waits for a run that never answers, which is what DEC-005 rejects for the paused compaction.
- Evidence: `evidence/architecture-review/review-r3-results.txt`, first two blocks.
- Cause: the runtime sends the **end** of a turn as an error the turn survives. The wrong word is at the sender, not in the reporter's table.
- Required update: decide it again on the true premise, so that this failure is told, and correct DEC-006, FU-003 and the walks. Two ways:
  - **At the source (recommended):** `agent-turn-runner.ts:162` names the effect `terminal`. Tried in the probe, by changing only that value: one `TURN_FAILED`; status `error`; `FAILED` once with its text for the team **and** the single agent; the next message is answered and the binding is `ATTACHED` again. No row of the table changes, and the stuck conversation is repaired for every AutoByteus agent. It touches "how the runtimes classify errors", which the Scope Guardrail puts out of scope, so the Solution Designer decides whether this one value becomes part of the ticket. I did not run the runtime's own tests with it.
  - **In the team reporter only:** tell the error with the code `AgentTurnRunner.Recovered`. This keeps the scope and what the base told, but the reporter then knows a runtime's code, and the member stays stuck. FU-003 is then urgent and must say so.
- Tests to have: this case through the real native agent (`tests/unit/agent-execution/recovery-native-fixture.ts`, as in the probe), for a team and a single agent, with a next message if it is corrected at the source.
- Recommended recipient: `/solution_designer`

### AR-004 — a paused compaction's events come in another order than the design says

- Type: `Design Impact`. Severity: `Low`, category 11. Scope: `Within Approved Scope`; changes approved behavior: `No`
- Protects: AC-010
- Problem: the design says "a `diagnostic` `ERROR` and then `COMPACTION_BLOCKED`", and the hand-written probe sends them so. The runtime sends status `error`, `COMPACTION_BLOCKED`, `ERROR`, `COMPACTION_BLOCKED`. The rule gives the right result in both orders, so nothing in it changes.
- Required update: correct the sentence and the walk; let the test for AC-010 use the real native agent, as in `review-r3.test.ts.txt`, not hand-written events (Case 80).
- Recommended recipient: `/solution_designer`

### Earlier findings

| ID | Status |
| --- | --- |
| AR-001, AR-002 | `Resolved` in SR-003 (ARCH-REV-002); SR-004 does not touch them |
| CR-001 (code review) | Corrected in the design by SR-004: `Pass` |

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 7 | AR-003 (High) |
| 2 | `Data Contract And Persisted Data` | 10 | — |
| 3 | `Data-Flow Spines` | 10 | — |
| 4 | `Boundary Encapsulation` | 10 | — |
| 5 | `Ownership Overlap And Reuse` | 10 | — |
| 6 | `Dependency Graph` | 10 | — |
| 7 | `Interface Boundaries` | 10 | — |
| 8 | `Shared Structures` | 10 | — |
| 9 | `Owner-To-File Mapping` | 10 | — |
| 10 | `Removal And Legacy` | 10 | — |
| 11 | `Design Walk` | 9.5 | AR-004 (Low) |

Overall: 9.7/10. Categories 2 to 10: SR-004 adds one remembered value to the team reporter and no file, edge or interface, so they are carried.

## Classification

`Design Impact`. Task size `Medium`, architectural risk `High`, unchanged.

## Recommended Recipient

`/solution_designer`

## Residual Risks

- A reopened single agent whose last turn failed, and whose next try fails before its turn begins and without any text, is not told (`left` needs a text). The text is what separates it from a rejected message, so the rule is reasonable. Accepted.
- One member fails while another is inside a long, silent step: the binding reads `FAILED` until that member's next event. Tools work meanwhile (gate). Accepted by the design.
- No real node was run by this review.
- The timing of a late classification (MP-002) was not measured; the rule does not depend on it. The limit of 32 was judged by reading.
- A single agent whose Antigravity program ends in its turn has no failure event of its own and is not covered by UC-009, which names a team. Read only; it is as on the base.
- `docs/design-cases.md`: Cases 80 and 81 are free on `origin/personal`, autobyteus-98 and autobyteus-87.
- autobyteus-98 builds on `ObservedRunLifecycle` and waits for this merge (its design, step 4). SR-004 does not touch what it relies on.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: overall 9.7/10; Use Cases 7 (AR-003), Design Walk 9.5 (AR-004)
