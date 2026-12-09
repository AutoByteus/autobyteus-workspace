# Design Spec

autobyteus-80 — an application deletes the runs it started; an application's runs show their real status.

## Solution And Approval Basis

- Current solution revision ID: `SR-002`
- Approved requirements baseline / revision, who approved, and approval reference: `requirements-doc.md` at SR-001 (BEH-001…007, REQ-001…009, AC-001…011, SCN-001…006), Approved by the Solution Designer within the direction; the user was informed in the conversation on 2026-12-09.
- Behavior-defining supplements and their approval references: none.
- User approval of the design, when the direction requires it: `Not required` (the Task does not ask for design approval). DEC-004 (release order) is still open with the user; it governs delivery only.
- Design status: `Ready`
- Canonical investigation-notes path: `tickets/in-progress/application-runs-delete-and-status-80/investigation-notes.md` (architecture rows A-01…A-20, probes SD-01, SD-02)
- Authorities read (design reading gate; 2026-12-09): `.claude/skills/solution-designer/references/architecture-design.md`, `.claude/skills/solution-designer/references/design-principles.md`, `DESIGN.md` (repository root), Lead Radar `DESIGN.md` (its repository root), `GLOSSARY.md` (application section), `docs/custom-application-development.md`, `RELEASE.md` "Application SDK packages (npm)".
- Project design-principle conflicts with the general principles, or discrepancies: none.

## Current-State Read

Two independent defects share one root: the studio's views do not know the application platform's runs.

**Status (BEH-004…006).** Since autobyteus-732 every installed application runs its agents and teams in one application execution scope with its own `AgentRunManager` and `AgentTeamRunManager` (kernel builder 157, 189). Every studio path that shows a run's live state asks only the General process owners (A-01, A-02, A-05…A-09): the agent stream binds a run only from the General `agentRunService`; its follow knows only standalone roots and General Team roots; the status projection behind list rows and resume config asks the General `AgentRunManager`; the team view, team list rows and the run status feed ask the General team owners. So the run view of a working Lead Radar run shows "Offline" and a frozen snapshot (SD-01), and the Runs list shows grey dots. Two facts make a clean fix possible: an app run's stream sequence is in the process-wide registry (A-03), and the studio already receives the platform late through `LateApplicationHost` (A-10).

**Deletion (BEH-001…003, BEH-007).** The SDK's `ApplicationAgentExecution` can start, message, observe, stop, get and list bindings, but not delete (A-20). The user's own delete refuses an installed app's run (`requireDeletable`, A-11). The removal behind the user's delete is complete and reusable: it removes the history row, the run folder, the ad-hoc Tasks and the memory-search entry, behind the delegated-work guard (A-11, A-17), and its catalog state is shared with the application scope (A-12). SD-02 proved this removal serves an ended app run unchanged.

