# Design Review Report

Paths: `S/` = `autobyteus-server-ts/src/`, `B/` = `S/agent-execution/backends/`, `T/` = `autobyteus-ts/src/`.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-003)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-005)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md`, `probes/`, `evidence/`
- Relevant Solution Revision IDs: `SR-001` to `SR-005`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: 4
- Trigger: SR-005, the answer to the implementer's Design Impact IMP-DI1
- Prior Review Round Reviewed: 3 (`ARCH-REV-003`)
- Latest Authoritative Round: 4
- Current-State Evidence Basis: worktree at `60ba5277f2` (base `3060fe3960`). Round 4 checked the changed Grok rule against the seven new recordings, the recordings of autobyteus-882, the existing Grok tests and the ACP code of step 4 (`cb8285c01a`). I replayed the seven recordings through that code's `AcpTurnPrompts`, changed to the new rule (`probes/review-grok-end-rule.mjs`, `evidence/review-grok-end-rule.log`). Everything else is carried from rounds 1 to 3. Not run: the repository's tests, the full app, Antigravity, WSL.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: three runtimes in two packages; several messages wait in one turn; a command outlives its call; a turn stays open for an undecided message; external contracts that are partly not public.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: a message to an agent that waits for a shell command is read within 6 s, in the same turn; the command goes on; the agent decides.
- Relevant existing behavior and evidence confirmed: yes, at the lines cited below.
- Scope guardrail confirmed: yes. Other long tools, Antigravity, DeepSeek Harness, a Grok task panel and a release are outside.
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`
- Remaining material ambiguity, if any: none. The correction of SR-003 (DEC-007: AutoByteus starts the next turn with an unread message after Stop) matches the code: `T/agent/agent-turn.ts:132` closes the intake, and the refused entry is queued again.
- Use cases missing from the design: none
- Statements about existing code the design relies on: opened; they hold, also the one about notice services (a service with a notice on its way gives none to the next message).

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, 002, 003 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-004 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-005 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-006 | Passing through | Pass | Pass | Pass | Confirmed | none |
| UC-007 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-008 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-009 | Changed | Pass | Pass | Pass | Confirmed | none; two waiting messages and a moved command were probed too |
| UC-010 | Passing through | Pass | Pass | Pass | Confirmed | none |
| UC-011 | Passing through | Pass | Pass | Pass | Confirmed | none |
| UC-012 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-013 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-014 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-015 | Passing through | Pass | Pass | Pass | Confirmed | none |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/`, `evidence/` | Pass | Pass | Pass | Pass | Pass | none; my own files are named `review-*` |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | none |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | `design-spec.md` L79-93 | none |
| Root-cause classification is explicit and evidence-backed | Pass | `Missing Invariant` | none |
| Refactor needed now / no refactor needed / deferred decision is explicit | Pass | the capability check and the entry file of the admission | none |
| Refactor decision is supported by the concrete design sections or residual-risk rationale | Pass | file mapping, removal plan | none |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies It Relies On? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `RunningCommandMoved`, `CommandNotStarted` | Pass | Pass | Pass | Pass | Pass | Pass |
| `MovedShellCall`, `FollowedCallEnd` | Pass | Pass | Pass | Pass: the executor already holds buffers | Pass | Pass |
| `AgentRunBackendInputWaiting` | Pass | Pass: one per message, never rejects | Pass | Pass | Pass | Pass |
| `BackgroundTaskStart.stopCommand?` | Pass | Pass | Pass | Pass: `kill -- -<pid>` run in macOS bash 3.2, parsed by dash | Pass | Pass |
| Claude `updatedToolOutput` | Pass | Pass | Pass | Pass: `claude-hooks-by-id.log` | Pass | Pass |
| `message_settled`, `prompt_running` as today, `prompt_completed.mayBeResentMessage` | Pass | Pass | Pass | Pass: two messages each settle and run once (`review-grok-two-idle.log`, `-two-cancel.log`, `-two-taken.log`) | Pass | Pass |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Representative Reader / Semantic / Invariant Evidence Is Sufficient? | Direct Use, Rebuild, Or Migration Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Tool results in saved conversations | `Not Affected` | Pass | Pass | N/A | Pass | Results are stored as returned |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Secondary Spine Attached At A Named Node? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-004 | Return-Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-005 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-006 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-007 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-008 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-009 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ClaudeCommandBackgrounding` | Pass | Pass | Pass | Pass | |
| `AcpAgentSession` | Pass | Pass | Pass | Pass | Grok's names stay in `B/grok/` |
| `Agent` | Pass | Pass | Pass | Pass | Same shape as `appendToActiveTurn` |
| `BackgroundProcessManager` | Pass | Pass | Pass | Pass | |
| `AgentRunInputAdmissionState` | Pass | Pass | Pass | Pass | The backend offers and answers; it keeps no queue of its own |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Timing of unread messages | Pass | Pass | Pass | Pass | My own search for timers in the backends and the input folder found none with this meaning |
| Extension requests on ACP | Pass | Pass | N/A | Pass | `AcpClientConnection.extension` exists |
| Background tasks, their end and notices | Pass | Pass | N/A | Pass | |
| Texts | Pass | Pass | Pass | Pass | |
| Several messages waiting in one turn | Pass | Pass | N/A | Pass | The admission and the intake are extended; no second queue |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| Held-back rule | `ClaudeCommandBackgrounding`, `TurnForegroundCommands` (planned) | Separate owners | Pass | None. "Unread" lives in the CLI's frames on Claude and in the turn's intake (`T/agent/turn-input-intake.ts:38`) on AutoByteus. `autobyteus-ts` can't import the server, and each side must answer where the command starts. The shared parts, time and text, have one owner. A change that touches only one: Claude's CLI starts holding queued commands itself |
| Undecided messages on ACP | `UnreadMessageWatch`, `AcpTurnPrompts` | Separate owners | Pass | None. Stop clears the first at once, the second only when Grok has settled the message |
| Is this uuid still open? | `B/claude/session/claude-turn-tracker.ts:178` | One owner | Pass | None. One caller, `claude-session.ts:248` |
| Command start on Claude | `B/claude/session/claude-background-task-registry.ts:309` | One owner | Pass | None |
| How a moved command ended | `T/tools/terminal/background-process-manager.ts:175` (`own`), the executor's rest of the call | One owner | Pass | None, because `own()` runs only after the rest of the call |
| "Moved" on Claude | registry, `ClaudeCommandBackgrounding` | Separate owners | Pass | None |
| A message waiting in an AutoByteus turn | `S/agent-execution/input/agent-run-input-admission-state.ts:162`, `T/agent/turn-input-intake.ts:31`, the watch | Separate owners | Pass | None. A change that touches only one: the turn takes only one message per request, then only the intake changes |
| One dispatch at a time | `S/agent-execution/domain/agent-run.ts:380,437,439` | One owner, `claimNextInput` | Pass | None. It also closes a small gap of today: `postUserMessage` doesn't check for a running dispatch |

