# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/requirements-doc.md` (SR-005)
- Upstream Investigation Notes: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/investigation-notes.md`
- Upstream Solution Revision Record: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/solution-revision-record.md`
- Reviewed Design Spec: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-spec.md` (SR-005, commit `86cd63849c`; its "SR-005 revision" section is authoritative where it differs)
- Supplemental Task Artifacts Reviewed: Product UI/UX spec `/home/autobyteus/workspace/autobyteus-web-prototype/tickets/done/turn-failure-error-and-continue/ui-ux-spec.md` (Approved, design `0ac618ab`); probes PRB-001/PRB-002; `follow-ups.md`; `handoff-architecture-review-sr-005.md`
- Relevant Solution Revision IDs: SR-001..SR-005
- Architecture Review Revision Record: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: `2`
- Trigger: SR-005, the Solution Designer's answers to ARCH-REV-001
- Prior Review Round Reviewed: 1 (`ARCH-REV-001`, Fail, 8.5)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: base `211d405d3e` (branch code unchanged); the AST module graph of round 1 (`/tmp/ar83/base.json`; base unchanged, so reused); every SR-005 display boundary, its readers, and the web's status readers opened at their lines.

## Round 2 Summary

SR-005 resolves AR-002, AR-003, AR-005 to AR-010:
- one claim for both continuers (DEC-016). I read it as within REQ-008: it is recorded in requirements SR-005, and Model Routing's choices, switch and texts are unchanged; it only skips a failure the user already continued, a case that did not exist before Continue;
- the native failure belongs to the active turn;
- `INTER_AGENT_MESSAGE` is in DS-009, with one rule function for both preface shapes;
- `CONTINUE_TURN_RESULT` and the `continued` line;
- the existing `PROCESS_FALLBACK_LAUNCH` port, failing loudly, with `exclude`;
- stateless reads split from `TurnFailureStore`;
- the requirements text.

The status design is still not right, for one cause seen from two sides. SR-005's rule is sound: internal `offline` keeps meaning "not live", and only a status sent to a client passes through `displayedAgentStatus`. But its boundary list is wrong in both directions:
- it converts at `team-leaf-agent-statuses.ts:20`, which is not a display boundary but the source of `RunningAgents` and Task status (AR-004);
- it leaves out the run status feed (`run-status-service.ts` over `api/websocket/run-status.ts`), which is where the phone run list and the desktop Team, Task and Org trees get their status (AR-001). That feed's status is also the web's liveness signal (AR-004).

## Routing Classification Review

- Task size: `Large`; Architectural risk: `High`
- Classification rationale reviewed: unchanged from round 1 and still accurate.
- Independent Architecture Review required: `Yes`
- Correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements: SR-005 = SR-004 behavior plus DEC-016 (one claim for both continuers), DEC-017 ("Switched the model, but couldn't continue; try Continue again."), DEC-018 (a closed Task's worker stays `offline`), all within the direction and recorded.
- Scope guardrail: unchanged.
- Every prospective blocking `Design Impact` is traceable: `Yes` (REQ-004, AC-003, UI spec VIS-016/VIS-021a; preserved behavior of running agents and Task status).
- Statements about existing code checked at their lines: the SR-005 walk row "Stopped failed member: open work, running agents, overlays — Pass, internal offline unchanged" does not hold against the code (AR-004a). "projects already depend on agent-execution" is true only through third modules; the direct edge is new (AR-011, no break, below).

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines / Coherence | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001, UC-002, UC-003, UC-012 | Changed/New | Pass | Pass | Pass | Confirmed | — |
| UC-004, UC-005, UC-006, UC-009, UC-010, UC-011, UC-013, UC-014, UC-015 | New/Changed | Pass | Pass | Pass | Confirmed | — |
| UC-008 | Changed (card) | Pass | Pass | Pass | Confirmed | DEC-016 |
| UC-007 | Changed | Pass | Pass | Fail | Needs Correction | AR-001, AR-004 |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose | Linked | Complete | Consistent | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| Product UI/UX spec | Pass | Pass | Pass | Fail | Pass | VIS-016 (red dots on failed runs in the phone list) and VIS-021a (the failed member's red dot under its Team) read the run status feed, which SR-005 leaves at `offline` (AR-001). DEC-017's added text is recorded. |
| requirements-doc.md | Pass | Pass | Pass | Pass | Pass | AR-010 resolved |
| PRB-001/002, `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | — |

