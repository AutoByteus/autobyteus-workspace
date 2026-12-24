# Design Review Report

Paths: `S/` = `autobyteus-server-ts/src/`, `B/` = `S/agent-execution/backends/`, `T/` = `autobyteus-ts/src/`.

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-001)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-002)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md`, `probes/`, `evidence/`
- Relevant Solution Revision IDs: `SR-001`, `SR-002`
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: first architecture review of SR-002
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- Current-State Evidence Basis: worktree at `6abe09c7ae` (base `3060fe3960`, still the tip of `origin/personal` on 2026-12-24); code read at the cited lines; the design's probe logs; own Grok 2.0.25 probes (`probes/review-grok-two.mjs`, `evidence/review-grok-*.log`); the project's module-cycle checker with the planned imports stubbed in a throwaway clone. Not run: the full app, Antigravity, WSL.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: three runtimes in two packages; a command outlives its call; a turn stays open for an undecided message; external contracts that are partly not public.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: a message to an agent that waits for a shell command is read within 6 s, in the same turn; the command goes on; the agent decides.
- Relevant existing behavior and evidence confirmed: yes, at the lines cited below.
- Scope guardrail confirmed: yes. Other long tools, Antigravity, DeepSeek Harness, a Grok task panel and a release are outside.
- Approved change, preserved behavior, and outside scope understood: yes
- Every prospective blocking `Design Impact` finding is traceable to an approved requirement, acceptance criterion, or use-case ID: `Yes`
- Remaining material ambiguity, if any: none in the requirements. REQ-001 names UC-013, so its 6 s and "same turn" also hold for the second message.
- Use cases missing from the design: none
- Statements about existing code the design relies on: opened. One doesn't hold: "`AgentRun`'s input queue (already right for all senders)" (`design-spec.md` L46), see AR-001.

| UC ID | UC Status | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Has Its Spines; Target Outcome / Path / Spine Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, 002, 003 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-004 | Changed | Pass | Pass | Pass | Confirmed | the output file must be complete: AR-004 |
| UC-005 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-006 | Passing through | Pass | Pass | Pass | Confirmed | none |
| UC-007 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-008 | Changed | Pass | Pass | Pass | Confirmed | none |
| UC-009 | Changed | Pass | Pass | Pass | Confirmed | none; two waiting messages and a moved command were probed too |
| UC-010 | Passing through | Pass | Pass | Pass | Confirmed | none |
| UC-011 | Passing through | Pass | Pass | Pass | Confirmed | none |
| UC-012 | Changed | Pass | Pass | Pass; the failed end is open | Confirmed | AR-002 |
| UC-013 | Changed | Fail on AutoByteus | Pass | Fail on AutoByteus | Needs Correction | AR-001 |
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
| Refactor needed now / no refactor needed / deferred decision is explicit | Pass | the capability check and the `startedBy` union | none |
| Refactor decision is supported by the concrete design sections or residual-risk rationale | Pass | file mapping, removal plan | none |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies It Relies On? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `RunningCommandMoved`, `CommandNotStarted` | Pass | Pass | Pass | Pass | Pass | Pass |
| Hand-over from executor to manager (`kind: 'moved'`) | Pass | Pass | Pass | Fail: the form of the output so far | Pass | Fail (AR-004) |
| `BackgroundTaskStart.stopCommand?` | Pass | Pass | Pass | Pass: `kill -- -<pid>` run in macOS bash 3.2, parsed by dash | Pass | Pass |
| Claude `updatedToolOutput` | Pass | Pass | Pass | Pass: `claude-hooks-by-id.log` | Pass | Pass |
| `message_settled`, `startedBy` | Pass | Pass | Pass | Pass: two messages each settle and run once (`review-grok-two-idle.log`, `-two-cancel.log`, `-two-taken.log`) | Pass | Pass |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Representative Reader / Semantic / Invariant Evidence Is Sufficient? | Direct Use, Rebuild, Or Migration Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Tool results in saved conversations | `Not Affected` | Pass | Pass | N/A | Pass | Results are stored as returned |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Secondary Spine Attached At A Named Node? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-003 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass for one message; for a second one see the walk (AR-001) |
| DS-004 | Return-Event | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-005 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-006 | Primary | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-007 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass; its failed end: AR-002 |
| DS-008 | Bounded Local | Pass | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `ClaudeCommandBackgrounding` | Pass | Pass | Pass | Pass | |
| `AcpAgentSession` | Pass | Pass | Pass | Pass | Grok's names stay in `B/grok/` |
| `Agent` | Pass | Pass | Pass | Pass | Same shape as `appendToActiveTurn` |
| `BackgroundProcessManager` | Pass | Pass | Pass | Pass | |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Timing of unread messages | Pass | Pass | Pass | Pass | My own search for timers in the backends and the input folder found none with this meaning |
| Extension requests on ACP | Pass | Pass | N/A | Pass | `AcpClientConnection.extension` exists |
| Background tasks, their end and notices | Pass | Pass | N/A | Pass | |
| Texts | Pass | Pass | Pass | Pass | |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| Held-back rule | `ClaudeCommandBackgrounding`, `TurnForegroundCommands` (planned) | Separate owners | Pass | None. "Unread" lives in the CLI's frames on Claude and in the turn's intake (`T/agent/turn-input-intake.ts:38`) on AutoByteus. `autobyteus-ts` can't import the server, and each side must answer where the command starts. The shared parts, time and text, have one owner. A change that touches only one: Claude's CLI starts holding queued commands itself |
| Undecided messages on ACP | `UnreadMessageWatch`, `AcpTurnPrompts` | Separate owners | Pass | None. Stop clears the first at once, the second only when Grok has settled the message |
| Is this uuid still open? | `B/claude/session/claude-turn-tracker.ts:178` | One owner | Pass | None. One caller, `claude-session.ts:248` |
| Command start on Claude | `B/claude/session/claude-background-task-registry.ts:309` | One owner | Pass | None |
| How a moved command ended | `T/tools/terminal/background-process-manager.ts:175` (`own`), the executor's rest of the call | One owner | Pass | None, because `own()` runs only after the rest of the call |
| "Moved" on Claude | registry, `ClaudeCommandBackgrounding` | Separate owners | Pass | None |

## Dependency Graph Verdict

Module graph: `scripts/module-cycles/check.mjs`, base `6abe09c7ae`, type-only imports included, in a throwaway clone with every planned import stubbed. Folder pairs that import each other today: 76 at depth 1, 220 at depth 2, 254 at depth 3. With the plan: 255.

- New pair: `T/tools` <-> `T/tools/terminal` (exit 1), see AR-005.
- Internal edges in the existing big server group (430 to 432 files): the new ACP and Grok files join it through `acp-agent-session-profile.ts`, as their neighbors do. No new pair; kept, not extended by a new break.

The planned graph is explicit: `Pass`. Edges, their steps and the forbidden shortcuts are listed; collaborators come by constructor; `agentInitialized` is set before any turn can exist.

| Common Dependency Break (Principle 11) | The Change Adds Or Extends It? | Evidence (Edge, `path:line`) | Ownership Cause And The Move That Removes It | Verdict |
| --- | --- | --- | --- | --- |
| A cycle between modules, directly or through a third | Yes | `T/tools/terminal/background-process-manager.ts` -> `T/tools/foreground-command-control.ts`, against `T/tools/index.ts:26` -> `T/tools/terminal/index.ts` | The manager and the executor get the turn's contract, though they only need to offer the move of one started command. AR-005 | Fail |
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
| `BackgroundProcessManager.run` outcome | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `B/shared`, `B/claude/session`, `B/acp`, `B/grok`, `T/agent`, `T/tools/terminal` | Pass | Pass | Pass | Pass | The watch gets the move function because the three movers are its owners' own work |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Of Shared Structure Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Timing rule | Pass | Pass | Pass | Pass | |
| Texts | Pass | Pass | Pass | Pass | |

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Specialized Variant / Composition Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `startedBy` | Pass | Pass | Pass | Pass | Pass | |
| `BackgroundTaskStart` | Pass | Pass | Pass | Pass | Pass | |

Derived consumers listed with a decision for each: `Pass`

Each domain word keeps one meaning: `Pass`

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Responsibility Matches The Intended Owner/Boundary? | Responsibilities Were Re-Tightened After Shared-Structure Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| New files (`unread-message-watch.ts`, `claude-command-backgrounding.ts`, `acp-running-turn-delivery.ts`, `grok-build-running-turn-messages.ts`, `turn-foreground-commands.ts`, `foreground-command-control.ts`, `running-command-notes.ts`) | Pass | Pass | Pass | Pass | |
| Changed files | Pass | Pass | Pass | Pass | `claude-session.ts` must not grow; the plan moves the capability check out |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| All new files | Pass | Pass | Low | Pass | `foreground-command-control.ts` is right beside `base-tool.ts`; AR-005 is about who imports it |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `startedByAgent`, `isSendCancelled`, `capabilitiesChecked` | Pass | Pass | Pass | Pass | All uses found by search are in the plan's files |
| Dead exports in the touched files | Pass | N/A | Pass | Pass | Search of every export of the touched files: none unused |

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
| Early return, held back, read or not | Yes | Pass | Pass | Pass | |

## Design Walk Verdict

`Fail`: AR-001, AR-002; AR-003 for the change inventory.

What I repeated:

- **UC-013, AutoByteus: fails.** Below, AR-001. Claude: `submitInput` returns after sending, so both messages reach the CLI. Grok: the interjection is answered `queued` at once, and both are delivered after one move (`review-grok-two-taken.log`).
- **UC-009, Grok:** two waiting messages both settle as `queued_for_next_turn` and start one after the other, so counting them is right. A moved command still ran 6 s after Stop, in two runs (`review-grok-moved-cancel-1.log`, `-2.log`).
- **UC-012:** the normal miss works. A miss that ends with an error has no decided result: AR-002.
- **UC-015:** `/compact` in an input turn is declined, `notInto` keeps it queued without a loop, and it runs after the turn.
- **UC-001 to 006, native hand-over (Guidance 1 to 4):** the synchronous change of listeners, "the end wins", `handles.add` at the move and `own()` after the followed call give exactly one end and no gap. Only the form of the bytes is open: AR-004.
- **UC-007, 008, 010, 011, 014, a refused interjection, the run's end:** pass.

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
- Review consequence / proportionate response: AR-002

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`. The structure is sound and most of it can stay as it is. Four points need a design revision before implementation, and one small correction goes with them.