Constraints: no contract version change (DEC-003; the node accepts one backend definition version); the read-only rules of autobyteus-732 REQ-011 stay; the Runs list keeps refusing app runs (DEC-001).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale and supporting evidence: three repositories' worth of surfaces in two packages plus an app: the server (agent stream handler and follower, status projection, team live projection, team stream handler, run status service, late application host, application scope, orchestration host, binding/lookup/journal stores, run history services, running-applications feed, engine protocol and capability handler, worker context), the web (one revision function), the SDK contracts (one method), docs (developer guide, three module docs, glossary), and Lead Radar (one command, one service, one page action, docs). About 25 files changed, 2 added, across five subsystems.
- Architectural risk: `High`
- Risk rationale and supporting evidence: a new published SDK capability (a public contract that apps build on, released separately from the app); a destructive operation across two databases and the run memory; an ownership-boundary change (studio views now observe the application scope's runs); a streaming change in the shared agent stream handler.
- Escalation trigger if implementation or validation discovers new impact: any need to change a contract version, to stop the app scope's runs through General owners, to delete run data other than through the history services, or to let a studio command reach an app's run; a team-run removal that leaves member data; an app-run session that misses frames or doubles them.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| SD-01 probe | `probes/sd01-application-run-status.e2e.test.ts` (investigation notes, Runtime findings) | Working app run: stream status `offline`, no frames after the snapshot; user delete refused | The status fix targets the stream's binding and follow, the projection, the feed | None |
| SD-02 prototype | `probes/sd02-application-run-deletion.e2e.test.ts`, `probes/sd02-run.log` | The user's removal, the binding-record deletion and the app-row deletion work on a real node; repeat removal succeeds; the app keeps working | DS-004 reuses the history removal; record deletion by `binding_id`/`launch_request_id`; idempotent retry | Team run removal not exercised (A-11 rule handled below) |
| A-01…A-09 | investigation notes | Every live-state path asks General owners only; app sequences are process-wide; app team roots register globally, app agents do not | `NodeLiveRuns` (one place that answers "the live run with this ID" across both scopes); app sessions and app status entries follow sequences | None material |
| A-04 | activation registry 125-146 | Sequence attaches before the run is published | App-run sessions bind to the sequence, not to a looked-up run | None |
| A-10 | `late-application-host.ts` | Existing late seam | Extend it with `liveRuns` | None |
| A-11, A-12, A-17 | history services, catalog state, work guard | Complete, shared, guarded removal; missing team answers "not found" | One removal per subject used by the user and by apps; an absent run counts as deleted on the app path | None |
| A-13, A-14 | web Runs list poll; Agent activity revision | Runs list refreshes in 5 s; Agent activity would keep a deleted row | Running feed carries `agentActivityRevision` | None |
| A-15, A-16 | host `endBinding`; stores | `terminate` path to copy; two databases | Order: stop → remove runs → lookup rows → binding rows; each step idempotent | None |
| A-18, A-19 | Lead Radar | Conditional writes; detail panel holds actions; `confirm()` allowed | Lead Radar's delete flow and UI | None |

## Intended Change

Give the studio one read-only view of the application scope's live runs and use it wherever a run's live state is shown, so an app's agent or team run shows its real status and live frames, still read-only. Add `agentExecution.delete(bindingId)` to the SDK: the node stops the binding's run if needed, removes its runs through the same removal as the user's delete, and deletes the binding's records. Lead Radar uses it to delete a search with confirmation.

## Change Scope (Mandatory)

- In scope: UC-001…UC-005 (requirements Scope Guardrail). Areas: the studio's live-run observation (agent and team streams, status projection, team list projection, run status feed), the late application host and the application scope's live-run facet, the orchestration host's binding deletion with its stores, the run-history services' application removal, the running-applications feed, the engine protocol and worker context, the SDK contracts type, the web Agent activity revision, the developer guide and module docs, the glossary; Lead Radar's delete command, service, page action and docs.
- Derived consumers, when a stored or shared structure changes:
  - `RunningApplication` (`/ws/applications/running`) gains `agentActivityRevision`: read by the web `runningApplicationsStore.revisionOf` (Agent activity reload). The desktop's other readers of the feed (`stoppedApplicationIds`, `state`, `workingAgentCount`) are unchanged.
  - `ApplicationAgentExecution` gains `delete`: implemented by the worker context factory; read by apps (Lead Radar). Brief Studio and Socratic Math Teacher do not call it (unchanged).
  - Status projection `isActive`/`status` for app runs becomes live: readers are list rows, `getAgentRunResumeConfig`, the archive-group refusal (now refuses a live app run, which is correct), the stream status, the command coordinator's acks. `StudioRunModelConfigService`'s forced `isActive` for a leased app run stays (it locks model editing; unchanged).
- Deliberately left alone: the user's own delete and its refusal for app runs (DEC-001); archive; app removal; the General command paths (no command reaches an app run through them; app sessions refuse commands); the app's own stream (`ApplicationAgentStreamRuntimeSource`); listing `requires` (FU-001); Lead Radar's schema; the binding store's terminal transition rules.
- Follow-ups: FU-001 (existing). None new.

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Approved Requirement / AC | Trigger Or Contract | Existing Behavior And Evidence | Approved Change Or Preserved Outcome | Target Path / Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | REQ-003, REQ-004; AC-001…004 | Lead Radar search detail → Delete → confirm | No delete | Search, its rows and its run deleted; a failed run deletion keeps the search | DS-003 → DS-004 |
| BEH-002 | Contract | REQ-001, REQ-002, REQ-009; AC-005, 006, 011 | `context.agentExecution.delete(bindingId)` | No method (A-20) | Deletes the calling app's binding and its runs; unknown → no change | DS-004 |
| BEH-003 | User | REQ-008; AC-010 | Runs list Delete on an app run | Refused (A-11) | Preserved; message unchanged ("Remove the application…") — see Decision note below | unchanged |
| BEH-004 | User | REQ-005, REQ-007; AC-007, AC-009 | Open an app agent run (Agent activity, Runs list, link) | Offline, frozen (SD-01) | Real status, live frames, follow to the end; read-only | DS-001 |
| BEH-005 | User | REQ-006; AC-008 | Runs list (switch on) | Grey dots (A-05, A-09) | Real status and dots | DS-002 |
| BEH-006 | User | REQ-006; AC-008 | Open an app team run / member | Offline (A-06, A-07) | Real team and member statuses, live | DS-001 (member), DS-005 |
| BEH-007 | User | REQ-001; AC-001, AC-005 | Agent activity | Lists every binding | A deleted binding leaves it at once | DS-004 → DS-006 |

Decision note on BEH-003: REQ-008 asks the refusal message to "tell the user to delete it in that application (or to remove the application)". The current message says "Remove the application to delete its runs." The design changes it to: "This run belongs to {app}. Delete it in {app}, or remove the application to delete its runs." (one string in `application-run-visibility.ts`; the web shows the server's message).

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `probes/sd01-application-run-status.e2e.test.ts` | Reproduction of the status defect | AC-007 | Implementation turns it into a server test that must pass | Current |
| `probes/sd02-application-run-deletion.e2e.test.ts`, `probes/sd02-run.log` | Deletion prototype | AC-001, AC-005 | Validates DS-004's removal and record deletion | Current (prototype build reverted) |

## Task Design Health Assessment (Mandatory)

- Change posture: `Larger Requirement` (a feature: deletion; and a bug fix: status).
- Current design issue found: `Yes`.
- Structural triggers that fire:
  - *Several kinds or forms* (Principle 1): a run's live state is read for General runs and app runs, agents and teams, standalone runs and members. Response: each path is traced (A-01…A-09) and each gets its row in DS-001/002/005.
  - *Repeated coordination* (13): "the live run with this ID, General or the app's" would repeat in the projection, the team projection, the team view and the status feed. Response: one owner, `NodeLiveRuns`, combines the two scopes; consumers receive it.
  - *Data contract* (17): the SDK method, the engine protocol operation, the feed field, Lead Radar's command. Response: Data Contract section, validated by SD-02.
  - *Behavior by absence* (13): the app branch must not be chosen because a General lookup found nothing. Response: ownership decides it explicitly (`applicationRunOf`), not a failed lookup; `NodeLiveRuns` is a lookup across two disjoint scopes (a run ID lives in exactly one), not a fallback.
  - *Hidden dependency* (16): `NodeLiveRuns` reaches the app scope through `LateApplicationHost`, connected after construction. Response: existing seam; conditions recorded under Dependency Rules.
  - *Capability-area reuse* (4): removal reuses the run-history services; status reuses stream sequences; the Agent activity reload reuses the running feed.
  - *Split sequence* (2, 13): the deletion sequence has one owner (the orchestration host) that calls each step itself.
- Deliberate deviations: none.
- Root cause classification: `Boundary Or Ownership Issue` (status: the studio's views own "what is live" but only know one of the node's two run scopes) and a missing capability (deletion).
- Refactor needed now: `Yes` (bounded): the projection and the team live projection stop depending on the General managers directly and depend on `NodeLiveRuns`; the history services' delete splits into the user's entry (refusal + removal) and the application's entry (removal), sharing one private removal.
- Evidence: A-01…A-12.
- Design response: DS-001…DS-006 below.
- Refactor rationale: without one live-run owner, each view would grow its own "General or app" lookup (four copies); without one removal, the app path would copy the guard, catalog, memory-search and Task steps.
- Intentional deferrals and residual risk: none.

## Terminology

- **Application's run**: an agent or team run an installed application started (a binding's run), or a member run of such a team. Owned by the application scope. Already in use (`ApplicationOwnedRun`, `applicationRunOf`).
- **Node live runs** (`NodeLiveRuns`, new): the node's live agent and team runs by ID, General or an application's, for reading their state and following them. Never used to command a run.
- **Delete a binding** (SDK `agentExecution.delete`, new): an application's request to remove one of its bindings and its runs from the node.
- **Agent activity revision** (new feed field): a per-app number that changes when the app's Agent activity loses a row other than by a working change (a delete).
- Glossary (`GLOSSARY.md`, application section): "Node live runs" is an internal code name, not a product word, so it is not added. Added: **Deleting an application's run** (what an app may delete and what goes); the **Agent activity** entry gains "an application can delete its runs; they leave Agent activity at once".

## Legacy Removal Policy (Mandatory)

- Obsolete legacy paths and files in this scope: `AgentRunStatusProjectionService`'s direct `AgentRunManager.getInstance()` fallback and `TeamRunLiveProjectionService`'s manager lookups are replaced by `NodeLiveRuns` (Removal plan). The comment in `agent-run-follower.ts` ("a run without a standalone root (an application's run) is never told") is replaced by the app-run follow.
- Compatibility wrappers, dual paths, or legacy fallbacks this design keeps: `None`. (The SDK addition is additive by the published SDK's own rule, DESIGN.md rule 9's devkit exception and RELEASE.md, not a compatibility path inside current code.)

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section; the SDK type in `autobyteus-application-sdk-contracts/src/index.ts`; the developer guide documents it.
- Shown to the user: the next message to the user leads with it (with SD-02's result).

| Record / Message | Stored Where, Or Boundary It Crosses | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `ApplicationAgentExecution.delete(bindingId)` | SDK: app backend → node (context capability) | `bindingId: string` | The calling app's binding to delete (from `startAgent`, `get`, `list`, `findByLaunchRequestId`) | App backend | Orchestration host |
| its result | node → app backend | `Promise<void>` | Resolves when the app has no binding with that ID (deleted now, or none); rejects with an `Error` whose message says why the run could not be deleted (still stopping, a delegated run works, storage failure) | Orchestration host | App backend (Lead Radar: shows the message) |
| Engine protocol request | worker → engine host (`ApplicationWorkerContextCapabilityInput`) | `{ capability: "agentExecution", operation: "delete", input: { bindingId } }` | As above | Worker context factory | Capability handler |
| Engine protocol response | engine host → worker | `null` | Completion; errors travel as today's capability errors | Capability handler | Worker context factory |
| `RunningApplication.agentActivityRevision` | node → web (`/ws/applications/running`) | `number` | Changes when the app's Agent activity loses a row other than by a working change; starts at 0 per node start | `RunningApplicationsFeed` | web `runningApplicationsStore.revisionOf` |
| Lead Radar command `deleteSearch` | page → Lead Radar backend | input `{ searchId: string }`; result `null` | Delete one search with everything it stored and its run | Lead Radar page | `SearchDeletionService` |
| Lead Radar notification `search-changed` (existing) | backend → page | `{ searchId }` | Re-read; the page drops a deleted search | `SearchDeletionService` | page |

- Identities and relationships: an app's binding (`binding_id`, unique; `launch_request_id` unique per app = Lead Radar's search ID) names one agent run (`agent_run_id`) or one team run (`team_run_id`) with member runs; the global lookup holds one row per run ID → (`application_id`, `binding_id`); journal rows refer to the binding by `launch_request_id`. The app owns its own rows that refer to the binding (Lead Radar: `searches.search_id` = launch request ID). The node never reads the app's rows.
- Invariants and lifecycle: a binding exists from `startAgent`/`startAgentTeam` until deleted; delete is allowed in every status (an open one is ended first). After a resolved delete: no binding, member, journal or lookup row of it; no history row, run folder, memory-search entry or ad-hoc Task of its runs; no live run of it in the scope. Deletion order (each step idempotent): end the binding if open → remove its runs → delete lookup rows → delete binding, member and journal rows in one per-app transaction. A crash between steps leaves the binding findable, so a repeated delete finishes. Deleting is per app: another app's binding ID is unknown in the caller's database (REQ-002); a user run has no binding (cannot be named).
- Examples:
  - Lead Radar, finished search: `await context.agentExecution.delete("73f8ba35-…")` → resolves; rows gone (SD-02 shape: binding 1 row, members 0, journal 2, lookup 1).
  - Running search: same call; the node ends the binding (run stopped, `RUN_TERMINATED` appended), then removes; resolves.
  - Repeat / unknown: `delete("73f8ba35-…")` again → resolves, nothing changes.
  - Refusal: the run delegated to a run that still works → rejects `"This run can't be deleted while a run it delegated to is working (…)…"`; binding and run stay.
  - Feed: `{ applicationId: "lead-radar", state: "RUNNING", workingAgentCount: 0, agentActivityRevision: 3 }`.

### Data Contract Validation

| Use Case / Scenario ID | Flow Step (Refusals Included) | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| SCN-001 (ended search) | Lead Radar finds the binding by search ID, calls `delete` | binding by `launch_request_id` | — | Yes |
| SCN-001 | Host removes the agent run | history row, folder | row, folder, Tasks, memory-search entry removed | Yes (SD-02) |
| SCN-001 | Host deletes lookup, binding, members, journal | — | rows deleted | Yes (SD-02) |
| SCN-001 | Lead Radar deletes its rows in one transaction, notifies | — | app rows | Yes (SD-02 by SQL) |
| SCN-002 (running) | Host ends the binding first (existing `endBinding`), confirms nothing of it is live in the scope | scope live runs | binding TERMINATED, journal event | Yes |
| SCN-002 | A late `RUN_TERMINATED` delivery or stream signal reaches Lead Radar after its rows are gone | — | conditional UPDATE changes nothing (A-18) | Yes |
| SCN-001 (no run) | Search whose launch failed: no binding | `findByLaunchRequestId` → null | app rows only | Yes |
| SCN-003 retry | Second `delete` of the same ID | binding absent | nothing | Yes (SD-02: removal of an absent agent run answers success) |
| SCN-003 team | Team binding: remove team run (members inside its folder); absent team counts as deleted | team row | team removed | Yes (rule in DS-004) |
| SCN-003 refusal | Removal refused (work guard, storage error) | — | nothing more; binding kept | Yes |
| REQ-002 | App B passes app A's binding ID | B's database: none | nothing | Yes |
| BEH-007 | Agent activity loses the row | feed revision | revision +1 | Yes |

- Checks run against real dependencies: SD-02 on a built node (see investigation notes); read-only otherwise.
- Contract changes the validation caused: the result became `void` (nothing read a returned binding); the Agent activity reload signal was added after A-14 showed the panel would keep a deleted row.

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- Stored subject: binding, member, journal and lookup rows; run history rows and folders; Lead Radar rows. Only deleted, on request; no shape changes.
- Relevant code-model, serialization, semantic, or physical-store change: none (no column, file or field added to stored data; the feed field is not stored).
- Decision: `Not Affected`.
- Rationale: deletion removes whole records through their owners; existing data is read as before. Rule 7 (contain bad data): a binding whose run folder is already missing deletes cleanly (absent run counts as deleted).

## Data-Flow Spine Inventory

| Spine ID | Scope | Behavior IDs | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | BEH-004, BEH-006 (member) | Run view opens `/ws/agent/<runId>` (with or without a Team root) | Live frames and status of the app's run until it ends | `AgentStreamHandler` | The run view's status and live content |
| DS-002 | Primary End-to-End | BEH-005 | Runs list holds a run's status | `RUN_STATUS_*` frames with the real status | `RunStatusService` | Runs list dots |
| DS-003 | Primary End-to-End | BEH-001 | Lead Radar Delete → confirm | Search and run gone, page refreshed | Lead Radar `SearchDeletionService` | The user's request |
| DS-004 | Primary End-to-End | BEH-002, BEH-007 | `context.agentExecution.delete(bindingId)` | Binding and runs gone; Agent activity told | `ApplicationOrchestrationHostService` | The platform capability |
| DS-005 | Primary End-to-End | BEH-006, BEH-005 (team rows) | Team view opens `/ws/agent-team/<teamRunId>`; history lists team rows | Team view live; team row active with member statuses | `TeamViewSession` / `TeamRunHistoryService` | Team-based apps |
| DS-006 | Return-Event | BEH-007 | Host finished a delete | Web Agent activity re-reads | `RunningApplicationsFeed` | No stale Agent activity row |

## Primary Execution Spine(s)

- DS-001: `Run view → AgentStreamHandler.connect → applicationRunOf(runId) (owner?) → NodeLiveRuns.agentRun (status at connect) → AgentStreamSequences.follow(runId) → bind session to the sequence (snapshot + frames) → … → sequence null → unbind, stopped status`
- DS-002: `Runs list → RunStatusService.hold → RunStatusEntry.start → applicationRunOf(runId) → for each own agent: NodeLiveRuns.agentRun (current status) + AgentStreamSequences.follow → AGENT_STATUS frames → entry state → RUN_STATUS_CHANGED`
- DS-003: `Lead Radar page Delete → confirm() → command deleteSearch → SearchDeletionService.delete(searchId) → agentExecution.findByLaunchRequestId → agentExecution.delete(bindingId) [DS-004] → unwatchSearchRun → one transaction deleting the search's rows → search-changed notification → page re-reads`
- DS-004: `App backend → worker context agentExecution.delete → engine protocol (agentExecution/delete) → capability handler → ApplicationOrchestrationHostService.deleteRunBinding → endBinding if open → scope live-run check → ApplicationRunDeletion (history services' application removal) → ApplicationRunLookupStore.deleteBinding → ApplicationRunBindingStore.deleteBinding (binding, members, journal) → RunningApplicationsFeed.agentActivityChanged(appId) → resolve`
- DS-005: `Team view → AgentTeamStreamHandler.connect → TeamViewSession(activeTeamRun = NodeLiveRuns.teamRun) → root's events (live mode) on registration changes`; `history list → TeamRunHistoryService → TeamRunLiveProjectionService(NodeLiveRuns.teamRun) → isActive + member statuses`

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-001 | A session of a run an application owns is an observer: it binds to the run's own stream sequence whenever one exists (now or after a restore), gets the snapshot and frames as any session does but with no input state (as a peer's view), and unbinds with the stopped status when the sequence ends. Its status at connect comes from the app's live run. It takes no commands. General runs keep their current path unchanged. | session, run's sequence, app's live run | `AgentStreamHandler` | `followApplicationRun` (sequence follow), refusal of commands |
| DS-002 | A held app run's status entry lists the run's own agents from its file, reads each live agent's status, then follows each agent's sequence for `AGENT_STATUS` frames; a sequence end reads offline. The team status folds as today. | status entry, own agents | `RunStatusEntry` | sequences, `NodeLiveRuns` |
| DS-003 | Lead Radar deletes the platform's run first, then its own rows in one transaction, so a failure never shows a search without its run; a retry completes. | search, binding | `SearchDeletionService` | confirm text, notification |
| DS-004 | The host owns the whole deletion sequence and calls each step: end an open binding (existing), make sure nothing of it is still live in the scope, remove its runs through the run-history removal, delete lookup rows, delete the binding's rows, tell the feed. Each step is idempotent, so a repeated delete completes a partial one. | binding, runs | `ApplicationOrchestrationHostService` | history removal, stores, feed |
| DS-005 | The team view and the team history rows find a live team root through `NodeLiveRuns`, so an app's team (which already registers its root globally) is live in the view; commands on an app team's session are refused. | team root | `TeamViewSession`, `TeamRunHistoryService` | `NodeLiveRuns` |
| DS-006 | After a delete the feed increments the app's `agentActivityRevision` and publishes; the web's revision changes and Agent activity re-reads. | feed entry | `RunningApplicationsFeed` | — |