## Task Design Health Assessment Verdict

Pass (unchanged from round 1).

## Data Contract Verdict

| Record / Message | Meaning, Writer, Reader | Identities, Lifecycle | Flows Walked | Checked | Layers Follow | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `TURN_FAILED` | Pass | Pass (native turn = active turn) | Pass | Pass (example code `RUNTIME_ERROR`) | Pass | Pass |
| `turn_failures.jsonl` `failure` / `closed` / `continued` | Pass | Pass | Pass | N/A | Pass | Pass |
| `CONTINUE_TURN` / `CONTINUE_TURN_RESULT` | Pass (seven outcomes, one text each) | Pass | Pass | N/A | Pass | Pass |
| Row payload / trace `preface` (incl. `INTER_AGENT_MESSAGE`) | Pass | Pass | Pass | Pass | Pass | Pass |
| `fallbackLaunchSuggestion` | Pass (`exclude`; the GraphQL row text is stale, AR-011) | Pass | Pass | Pass | Pass | Pass |
| Agent status value sent to clients | Fail: `error` gets a second meaning ("not live, open failure") on contracts whose readers derive liveness from `status !== "offline"` (AR-004) | — | — | — | Fail | Fail (AR-004, scored in category 8) |

## Persisted-Data Transition Verdict

Pass (unchanged: new file and optional trace field, `Directly Usable — No Migration`).

## Spine Inventory Verdict

| Spine ID | Verdict | Notes |
| --- | --- | --- |
| DS-001..DS-004, DS-006..DS-009 | Pass | DS-002 native turn decided; DS-007 with claim, `continued`, result; DS-009 three row kinds |
| DS-005 | Fail | its boundary list omits the run status feed and includes an internal source (AR-001, AR-004) |

## Boundary Encapsulation Verdict

Pass. `turn-failure-records.ts` (reads), `TurnFailureStore` (writes, claims), `FailedTurnContinuation`, `LiveAgentRoots`.

## Existing Capability / Subsystem Reuse Verdict

Pass. The fallback port is reused with `isFallbackLaunchConfigured` and `exclude` (AR-007, AR-008 resolved).

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds? | Problem |
| --- | --- | --- | --- | --- |
| One continue per failure | `TurnFailureStore.claim` / `claimOpen` (user and Model Routing) | One owner | Pass | — |
| Continue text | `continue-notice-text.ts` | One owner | Pass | — |
| Fallback launch binding | `PROCESS_FALLBACK_LAUNCH` | One owner | Pass | — |
| Not-live status shown to clients | `displayedAgentStatus` at the listed boundaries | One rule | Fail | one value carries "display" and "liveness" on shared contracts (AR-004) |

## Dependency Graph Verdict

Module graph: reused from ARCH-REV-001 (base unchanged). The planned graph is explicit: `Pass`. Readers import plain functions from `turn-failure-records.ts`. `TurnFailureStore` is passed from the composition root to the recorder, the continuation and Model Routing's listener. The resolver reads the existing port, which fails loudly when unbound.

New direct module edges: `projects → agent-execution` (from `task-root-view-builder.ts`) and `run-events → agent-execution` (already present). `projects` and `agent-execution` are already in one strongly connected component through third modules (`projects → agent-collaboration → agent-execution → agent-episodic-catalog → projects`). So the edge creates no cycle and does not grow one, and it follows DS-005 forward: not a break. The design's sentence "projects already depend on agent-execution" holds only transitively (AR-011, wording).

| Common Dependency Break | Added Or Extended? | Verdict |
| --- | --- | --- |
| Cycle | No (kept: FU-005) | Pass |
| Back edge against a spine | No | Pass |
| Lower depending on higher | No | Pass |
| Boundary bypass | No | Pass |
| Hidden dependency | No (store passed in; port fails loudly) | Pass |
| Unused / missing edge | No (the agent-memory row is removed) | Pass |

