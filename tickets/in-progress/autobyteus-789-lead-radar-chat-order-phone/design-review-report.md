# Design Review Report — autobyteus-789

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (SR-005: two clarifications; no intended behavior changed)
- Upstream Investigation Notes: `investigation-notes.md`
- Upstream Solution Revision Record: `solution-revision-record.md` (SR-001..SR-005)
- Reviewed Design Spec: `design-spec.md` (SR-005)
- Supplemental Task Artifacts Reviewed:
  - `handoff-architecture-review-round-2.md`;
  - `mock-consistency-check.md` (item 7);
  - `follow-ups.md` (FU-003);
  - `evidence/prototype/result.md`;
  - the two approved UI/UX specs (unchanged).
- Relevant Solution Revision IDs: SR-004 (round 1 subject), SR-005 (this round)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: Solution Designer handoff, round 2, 2026-12-12 (Architecture Design Complete (revised), Large / High)
- Prior Review Round Reviewed: 1 (`ARCH-REV-001`, Fail, Design Impact, AR-001..AR-008)
- Latest Authoritative Round: 2
- Current-State Evidence Basis:
  - AutoByteus worktree at `a8d348cd22`, re-fetched: 0 commits behind `origin/personal`, so the base is unchanged and round 1's module graph is reused.
  - Lead Radar clone at `bbf2ced`.
  - Code opened for every claim the revision rests on (listed per finding below).
  - The machine load was about 75, so I ran no heavy command; nothing in this round needed one.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Independent Architecture Review required by the classification: `Yes`
- Approval: the founder's standing rule (an architecture Pass is his design approval) is recorded. Approval is not `Pending`.
- Correction required: none.

## Review Order And Weight

- First, the prior findings: each one rechecked against the current design and the code.
- Then the spines the revision redrew, in call order: DS-F2 reopen and idle shutdown, DS-F3, DS-L2, DS-L6, DS-P1.
- Most of the weight went on the reuse of the quiet owner (AR-001), the restore path (AR-002) and Lead Radar's run-end rules (AR-003).

## Prior Findings Resolution

| ID | Round-1 Severity | Resolution | Verified Against |
| --- | --- | --- | --- |
| AR-001 | Medium | Resolved | See below |
| AR-002 | Medium | Resolved | See below |
| AR-003 | High | Resolved; one residual question below (`not_quiet`) | See below |
| AR-004 | Medium | Resolved | See below |
| AR-005 | Medium | Resolved | See below |
| AR-006 | Medium | Resolved | See below |
| AR-007 | Medium | Resolved | See below |
| AR-008 | Medium | Resolved | See below |

**AR-001, the quiet-termination owner.**
- `isIdle` and the team idle read are removed.
- `agentExecution.shutDownIfIdle` reuses `AgentRunManager.tryPrepareAgentRunTerminationIfQuiescent`. Checked in `agent-run-termination.ts:65-79`: it runs in the dispatch queue, reconciles the backend snapshot and quiesces input admission.
- For teams, the design splits `RootTeamRun.shutDownIfQuiet` (`root-team-run.ts:439-448`) into prepare and finish, and the delegated idle path is rewritten on the split. The cancel needed for that split exists: `PreparedLocalExecutionTermination.cancel` (`prepared-local-execution-termination.ts:7-10`).
- The order is named: prepare → detach → finish → catalog write → transition `idle_shutdown`. So is the failure handling: cancel and re-attach before finish; the owner's Stop after finish.
- The vocabulary now matches the existing "idle shutdown" (`delegated-run-idle-shutdown.ts`). `GLOSSARY.md` gets Conversation, Reopen and Idle shutdown and is in the mapping.

**AR-002, reopen.**
- `awaitInitialAttached` is in the observer row and in the file mapping.
- The restore goes first through `AgentRunService.restoreAgentRun` → `activate` (`agent-run-service.ts:390-398`). Its errors propagate; nothing catches them, unlike `resolveAgentRun`.
- The team path goes through `restoreForInput` (`team-run-service.ts:259-271`), which answers a refusal with a code and a message.
- Both give `RUN_NOT_RESTORED` with the text. A run that ends between restore and attach gives `TARGET_NOT_AVAILABLE`. UC-005's refusal is walked.