## Spine Actors / Main-Line Nodes

`AgentStreamHandler`, `AgentStreamSequences`, `RunStatusService`/`RunStatusEntry`, `TeamViewSession`, `TeamRunHistoryService`, `AgentRunStatusProjectionService`, `NodeLiveRuns`, `ApplicationOrchestrationHostService`, `AgentRunHistoryService`/`TeamRunHistoryService` (removal), `ApplicationRunBindingStore`, `ApplicationRunLookupStore`, `RunningApplicationsFeed`, Lead Radar `SearchDeletionService`.

## Ownership Map

- `NodeLiveRuns` (new, `runtime-management/domain/node-live-runs.ts`): owns the answer "which live run has this ID on this node" for observation, combining the General managers and the application scope's live runs. No state; no commands.
- `ApplicationExecutionScope.liveRuns` (new facet): the scope's live agent run (`agentRunManager.getActiveRun`) and live team root (`teamRunService.getActiveTeamRun`), read-only.
- `LateApplicationHost`: gains `liveRuns` (bound with the platform; none before).
- `AgentStreamHandler`: owns the session's mode: a General run (unchanged) or an application's run (observer: sequence-bound, no commands).
- `RunStatusEntry`: owns a held run's statuses; gains the application-run source.
- `AgentRunStatusProjectionService`, `TeamRunLiveProjectionService`: own the list/status projections; their live source becomes `NodeLiveRuns`.
- `ApplicationOrchestrationHostService`: owns the deletion sequence and the ownership check (the binding must be in the caller's database).
- `AgentRunHistoryService` / `TeamRunHistoryService`: own a stored run's removal; two entries (user, application) share one removal.
- `ApplicationRunBindingStore`, `ApplicationRunLookupStore`: own their rows' deletion.
- `RunningApplicationsFeed`: owns the Agent activity revision.
- Lead Radar `SearchDeletionService` (new): owns a search's deletion; `SearchRepository` (existing) gains the SQL.

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade / Entry Wrapper | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| Worker context `agentExecution.delete` | Orchestration host | SDK surface in the worker | Any rule |
| Capability handler `case "delete"` | Orchestration host | Engine protocol dispatch | Any rule |
| Lead Radar `deleteSearch` command entry in `index.ts` | `SearchDeletionService` | Backend exposure | Any rule |

## Removal / Decommission Plan (Mandatory)

| Item To Remove / Decommission | Why It Becomes Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `AgentRunStatusProjectionService` dep `agentRunManager` and its `AgentRunManager.getInstance()` fallback | Live source is `NodeLiveRuns` | `deps.liveRuns` (required) | Production sites receive the supervisor's instance; `getAgentRunStatusProjectionService()` is removed if no production caller remains (the coordinator, resume config and stream handler receive the composed instance); tests change accordingly (DESIGN.md rule 11) |
| `TeamRunLiveProjectionService`'s manager dependency | Same | `NodeLiveRuns.teamRun` | — |
| `agent-run-follower.ts` doc sentence "A run without a standalone root (an application's run) is never told" | App runs now follow their sequence | `followApplicationRun` | — |
| Per-call `requireDeletable` inside the shared removal | The removal is shared by two entries | `deleteStoredRun` keeps it; `deleteApplicationRun` does not | — |

## Return Or Event Spine(s) (If Applicable)

DS-006 above. DS-001's end: `sequence → null → AgentStreamHandler.unbindStoppedRun → AGENT_STATUS (stopped status from the projection)`.

## Bounded Local / Internal Spines (If Applicable)

- `followApplicationRun` (parent: `AgentStreamHandler`): `sequences.follow(runId) → sequence S (≠ bound) → bind session to S (snapshot connection) → … → null → unbind after the current sequence ends (as unbindStoppedRun)`. Matters because a restore (an app's input to a stopped run of an ATTACHED binding after a node restart) gives a new sequence while the view is open.
- App status source (parent: `RunStatusEntry`): per own agent `follow → S: set(status from NodeLiveRuns.agentRun ?? keep) then frames → AGENT_STATUS → set; null → OFFLINE`.

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Spine | Serves | Responsibility | Why | Risk If On Main Line |
| --- | --- | --- | --- | --- | --- |
| `applicationRunOf` (existing) | DS-001, 002, 005 | stream handler, status entry, team handler | Which app owns a run | Explicit branch choice | A lookup-absence branch |
| Command refusal for app sessions | DS-001, DS-005 | handlers | `RUN_OWNED_BY_APPLICATION` error frame | A General command would restore an app's run in the General scope (integrity) | — |
| Run-history removal | DS-004 | host | Remove stored runs | Same removal as the user's | Copied removal steps |
| Feed revision | DS-006 | host | Tell Agent activity | Stale row | — |

## Ownership Boundaries

- The studio reads the application scope's runs only through `LateApplicationHost.liveRuns` → `NodeLiveRuns`. It never commands them; Stop keeps its existing route through the host (`applicationRunOf`, SR-007 of autobyteus-732).
- The application platform deletes stored runs only through the run-history services' application entry; it never touches catalog files or folders itself.
- The orchestration host is the only caller of the history services' application entry.
- Lead Radar reaches the node only through the SDK.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) | Upstream Callers | Forbidden Bypass Shape | If Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| `NodeLiveRuns` | General `AgentRunManager`/`TeamRunService`, scope live runs | projection, team projection, team view, stream handler, status entry | A consumer asking `AgentRunManager.getInstance()` or the scope directly | Add a read to `NodeLiveRuns` |
| `ApplicationOrchestrationHostService.deleteRunBinding` | stores, history removal, scope | capability handler | Capability handler calling stores or history services | Extend the host |
| `AgentRunHistoryService.deleteApplicationRun` / `TeamRunHistoryService.deleteApplicationTeamRun` | catalog, work guard, memory-search catalog, Task service | orchestration host | Host calling catalog services | — |

## Dependency Rules

- `application-orchestration` → run-history services' application entries (narrowed `Pick`), passed into `createStudioApplicationServices` from the composition root (they exist before the platform: `collaboration-composition.ts:357`, supervisor 394).
- Studio views → `NodeLiveRuns` (constructor/argument). `NodeLiveRuns` → General managers (constructor) and `LateApplicationHost.liveRuns`.
- Forbidden: studio code importing the application scope or its managers; the application platform importing catalog services; any command path using `NodeLiveRuns`.
- Process-wide lookups and late connections used: (1) `LateApplicationHost.liveRuns` is connected after construction (existing seam, A-10): nothing can use it before an application's run exists, because app runs exist only after the platform is composed and bound (`build-studio-server.ts:387`); before bind it answers "no run", which is true; it hides no cycle (the platform does not call the studio's views). (2) `getAgentStreamSequences()` (existing process registry) is already the stream handler's default; the composition passes it explicitly where touched.
- `NodeLiveRuns` is created once in the General process run supervisor (which owns the General managers and receives `applicationHost`) and exposed as `generalProcessRunSupervisor.liveRuns`; the composition passes it to the stream handler, the team stream handler (websocket dependencies), the run status service and the history services.