## Findings

### AR-001 — On AutoByteus the second message isn't read in time, and perhaps not in the same turn

- Type: `Design Impact`
- Severity: `High`; category 11
- Protects: REQ-001, UC-013
- Scope status: `Within Approved Scope`
- Required update changes approved behavior: `No`
- Affected behavior: two messages while one command runs (the user writes twice, or the user and another agent write)
- Problem: the second message stays in `AgentRun`'s queue until the first one is taken. It is then offered to the turn just after the request boundary that took the first one, so it waits for the model's whole answer. If the answer calls a tool, the second message is read after it. If the answer is the final text ("42, your command goes on"), the turn ends, the offer is refused, and the message starts the next turn. REQ-001 asks for 6 seconds and the same turn, and names UC-013. AC-008 alone wouldn't show this, because it checks only that both are read, in order, once.
- Evidence:
  - `S/agent-execution/input/agent-run-input-admission-state.ts:163`: no new claim while `activeClaim` is set; `S/agent-execution/domain/agent-run.ts:437-439`: no drain while a dispatch is active.
  - `B/autobyteus/autobyteus-agent-run-backend.ts`, `appendToActiveTurn`: awaits the offer. `T/agent/turn-input-intake.ts:49-55`: the offer resolves only in `settleClaimed`, that is after the boundary (`T/agent/loop/llm-phase.ts:234-251`).
  - `T/agent/loop/agent-turn-runner.ts`, case `final`: the turn ends without a look at waiting offers; `T/agent/agent-turn.ts:132` closes the intake, which refuses them.
  - `autobyteus-server-ts/docs/modules/agent_execution.md`: "The dispatch stays claimed while the offer waits, so a second message waits for the first".
  - The design's walk marks UC-013 `Pass` because "the second message is offered after the first was taken and gets its own 3 s" (L502), and calls the queue "already right for all senders" (L46).
