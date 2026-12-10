# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/requirements-doc.md` (SR-004)
- Upstream Investigation Notes: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/investigation-notes.md`
- Upstream Solution Revision Record: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/solution-revision-record.md`
- Reviewed Design Spec: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-spec.md` (SR-004, commit `d89c35e157`)
- Supplemental Task Artifacts Reviewed: Product UI/UX spec `/home/autobyteus/workspace/autobyteus-web-prototype/tickets/done/turn-failure-error-and-continue/ui-ux-spec.md` (Approved, design `0ac618ab`); probes PRB-001/PRB-002 (`probes/`); `follow-ups.md`; `handoff-architecture-review-sr-004.md`
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003, SR-004
- Architecture Review Revision Record: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: `1` (the SR-003 review was interrupted by the user before any result; no prior result exists)
- Trigger: Architecture Design Complete, SR-004 (supersedes the SR-003 package)
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: worktree base `origin/personal` `211d405d3e` (code unchanged on the branch; `git diff --stat 211d405d3e HEAD -- autobyteus-server-ts/src` is empty), every cited line opened; module graph built with the TypeScript AST parser (`CRR-003-module-graph.cjs` of autobyteus-80, type-only and dynamic imports counted) over `autobyteus-server-ts/src` (2318 files, 747 module edges), output `/tmp/ar83/base.json`.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: a new stored record per run and its readers, new wire messages on three streams and the presentation contract, a web turn-end rendering change for every runtime, a concurrency guarantee, a shared switch request, a native request-order change.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed` (the approved basis is clear; the findings are about the design against it).
- Approved requirements / intended behavior understood: Yes. One stored failure per failed turn, shown as one card everywhere; Error status live and stopped until the next turn; Continue (one sentence, no replay, one per failure); Switch and continue from the card with only runnable models and a suggestion; "Show the full message" on every row whose input carried the hand-over (REQ-011); native runtime keeps a failed call's input.
- Relevant existing behavior and evidence confirmed: PRB-001/PRB-002 outputs read; lifecycle state, transformer, stream sequence, resource order, Codex/native error shapes, roots' switch, chooser, preface dispatch and input rows read at their lines.
- Scope guardrail confirmed: In scope UC-001..UC-007, UC-009, UC-011..UC-015, the card in UC-008, Continue removal in UC-010; Model Routing unchanged except the shared sentence; peer runs FU-002.
- Every prospective blocking `Design Impact` finding is traceable: `Yes`.
- Remaining material ambiguity: none in the requirements' intent. One stale text in the requirements doc (AR-010).
- Use cases missing from the design: the `INTER_AGENT_MESSAGE` row kind of REQ-011 (AR-005); status sites outside the census (AR-001); Model Routing's own continue as a second continuer (AR-002).
- Statements about existing code opened at their lines: all cited lines hold, except the census completeness claim ("eight `offline` sites", AR-001) and "a missing binding throws" for a binding that is not named while an existing one answers null (AR-007).

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines / Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 | Changed | Pass | Pass | Fail | Needs Correction | AR-001 (restart, stopped lists), AR-003 |
| UC-002 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-003 | Changed | Pass | Pass | Fail | Needs Correction | AR-003 (native turn id) |
| UC-004 | New | Pass | Pass | Pass | Confirmed | — |
| UC-005 | New | Pass | Pass | Pass | Confirmed | — |
| UC-006 | New | Pass | Pass | Fail | Needs Correction | AR-002 |
| UC-007 | Changed | Pass | Pass | Fail | Needs Correction | AR-001, AR-004 |
| UC-008 | Changed (card) | Pass | Pass | Fail | Needs Correction | AR-002 |
| UC-009 | Changed | Pass | Pass | Pass | Confirmed | — |
| UC-010 | Passing through | Pass | Pass | Pass | Confirmed | — |
| UC-011 | New | Pass | Pass | Fail | Needs Correction | AR-002, AR-006 |
| UC-012 | New | Pass | Pass | Pass | Confirmed | — |
| UC-013 | New | Pass | Pass | Fail | Needs Correction | AR-006, AR-007, AR-008 |
| UC-014 | New | Pass | Pass | Pass | Confirmed | — |
| UC-015 | Changed | Pass | Pass | Fail | Needs Correction | AR-005 |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope | Linked | Internally Complete | Consistent With Core | Status And Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| Product UI/UX spec (`ui-ux-spec.md`, `0ac618ab`) | Pass | Pass | Pass | Fail | Pass | Its five refusal texts and "Already continued." for the losing click (AC-015) have no full counterpart in the design's refusal contract (AR-006); its Settings badge `error` state has no file in the design (AR-004). |
| PRB-001/PRB-002 | Pass | Pass | Pass | Pass | Pass | — |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | FU-005 added by this review |
| requirements-doc.md UI section, UC-013 | Pass | Pass | Fail | Fail | Pass | Stale text (AR-010) |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present | Pass | design-spec Task Design Health Assessment | — |
| Root cause explicit and evidence-backed | Pass | Missing Invariant: failure not part of the run's record (PRB-001/002) | — |
| Refactor decision explicit | Pass | bounded rename + nullable cause | — |
| Refactor decision supported | Pass | Removal plan lists the renamed names | — |