## Interface Boundary Mapping

| Interface / Method | Subject Owned | Responsibility | Identity Shape | Notes |
| --- | --- | --- | --- | --- |
| `NodeLiveRuns.agentRun(agentRunId): AgentRun \| null` | live agent run | observation | agent run ID | Combines two scopes (not empty: Principle 13, owners it combines) |
| `NodeLiveRuns.teamRun(teamRunId): RootTeamRun \| null` | live team root | observation | team run ID | — |
| `ApplicationLiveRuns` (`agentRun`, `teamRun`) on hostManagement / `LateApplicationHost.liveRuns` | app scope's live runs | observation | as above | Real boundary: the late-bound platform |
| `ApplicationAgentExecution.delete(bindingId)` | app's binding | delete binding and runs | binding ID | Public SDK |
| `ApplicationOrchestrationHostService.deleteRunBinding(applicationId, bindingId): Promise<void>` | binding | sequence | app ID + binding ID | — |
| `AgentRunHistoryService.deleteApplicationRun(runId)` | stored agent run | removal without owner refusal; absent = deleted | run ID | Caller: host only |
| `TeamRunHistoryService.deleteApplicationTeamRun(teamRunId)` | stored team run | same | team run ID | Absent row = deleted |
| `ApplicationRunBindingStore.deleteBinding(applicationId, bindingId)` | binding rows | delete binding, members, journal rows (by its `launch_request_id`) in one transaction | app + binding | No-op when absent |
| `ApplicationRunLookupStore.deleteBindingLookups(applicationId, bindingId)` | lookup rows | delete | app + binding | Same SQL as `replaceBindingLookups`' delete |
| `RunningApplicationsFeed.agentActivityChanged(applicationId)` | revision | bump and publish | app ID | — |
| Lead Radar `deleteSearch({ searchId })` | search | delete | search ID | — |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `NodeLiveRuns` | Yes | Yes (split agent/team) | Low | — |
| `delete(bindingId)` | Yes | Yes | Low | — |
| history application entries | Yes | Yes (split agent/team) | Low | — |

