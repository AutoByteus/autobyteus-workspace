# Design Spec: application tools after an error (autobyteus-97)

## Solution And Approval Basis

- Revision: `SR-005` (corrects `SR-004` after ARCH-REV-003); requirements approved at `SR-005` (Solution Designer within the direction, user informed)
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation: `investigation-notes.md`
- Authorities read (2026-12-26): `design-principles.md`, repository `DESIGN.md`; `design-examples.md` not needed
- Conflicts between them: none

Paths are relative to `autobyteus-server-ts/src/`, unless they start with a package's name.

## Current-State Read

A run's owner reports phases (`ObservedRunLifecycleEvent`) to `ApplicationRunObserverService`, which stores the binding's status and tells the application. The tool gate (`ApplicationRunOwnershipService.requireLiveApplicationToolProducer`) reads that status.

Four faults:

1. The team's reporter calls any `ERROR` a failure (`team-run-service.ts:385`).
2. Neither reporter ever says that a failed run works again; the single agent's stops reporting for good (`agent-run-lifecycle-observer.ts:52-55`).
3. The gate takes `FAILED`, which says what happened last, for "not live", although the same file, inputs, stop and idle shutdown treat it as live.
4. The AutoByteus runtime sends the error that ends a turn as `diagnostic`, one the turn survives (`autobyteus-ts/src/agent/loop/agent-turn-runner.ts:158-163`). No `TURN_COMPLETED` follows, so the server never learns that the turn is over: it reads "running", and holds back the next message.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`. About six server source files, one value in the native runtime and four documents, in existing owners; one new domain file, one function moved to its own file.
- Architectural risk: `High`. It changes when application tool calls are admitted, and the run lifecycle told to application backends (`RUN_FAILED`, status), from interleaved runtime events. No schema, contract type, deployment or migration change.
- Escalation trigger: a need for a new application event or status, a change to how a runtime classifies errors beyond the one value of UC-010, or to the lanes of run activation.

## Architecture Investigation Evidence

`investigation-notes.md`: Source Log, "Who reads FAILED / ATTACHED", R-1 to R-12.

## Intended Change

The gate admits calls of every live binding. Both reporters use one rule for "works", "failed" and "works again", and the team's tells a failure from a mended error. The native runtime names the error that ends a turn as `terminal`.

## Change Scope (Mandatory)

- In scope: UC-001, UC-003, UC-004, UC-005, UC-008, UC-010: the one effect value in the native turn runner, the tool gate, the two run lifecycle reporters, their shared rule, documents and tests.
- Derived consumers: the readers of the status are in the investigation notes; none needs a change.
- Deliberately left alone: `ApplicationRunObserverService` (its handlers already do what is needed), `AgentRunCanonicalFailureObserver`, `LifecycleStatusEventTransformer`, every other error classification of the runtimes, the SDK contracts, the sample applications.
- Follow-ups: FU-001 to FU-003.

## Terminology

`FAILED` (binding): the run's latest failure is not followed by work yet. It does not say the run has ended; `TERMINATED` and `ORPHANED` do. **Mended error**: an `ERROR` whose effect is `diagnostic`: its sender says the turn goes on. An `ERROR` that names no effect (`null`) is a failure: its sender says nothing about it.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current Path | Target Path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | member `ERROR` (diagnostic) → `FAILED` → gate refuses | the error changes no phase → gate admits | DS-002, DS-001 |
| UC-002 | Passing through | canonical observer ignores it | unchanged | DS-003, DS-001 |
| UC-003 | Changed | `FAILED` for good | failure → `FAILED`; member `running` → `ATTACHED` → gate admits | DS-002, DS-001 |
| UC-004 | Changed | `FAILED`, reporter closed | reporter stays; `running` → `ATTACHED`; program gone → next input starts it, reporter follows it | DS-003, DS-001 |
| UC-005 | Changed | any error stops all members' tools | gate admits at once; the next `running` of the other member → `ATTACHED` | DS-002, DS-001 |
| UC-006 | Passing through | `FAILED` + `RUN_FAILED` | the same; for a native member told when its turn has ended | DS-002, DS-003 |
| UC-009 | Passing through | every `ERROR` of a member → `FAILED` | an `ERROR` without effect, or a paused compaction → `FAILED` | DS-002 |
| UC-010 | Changed | native error, `diagnostic`, and no end of the turn → server reads `running` for good; team `FAILED`, single agent nothing | the error is `terminal` → `TURN_FAILED`, status `error` → `FAILED` once; next message → `ATTACHED` | DS-002, DS-003 |
| UC-007 | Passing through | refused | refused | DS-001 |
| UC-008 | Changed | stored `FAILED` refuses | gate admits; works again → `ATTACHED` | DS-001 |

## Relevant Supplemental Task Artifacts

`evidence/reproduction.test.ts.txt` (AC-001 to AC-004): fails on the base, passed with a thrown-away prototype of this design (investigation notes, Prototype). `evidence/architecture-review/review-r1.test.ts.txt` (one `FAILED` per turn): passes, 9 of 9, with every told turn remembered.

## Task Design Health Assessment (Mandatory)

- Change posture: bug fix.
- Root cause: `Duplicated Policy Or Coordination` (two reporters each with their own rule for working and failure, which drifted) and a status read as something it does not say.
- Refactor needed now: yes, small. The shared rule gets one owner, and the team's reporter moves out of `TeamRunService` (425 lines, a service of run operations), next to the agent's existing counterpart. Fixing both in place would write the same rule twice again.

Structural triggers that fired: repeated coordination (8) and ownership overlap (10) → `ObservedRunLifecycle`; several kinds (1) → team and agent walked separately; responsibility overload (15) → the move. Data contract (3): no shape changes.

## Data Contract

No field, value or message is added. `ObservedRunLifecycleEvent.phase` keeps its values; `ATTACHED` gets one more occasion:

| Phase | Meaning after the change |
| --- | --- |
| `ATTACHED` | The run is attached: at the start of the report, **and again when a run that failed works again** |
| `WORKING` / `WAITING` | Unchanged; `WORKING` comes after such an `ATTACHED` |
| `FAILED` | A failure, once each. The report goes on after it |
| `TERMINATED` | Unchanged; the last one |

Validation: UC-003, for example, gives `ATTACHED, WORKING, WAITING, FAILED, ATTACHED, WORKING`. `handleAttached` stores `ATTACHED`, clears the error and sends nothing, as no launch waits. Order matters: the status is stored before `WORKING` makes the open windows read again.

## Persisted Data / State Transition Decision

`Directly Usable — No Migration`. The same statuses, and a transition that a reopen writes already. A binding stored `FAILED` is admitted by the gate at once.

## Data-Flow Spine Inventory

| ID | Scope | Use Cases | Attached At | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | All with a tool call | — | Agent's tool call | Application's handler, result to the model | `ApplicationAgentToolGateway`; admission: `ApplicationRunOwnershipService` |
| DS-002 | Return-Event | Team: UC-001, 003, 005, 006 | the run's owner, at each member event | Root Team event | Stored status, `RUN_FAILED` | `ObservedRunLifecycle`, `ApplicationRunObserverService` |
| DS-003 | Return-Event | Agent: UC-002, 004, 006 | the run's owner, at each run event | `AgentRun` event | As DS-002 | As DS-002 |

```text
DS-001  Tool call -> ApplicationAgentToolGateway -> requireLiveApplicationToolProducer -> worker -> result
DS-002  RootTeamRun events -> team lifecycle reporter -> ObservedRunLifecycle -> ApplicationRunObserverService -> binding store, ingress
DS-003  AgentRun events (followRun) -> agent lifecycle reporter -> ObservedRunLifecycle -> ApplicationRunObserverService -> the same
```

## Ownership Map

```text
ObservedRunLifecycle (runtime-management/domain/observed-run-lifecycle.ts; planned)
- Decides: when a run counts as working, failed, and attached again
- Holds: which of its agents run; whether it failed and has not worked since
- Publishes: ObservedRunLifecycleEvent, the only place that builds one
- Does not own: what counts as a failure in a runtime's events (the reporters); storing (observer service)