**AR-003, Lead Radar run-end rules.**
- A signal × state table has a writer per cell.
- The writes for a first search and for chat work happen only after `shutDown: true`. `onRunEnded` ignores `idle_shutdown`, and `closed BINDING_ENDED` only unwatches. The reason reaches the handler because `on-run-ended.ts` is in the mapping to pass `payload.reason`.
- `ERROR` is paired with its turn's end. That fits the order in which a failure is published before its turn's end (`lifecycle-status-event-transformer.ts`: failures are queued before the terminal event).
- Every unexpected end clears chat work.
- DS-L6 is drawn. `failureForSignal` and `onStreamSignal` are in the Removal Plan.
- A FAILED binding keeps its observer registration (`application-run-observer-service.ts:275-297`), which matches the rule that "the watch stays for RUN_FAILED".
- The kinds per cause match today's:
  - a failed turn gives `run_failed` with its text, whichever of `turnEnded` and RUN_FAILED arrives first;
  - a turn without results gives `incomplete`;
  - an interrupted turn gives `stopped`.

**AR-004, placement and dependency graph.**
- The read lives in `application-agent-communication/services/`. That folder already imports `application-orchestration` (the host) and `application-agent-streaming`, both checked. So it adds no new top-folder edge and no new member to the strongly connected set (still 77). The shared size function sits in `application-agent-streaming/domain/`, an edge that already exists.
- History comes through the scope's `history` port over `ApplicationRunAccess.runViews`, built in `process-run-supervisor.ts`. This is the same port pattern the host already takes (`agentExecution`/`teamExecution` in its constructor).
- Routes go through `ApplicationPlatformRestContracts.agentConversations` (AFB-001).
- Every wiring file is named, and AFB-004's file list is extended to the new services.

**AR-005, phone Run settings.** UC-017 and AC-015 name Run settings (SR-005, a clarification under DC-P06). It is walked for a live run (rows disabled) and for a stopped run (saved values, edit, Save). Judged inside the approved mock; I accept the Solution Designer's reading of DC-P06.

**AR-006, phone model rows.**
- `useModelConfigEditing` is extracted from `ModelConfigSection.vue` and owns the rules once: the thinking adapter, schema defaults and sanitizing, validation and the read-only reason.
- The phone rows are presentation only. The Dependency Rules forbid the phone rows from calling the adapter directly.
- The keep/drop list holds against the code: `MobileRuntimeModelRows.vue:32-41` passes only `disabled`, `apply-defaults` and `id-prefix`.

**AR-007, failed turns in history.** `TURN_FAILURE {message}` is mapped from the `turn_failure` replay event, and the panel's turn error line survives the settle and a reload. A refusal before any turn (a failed reopen) is stated as not part of history.

**AR-008, panel styles.**
- `agent-chat-styles.ts` and `ensureAgentChatStyles` add one style element. No CSS file ships, and neither the build nor the devkit changes; the export is `./agent-chat` only.
- Content security policy: app pages have none today, and the guide will note the requirement if one is added.