## Main Domain Subject Naming Check

| Node / Subject | Name | Natural? | Same Meaning Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| SDK method | `delete` (beside `terminate`, `get`) | Yes | Yes | Low | — |
| Host method | `deleteRunBinding` (beside `terminateRunBinding`) | Yes | Yes | Low | — |
| History entries | `deleteApplicationRun`, `deleteApplicationTeamRun` (beside `deleteStoredRun`, `deleteStoredTeamRun`) | Yes | Yes | Low | — |
| Live lookup | `NodeLiveRuns`, `ApplicationLiveRuns` | Yes | Yes ("live run" as in `getActiveRun`) | Low | — |
| Feed field | `agentActivityRevision` | Yes | Yes (Agent activity, the glossary word) | Low | — |
| Lead Radar | `deleteSearch`, `SearchDeletionService` | Yes | Yes | Low | — |

## Existing Capability / Subsystem Reuse Check

| Need | Existing Area | Decision | Why |
| --- | --- | --- | --- |
| Follow an app run's frames | `AgentStreamSequences.follow` | Reuse | Already holds app runs (A-03); peer precedent |
| Remove a stored run | run-history services | Extend | One removal (A-11, SD-02) |
| End an open binding | host `endBinding` | Reuse | Existing stop semantics |
| Tell Agent activity | running feed | Extend | The web already reloads on its revision |
| Late platform access | `LateApplicationHost` | Extend | Existing seam |
| Capability transport | engine protocol / handler | Extend | Same as `terminate` |