## Dependency Graph Verdict

Module graph: `scripts/module-cycles/check.mjs`, base `af7447b019`, type-only imports included, in a throwaway clone with every import planned in SR-003 stubbed, also `agent-run-input-entry.ts` and `AgentRunBackendInputWaiting`. Folder pairs that import each other: 76, 220 and 254 at depth 1, 2 and 3, the same before and after. 0 new pairs, exit 0.

- The new ACP and Grok files join the existing big server group (430 to 432 files) through `acp-agent-session-profile.ts`, as their neighbors do. No new break. The implementer will see this as one "review" line of the check; this is its disposition.

The planned graph is explicit: `Pass`. Edges, their steps and the forbidden shortcuts are listed; collaborators come by constructor; `agentInitialized` is set before any turn can exist.

| Common Dependency Break (Principle 11) | The Change Adds Or Extends It? | Evidence (Edge, `path:line`) | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules, directly or through a third | No | checker run above; the terminal layer imports neither `T/tools/foreground-command-control.ts` nor `T/tools/base-tool.ts` | - | Pass |
| An edge pointing back against a spine | No | - | - | Pass |
| A shared, core, or lower-level module depending on a feature or higher-level module | No | the watch imports no runtime | - | Pass |
| A boundary bypass | No | - | - | Pass |
| A hidden dependency | No | `agentInitialized` meets Principle 13 | - | Pass |
| An edge no step uses, or a missing edge | No | - | - | Pass |