## Data Contract Verdict

| Record / Message | Field Meaning, Writer, Reader | Identities, Lifecycle | Flows Walked, Example | Checked Against Data / Dependencies | Layers Follow It | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Run event / frame `TURN_FAILED` | Pass (the `message` reader "continue notice" is stale, AR-011) | Fail: `turn_id` for the native shape has no source (AR-003) | Pass | Fail: example `code` is `CODEX_TURN_FAILED`, but the first Codex terminal error is `RUNTIME_ERROR` (PRB-001), AR-011 | Pass | Fail (AR-003) |
| `turn_failures.jsonl` `failure` / `closed` | Pass | Fail: `closed` cannot tell "closed by its continue" from "closed by a newer turn", which the approved "Already continued." needs (AR-006) | Pass | N/A (new file) | Pass | Fail (AR-006) |
| `CONTINUE_TURN` | Pass | Pass | Pass | N/A | Pass | Pass |
| Refusal codes | Fail: four codes for five approved texts; no code for a post not accepted / restore refused ("Couldn't continue. Nothing changed; try again.") | Fail (AR-006) | Pass | N/A | Fail | Fail (AR-006) |
| Row payload / trace `preface` | Fail: not on `INTER_AGENT_MESSAGE` rows (AR-005) | Pass | Pass | Pass | Pass | Fail (AR-005) |
| `fallbackLaunchSuggestion` | Fail: cannot exclude the failed launch before picking (AR-008) | Pass | Pass | Fail (AR-008) | Pass | Fail (AR-008) |

## Persisted-Data Transition Verdict

| Area | Decision | Evidence | Proportionate | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `turn_failures.jsonl` | Directly Usable — No Migration | Pass (absent file = no failure) | Pass | N/A | Pass | Malformed line skipped with warning (DESIGN rule 7) |
| Raw trace optional `preface` | Directly Usable — No Migration | Pass | Pass | N/A | Pass | Old traces have no toggle |

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner, Call Order | Off-Spine | Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-002 | Pass | Pass | N/A | Pass | Fail: native step's turn source undefined (AR-003) | Pass | Pass | Fail |
| DS-003 | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Pass | Pass | Pass | Pass | Pass | Pass | N/A | Pass |
| DS-005 | Pass | Pass | Pass | Pass | Fail: misses live-after-restore and two list sites (AR-001) | Pass | N/A | Fail |
| DS-006 | Pass | Pass | N/A | Pass | Pass | Pass | Pass | Pass |
| DS-007 | Pass | Pass | Pass | Pass | Fail: Model Routing's continue reaches the same failure outside the claim (AR-002) | Pass | N/A | Fail |
| DS-008 | Pass | Pass | Pass | Pass | Pass (picker vs `ChatModelMenu` naming, AR-011) | Pass | N/A | Pass |
| DS-009 | Pass | Pass | N/A | Pass | Fail: the `INTER_AGENT_MESSAGE` row path is not on the spine (AR-005) | Pass | N/A | Fail |

## Boundary Encapsulation Verdict

| Boundary | Entry Clear | Internals Stay Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `TurnFailureLog` | Pass | Pass | Pass | Pass | — |
| `FailedTurnContinuation` | Pass | Pass | Pass | Pass | — |
| `LiveAgentRoots` / `LiveAgentRoot` | Pass | Pass | Pass | Pass | Per-kind adapter in `compositions/` |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Turn failure decision | Pass | Pass | N/A | Pass | Lifecycle state extended |
| Per-run record writer | Pass | Pass | Pass | Pass | Kept out of agent memory, reason holds |
| Continue sentence | Pass | Pass | N/A | Pass | Shared `CONTINUE_TEXT` (the overlap row is stale, AR-011) |
| Fallback launch for the suggestion | Fail | Fail | Fail | Fail | `configureFallbackLaunch`/`PROCESS_FALLBACK_LAUNCH` (`launch-preferences/launch-fallback-ports.ts:17-55`) already binds `chooser.fallbackLaunch` process-wide; not found by the design (AR-007) |
| "One continue per failure" | Fail | Fail | N/A | Fail | Model Routing's listener is a second continuer (AR-002) |