## Subsystem / Capability-Area Allocation

| Subsystem | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `services/agent-streaming` | app-run sessions, team view live root | DS-001, DS-005 | Extend |
| `agent-collaboration/execution` (run status) | app-run status source | DS-002 | Extend |
| `agent-execution/services`, `run-history/services` | projections, application removal | DS-002, DS-004, DS-005 | Extend |
| `runtime-management/domain` | `NodeLiveRuns`, `ApplicationLiveRuns` types | all | Extend |
| `application-platform`, `application-orchestration`, `application-engine` | live-runs facet, deletion, protocol | DS-004, DS-006 | Extend |
| SDK contracts | `delete` type | DS-004 | Extend |
| web `stores` | revision | DS-006 | Extend |
| Lead Radar backend/frontend | deletion | DS-003 | Extend / one new service |

## Draft File Responsibility Mapping

See Final mapping (no shared structure extraction was needed beyond `NodeLiveRuns`).

## Reusable Owned Structures Check

| Repeated Structure / Logic | Candidate Shared File | Owning Subsystem | Why Shared | Redundant Removed? | Overlap Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| "General or the app's live run" lookup | `runtime-management/domain/node-live-runs.ts` | runtime-management | Used by 5 consumers | Yes | Yes | A command path or a run registry |
| User/app removal steps | private removal in each history service | run-history | Two entries | Yes | Yes | A second removal copy |