- Required update: decide how every message that waits for the running AutoByteus turn reaches that turn before its next request boundary, so that `TurnInputIntake.take()` takes them together. Name the owner that drives this and what it does in these cases: the order of messages; an offer refused because the turn ended (each message starts the next turn once, in order); Stop; and the pending state the user sees. This probably touches the input admission, which the design names as its escalation trigger (L26), so review that choice against Codex, Claude and ACP too. Add a test that both messages are in the same model request. If you judge that a later reading of the second message is acceptable, that changes REQ-001 and needs a requirements revision instead.
- Proportionate because: `TurnInputIntake` already takes any number of offers in order; only the hand-over in front of it is limited to one.
- Recommended recipient: `/solution_designer`

### AR-002 — How a turn ends when a resent message fails isn't decided

- Type: `Design Impact`
- Severity: `Medium`; category 11
- Protects: REQ-007, UC-012, AC-009
- Scope status: `Within Approved Scope`
- Required update changes approved behavior: `No`
- Affected behavior: a Grok turn whose waiting message runs as Grok's next prompt, and that prompt ends with an error (`MP-001`)
- Problem: today a client prompt reports its failure through its own request, and only a prompt started by the agent reports it through the end signal. `resent_message` is a third kind: the user's message, but with no request. The design says how it starts and that its end ends the turn, not what a failed end does. If `startedByAgent` becomes `startedBy === 'agent'`, the turn ends as completed and the user sees no error for a message that got no answer.
- Evidence: `B/acp/session/acp-turn-prompts.ts:69-74` (`promptEnded` returns `startedByAgent`) and `:80-82` (`isOver` counts only such a prompt as running); `B/acp/session/acp-agent-session.ts:398-400` (the failure is used only when `promptEnded` is true); `design-spec.md` L174, L231, L501.
- Required update: state in the ownership of `AcpTurnPrompts` and in DS-007 that the prompt's own end signal decides for `agent` and `resent_message`, failure included, and that a running resent prompt keeps the turn open. State which of the other uses of the old flag (the notice, `nextPrompt`) follow `agent` only. Add the failed miss to the walk and the tests.
- Proportionate because: it is one rule for a union the design already adds.
- Recommended recipient: `/solution_designer`