Team lifecycle reporter, observeRootTeamRunLifecycle (agent-team-execution/services/team-run-lifecycle-observer.ts; planned, moved)
- Decides: which member events are a failure
- Holds: per member, the failure its open turn declared; the turns already told; the last compaction pause told
- Used by: TeamRunService.observeTeamRunLifecycle, which keeps resolving the live root

Agent lifecycle reporter, observeRunLifecycle (existing, modified)
- Now: stops at a failure. After: reports until the run has ended or its caller stops it
- Decides: which status `error` is a new failure; when the run has ended

ApplicationRunOwnershipService (existing, modified)
- Decides: whether a tool call's producer is live. After: ATTACHED and FAILED are
```

## The rules

### ObservedRunLifecycle

```ts
class ObservedRunLifecycle {
  constructor(runtimeSubject, runId, listener);
  attached(): void;                                             // the report's start
  agentStatus(agentRunId: string, status: string): void;        // every agent of the run, a single agent is one
  agentFailed(agentRunId: string, errorMessage: string | null): void;
  terminated(): void;
  get failed(): boolean;                                        // failed, and has not worked since
}
```

- `agentStatus`: note whether the agent is `running`; then `update`.
- `update`: *working* is "any agent running". If it is working and `failed`: `failed = false`, emit `ATTACHED`. Then, if *working* changed, emit `WORKING` or `WAITING`.
- `agentFailed`: that agent no longer counts as running; `update`; then `failed = true` and emit `FAILED` with the text. (A single agent keeps today's order `WAITING`, `FAILED`.)

### Team reporter: what is a failure

| Member event | Rule |
| --- | --- |
| `TURN_STARTED`, `TURN_INTERRUPTED` | Forget the declared failure |
| `TURN_FAILED` | Of a turn told already: nothing. Else remember its turn and text |
| `ERROR` with `errorEffect` `terminal` that names a turn told already | Nothing |
| `ERROR` with `errorEffect` `terminal`, any other | A failure: `agentFailed` with its text; its turn (its own, else the declared one) is told; forget the declared failure |
| `ERROR` with `errorEffect` `diagnostic` | No failure |
| `ERROR` that names no effect (`null`) | A failure of its own: `agentFailed` with its text. No turn is told by it, and a declared failure stays declared |
| `COMPACTION_BLOCKED` | A failure: `agentFailed` with `recovery.message`, once for each pause (`block.operationId` and `block.failureEpoch`; the event is published again for the same pause). No turn is told by it |
| `AGENT_STATUS` | `agentStatus`; then, if it is `error` and a failure is declared: `agentFailed` with that text; its turn is told; forget |

**Each turn of a member is told once.** The reporter remembers the member's told turns, not only the last one, because both events come again for one failure:

- Codex sends `error`, then `turn/completed` failed, and sometimes `thread/status/changed`: each is a terminal `ERROR` of the same turn.
- A usage-limit classification repeats `TURN_FAILED`, for Claude, Grok and Antigravity possibly after the next turn has failed too.

It remembers the last 32 told turns of a member, as many as `AgentTurnFailures` can repeat (`REMEMBERED_TURNS`, `agent-turn-failures.ts:10`). A terminal `ERROR` without a turn (a member that cannot start, a refused event) is always told.

**Errors without an effect.** All senders of a run `ERROR` were read. Two name no effect, and both are failures: Antigravity's program ended in the turn (`agy-agent-run-backend.ts:380-383`; only `TURN_INTERRUPTED` follows), and a message that failed before it was sent (`unsent-input-failure-observer.ts:27-33`). Every sender that mends an error says `diagnostic`. So a missing effect counts as a failure: a new sender that forgets it is told, not lost.

**A turn that an internal error ends** (AutoByteus runtime, `AgentTurnRunner.Recovered`) gets the effect `terminal` where it is sent. "Recovered" speaks of the agent, which stays usable, not of the turn, which is over. It then takes the existing way of any failed turn: `AgentTurnFailures` makes the one `TURN_FAILED`, the status becomes `error`, the fourth row and the canonical observer tell it. No row and no branch on the code is added. The runtime's own `AgentTurnRecoveredEvent`, the outcome `recovered` and its idle status stay. The error's text stays too.

**A paused compaction** (AutoByteus runtime) sends status `error`, `COMPACTION_BLOCKED`, a `diagnostic` `ERROR` and `COMPACTION_BLOCKED` again, and waits for the person. The event says the pause; the `ERROR` stays without effect here. A single agent is told through its status `error`, as today. After a retry the member is `running`: `ATTACHED`. Its text is "Compaction failed — send a message to retry", which says what to do; before, it was the runtime's own error text.

Texts go through `applicationErrorText(message, keyProblem)`, as now. The fourth row carries Codex and the other runtimes, a member that cannot start, and a refused event; the last row the AutoByteus runtime, whose failed turn has only a passing `ERROR`. A status `error` without a declared failure tells nothing, so one that comes before its `ERROR` makes no second `RUN_FAILED`.

At the start: `attached()`, then `agentStatus` for every leaf snapshot. As today, the root's end gives `TERMINATED`.

### Agent reporter: what is a new failure

`AgentRunCanonicalFailureObserver` stays. It answers at **every** status `error`, and the report now goes on, so the reporter needs a rule for repeats. It keeps `worked` (true at first, unless the run starts with status `error`, as a restored failed run does) and `left` (another status than `error` since the last failure):

- status `running`: `worked = true`;
- another status than `error`: `left = true`;
- a failure answered: told if `worked`, or if `left` and it has a text (a new try that failed before its turn began); then both are false. Otherwise it is the same failure.

`follow(run)` for a new `AgentRun` (account move, start after a failure) reads its status by the same two rules and never tells a failure from it.

End: `checkEnd` does nothing while `lifecycle.failed`. A failed run whose program is gone keeps its `FAILED` binding, as today, and the next input starts it again (DEC-004). After it worked again, its end is `TERMINATED` as for any run.

### Gate

`requireLiveApplicationToolProducer` admits `ATTACHED` and `FAILED`; `TERMINATING`, `TERMINATED` and `ORPHANED` are refused. All its other checks (application, binding, producer, live Team member) stay. The refusal reads "… is not live."

## Return Or Event Spines / Bounded Local Spines

DS-002 and DS-003 above. The binding's queue in `ApplicationRunObserverService` stays the only place that orders them. No new timer.

## Off-Spine Concerns

Key problems: `applicationErrorText` at both reporters, unchanged.

## Existing Capability / Subsystem Reuse Check

| Need | Searched | Existing Holder | Decision |
| --- | --- | --- | --- |
| Works / failed / works again, for both kinds | `WORKING`, `setWorking`, `anyRunning`, `phase` in `src` | Two copies: `team-run-service.ts:366-382`, `agent-run-lifecycle-observer.ts:27-40` | One new owner; both copies removed |
| Is a binding live | `NONTERMINAL_STATUSES` | `application-run-ownership-service.ts` | Not reused: it holds `TERMINATING`, which a tool call must not pass |
| Store "attached again" | `handleAttached` | Observer service | Reuse unchanged |

## Ownership Overlap Check (Mandatory)

| Item | Owners | Verdict | What Changes |
| --- | --- | --- | --- |
| "The run is working" | both reporters | One owner | `ObservedRunLifecycle` |
| "This turn failed" | `AgentTurnFailures` (`TURN_FAILED`), reporters | Separate owners: the reporters read its result and decide only what to tell once | — |
| Agent and team failure rules | canonical observer, team reporter | Separate owners: different event forms (`AgentRunEvent` payloads, presented team events). The agent's reads the status alone; the team also hears members that have no run yet | — |
| "This error ends the turn" | native turn runner (sender), `AgentTurnFailures` | One owner: the sender names it, the server believes it | The sender names it rightly |
| "The run is live" for a tool call | gate, observer | One owner: the gate; status is its input | Gate no longer reads `FAILED` as ended |

Second pass: no new overlap.

## Dependency Rules

| From | To | Used By | |
| --- | --- | --- | --- |
| Both reporters | `ObservedRunLifecycle` | DS-002, DS-003 | Allowed |
| `TeamRunService` | team reporter | DS-002 | Allowed (gives it the root and `subscribeToLifecycle`) |
| `ObservedRunLifecycle` | agent or team execution | — | Forbidden: the status is a plain string |
| Gate | reporters | — | Forbidden: it reads the stored binding |

No process-wide binding or late-connected collaborator is added.

## Final File Responsibility Mapping / Change Inventory

| File | Change | Concern |
| --- | --- | --- |
| `runtime-management/domain/observed-run-lifecycle.ts` | Add | The shared rule |
| `runtime-management/domain/observed-run-lifecycle-event.ts` | Modify | Phase comment: attached again; the report goes on after `FAILED` |
| `agent-team-execution/services/team-run-lifecycle-observer.ts` | Add (moved) | The team reporter |
| `agent-team-execution/services/team-run-service.ts` | Modify | `observeTeamRunLifecycle` resolves the root and calls it; unused imports go |
| `agent-execution/services/agent-run-lifecycle-observer.ts` | Modify | Goes on after a failure; uses the shared rule |
| `application-orchestration/services/application-run-ownership-service.ts` | Modify | The gate |
| `application-run-observer-service.ts`, `agent-run-canonical-failure-observer.ts`, `application-agent-tool-gateway.ts` | Keep | On the spines |
| `autobyteus-ts/src/agent/loop/agent-turn-runner.ts` (l. 162, `AgentTurnRunner.Recovered`) | Modify | `effect: 'terminal'` |
| `autobyteus-ts/docs/agent_runtime_loop_and_interrupt.md` ("Recoverable Execution Failures"), `autobyteus-server-ts/docs/modules/agent_execution.md` (~1450) | Modify | The turn has failed and is told so; the agent stays usable and takes the next message |
| `docs/custom-application-development.md` (~609-624) | Modify | `RUN_FAILED` / `FAILED` for authors: a real failure, also of a turn; the run may work again, then its binding is `ATTACHED` again and no event says so; tools work meanwhile |
| `autobyteus-server-ts/docs/modules/application_orchestration.md` (lifecycle ingress, "A team member's failure is …": all of the table's failures; `:343-346`, which says the tool gate requires an `ATTACHED` binding: now `ATTACHED` or `FAILED`), `application_communication_model.md:52` | Modify | The same rules for maintainers |
| Tests of the investigation notes' table | Modify / extend | Below |

`docs/design-cases.md`: Case 80 (AR-001), Case 81 (CR-001) and Case 82 (AR-003) added with the revisions.

## Legacy Removal / Decommission Plan (Mandatory)

| Removed | Replaced By |
| --- | --- |
| Report ends at `FAILED` (`close()` in the agent reporter), and the test that asserts it | The report goes on |
| `ERROR` = failure in the team reporter | The table above |
| `leafStatuses` / `anyRunning` / `working` in `TeamRunService`; `working` / `setWorking` in the agent reporter | `ObservedRunLifecycle` |

No compatibility path. No dead code found in the touched parts besides imports freed by the move.

## Change Sequence

1. `ObservedRunLifecycle` with its unit test. 2. Both reporters. 3. The gate. 4. Existing tests, documents. 5. Real-node proof.

## Key Tradeoffs

- Admitting `FAILED` at the gate **and** correcting the status: the first removes the damage at once and without races; the second makes the status true for the application and the user. Either alone leaves a use case open (UC-005 / UC-003).
- For a native team member, `RUN_FAILED` now comes when its turn has ended, moments later than today, as for a single agent.

- UC-010 is corrected at its sender, not in the team's table: a row for one runtime's error code would tell the team, but leave the agent stuck and a single agent untold.

## Risks

- The corrected value reaches every AutoByteus agent, not only applications: its conversation now shows a failed turn instead of an error row under an agent that reads "working". That is the truth, and the same as for any other failed turn. Readers of `TURN_FAILED` were checked: the model router's own failed turn is noticed at once instead of at its time limit; nothing switches models from it.
- One failed member with another working writes `FAILED` and `ATTACHED` within moments. A window that reads between them shows Failed until its next refresh. Accepted: today it shows Failed for good.
- autobyteus-98 plans a new phase in the same reporters. This ticket lands first; its extension point is then `agentStatus` in `ObservedRunLifecycle`. Check both branches again before the merge.

## Design Walk (Mandatory)

| Walk | Result |
| --- | --- |
| UC-001 | `ERROR` diagnostic: nothing; status `running`: no change. Gate: `ATTACHED`. Handler runs |
| UC-002 | Canonical observer drops it. As today |
| UC-003, Codex (`error`, `turn/completed` failed, perhaps `thread/status/changed`) | `TURN_FAILED` remembered; first `ERROR` terminal → `WAITING`, `FAILED`, turn told; status `error`: nothing declared, silent; second and third `ERROR` of that turn: told already, silent. Next turn: `running` → `ATTACHED`, `WORKING`; tool admitted. It fails too → one more `FAILED`. **First walk (SR-002) was wrong:** it took one `ERROR` per failure (AR-001) |
| UC-003, late classification (turns c1 and c2 fail, then `TURN_FAILED` again for c1 and for c2) | One `FAILED` for each; both repeats are of told turns, silent. **Failed in SR-002**, which remembered only the last told turn: four instead of two (AR-001) |
| UC-005, the same two with another member at work | One `FAILED` per turn, each followed by one `ATTACHED` |
| UC-003, native | `ERROR` diagnostic, `TURN_FAILED`, `TURN_COMPLETED`, status `error` → `WAITING`, `FAILED` once |
| UC-004 | As above through the canonical observer. **First walk failed:** without `close()` every later status `error` told the failure again → `worked` / `left` added |
| UC-004, program gone | `checkEnd` waits while failed; next input: `followRun` gives the new run; `running` → `ATTACHED` |
| UC-004, reopened failed run | Starts with status `error` → `worked` false → an `error` before its first turn tells nothing |
| UC-005 | A: `FAILED`. B's tool call: admitted. B's next status `running` → `ATTACHED`. B ends → `WAITING` |
| UC-006, cannot start | `runtime/terminal` → `FAILED` at every try, as today |
| UC-006, status before its `ERROR` | Team: nothing declared → silent, then `ERROR` tells it with text. Agent: told at the status without text, the later text belongs to the same failure: one `RUN_FAILED`, as today. **First walk failed** for the team when a bare status `error` was a failure → only a declared one is |
| UC-006, stop and idle shutdown | The host detaches the observer first and waits for the event in work, so no late `ATTACHED` follows `TERMINATED` |
| UC-009, program dies in the turn | `ERROR` without effect → `WAITING`, `FAILED` with its text; status `offline`; `TURN_INTERRUPTED`: silent. The next message starts it: `ATTACHED`. **Failed in SR-003** (CR-001): "any other" took it for mended |
| UC-009, message not sent | `ERROR` without effect → `FAILED`. While the member is in a turn, its next `running` → `ATTACHED` |
| UC-009, paused compaction | Status `error`: nothing declared; `COMPACTION_BLOCKED` → `FAILED` once; `ERROR` diagnostic: silent; `COMPACTION_BLOCKED` again: the same pause, silent; retry → `ATTACHED`, `WORKING`; pauses again → one more `FAILED`; the turn may still fail later: its turn was not told, so it is told. **Lost in SR-003 without saying so** |
| UC-010, team and single agent | `TURN_FAILED` declares; `ERROR` terminal → `WAITING`, `FAILED` once with its text; status `error`: silent. Next message: answered; `ATTACHED`, `WORKING`, `WAITING`. Run with the real native agent (R-10). **Failed in SR-004**, which had only read this path: nothing told, agent stuck (AR-003) |
| UC-007 | Statuses refused; a member not live refused by `requireLiveTeamMember` |
| UC-008 | Stored `FAILED`: admitted; at a server start recovery observes it: `ATTACHED` at once, as today |
| Ownership, dependencies | One owner for each item; no cycle |

## Guidance For Implementation

- Start from `evidence/reproduction.test.ts.txt`.
- Unit tests to have: `ObservedRunLifecycle`; every row of the team table with events made by the real transformer; for a single agent, a team, and a team with another member at work, one `FAILED` per turn in the three sequences of `evidence/architecture-review/review-r1.test.ts.txt`: Codex's own notifications **through its real thread and converter**, the native failure, and the late classification after the next turn failed; agent repeats, reopened failed run, program gone; gate for all five statuses.
- Real node, for a team and a single agent (AC-001 to AC-004): extend or follow `tests/e2e/applications/autobyteus-runtime/native-application-tool-search.e2e.test.ts`: the scripted model names an unknown tool, then calls the application's tool; and a refused model call, then a new message whose turn calls it. Assert the handler's answer in the model's request, the binding's status and the journal. A Codex connection loss with a scripted or live runtime is a welcome extra; its event form is covered by the unit rows.
- For SR-004 (AC-010): change the test line that asserts the old row (`team-run-lifecycle-observer.test.ts:36`); add Antigravity's program end through its real backend and the message that was not sent (`evidence/code-review/CRR-001-error-without-effect-probe.test.ts.txt`), and the paused compaction for a team and a single agent.
- For SR-005 (AC-010, AC-011): the paused compaction and the turn ended by an internal error run through the **real native agent**, as in `evidence/architecture-review/review-r3.test.ts.txt` with `tests/unit/agent-execution/recovery-native-fixture.ts`, not with events written by hand. AC-011 includes the next message. Also one test in `autobyteus-ts` for the value sent. The server uses the built `autobyteus-ts/dist`: build that package first.
- `tests/architecture` lists some of the touched files by path; run it.
- Name no private application anywhere. Do not commit the SDK packages' `dist/`.