## Ownership Overlap Verdict

| Item | Owners (`path:line`) | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| A turn ended by error | `agent-turn-lifecycle-state.ts:225-247` | One owner | Pass | — |
| Not-live status | census sites | One rule | Fail | Missing sites and live-after-restore (AR-001) |
| One continue per failure | claim in `TurnFailureLog`; `usage-limit-switch-listener.ts:119-140` posts its own continue unclaimed | One owner (claim) | Fail | Two continuers (AR-002) |
| Continue notice text | `continue-notice-text.ts` | Spec says "Separate owners", Ownership Map says one shared text | Pass in the map; verdict row stale (AR-011) | — |
| Fallback launch binding | `launch-fallback-ports.ts:17-55` and the planned suggestion binding | Not examined | Fail | Two bindings of one chooser method, or reuse of one that answers null silently (AR-007) |
| Live root lookup | `run-runtime-switcher.ts` → `LiveAgentRoots` | One owner | Pass | — |
| Reset time | listener text, card | Separate owners | Pass | different formats and readers |

## Dependency Graph Verdict

Module graph of the current code: AST parser over `autobyteus-server-ts/src` at `211d405d3e` (= branch code). Two-way pairs in the area today: agent-execution ↔ {run-history, agent-team-execution, agent-org-execution, services/agent-streaming, agent-memory, standalone-agent-run-root, model-routing, launch-preferences, agent-collaboration}; agent-collaboration ↔ {run-history, agent-team-execution, agent-org-execution, agent-memory, launch-preferences}; run-history ↔ {services/agent-streaming, standalone-agent-run-root, agent-team-execution, agent-org-execution, agent-memory}; agent-org-execution ↔ services/agent-streaming; agent-memory ↔ {agent-team-execution, agent-org-execution}; api/graphql ↔ compositions. Every module edge the design adds already exists (no new pair, no growth). The new edges follow the spines: continuation (agent-execution) → `LiveAgentRoot` type (agent-collaboration) on DS-007; census sites → `turn-failure-log.ts` on DS-005; history provider → log on DS-004. The kept cycles go to FU-005.

The planned graph is explicit: `Fail`. It does not say how the eight census sites (deep inside handles and managers), the history provider and the resource manager receive the process-wide `TurnFailureLog` instance that also holds the claims, and their callers are synchronous (AR-009). It keeps an allowed edge no spine uses any more (`turn-failures → agent-memory-service`, AR-011). The suggestion binding is not named (AR-007).

| Common Dependency Break | Added Or Extended? | Evidence | Ownership Cause And Move | Verdict |
| --- | --- | --- | --- | --- |
| Cycle between modules | No (kept: FU-005) | `/tmp/ar83/base.json` | — | Pass |
| Back edge against a spine | No | DS-007, DS-005 edges are forward | — | Pass |
| Lower module depending on a higher one | No | — | — | Pass |
| Boundary bypass | No | roots only through `LiveAgentRoot` | — | Pass |
| Hidden dependency | Yes (unspecified) | census sites need the log; `getCatalogListStatusProjection` (`agent-run-status-projection-service.ts:53`) and `ConfiguredAgentExecutionHandle.getStatusSnapshot` (`:126-129`) are synchronous; the suggestion binding is unnamed | the stateless file read and the in-memory claims are one instance, so every reader needs the claim holder; split them or name the constructor path (AR-009, AR-007) | Fail |
| Edge no spine uses / missing edge | Yes | `turn-failures → agent-memory-service` (request read removed in SR-004) | stale allowed row (AR-011) | Fail (Low) |

Import claims in the design ("roots reached only through `LiveAgentRoot`"): `Pass` as planned rules.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `TurnFailureLog.*` | Pass | Pass | Pass | Low | Pass |
| `FailedTurnContinuation.continueTurn` | Pass | Pass | Pass | Low | Pass |
| `LiveAgentRoots.switchAgentRuntime / postNotice` | Pass | Pass | Pass | Low | Pass |
| `CONTINUE_TURN` | Pass | Pass | Pass | Low | Pass |
| `fallbackLaunchSuggestion` over `fallbackLaunch(id, true)` | Pass | Pass | Fail: the failed launch is not an input of the pick (AR-008) | Medium | Fail |

