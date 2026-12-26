# Design Review Report (autobyteus-97)

**Result: `Pass` · 10/10.** SR-005 corrects both findings of round 3. The native runtime names the error that ends a turn as `terminal`, so a team and a single agent are told once and the agent takes the next message (AR-003). The order of a paused compaction's events is right (AR-004). No open finding. SR-004's rules were already confirmed in round 3.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (approved at `SR-005`)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (`SR-005`, commit `cfff541581`)
- Supplemental Task Artifacts Reviewed: `evidence/reproduction.test.ts.txt`, `follow-ups.md`, `evidence/paused-compaction-probe.test.ts.txt`, `evidence/code-review/`, `docs/design-cases.md` Cases 80 to 82, `evidence/internal-error-turn-probe.txt`
- Relevant Solution Revision IDs: `SR-001` to `SR-005`; code review `CRR-001`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4
- Trigger: `SR-005` from `/solution_designer`, correcting AR-003 and AR-004
- Prior Review Round Reviewed: 3 (`ARCH-REV-003`, `Fail`)
- Latest Authoritative Round: 4
- Current-State Evidence Basis: branch `cfff541581` (SR-003 implemented, SR-004 and SR-005 not); `origin/personal` is at `402992cdf6`, whose changes do not touch this area.
  - Round 3: SR-004's rules behind the real native agent, `AgentRun`, transformer and adapter, with a scripted model (`evidence/architecture-review/review-r3*`).
  - Round 4: every reader of an error's effect and of `TURN_FAILED` in the server and the web app, read; one more sequence run (`review-r4*`).
  - From the Solution Designer, not repeated: the value in a really built runtime, 1123 runtime and 4131 server tests.
  - No real node was run by this review.

## Routing Classification Review

- Task size: `Medium`; architectural risk: `High`
- Classification rationale reviewed: admission of tool calls and the run lifecycle told to application backends, from interleaved events
- Independent Architecture Review required by the classification: `Yes`
- Correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved behavior understood: a live run keeps its application tools after any error; a mended error is no failure; a failed run that works again is `ATTACHED`; a real failure is told **once**, on every runtime, for a team as for a single agent (REQ-004).
- Existing behavior confirmed: the three faults, at the cited lines; the reproduction fails on the base and passes with the design's rules.
- Scope guardrail confirmed: yes. Findings traceable to approved requirements: `Yes`. Remaining ambiguity: none. Use cases missing: none. The Scope Guardrail names the one runtime value as its exception, approved at SR-005.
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
| UC-009 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-010 | Changed | Pass (was AR-003) | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear | Linked | Complete | Consistent | Status Clear | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/reproduction.test.ts.txt` | Pass | Pass | Pass | Pass | Pass | None. It sends one terminal `ERROR` per failed turn; Codex sends more; `evidence/architecture-review/` covers that, and the design now names both |
| `evidence/paused-compaction-probe.test.ts.txt` | Pass | Pass | Pass | Pass | Pass | None. Marked superseded by `review-r3.test.ts.txt` |
| `evidence/internal-error-turn-probe.txt` | Pass | Pass | Pass | Pass | Pass | None |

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
| `AgentTurnRunner.Recovered` (real native agent, a real file error) | SR-004: nothing, the member stays `running` (AR-003). SR-005: below |

**SR-005:**

| Walk | Result |
| --- | --- |
| UC-010, then the next message (Solution Designer, really built runtime) | One `TURN_FAILED`; `FAILED` once with its text, team and single agent; answered; `ATTACHED`. `Pass` |
| UC-010 with a second message already waiting (`review-r4-results.txt`) | The first turn is told failed once; the waiting message is then answered; `ATTACHED`. `Pass` |
| Readers of the effect `terminal`: status, input queue, interrupt, segments, file changes, usage limit, memory, application stream, web conversation | Each takes it as any failed turn. The input queue is released; no usage limit is read from it, since that needs its own error kind; the web shows one failure card, no second row. `Pass` |
| Readers of the code `AgentTurnRunner.Recovered` | None. `Pass` |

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

None.

## Review Decision

`Pass`

## Findings

No open finding.

| ID | Severity | Status | Verified |
| --- | --- | --- | --- |
| AR-001, AR-002 | High, Low | `Resolved` in SR-003 | ARCH-REV-002; SR-004 and SR-005 do not touch them |
| CR-001 (code review) | High | Corrected in the design by SR-004 | ARCH-REV-003: every sender read |
| AR-003, a native turn that stops on an internal error is not told, and the agent stays "working" | High | `Resolved` in SR-005 | Effect `terminal` at the sender (`agent-turn-runner.ts:162`); UC-010, AC-011, DEC-006 and the guardrail agree; no row for a runtime's code in the reporter; both walks above |
| AR-004, order of a paused compaction's events | Low | `Resolved` in SR-005 | Rule and walk corrected; the test runs the real native agent |

Full text of AR-003 and AR-004: this report at commit `373d05ef1e`.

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

Overall: 10/10. Categories 2 to 10 are carried: SR-005 changes one value in an existing file and adds no file, edge or interface.

## Classification

None (`Pass`). Task size `Medium`, architectural risk `High`, unchanged.

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

- A reopened single agent whose last turn failed, and whose next try fails before its turn begins and without any text, is not told (`left` needs a text). The text is what separates it from a rejected message, so the rule is reasonable. Accepted.
- One member fails while another is inside a long, silent step: the binding reads `FAILED` until that member's next event. Tools work meanwhile (gate). Accepted by the design.
- No real node was run by this review.
- The timing of a late classification (MP-002) was not measured; the rule does not depend on it. The limit of 32 was judged by reading.
- A single agent whose Antigravity program ends in its turn has no failure event of its own and is not covered by UC-009, which names a team. Read only; it is as on the base.
- `docs/design-cases.md`: Cases 80 to 82 are free on `origin/personal`, autobyteus-98 and autobyteus-87.
- autobyteus-98 builds on `ObservedRunLifecycle` and waits for this merge (its design, step 4). SR-005 does not touch what it relies on.
- The failed turn's text still says "Agent turn … recovered after an execution failure", on a card that reports a failure. Kept on purpose by the design; a clearer sentence would be a small later improvement.
- A Stop that cannot be recorded leaves the agent stuck, as before this ticket: FU-003.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; no category below 10; no open finding