## Interface Boundary Verdict

Pass. `fallbackLaunch(agentDefinitionId, withNodeFallback, exclude)`; `CONTINUE_TURN_RESULT`; the reads/store split. Empty indirection check: Pass.

## Subsystem / Capability-Area Allocation Verdict

Pass, except where the status rule is placed (AR-004).

## Reusable Owned Structures Verdict

Pass. `prefaceShownWithInput(fields)` is one function for both preface shapes.

## Shared Structure Tightness Verdict

| Structure | Verdict | Notes |
| --- | --- | --- |
| Agent status (`AgentApiStatus` / `RunAgentStatus` on client contracts) | Fail | AR-004: `error` would mean both "live, in error" and "not live, open failure" on the same contracts the web reads liveness from |

Derived consumers listed with a decision: `Fail` (AR-004).

## File Responsibility Mapping Verdict

Pass. The inter-agent row component is unnamed: `InterAgentMessageSegment.vue` (AR-011).

## Subsystem / Folder / File Placement Verdict

Pass.

## Removal / Decommission Completeness Verdict

Pass. `turn-failure-log.ts` is replaced by `turn-failure-records.ts` and `turn-failure-store.ts`; two stale references remain (AR-011).

## Legacy / Backward-Compatibility Verdict

Pass.

## Change / Refactor Safety Verdict

Pass.

## Example Adequacy Verdict

Pass.

## Design Walk Verdict

`Fail`. My walks against the code:

- **Stopped failed standalone run, phone run list (VIS-016, REQ-004).** `useMobileRunTree.statusOf` reads `runStatus.statusOf(id)` for agent rows (`autobyteus-web/composables/mobile/useMobileRunTree.ts:79-84`). That store is fed by the run status feed. For a run whose root is not registered, the feed answers the `OFFLINE` constant (`run-status-service.ts:51,146,225`; `allOffline` on unregister, `:209-210,247`). SR-005 keeps that file as "internal" and unchanged, so the row reads Stopped. AR-001.
- **Stopped Team, its failed member under the Team on the phone (VIS-021a), and the desktop Team, Task and Org trees.** These trees read the same store (`WorkspaceTeamExecutionTree.vue:116`, `AgentRunTaskRows.vue:83`, `AgentOrgRunMemberTree.vue:160,168`), which answers `offline`. AR-001.
- **A Team member whose run stopped while its Team lives (the U-001 candidate).** SR-005 converts at `team-leaf-agent-statuses.ts:20`. That function backs `RootTeamRun.getLeafAgentStatusSnapshots` (`root-team-run.ts:231-232`), which feeds:
  - `TeamRunAgentAccess.runAgentStatuses` (`team-run-agent-access.ts:109-116`, all direct members), hence `RunningAgents.statusesOf`, which keeps every non-`offline` status as running (`running-agents.ts:46-48`). The member would count as running for the running-run recorder, the restorer's "already running" skip, cross-run delivery, `run-conversation-availability.ts:28` and `delegated-run-restorability.ts`;
  - `runOwnStatus` for a Task's Team (`task-run-control.ts:52`);
  - the run status feed's initial answers (`run-status-service.ts:242`), which the web reads as live.

  This contradicts the design's own walk row "running agents: Pass, internal offline unchanged". AR-004.
- **Web liveness.** `runStatusStore.isLive` and `isRunLive` are `status !== 'offline'` (`autobyteus-web/stores/runStatusStore.ts:55,62-63`). They are read by `useDelegatedRunRows.ts:53` (isAgentLive), `delegatedRunLiveness.ts:9` (config editing) and `agentRunOpenCoordinator.ts:94`. Any boundary that sends `error` for a not-live agent into that store (the converted ending frame of `CollaborationAgentPresentationAdapter`, the leaf statuses, and the feed once AR-001 is fixed) makes a stopped run read as live there. SR-005 changes only `runStatusOf`. AR-004.
- **The rest passes**: restart (`restoreOpenTurnFailure` at attach), the stopped standalone run in the desktop list (`agent-run-history-service.ts:216`), the stopped Team's member rows in the run-history list, the desktop row's `isActive` (`runTreeLiveStatusMerge.ts:26-28` already keeps `isActive` for Error), MP-002 with DEC-016, UC-011's loser, native failure, MP-003, MP-004, the Settings badge files.