### AR-004 — The output so far is handed over as text, which can damage bytes at the cut

- Type: `Design Impact`
- Severity: `Medium`; category 2
- Protects: REQ-003, QR-002, UC-004
- Scope status: `Within Approved Scope`
- Required update changes approved behavior: `No`
- Affected behavior: the output file of a moved AutoByteus command
- Problem: the moved result carries `stdout` and `stderr`, and the log "gets the output so far". These two fields are decoded strings in today's `ShellCall`, and the background form writes its log from them. A move can come in the middle of a character. The first half then becomes a replacement character in the file, and the second half follows as broken bytes. German, Chinese or box-drawing output is enough. The design says that no byte is lost.
- Evidence: `T/tools/terminal/command-execution/shell-command-executor.ts:89-90` (`toString('utf8')`); `T/tools/terminal/background-process-manager.ts:106` (`Buffer.from(call.stdout + call.stderr)`); `design-spec.md` L354, L514-515. Decoding `für 你好` cut after 6 bytes and joining it again doesn't give the same bytes. "The decoders are not flushed at the move" is about the marker decoders, not about this.
- Required update: the hand-over gives the bytes so far to the log and text only to the result. Name both forms in the contract, and add a test with a character split at the move.
- Proportionate because: the executor already holds buffers (L38).
- Recommended recipient: `/solution_designer`

### AR-005 — The planned imports add a new folder cycle, which the project's gate refuses