Empty indirection check: `Pass` (`LiveAgentRoot` translates per root kind; `continue-turn-command.ts` owns the agent stream's restore and frame).

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Decision | Supports Spine | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent-execution/turn-failures` | Pass | Pass | Pass | Pass | — |
| lifecycle-status | Pass | Pass | Pass | Pass | — |
| roots' in-place switch | Pass | Pass | Pass | Pass | — |
| web conversation, run continuation | Pass | Pass | Fail | Fail | `INTER_AGENT_MESSAGE` row kind (AR-005); Settings badge (AR-004) |

## Reusable Owned Structures Verdict

| Structure | Evaluated | File Choice | Ownership | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `CONTINUE_TEXT` | Pass | Pass | Pass | Pass | `agent-execution/domain/continue-notice-text.ts` |
| `prefaceShownWithInput` | Pass | Pass | Pass | Pass | The live path reads `AgentRunPreface` (`row.preface`), not the message metadata; say which shape the rule takes (AR-005) |

## Shared Structure Tightness Verdict

| Structure | One Meaning | No Redundancy | Overlap Controlled | Core vs Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `TURN_FAILED` payload | Pass | Pass | Pass | N/A | Pass | — |
| failure log lines | Pass | Pass (`closed` deviation recorded, reason holds) | Pass | N/A | Pass | — |
| Agent status `error` | Fail | Pass | Fail | N/A | Fail | Today `error` means a live run; the design makes it also mean "not live, open failure", and readers derive "active"/"open work" from it (AR-004) |

Derived consumers of a changed structure listed with a decision: `Fail` (AR-004).

One vocabulary: `Pass` ("in-place runtime switch" replaces the misleading "automatic" for the primitive).

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| server new files | Pass | Pass | N/A | Pass | — |
| `agent-stream-handler.ts`, `process-run-supervisor.ts` (over 500 lines) | Pass — deviation recorded, reason holds | Pass | N/A | Pass | 1–3 wiring lines, no logic |
| web files | Pass | Pass | N/A | Pass | missing files under AR-004/AR-005 |

## Subsystem / Folder / File Placement Verdict

| Path | Placement | Folder | Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `agent-execution/turn-failures/` | Pass | Pass | Low | Pass | — |
| `compositions/live-agent-root-of.ts` | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| turn-terminal ERROR rows | Pass | Pass | Pass | Pass | — |
| automatic-switch names, `RunRuntimeSwitcher` | Pass | Pass | Pass | Pass | — |
| listener's `CONTINUE_TEXT` | Pass | Pass | Pass | Pass | moves to domain |

## Legacy / Backward-Compatibility Verdict

| Area | Legacy Kept | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| switch names | No | Pass | Pass | aliases rejected |
| optional `preface` reader | No | Pass | Pass | tolerant reader, not compatibility code |

## Change / Refactor Safety Verdict

| Area | Realistic | Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Steps 1–7 | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| failure log lines | Yes | Pass | N/A | Pass | example `code` stale (AR-011) |
| DS-002 order | Yes | Pass | Pass | Pass | — |
| continue entry | Yes | Pass | Pass | Pass | — |

## Design Walk Verdict

`Fail`. My walks against the code:

- UC-001/UC-007 after a restart (AC-002): a person's standalone run that failed is live in `error` at shutdown; `RunningRunRecorder` records it ("an entry agent in `error` counts as running", `running-run-recorder.ts:26,106-118`); `RunningRunRestorer.restoreOne` brings it back idle (`running-run-restorer.ts:72-94`, `ensureAgentReady`); its new `AgentRun` has a fresh `AgentTurnLifecycleState` (`lastStatus = "idle"`, `agent-turn-lifecycle-state.ts:43`). It is live, so no census site answers; status reads idle while its failure is open. AR-001.
- UC-007 for a stopped run in the run lists: `agent-run-history-service.ts:216` answers `offline` for every terminated run that is not live, overriding the projection; a stopped Team's member rows answer `?? "offline"` from an empty snapshot list (`team-run-history-service.ts:222-223`, `team-run-live-projection-service.ts:23-30`). Neither is in the census. AR-001.
- UC-008/UC-011 with Model Routing on: walked in MP-002. AR-002.
- UC-003 native: `ASSISTANT_COMPLETE` carries no `turn_id` (`notifiers.ts:138-151`; the server converter passes the payload through, `autobyteus-stream-event-converter.ts:168-196`), so DS-002's "T" has no source; the escalation trigger is certain to fire. AR-003.
- UC-015 on a Team member switched in Settings whose next input is a teammate's message: the row is `INTER_AGENT_MESSAGE` (`agent-run-input-rows.ts:51-56`), recorded as a `user` trace (`runtime-memory-event-accumulator.ts:79-103`); the design puts `preface` only on `USER_MESSAGE` and `SYSTEM_TASK_NOTIFICATION`. AR-005.
- AC-015 (two clients): the loser's text depends on timing (AR-006).
- UC-013 suggestion after a key or provider failure: AR-008.
- UC-002, UC-004, UC-005, UC-009, UC-010, UC-012, UC-014, the stopped-team member switch (`tryPrepareTerminationIfQuiescent` completes for a member without a run, `configured-agent-execution-handle.ts:273-280`), the native reorder (compaction-blocked turns keep their turn and do not re-append, `agent-turn-runner.ts:76-78`, `llm-request-assembler.ts:58-91`): Pass.

## Material Premise Validation

### MP-001 — A failed run is live again after a server restart

- Related requirement: REQ-004, AC-002 ("restart the server and open again … status Error")
- Use cases: UC-001, UC-007
- Initiating basis kind: `Operational` / `System`
- Trigger: the user restarts the server or the desktop app (supported operator action; autobyteus-638 "running runs after the restart").
- Path: `RunningRunRecorder.liveEntryRoots` counts an entry agent in `error` (`running-run-recorder.ts:106-118`) → record → `RunningRunRestorer.restore` → `resolveOrRestore` → `root.ensureAgentReady()` (`running-run-restorer.ts:72-94`) → new `AgentRun`, lifecycle `idle`.
- Consequence: status idle while the failure is open; REQ-004 fails on the run the user's report is about.
- Reachability: `Reachable`.
- Response: AR-001.

### MP-002 — The user clicks Continue while Model Routing is switching the same failure

- Related requirement: REQ-007, QR-002, REQ-008; UC-006, UC-008, UC-011
- Initiating basis kind: `User` plus `System`
- Trigger: Model Routing on (supported, UC-008); a usage limit; the card shows Continue at once (REQ-008 hides it only once the switch's continue turn started) while the listener asks the router (up to 40 s, `fallback-chooser.ts:148-161`) — the user clicks Continue, the card's purpose.
- Path: user click → claim succeeds (Model Routing never claims) → `postNotice` waits on the root's gate; Model Routing's `switchAgentRuntime` holds the same gate (`standalone-agent-run-root.ts:187-218`: quiet stop, commit, post its continue). After it, the user's notice is posted too: two continue notices on the new runtime, the second while the first turn runs. If the user's post goes first, it runs on the exhausted model and the listener waits `nextIdle` and continues again (`usage-limit-switch-listener.ts:134-139`).
- Consequence: two continue turns for one failure, the case REQ-007 forbids for irreversible actions (UC-006).
- Reachability: `Reachable`.
- Response: AR-002.

### MP-003 — A Team member's hand-over rides on a teammate's message

- Related requirement: REQ-011 ("every conversation row whose input carried …"), UC-015
- Initiating basis kind: `User`
- Trigger: the user switches a stopped Team member's model in Settings; the coordinator then messages that member (the normal Team flow).
- Path: `canCarryPreface` admits agent messages (`agent-run-input-preface-dispatch.ts:15-18`); `inputRowEvents` publishes `INTER_AGENT_MESSAGE` (`agent-run-input-rows.ts:51-56`); the accumulator records it as the `user` trace (`runtime-memory-event-accumulator.ts:79-103`); native records it through `ingestUserMessage` with its sender (`memory-ingest-input-processor.ts:66-70`).
- Reachability: `Reachable`.
- Response: AR-005.

### MP-004 — The failed launch is still usable when the picker asks for a suggestion

- Related requirement: REQ-010 ("else the node's fallback, never the failed model"), DEC-012 ("Switch model" on every card, key or provider failures included)
- Initiating basis kind: `System`
- Trigger: a key or provider error (not a limit): the failed model is not blocked.
- Path: `fallbackLaunch(id, true)` → `historyPick(history, usable)` (`fallback-chooser.ts:131-139`, `60-72`) returns the runtime with the most runs and its latest model, usually the failed launch; the planned resolver then answers `null`.
- Reachability: `Reachable`.
- Response: AR-008.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| U-001 (why "Stopped" on the phone) | The two list sites in AR-001 are candidates | Implementation reproduces first, as the design says | Open (carried) |

## Review Decision

`Fail`. Two High and seven Medium findings in the architecture.

## Findings

### AR-001 — The Error status is lost at sites the census misses (High, category 11 Design Walk)

- Type: Design Impact. Protects REQ-004, AC-002, AC-003, UC-007. Scope: Within Approved Scope. Changes approved behavior: No.
- Problem: REQ-004 says Error "whether the run is live or stopped, and after a server restart". The design gives `error` only where an agent is not live (`restingStatus`), and its census lists eight `status: "offline"` literals. Three supported paths still answer otherwise:
  1. after a restart, restart-resume brings a failed run back live and idle (MP-001); no census site answers for a live run, and its new lifecycle state does not know the open failure;
  2. `agent-run-history-service.ts:216` answers `offline` for every terminated, not-live standalone run (a run the user stopped after its failure), whatever the projection says;
  3. `team-run-history-service.ts:222-223` answers `offline` for every member of a stopped Team (empty snapshot list), the run-list member rows of AC-003.
- Evidence: lines above; `grep -rn '"offline"'` beyond the `status: "offline"` literal also lists `team-run-agent-access.ts:87` (peer observation of an idle-shut-down Team) and `task-root-view-builder.ts:34-39` (Project task roots), which the design should classify too.
- Required update: one rule for "a run's agent with an open failure reads Error", reaching every status answer: (a) the live side, named with who drives it and when: for example, at activation, before the run takes input, the owner that attaches the recorder (it already reads the open turn id at attach) tells the run's lifecycle state that its latest turn failed, so its status is `error` until the next `TURN_STARTED`; (b) the two list sites above, with their memory directories; (c) a decision, with its reason, for the peer-observation and task-root sites. Re-run the census by searching for the value as well as the literal.
- Why proportionate: REQ-004 and AC-002 name exactly these states; no new mechanism, only the same rule at the missed sites.
- Recipient: Solution Designer.

### AR-002 — "One continue per failure" has two owners: Model Routing's continue is not claimed (High, category 5 Ownership)

- Type: Design Impact (Requirement Gap only if the chosen order needs Model Routing to behave differently). Protects REQ-007, QR-002, UC-006, UC-011, REQ-008. Scope: Within Approved Scope.
- Problem: the claim in `TurnFailureLog` is the design's one owner of "one continue per failure", but Model Routing's switch listener posts its own continue for the same failure without it. During the switch's router window the card offers Continue, and a click produces a second continue turn (MP-002), the duplicate the Task's safety condition rules out.
- Evidence: `usage-limit-switch-listener.ts:119-140`; `standalone-agent-run-root.ts:187-218`; `root-team-run.ts:387-390`; the design's overlap row "One continue per failure" lists only the stream dedupe and the claim.
- Required update: name one owner for the failure's continue and the order between the two continuers. For example, the listener claims the failure before it asks the chooser, a user click meanwhile is refused "Already continued.", and the listener releases on `no_fallback`/failure so Continue comes back (R-18, UC-009). Say what the losing side does in each order. If no order keeps Model Routing's switching unchanged, return it as a Requirement Gap (REQ-008) rather than deciding it in the design.
- Why proportionate: a single claim already exists; this only makes the second continuer use it.
- Recipient: Solution Designer.

### AR-003 — The native failure shape has no turn id; the design defers a known fact to an escalation (Medium, category 11)

- Type: Design Impact. Protects REQ-001, UC-003, AC-011.
- Problem: DS-002's native step "ASSISTANT_COMPLETE is_error (T not failed) → failure(T, …)" needs T, and the event carries no `turn_id` (`autobyteus-ts/src/agent/events/notifiers.ts:138-151`; payload passed as is by `autobyteus-stream-event-converter.ts:168-196`; `resolveAgentRunEventTurnId` returns null). The escalation trigger "native ASSISTANT_COMPLETE without its turn id" is therefore certain to fire, and the rule is left open.
- Required update: decide T in DS-002 (for example the lifecycle's active identified turn, which is the turn of the preceding diagnostic `ERROR`), and drop that trigger.
- Recipient: Solution Designer.

### AR-004 — `error` for a run that is not live feeds readers that derive "active" and "open work" from it (Medium, category 8 Shared Structures)

- Type: Design Impact. Protects REQ-004 (status word only), REQ-005/UC-004 (Settings switch then Continue), preserved run-list actions, UI spec UXJ-007/VIS-015.
- Problem: today `error` is a live run's status. The design widens it to a stopped run with an open failure but lists only the status word as its reader. Existing derived readers:
  - web `runStatusOf` maps `Error` to `isActive: true` (`autobyteus-web/stores/runHistoryReadModel.ts:99-108`) for every opened run context and the mobile list (`utils/runListProjection.ts:63,99`): a stopped failed run then shows Stop and hides Archive and Delete (`RunDefinitionGroups.vue:87-130`), and blocks "archive older" (`useRunListArchiveOlder.ts:12`);
  - server `hasOpenExecutionWork` counts `error` (`configured-agent-execution-handle.ts:122-125`) and feeds member retirement (`flat-team-execution-manager.ts:177`) and the Team/Org execution checkpoints the web reads (`teamRunContextHydrationService.ts:255-261`, `agentOrgStreamingService.ts:438`);
  - the Settings badge derives active/stopped from `isActive` (`ExistingRunSettings.vue:254-284`); the approved spec needs a third `error` state (`RunSubjectHeader`, VIS-015), and no file for it is in the mapping.
- Required update: list each reader of the status with its decision (for example: `isActive` comes from liveness, not from `error`; `hasOpenExecutionWork` counts `error` only for a live agent) and add the Settings badge files to the change inventory.
- Recipient: Solution Designer.

### AR-005 — REQ-011's one rule misses the inter-agent message row (Medium, category 3 Spines)

- Type: Design Impact. Protects REQ-011, UC-015 ("every conversation row whose input carried …").
- Problem: DS-009 covers `USER_MESSAGE` and `SYSTEM_TASK_NOTIFICATION` rows only. A hand-over also rides on an agent's message (MP-003), whose row is `INTER_AGENT_MESSAGE` and whose trace is a `user` trace with a sender. That row shows no toggle, against "one rule".
- Also say which shape the rule takes on each path: the live row reads the server's `AgentRunPreface` (`row.preface`, `agent-run-input-rows.ts:64-67`; the message there is the original, without preface metadata), and native ingest reads `PlatformInputPreface` from metadata. One rule, two input shapes, so name where it lives so both use it.
- Required update: add `INTER_AGENT_MESSAGE` (payload, the accumulator's agent branch, native `ingestUserMessage` with sender, replay, presentation, the web inter-agent row component) to DS-009 and the file mapping.
- Recipient: Solution Designer.

### AR-006 — The refusal contract does not carry the approved texts (Medium, category 2 Data Contract)

- Type: Design Impact. Protects REQ-007, AC-015, UC-011, UC-013; UI spec UXJ-005.
- Problem: AC-015 and the spec require the losing click to read "Already continued.". The claim is dropped when `closed` is written, and `closed` does not say whether the failure was closed by its own continue or by a newer typed turn. So a loser that arrives after the winner's turn started gets `TURN_NOT_CONTINUABLE` ("This turn can no longer be continued."). The spec's fifth text "Couldn't continue. Nothing changed; try again." (a restore refused or a post not accepted) has no code. And the contract does not say how the clicking client's pending state ends on success.
- Required update: make the contract answer each approved text: the fact "continued" kept for a closed failure (a field on `closed`, or the claim kept until the next failure), a code for "not accepted", and the success signal.
- Recipient: Solution Designer.

### AR-007 — The suggestion's binding duplicates an existing port of the same chooser method (Medium, category 5 Ownership)

- Type: Design Impact. Protects REQ-010, UC-013.
- Problem: the design plans "a startup binding … bound in `startSwitching`; a missing binding throws" without naming it. `startSwitching` already binds `chooser.fallbackLaunch` process-wide as `configureFallbackLaunch`, read through `PROCESS_FALLBACK_LAUNCH`, which answers `null` when unbound (`launch-preferences/launch-fallback-ports.ts:17-55`, `run-events-composition.ts:143-148`). A new binding gives one fact two bindings. Reusing the existing one silently suggests nothing on a server that does not compose it, against the design's own rule.
- Required update: name the binding the resolver uses. Either reuse the existing port and decide its missing-binding behavior for this reader, or pass the chooser to the resolver from the composition. Record why the three conditions of Principle 13 hold.
- Recipient: Solution Designer.

### AR-008 — The suggestion cannot exclude the failed launch before it picks (Medium, category 7 Interfaces)

- Type: Design Impact. Protects REQ-010 ("the one this agent ran on most recently that can run now, else the node's fallback, never the failed model").
- Problem: `fallbackLaunch(agentDefinitionId, true)` has no input for the failed launch. After a key or provider error the failed model is still usable, the history pick is usually that launch, and the resolver answers `null` instead of the next fitting model or the node fallback (MP-004).
- Required update: give the pick the failed launch to exclude (for example, remove it from `usable` before `historyPick`/`nodeFallbackPick`), or state a different approved rule.
- Recipient: Solution Designer.

### AR-009 — How the status readers reach the failure log is not designed (Medium, category 6 Dependency Graph)

- Type: Design Impact. Protects REQ-004, REQ-007.
- Problem: `TurnFailureLog` is "one per process from the composition root" and holds the claims, but eight census sites live deep in handles, managers and snapshot helpers, and two of their callers are synchronous (`getCatalogListStatusProjection`, `agent-run-status-projection-service.ts:53`; `ConfiguredAgentExecutionHandle.getStatusSnapshot`, `:126-129`). The planned graph does not say how each receives the instance or whether the read is synchronous, which invites a process lookup whose absence silently answers `offline`.
- Required update: name, per reader, how it gets the log, and the read's sync/async shape. A proportionate split: the stateless fold and `restingStatus(memoryDir)` as plain functions imported by the readers; the claims held only by the instance the continuation and recorder receive.
- Recipient: Solution Designer.

### AR-010 — Stale UI text in the requirements doc (Low, category 1)

- Type: Design Impact (documentation). The requirements doc's UC-013 still says a blocked model "shows 'Blocked until <local time>' and cannot be picked" (contradicts REQ-009/RI-1). The UI section still says "Linked UI/UX … supplement: N/A", "Until its result is approved and integrated …" and "Product decisions that need the user: the Product Team's design result". Correct them to the approved basis.

### AR-011 — Stale and inconsistent design-spec text (Low, category 11)

- Line 8 "Behavior-defining supplements: none" contradicts line 7.
- Overlap row "Continue notice text — Separate owners … ours adds the error and request" and the reuse row "Model Routing's text stays" contradict the shared `CONTINUE_TEXT`.
- Data Contract Validation UC-004/005 still reads "failed turn's request from traces". `TURN_FAILED.message` still lists "continue notice" as a reader. The dependency row still allows `turn-failures → agent-memory-service (turn traces)`, which no spine uses now.
- The `failure` example's `code` is `CODEX_TURN_FAILED`, but by DS-002's first-error rule a Codex limit stores `RUNTIME_ERROR` (PRB-001).
- DS-008 names `TurnFailureSwitchPicker` with its own queries; the web additions say the product's `ChatModelMenu` with a catalog. State that the picker hosts `ChatModelMenu`.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 9.5 | AR-010 (Low) |
| 2 | Data Contract And Persisted Data | 8 | AR-006 |
| 3 | Data-Flow Spines | 8 | AR-005 |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 7 | AR-002 (High), AR-007 |
| 6 | Dependency Graph | 8 | AR-009 |
| 7 | Interface Boundaries | 8 | AR-008 |
| 8 | Shared Structures | 8 | AR-004 |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 7 | AR-001 (High), AR-003, AR-011 (Low) |

Overall: 8.5 / 10. Pass bar 9.5 in every category: not met.

## Classification

`Design Impact` (AR-002 may become a `Requirement Gap` if no order keeps Model Routing's switching unchanged).

## Recommended Recipient

Solution Designer.

## Residual Risks

- Native adjacent user messages after a kept input: the design names one owner (native request rendering) and an escalation trigger. A formatter test does not show that a provider accepts the sequence; some chat templates (local models) and reasoning endpoints refuse consecutive user turns. Suggestion: merge adjacent user messages in one place for every provider instead of per provider, and run one real provider request in validation.
- A synchronous file read per not-live row in the run lists (the catalog list projection is synchronous); small files, but the work count grows with the number of rows. State it.
- Claim reads racing the recorder's queued write of a just-emitted failure: serialize `claim` with the per-run write queue.
- "Switch and continue" whose switch commits and whose continue post is then refused reports "Couldn't switch … Nothing changed", though the run did switch. A rare path; worth one sentence in the design.
- Peer views of this node's runs (`remote-run-view-provider.ts:140`) keep `offline`: decide with AR-001(c).

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-001..MP-004 Reachable)
- Score: overall 8.5/10; category 1 9.5 (AR-010); 2 8 (AR-006); 3 8 (AR-005); 5 7 (AR-002, AR-007); 6 8 (AR-009); 7 8 (AR-008); 8 8 (AR-004); 11 7 (AR-001, AR-003, AR-011)
- Notes: server data contract, the recorder order, the lifecycle owner, the in-place switch with a nullable cause, `LiveAgentRoots`, the native input keep and the dependency direction are sound. The findings are about completeness: status sites, a second continuer, derived readers, one row kind, the refusal texts, the suggestion path.