## Material Premise Validation

MP-001..MP-004 (round 1): Reachable; their responses are in place (AR-001 restart part, AR-002, AR-005, AR-008).

### MP-005 — A stopped failed run or member in the phone's run list

- Related requirement: REQ-004 ("run lists … on desktop and phone … live or stopped"); UI spec VIS-016, VIS-021a
- Use case: UC-007
- Initiating basis kind: `User`
- Trigger: the user opens `/mobile` after a run (or a Team holding the failed member) stopped: by the user's Stop, idle shutdown, or a restart that did not bring it back (a run not started by a person).
- Path: `useMobileRunTree.statusOf` → `runStatusStore.statusOf` → run status feed → `RunStatusEntry`: no registered root → `OFFLINE` (`run-status-service.ts:225,247,252`).
- Consequence: "Stopped" on the phone list, the user's own surface.
- Reachability: `Reachable`.
- Response: AR-001.

### MP-006 — A Team member stopped while its Team lives, with an open failure

- Related requirement: REQ-004 (Error shown) and preserved behavior (running agents, Task status, liveness)
- Use case: UC-007
- Initiating basis kind: `System`
- Trigger: the member's own run ends while the Team stays registered. `configured-agent-execution-handle.ts:128` answers `offline` from a handle without a run; the design names this the U-001 candidate.
- Path: the leaf statuses → `TeamRunAgentAccess.runAgentStatuses` → `RunningAgents.statusesOf` and the feed (above).
- Reachability: `Reachable` (the design's own U-001 candidate).
- Response: AR-004.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Why It Matters | Required Action | Status |
| --- | --- | --- | --- |
| U-001 | The run status feed and the member leaf statuses are both candidates | Implementation reproduces first | Open (carried) |

## Review Decision

`Fail`.

## Findings

### AR-001 — The run status feed, the phone list's status source, is outside the display boundaries (High, category 11; still open after one revision)

- Type: Design Impact. Protects REQ-004, UC-007; UI spec VIS-016, VIS-021a. Scope: Within Approved Scope. Changes approved behavior: No.
- Problem: SR-005 fixed the desktop list sites, but the phone run list and the desktop Team, Task and Org trees read status from the run status feed (`runStatusStore` ← `api/websocket/run-status.ts` ← `run-status-service.ts`). SR-005 explicitly keeps `run-status-service.ts:49,51` unchanged as "internal". For a run or member that is not live, the feed answers the `OFFLINE` constant, so the phone list shows "Stopped" for a failed stopped run (MP-005), the case the user reported.
- Evidence: `useMobileRunTree.ts:79-84`; `WorkspaceTeamExecutionTree.vue:116`; `AgentRunTaskRows.vue:83`; `AgentOrgRunMemberTree.vue:160,168`; `run-status-service.ts:51,146,209-210,225,247,252,266`.
- Required update: add the feed to the display boundaries, with how its entry finds each agent's memory directory for a stopped root (it already reads the run's own file in `agentsOf`). Decide it together with AR-004, because this feed is also the web's liveness source.
- Recipient: Solution Designer.

### AR-004 — One status value carries both "shown as Error" and "is live" (High, category 8; still open after one revision)