## Shared Structure Tightness Check

| Shared Structure | One Meaning Per Field? | Redundant Removed? | Overlap Risk | Action |
| --- | --- | --- | --- | --- |
| `NodeLiveRuns` (2 reads) | Yes | Yes | Low | — |
| `ApplicationLiveRuns` (2 reads) | Yes | Yes | Low | Same shape; `NodeLiveRuns` composes it with the General owners |

## Final File Responsibility Mapping

Server (`autobyteus-server-ts/src`):

| File | Owner / Boundary | Concrete Concern |
| --- | --- | --- |
| `runtime-management/domain/node-live-runs.ts` (new) | `NodeLiveRuns` | Type `ApplicationLiveRuns`, type `NodeLiveRuns`, `createNodeLiveRuns({ agentRuns, teamRuns, applicationRuns })` |
| `application-platform/execution/application-execution-scope.ts`, `-contracts.ts`, `-kernel-builder.ts` | scope | `liveRuns` facet (kernel exposes the team service's `getActiveTeamRun` already; agent: `activeAgentRuns.getActiveRun`) |
| `application-platform/runtime/build-application-platform-runtime.ts`, `application-platform-runtime-contracts.ts` | hostManagement | `liveRuns` |
| `compositions/late-application-host.ts` | late host | `liveRuns` (none before bind) |
| `agent-execution/runtime/general-process-run-supervisor.ts` | composition (supervisor) | creates `NodeLiveRuns`, one status projection; passes them to resume config, coordinator, team history |
| `compositions/build-studio-server.ts`, `compositions/collaboration-composition.ts`, `api/websocket/index.ts` | composition root | pass `liveRuns`, projection, `applicationRunOf`, sequences to handlers, status service, history service; pass history application entries and the feed into the platform |
| `agent-execution/services/agent-run-status-projection-service.ts` | projection | live source `NodeLiveRuns.agentRun` |
| `run-history/services/team-run-live-projection-service.ts`, `team-run-history-service.ts` | team projection / history | `NodeLiveRuns.teamRun`; `deleteApplicationTeamRun` |
| `run-history/services/agent-run-history-service.ts` | history | `deleteApplicationRun`; shared private removal |
| `run-history/services/application-run-visibility.ts` | visibility | refusal message (BEH-003 note) |
| `services/agent-streaming/agent-stream-handler.ts` | stream handler | app-run session mode: owner check at connect, status at connect, sequence-bound binding, command refusal |
| `services/agent-streaming/agent-run-follower.ts` | follower | `followApplicationRun(sequences, runId, { ready(sequence), ended })` |
| `services/agent-streaming/agent-team-stream-handler.ts` | team handler | `activeTeamRun` from `NodeLiveRuns`; refuse commands on an app team session |
| `agent-collaboration/execution/run-status-service.ts` | status entry | application-run source (sources gain `applicationRunOf`, `liveRuns`, `sequences`) |
| `application-orchestration/services/application-orchestration-host-service.ts` | host | `deleteRunBinding` sequence |
| `application-orchestration/stores/application-run-binding-store.ts`, `application-run-lookup-store.ts` | stores | delete methods (journal rows deleted inside the binding store's transaction: the journal table is in the same per-app DB; if the journal store owns its SQL, the binding store calls the journal store's `deleteBindingEvents(db, launchRequestId)` inside its transaction) |
| `application-orchestration/services/running-applications-feed.ts` | feed | `agentActivityRevision`, `agentActivityChanged` |
| `application-platform/runtime/create-application-orchestration-services.ts` | platform composition | wires host with removal entries and feed |
| `application-engine/runtime/protocol.ts`, `services/application-engine-context-capability-handler.ts`, `worker/application-handler-context-factory.ts` | protocol | `delete` operation |

SDK, web, docs:

| File | Concern |
| --- | --- |
| `autobyteus-application-sdk-contracts/src/index.ts` | `delete: (bindingId: string) => Promise<void>` with a doc comment |
| `autobyteus-web/stores/runningApplicationsStore.ts` (+ its message type) | `revisionOf` = `state:workingAgentCount:agentActivityRevision` |
| `docs/custom-application-development.md` | New section "Delete the runs your application started" (what goes, what stays, order for an app, idempotence, events after delete, older AutoByteus: the call fails with "not a function"/unknown operation — name your minimum); runs bullet in "When the user leaves…" updated; versions row added at SDK release time by RELEASE.md's step |
| `autobyteus-server-ts/docs/modules/applications.md`, `application_orchestration.md` | Deletion semantics; app runs observed live in the studio |
| `GLOSSARY.md` | Entries per Terminology |

Lead Radar (`autobyteus-lead-radar-80`):

| File | Concern |
| --- | --- |
| `src/backend/services/search-deletion-service.ts` (new) | `delete(searchId)`: binding → `agentExecution.delete` → `unwatchSearchRun` → repository delete in one write transaction → notify |
| `src/backend/repositories/search-repository.ts` | `deleteSearch(searchId)`: drafts (via leads), leads, companies, tavily_results, tavily_queries, searches |
| `src/backend/index.ts` | `deleteSearch` command entry |
| `src/frontend/app.ts`, `lead-radar-renderer.ts` | Delete button in the search detail (every status), `confirm()` with REQ text, clear selection and re-read on success, error via the existing `guarded` message |
| `package.json` (+ lock) | SDK packages `^0.1.3`; version 1.1.0 (a new capability for users) |
| `DESIGN.md`, `README.md` | Flow "Delete"; minimum AutoByteus |
| tests | unit (service with a failing context), e2e (real node: done/failed/stopped/running/no-run search) |

## Applied Patterns (If Any)

Observer (sequence follow) inside `AgentStreamHandler` and `RunStatusEntry`; no new pattern.

## Target Subsystem / Folder / File Mapping

As in Final File Responsibility Mapping; one new server file (`runtime-management/domain/node-live-runs.ts`, beside `application-owned-run.ts`, the studio's other platform-facing types) and one new Lead Radar file. No folder changes.

## Folder Boundary Check

| Path | Depth | Clear? | Risk | Justification |
| --- | --- | --- | --- | --- |
| `runtime-management/domain/node-live-runs.ts` | Off-Spine Concern (shared read) | Yes | Low | Beside `application-owned-run.ts` |
| Lead Radar `services/search-deletion-service.ts` | Main-Line Domain-Control | Yes | Low | One rule owner per service (its DESIGN.md) |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good Example | Bad / Avoided Shape | Why |
| --- | --- | --- | --- |
| Branch choice | `const owned = await applicationRunOf(id); if (owned) observeApplicationRun(...) else existingPath(...)` | `const run = agentRunService.getAgentRun(id) ?? app.agentRun(id)` in the stream handler, then commands on it | Commands must never reach an app's run through General owners |
| Live lookup | `createNodeLiveRuns({ agentRuns: manager, teamRuns: teamRunService, applicationRuns: host.liveRuns })` passed to consumers | Each consumer writing its own `General ?? app` | One owner (Principle 13) |
| Session binding | app session: `connectToActiveRun({ sequence, readInputState: null, ... })` on each new sequence | waiting for `getActiveRun` after the sequence notice (A-04: not yet published) | Restore while open |
| Deletion order | end → live check → remove runs → lookup rows → binding rows → feed | binding rows first | A crash would leave a lookup row no retry can find |
| Lead Radar | `await agentExecution.delete(id)` then the rows in one `BEGIN IMMEDIATE` transaction | rows first | A search whose run still exists would be invisible to the user |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Clean-Cut Replacement |
| --- | --- | --- | --- |
| Backend definition contract 7 → 8 | A new capability | Rejected (DEC-003) | Additive SDK method; documented minimum AutoByteus |
| Feature detection in Lead Radar (`typeof agentExecution.delete`) | Older AutoByteus | Rejected | Lead Radar names its minimum (README); an older node's call fails with a message the page shows |
| Keeping `getAgentRunStatusProjectionService()` for tests only | Tests | Rejected (rule 11) | Tests build the service with fakes |

## Derived Layering (If Useful)

N/A.

## Change / Refactor Sequence

1. `NodeLiveRuns` + scope facet + host/late host `liveRuns`; projection and team projection switch to it (tests).
2. Stream handler app-run mode + `followApplicationRun` + command refusal; turn SD-01 into a server test (fails before, passes after).
3. Team stream handler live root + refusal; run status service application source.
4. History services: split removal; `deleteApplicationRun` / `deleteApplicationTeamRun` (absent = deleted); refusal message.
5. Stores' delete methods; host `deleteRunBinding`; feed revision; protocol, handler, worker; SDK type.
6. Web revision; docs; glossary.
7. Lead Radar against the local SDK build (`file:` or packed tarballs of this branch) for its tests; its `package.json` moves to `^0.1.3` only once 0.1.3 is on npm (DEC-004).

## Key Tradeoffs

- App-run sessions bind to the sequence with no input state: the read-only view never shows queued input of the app's run. Accepted: the view has no composer (REQ-007), and the peer view already does this.
- `endBinding` on delete still appends `RUN_TERMINATED` before the rows go: an in-flight delivery can reach the app after its rows are gone. Accepted and documented for app developers (handlers ignore unknown bindings; Lead Radar already does, A-18) rather than adding a second stop path.
- Agent activity reload by a revision number rather than a computed fact: the binding count would need an async read on every publish; the number is honest about its purpose.

## Risks

- Team-run removal path not prototyped (only agent): covered by server tests and Brief Studio validation (AC-008 setup can delete a team binding through a test app or a test-only call into the host).
- A delete racing the app's own new `startAgent` with the same launch request ID: not a supported scenario (apps do not reuse a deleted ID).
- Two databases: covered by ordering and idempotence.

## Guidance For Implementation

- Reproduction to start from: `probes/sd01-application-run-status.e2e.test.ts` (run command in its header; also in investigation notes). The fix must turn its stream status to the run's real status and show frames after release. Turn it into a server-side test (Lead Radar's harness stays the real-node check).
- Prototype for deletion: `probes/sd02-application-run-deletion.e2e.test.ts` shows the real-node walk; the final Lead Radar e2e replaces its SQL steps with the `deleteSearch` command.
- The app-run session must not call any General command path; a command frame gets an error frame `RUN_OWNED_BY_APPLICATION` with "This run belongs to {app}; it is read-only here." and nothing else happens.
- Keep `StudioRunModelConfigService` as is.