Claims about imports (the watch imports no runtime; ACP code has no Grok names; tools don't import the turn), checked with the stubbed graph: `Pass`

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `UnreadMessageWatch` | Pass | Pass | Pass | Low | Pass |
| `ClaudeSdkStreamingSession.moveCommandToBackground` | Pass | Pass | Pass | Low | Pass |
| `AcpRunningTurnMessages`, `runningTurnMessages?` | Pass | Pass | Pass | Low | Pass |
| `AcpAgentSession.joinTurn` | Pass | Pass | Pass | Low | Pass |
| `Agent.moveRunningCommandsToBackground` | Pass | Pass | Pass | Low | Pass |
| `ForegroundCommandControl` | Pass | Pass | Pass | Low | Pass |
| `BackgroundProcessManager.run` outcome, `onMovable` | Pass | Pass | Pass | Low | Pass |
| `dispatchUserInput` with `{ settled }` | Pass | Pass | Pass | Low | Pass |
| `keepWaitingInTurn(claim)`, `awaitsResult(claim)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/agent-execution/input`, `B/shared`, `B/claude/session`, `B/acp`, `B/grok`, `T/agent`, `T/tools/terminal` | Pass | Pass | Pass | Pass | The watch gets the move function because the three movers are its owners' own work |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Of Shared Structure Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Timing rule | Pass | Pass | Pass | Pass | |
| Texts | Pass | Pass | Pass | Pass | |

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Specialized Variant / Composition Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `prompt_completed.mayBeResentMessage` | Pass | Pass | Pass | Pass | Pass | It says only what the name allows |
| `BackgroundTaskStart` | Pass | Pass | Pass | Pass | Pass | |

Derived consumers listed with a decision for each: `Pass`

Each domain word keeps one meaning: `Pass`

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Responsibility Matches The Intended Owner/Boundary? | Responsibilities Were Re-Tightened After Shared-Structure Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New files (`agent-run-input-entry.ts`, `unread-message-watch.ts`, `claude-command-backgrounding.ts`, `acp-running-turn-delivery.ts`, `grok-build-running-turn-messages.ts`, `turn-foreground-commands.ts`, `foreground-command-control.ts`, `running-command-notes.ts`) | Pass | Pass | Pass | Pass | |
| Changed files | Pass | Pass | Pass | Pass | `claude-session.ts` must not grow. `agent-run.ts` has 481 non-empty lines and the admission 486; the entry's types and view move out first |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All new files | Pass | Pass | Low | Pass | `foreground-command-control.ts` is right beside `base-tool.ts`; only `run_bash`, `base-tool.ts` and the turn import it |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `isSendCancelled`, `capabilitiesChecked`, `isClaimForEntry`, the second dispatch check | Pass | Pass | Pass | Pass | All uses found by search are in the plan's files |
| `queuedEntryCount`, `isInterruptRequested`, `pendingCount`, `setMcpServers?` | Pass | Pass | Pass | Pass | Search repeated: no caller in the product. `drainForProviderTurn()` and `pendingSnapshot()` can replace the test reads |
| Kept: `processState`, `setCachedModuleForTesting` | Pass | N/A | Pass | Pass | Reasons hold: tests watch the CLI process, and tests put in a fake SDK |
| Kept: `Agent.postInterAgentMessage`, `Agent.postToolExecutionResult` | Pass | N/A | Pass | Pass | Public methods of the exported `Agent` class; code outside the repository can call them, so they aren't dead in the sense of principle 17. FU-003 is rightly outside this ticket: removing them is a decision about the library and touches mostly other files. The reference of AR-007 is corrected |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Grok 1.x, `/compact`, agents without `runningTurnMessages` | No | Pass | Pass | The second `session/prompt` is the standard ACP path, not a leftover |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Five steps, runtime by runtime | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Early return, held back, read or not, two messages | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

`Fail`: AR-008.

Walked in round 4 for SR-005, with the recorded frames:

| Case | Result |
| --- | --- |
| A missed message; it fails; its first answer is empty | One turn; failed once when the prompt fails |
| Two missed messages, and a command's wake after them | Both messages in this turn; the wake opens the next turn with its note |
| A goal's wake before the message | The wake runs in this turn with its note and isn't counted; the turn stays open for the message |
| Stop with a waiting message and a running background command | The message's prompt is cancelled in this turn; the wake opens its own |
| An empty wake that ends before the message is settled (`grok-names-goal-empty.log`, 5043 to 5121) | Right only if the end uses up a *settled* message. As written, the end uses up the undecided one: AR-008 |
| Wakes without a waiting message | As today: their own turn and note |

- A `remote-turn-` announcement carried a text only for a user's own message, in every recording, so dropping that notice loses nothing. The wake's note comes with the wake's real name.
- In every recording the settlement comes before the message's prompt starts, so a rule that counts settled messages always finds one.

Walked in round 2 for SR-003; SR-004 changes none of it:

- **UC-013, AutoByteus:** m1 is offered and waits, the claim is free, m2 is offered. `TurnInputIntake.take()` gives both to the next request, in order. The two results are applied one after the other in the run's queue, so rows and notices keep the order.
- **Order after a refusal:** the walk skips only entries that wait in the active turn; an entry of an ended turn stops it, and `notInto` keeps the refused one first. I tried all 24 orders of "m1 refused, m2 refused, the turn ends, m3 arrives" in a model of these rules: always m1, m2, m3 (`probes/review-admission-order.mjs`).
- **Stop:** no claim while the interrupt is reserved; the closed intake refuses both; m1 starts the next turn after the terminal, m2 joins it. A message that is still being sent when Stop comes meets a closed intake and is refused at once.
- **A terminal seen before the result:** it stays on the entry. After `taken` it is applied, a new queueing drops it (`requeue`).
- **Server shutdown, terminate, forced release:** a waiting message is an entry, so `isQuiescent`, `waitForQuiescence` and `isRootShutdownQuiescent` wait for it. The refusal is cancelled under the fence. `tryPrepareIfQuiescent` also refuses, though no dispatch is running.
- **Runtime failure:** all entries fail; a late result finds none and only settles its notice.
- **A turn held for a compaction retry:** the waiting entry shows as `held`, as a claimed one does today, because it has the turn's id.
- **Other backends:** they never answer `{ settled }`, so no entry is ever `waiting_in_turn` and the walk is today's.
- **UC-012, a failed resent prompt:** its own end signal ends the turn as failed. **UC-004, a cut character:** the log gets the bytes.
- The other use cases: carried from ARCH-REV-001; nothing they rest on changed.

## Material Premise Validation (Only When Needed)

### `MP-001` — a message that Grok runs as its own prompt ends with an error

- Related approved requirement or established contract: REQ-007, AC-009; the existing rule "a failure of any message fails the turn" (`autobyteus-server-ts/docs/modules/grok_build_runtime.md`, Turn end classification)
- Relevant use case(s): UC-012
- Initiating basis kind: `User`
- Independent product-supported initiating trigger or applicable governing contract: the user sends a message to a working Grok agent
- Support evidence: UC-012; the message arrives after Grok's last step
- Forward current or approved target production caller/event path: `AcpAgentSession.joinTurn` -> interjection -> `steer_settled queued_for_next_turn` -> `prompt_running remote-turn-…` -> the provider answers this prompt with an error (usage limit, network) -> `turn_completed` with an error -> `onPromptCompleted` (`acp-agent-session.ts:394-401`)
- Lifecycle preconditions and material consequence at the claimed point: the message has no `session/prompt` request of its own, so this signal is the only report of its failure
- Reachability: `Reachable`. The provider-error path exists and is handled today for Grok's own prompts; I didn't provoke one in a resent prompt.
- Review consequence / proportionate response: decided at the prompt's own end signal (`AcpTurnPrompts`, DS-007); AR-002 stays resolved with SR-005

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`, for one sentence of the new rule. Deciding at the end is right and fits all recordings. But the rule doesn't say clearly which message an end uses up, and as written it ends the turn too early in a recorded case. Steps 1 to 3 of the implementation aren't affected.

## Findings

### AR-008 — An empty wake uses up a message that Grok hasn't settled yet

- Type: `Design Impact`
- Severity: `Medium`; category 11
- Protects: REQ-007, UC-012, AC-009
- Scope status: `Within Approved Scope`
- Required update changes approved behavior: `No`
- Affected behavior: a message that reaches Grok while one of its empty wakes runs
- Problem: the rule defines an expected message as "undecided, or settled as `runs_next`" and then says that a prompt ending with `mayBeResentMessage` "uses up one expected message". So the end of an empty wake also uses up a message Grok hasn't decided on. The turn ends at once, and the message is answered in a turn that Grok opens. AC-009 asks for the same turn. The Risks section describes this early end only for a message that is already settled and says it wasn't seen; that fits a narrower rule than the one written.
- Evidence: `design-spec.md`, Ownership Map, `AcpTurnPrompts`, first and third bullet; `evidence/grok-names-goal-empty.log` 5043 to 5121: the empty wake U5 starts, the message comes, U5 ends as `remote-turn-`, and only then the message is settled and runs as U7. My replay of this log: with the rule as written the turn ends at U5 and "D" comes in the next turn; when only a settled message is used up, "D" comes in the same turn. The other six recordings come out the same with both.
- Required update: say that such an end uses up one message settled as `runs_next`, and none when no message is settled yet; an undecided message stays expected. Name the recorded case in the walk with its result (one turn, U5 to U7).
- Proportionate because: one sentence. In all recordings a message's own prompt starts after its settlement, so nothing else is needed.
- Recommended recipient: `/solution_designer`

## Review Scorecard

| # | Category | From the verdicts above (Principles) | Score | Open finding IDs |
| --- | --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | Routing Classification, Use Cases And Behavior Basis, Supplemental Artifacts, Task Design Health, Material Premise, Unresolved Gaps (1, 2) | 10 | - |
| 2 | `Data Contract And Persisted Data` | Data Contract, Persisted-Data Transition (3, 4) | 10 | - |
| 3 | `Data-Flow Spines` | Spine Inventory (5, 7) | 10 | - |
| 4 | `Boundary Encapsulation` | Boundary Encapsulation (6) | 10 | - |
| 5 | `Ownership Overlap And Reuse` | Existing Capability Reuse, Ownership Overlap (6–10) | 10 | - |
| 6 | `Dependency Graph` | Dependency Graph (11, 13) | 10 | - |
| 7 | `Interface Boundaries` | Interface Boundary (8, 12) | 10 | - |
| 8 | `Shared Structures` | Reusable Owned Structures, Shared Structure Tightness (14) | 10 | - |
| 9 | `Owner-To-File Mapping` | Subsystem Allocation, File Responsibility, Placement (15) | 10 | - |
| 10 | `Removal And Legacy` | Removal / Decommission, Legacy (16, 17) | 10 | - |
| 11 | `Design Walk` | Change / Refactor Safety, Example Adequacy, Design Walk (18, 19) | 8 | AR-008 |

Overall: `9.8` / 10. Categories 2, 8 and 11 were checked again for the changed rule; the others are carried from ARCH-REV-003.

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

- Accepted, as the design records it: an empty wake that runs after the settlement and before the message's prompt is taken for the message. Nothing is lost.
- Suggestion for that case, not required: Grok's `_x.ai/queue/changed` lists the waiting message in `entries`, with its `remote-turn-` id, while a wake runs (`grok-names-goal-end.log` 5304). That could tell the two apart without the 300 s risk, if it ever matters.
- `acp-agent-session.ts` has 496 non-empty lines of 500. The new field fits, but not much more.
- On AutoByteus and Grok a quick command that starts after a message has already waited 3 s is moved within a second. The design records this tradeoff.
- If Grok never settles an interjection, the turn ends through the 300 s idle timeout, and that fails the session. The design names it.
- Grok's extension methods aren't a public contract (RSK-001). The probes ran against the CLIs, not in the full app (RSK-002). WSL and Antigravity weren't probed.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: overall `9.8`/10; category 11 `8` (AR-008)
- Notes: AR-001 to AR-007 are resolved. Rounds 1 to 3 passed the old Grok rule although `grok-both.log` 52.8 already showed a wake announced as `remote-turn-`; the implementer's replay tests found it.