- Type: Design Impact. Protects REQ-004 and preserved behavior: running agents (cross-run delivery, running-run record and restore), Task status, run-conversation availability, delegated-run restorability, the web's liveness checks.
- Problem:
  - (a) SR-005 lists `team-leaf-agent-statuses.ts:20` as a display boundary, but it is the shared source of `RootTeamRun.getLeafAgentStatusSnapshots`. That feeds `TeamRunAgentAccess.runAgentStatuses`, hence `RunningAgents.statusesOf` (non-`offline` = running), `runOwnStatus` (`task-run-control.ts:52`), `team-run-service.ts:344` and the feed (`run-status-service.ts:242`). A stopped failed member of a live Team (MP-006) would count as a running agent and be offered as live.
  - (b) The web reads liveness from the same value: `runStatusStore.isLive`/`isRunLive` = `status !== 'offline'` (`runStatusStore.ts:55,62-63`), read by `useDelegatedRunRows.ts:53`, `delegatedRunLiveness.ts:9` and `agentRunOpenCoordinator.ts:94`. Every boundary that sends `error` for a not-live agent into that store (the converted ending frame, the leaf statuses, the feed once AR-001 is fixed) makes a stopped run read live there. SR-005 changes only `runStatusOf`.
  - (c) The open context's liveness source for `runHistoryReadModel.ts:261` and `runListProjection.ts:99` ("the context's live stream") is not named. A stopped run's context also has a connected stream (stored snapshot).
- Cause: a word with two meanings (Principle 9) on contracts that carry both display and liveness. Converting at more sites cannot fix that, because every site that is both shown and read for liveness breaks one of the two.
- Required update: decide one carrier for each meaning on the shared client contracts and name it. For example: leave `status` as today everywhere (`offline` = not live) and add the open failure as its own fact on the status payloads the client reads (the feed's answer, `AGENT_STATUS` payloads, list items). The web's status word and dot then show Error when not live with an open failure, and the web's liveness checks keep reading `status`. Or keep converting `status` and give every liveness reader (server and web, the ones above) an explicit liveness field. Either way, remove `team-leaf-agent-statuses.ts` from the conversion, and list each reader with its decision.
- Why proportionate: no new mechanism; one field and one rule instead of a value whose meaning depends on the reader.
- Recipient: Solution Designer.

### AR-011 — Stale text remaining in the design spec (Low, category 11)

- Line 141, the GraphQL row: "resolver over `fallbackLaunch(id, true)`; `null` when it is the failed launch". SR-005 passes `exclude`.
- Line 172 (validation) and line 523 (walk) still name `TURN_ALREADY_CONTINUING`. Line 219, "Refusal return of DS-007 … error frame (code, agent_run_id)", and line 286, "then send the refusal frame if any", should both be `CONTINUE_TURN_RESULT`.
- Lines 358 and 370 still name `turn-failure-log.ts`.
- Line 634: "projects … already depend on agent-execution" is only transitive; the direct edge is new (no cycle or growth, see the Dependency Graph).
- "the web's inter-agent message row": name `components/conversation/segments/InterAgentMessageSegment.vue`.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — (AR-010 resolved) |
| 2 | Data Contract And Persisted Data | 10 | — (AR-006 resolved; the status value is scored under AR-004) |
| 3 | Data-Flow Spines | 10 | — (AR-005 resolved) |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — (AR-002, AR-007 resolved) |
| 6 | Dependency Graph | 10 | — (AR-009 resolved) |
| 7 | Interface Boundaries | 10 | — (AR-008 resolved) |
| 8 | Shared Structures | 7 | AR-004 (High) |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 7 | AR-001 (High), AR-011 (Low) |

Overall: 9.5 (104/11). The average alone hides it: two categories are at 7 and the bar is 9.5 in every category. `Fail`.

## Classification

`Design Impact`.

## Recommended Recipient

Solution Designer.

## Residual Risks

- With Model Routing on, a user click during the listener's claim reads "Already continued." and the clicking client drops the buttons. If the listener then finds nothing usable (R-18) and releases, that client shows Continue again only after a reload. Narrow; worth a sentence (for example, the R-18 notice re-offers Continue).
- Per-row small-file reads in lists: stated by the design; measure if lists grow.
- Native merged user messages: one merge for all providers plus one real provider request (accepted answer to the round 1 risk).

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-001..MP-006 Reachable)
- Score: overall 9.5/10; category 8 = 7 (AR-004), category 11 = 7 (AR-001, AR-011)
- Notes: AR-001 and AR-004 have been revised once. If either is still open after the next revision, it becomes `recurring` and returns as a Requirement Gap.