- Type: `Design Impact`
- Severity: `Medium`; category 6
- Protects: UC-001 on AutoByteus (DS-003); `TESTING.md` "A nonzero exit blocks acceptance"
- Scope status: `Within Approved Scope`
- Required update changes approved behavior: `No`
- Problem: `background-process-manager.ts` would import `T/tools/foreground-command-control.ts`, and `T/tools/index.ts:26` already exports `T/tools/terminal`. The check then reports the new pair `tools <-> tools/terminal` and exits 1.
- Evidence: checker run described in the Dependency Graph Verdict. `design-spec.md` L330, L334; the walk says `Dependencies: Pass` (L507).
- Ownership cause: `ForegroundCommandControl` is the contract between a turn and a tool call. The manager and the executor sit below the tool: they need only to offer the move of one started command, not to know whether the turn holds the next command.
- Required update: only `run_bash` (in `T/tools/terminal/tools`, which already imports `T/tools`) uses the turn's contract. It passes the manager and the executor a function of the terminal layer for "this command has started and can be moved". Update the dependency table and the contract's list of importers. I ran the check with these two imports removed: 0 new pairs, exit 0.
- Proportionate because: no file moves, two imports go.
- Recommended recipient: `/solution_designer`

### AR-003 — One doc that becomes wrong is missing from the change inventory

- Type: `Design Impact`
- Severity: `Low`; category 11
- Protects: REQ-010, AC-014
- Scope status: `Within Approved Scope`
- Required update changes approved behavior: `No`
- Problem: `autobyteus-server-ts/docs/modules/skill_update_notices.md:114-115` says how a notice to a busy run is delivered on each runtime. For Grok it says that during an input turn the notice waits for the turn's end. That becomes wrong for Grok 2.
- Evidence: the file isn't in `design-spec.md` L432. The other docs that name Grok or a busy run (`tool_list_updates.md`, `run_events.md`, `restart_resume.md`, `agent_team_execution.md`, `agent_tools.md`) stay right.
- Required update: add the file to the docs row and link it to the one table.
- Proportionate because: one line.
- Recommended recipient: `/solution_designer`

## Review Scorecard

| # | Category | From the verdicts above (Principles) | Score | Open finding IDs |
| --- | --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | Routing Classification, Use Cases And Behavior Basis, Supplemental Artifacts, Task Design Health, Material Premise, Unresolved Gaps (1, 2) | 10 | - |
| 2 | `Data Contract And Persisted Data` | Data Contract, Persisted-Data Transition (3, 4) | 8 | AR-004 |
| 3 | `Data-Flow Spines` | Spine Inventory (5, 7) | 10 | - |
| 4 | `Boundary Encapsulation` | Boundary Encapsulation (6) | 10 | - |
| 5 | `Ownership Overlap And Reuse` | Existing Capability Reuse, Ownership Overlap (6–10) | 10 | - |
| 6 | `Dependency Graph` | Dependency Graph (11, 13) | 8 | AR-005 |
| 7 | `Interface Boundaries` | Interface Boundary (8, 12) | 10 | - |
| 8 | `Shared Structures` | Reusable Owned Structures, Shared Structure Tightness (14) | 10 | - |
| 9 | `Owner-To-File Mapping` | Subsystem Allocation, File Responsibility, Placement (15) | 10 | - |
| 10 | `Removal And Legacy` | Removal / Decommission, Legacy (16, 17) | 10 | - |
| 11 | `Design Walk` | Change / Refactor Safety, Example Adequacy, Design Walk (18, 19) | 7 | AR-001, AR-002, AR-003 |

Overall: `9.4` / 10

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

- Suggestion: say when Claude's "moved" flag is set. The probe sets it in `PostToolUse`, so the next `PreToolUse` can't come before it; setting it on the answer of the move request would leave that open. Say also that it is cleared when the messages are read, as the walk already says for AutoByteus.
- Suggestion: name in the overlap table a change that touches only one of the two held-back owners (mine is in the Ownership Overlap Verdict).
- On AutoByteus and Grok a quick command that starts after a message has already waited 3 s is moved within a second. The design records this tradeoff.
- If Grok never settles an interjection, the turn ends through the 300 s idle timeout, and that fails the session. The design names it.
- Grok's extension methods aren't a public contract (RSK-001). The probes ran against the CLIs, not in the full app (RSK-002). WSL and Antigravity weren't probed.

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass`
- Score: overall `9.4`/10; category 2 `8` (AR-004), category 6 `8` (AR-005), category 11 `7` (AR-001, AR-002, AR-003)
- Notes: the design's three questions. (1) The native hand-over gives exactly one end and no gap; only the byte form is open (AR-004). (2) Turn membership on Grok holds, also with two messages; only the failed end is open (AR-002). (3) Two owners of the held-back rule are right.