**Round-1 residual risks.** Each is answered:
- AC-011 and the escalation trigger cover the 1.1.0 instructions and tools.
- The continuation service and the queue get their own files, so the host keeps only entries.
- One size function serves events and history.
- `requireApplicationActive` is kept on reopen.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. UC-001..UC-017 (UC-017 now names Run settings), REQ-001..REQ-022, AC-001..AC-015.
- Scope guardrail: unchanged.
- Missing use cases: none. The passing-through paths are covered:
  - UC-016 (Lead Radar's flows and failure kinds);
  - UC-017 (New run, Run settings);
  - the delegated team idle path, touched by the team root's split (Risks: its existing tests stay green).

| UC ID | UC Status | Design Alignment | Current-State Evidence | Spines | Review Status |
| --- | --- | --- | --- | --- | --- |
| UC-001..UC-003 | Changed | Pass | Pass | DS-L1 | Confirmed |
| UC-004 | New | Pass | Pass | DS-F3, DS-L2 | Confirmed |
| UC-005 | New | Pass | Pass | DS-L2, DS-F1, DS-F2, DS-F4 | Confirmed |
| UC-006, UC-007, UC-012 | New | Pass | Pass | DS-L2, DS-L3, DS-L4 | Confirmed |
| UC-008 | New | Pass | Pass | DS-L2, DS-F2 | Confirmed |
| UC-009 | Changed | Pass | Pass | DS-L5 | Confirmed |
| UC-010, UC-011 | New | Pass | Pass | DS-F3, DS-F4 | Confirmed |
| UC-013 | Changed | Pass | Pass | Existing | Confirmed |
| UC-014 | Changed | Pass | Pass | DS-P1 | Confirmed |
| UC-015 | New | Pass | Pass | DS-F1..DS-F4 | Confirmed |
| UC-016 | Passing through | Pass | Pass | DS-L2, DS-L6 | Confirmed |
| UC-017 | Passing through | Pass | Pass | DS-P1 | Confirmed |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose Clear | Linked | Complete | Consistent | Status Clear |
| --- | --- | --- | --- | --- | --- |
| `mock-consistency-check.md` (item 7 clarified) | Pass | Pass | Pass | Pass | Pass |
| `evidence/prototype/*` | Pass | Pass | Pass | Pass (`awaitInitialAttached` replaces the prototype's test-side wait) | Pass |
| `follow-ups.md` (FU-003 reworded) | Pass | Pass | Pass | Pass | Pass |

## Task Design Health Assessment Verdict

Pass. The posture, root cause (`Boundary Or Ownership Issue`) and bounded refactor are explicit. Idle shutdown and reopen reuse existing owners.

## Data Contract Verdict

| Record / Message | Verdict | Notes |
| --- | --- | --- |
| A. Tool events | Pass | — |
| B. Conversation page | Pass | `TURN_FAILURE`; size rule shared; refusal-before-turn stated |
| C. reopen / shutDownIfIdle / interrupt | Pass | Results, refusals and order named |
| D. `mountAgentChat` | Pass | Style delivery decided |
| E. Lead Radar stored data | Pass | — |
| F. Lead Radar tools | Pass | — |
| G. Lead Radar commands | Pass | Refusals clear chat work first |
| Run-end rule table | Pass | See AR-003 |

## Persisted-Data Transition Verdict

Pass.
- Lead Radar migration 002: unchanged from round 1, Pass.
- Binding records: no shape change. `idle_shutdown` is a new `reason` value in the RUN_TERMINATED payload, and record D keeps `DONE`/`FAILED`.

## Spine Inventory Verdict

| Spine ID | Verdict | Notes |
| --- | --- | --- |
| DS-F1 | Pass | — |
| DS-F2 reopen | Pass | Restore with reason → `awaitInitialAttached` |
| DS-F2 idle shutdown | Pass | Prepare → detach → finish → transition; cancel and Stop paths |
| DS-F2 interrupt | Pass | — |
| DS-F3 | Pass | Routes → runtime contracts → service → host + history port → mapper |
| DS-F4 | Pass | — |
| DS-L1..DS-L5 | Pass | — |
| DS-L6 | Pass | Attached at DS-L2 (idle shutdown, any run end) |
| DS-P1 | Pass | Run settings walk |

## Boundary Encapsulation Verdict

Pass. The host, with the continuation service and queue behind it, is the app's one entry. The scope wraps `ApplicationRunAccess`. Routes reach services only through the runtime contracts.

## Existing Capability / Subsystem Reuse Verdict

Pass. Every owner is reused where one exists:
- quiet preparation;
- restore that reports its reason;
- the observer's ATTACHED transition;
- catalog writes;
- `turn_failure`;
- the `computer-screen` entry pattern;
- the model-setting rules (extracted, not copied).

## Ownership Overlap Verdict

| Item | Holds |
| --- | --- |
| A run is quiet enough to end | Pass: one owner (the run's termination owner) |
| Model-setting edit rules | Pass: `useModelConfigEditing` |
| A search's failure kind at a run end | Pass: one writer per cause (rule table) |
| Binding status writes | Pass |
| "Working" (framework vs Lead Radar) | Pass: separate facts, requirement-linked |

## Dependency Graph Verdict

- The base is unchanged, so round 1's graph is reused: one strongly connected set of 77 top folders.
- Planned edges, checked:

| Edge | Existing? | Effect |
| --- | --- | --- |
| `application-agent-communication` → `application-orchestration` (host) | Yes | None |
| `application-agent-communication` → `application-agent-streaming` (size function) | Yes | None |
| `application-agent-communication` → `application-platform/execution` contracts (history port type) | Both inside the set | Joins nothing new |
| `api/rest`, `standalone-application-host/api` → runtime contracts | Yes (AFB-001) | None |
| `agent-execution/runtime` → `run-history` (projections for `runViews`) | Both inside the set; `process-run-supervisor.ts` is the one builder | Joins nothing new |
| Lead Radar `search-chat-service` → `search-lifecycle-service`; reverse forbidden | — | No cycle |

- Common breaks: none added or extended.
- Claims about imports: "agent-chat imports the application-client public API only" is planned and checkable after implementation. The AFB-004 list extension makes the new services checked.

## Interface Boundary Verdict

Pass. Each interface is singular, with an explicit identity. The worker capability and page routes are real boundaries.

## Subsystem / Capability-Area Allocation Verdict

Pass. The conversation read is in `application-agent-communication/`, the model rules in `composables/`, and the panel in `agent-chat/`.

## Reusable Owned Structures / Shared Structure Tightness Verdict

Pass:
- `ApplicationAgentToolOutcome`;
- `draft-rules.ts`;
- `MobileSettingRowShell.vue`;
- the shared arguments size function.

Vocabulary: Pass ("idle shutdown" is one word across delegated runs and apps; `GLOSSARY.md` is updated).

## File Responsibility Mapping Verdict

Pass. Every owner has its files, including:
- the observer;
- `process-run-supervisor.ts`;
- the runtime contracts and compositions;
- the routes and their security entry;
- the worker protocol;
- the AFB test;
- `GLOSSARY.md`;
- `on-run-ended.ts`;
- `search-work-queue.ts`.

`MobileRunSettings.vue` is marked "unchanged, passes through". Lead Radar files stay under its 500-line rule.

## Subsystem / Folder / File Placement Verdict

Pass. No new top folder.

## Removal / Decommission Completeness Verdict

Pass:
- `failureForSignal` and `onStreamSignal`;
- the monitor's old signals;
- `endRun` at each turn end;
- `ModelConfigSection`'s inline rules (moved);
- SR-004's never-built `isIdle`, `application-agent-conversation/` and `agent-chat.css`;
- contract 6.

## Legacy / Backward-Compatibility Verdict

Pass. Contract 7 and `target` → `request` are clean cuts (rules 9 and 10).

## Change / Refactor Safety Verdict

Pass:
- the desktop tests go green before the phone rows;
- the team split keeps the delegated idle tests green;
- packed tarballs are used until publication;
- the release waits for the founder's word.

## Example Adequacy Verdict

Pass. The turn end, the idle shutdown's echoes, the reopen refusal, the settle and the add semantics are shown with the avoided forms.

## Design Walk Verdict

`Pass`. My walks:

- **UC-005, reopen while not signed in.** `restoreAgentRun` → `activate` throws → `RUN_NOT_RESTORED` with text → Lead Radar's `endChatWork` → the panel's error box. The binding stays TERMINATED.
- **UC-005, a failed turn.** The live `ERROR` line is followed, at settle, by the history's `TURN_FAILURE`, which also survives a reload.
- **UC-008, a send during work.**
  - Lead Radar's per-search queue orders the send before the turn-end handler.
  - The node's per-binding queue orders `sendRunInput` before `shutDownIfIdle`.
  - The run's quiet check counts the admitted input → `shutDown:false`. The next turn end retries.
- **UC-016, first search without results.** The turn ends → `shutDownIfIdle` → `true` → `incomplete`. The echoes (RUN_TERMINATED `idle_shutdown`, `closed BINDING_ENDED`) write nothing.
- **UC-016, a failed first-search turn.**
  - Whichever of `turnEnded {errorMessage}` and RUN_FAILED arrives first writes `run_failed`; the other finds R already written, or the binding ended.
  - The quiet check reads the turn as ended. The lifecycle state records the end in the event transformer before the event is published (`lifecycle-status-event-transformer.ts`), and the check reconciles the backend snapshot first (`agent-run-termination.ts:71`).
- **UC-009, Stop during chat work.** Clear, then terminate; RUN_TERMINATED `explicit_terminate` finds nothing to change. The next send reopens.
- **Idle shutdown, a failure after prepare.** Cancel admits input again and re-attaches without restoring (the run is live). After finish, the owner's Stop runs and the transition is written.
- **UC-017, Run settings.** A live run's rows are disabled. A stopped run shows its saved values, then edit and Save (existing).
- **UC-015, a developer mounts the panel.** One call; the styles are added by the panel.

## Material Premise Validation

No blocking finding rests on an assumed premise. The one premise I could not establish is kept out of the findings and recorded under Residual Risks (`not_quiet` without queued input), with the validation that settles it.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

**`Pass`.**

## Findings

None open. AR-001..AR-008 are resolved (see Prior Findings Resolution). No `Low` findings.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: 10 / 10.

## Residual Risks (for implementation and validation; not findings)

1. **`shutDown: false` with no queued input.** The rule table treats `false` as "input waits, or the binding already ended". The run's quiet check refuses for more reasons:
   - a running background task;
   - a pending command;
   - an active interrupt reservation.

   Background tasks count only on runtimes whose inspection is `event-stream`: Claude, AGY and native. Codex, Lead Radar's default runtime, reports through a snapshot that the quiet check does not count (`agent-background-task-count.ts:8-9`).

   The existing delegated idle shutdown answers `not_quiet` by arming again and re-checking when a background task ends (`delegated-run-idle-shutdown.ts`). Lead Radar re-checks only at its next turn end.

   If a Claude-runtime search ends a turn with a background task still running, and the task's end starts no new turn, the following stay open until the next message, a Stop or a worker restart:
   - a first search (`running`);
   - chat work ("Working");
   - the live run.

   I could not establish from the code whether a background task's end starts a new turn, so this is not a finding. Recommendation:
   - validation runs one Claude-runtime chat turn whose agent leaves a background task running;
   - if no turn follows the task's end, return it to design: for example, `shutDownIfIdle` reports why it refused, or Lead Radar re-checks on the next run event.
2. **The team reopen refusal's text.** `restoreForInput` answers a restore that throws after admission with `unrestorableRoot`, whose message is "…cannot be restored: its saved state cannot be read…" for any error (`root-restore-admission.ts:34-41`). So a team binding whose member runtime is not signed in would show that text, not "not signed in". Lead Radar's binding is an agent, so UC-005 / AC-005 are unaffected. It concerns other apps with team bindings (UC-015). Suggested for `follow-ups.md` if the Solution Designer agrees.
3. **Citation drift.** `RootTeamRun.shutDownIfQuiet` is at `root-team-run.ts:439-448`, not `:432-447` as cited. This is wording only, with no effect.
4. **The team root split touches the delegated team idle path.** As the design's Risks say: its existing tests must stay green, and code review should check that the lifecycle is restored on `cancel`.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10 / 10; no category below 10.
- Notes: the design is ready for implementation. The founder's standing rule counts this Pass as his design approval. No release or publication happens without his word.
