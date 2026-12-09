# Investigation Notes

## Investigation Meta

- Package identifier: `application-runs-delete-and-status-80`
- Request / ticket: Project Task `autobyteus-80` (Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`): "Applications' runs: the user can't delete an application's searches or its runs, and a running application agent shows "Offline" in the run view"
- Workspace root: `/home/autobyteus/workspace/autobyteus-80`
- Repository mode: `Git` (two repositories)
- Task worktree / branch:
  - Platform: `/home/autobyteus/workspace/autobyteus-80`, branch `autobyteus-80-application-run-lifecycle` (push guarded: `pushRemote no_push`)
  - Lead Radar: `/home/autobyteus/workspace/autobyteus-lead-radar-80`, branch `autobyteus-80-delete-searches` (push guarded). Its `node_modules` is a symlink to the main Lead Radar checkout's, made for the probe; untracked, not to be committed.
- Resolved base remote / branch / revision:
  - Platform: `origin/personal` at `dc9113da0e` (fetched 2026-12-09 06:2x CET)
  - Lead Radar: `origin/main` at `246f0ca` (fetched the same morning)
- Finalization target remote / branch: platform `origin/personal`; Lead Radar `origin/main` (AutoByteus/autobyteus-lead-radar)
- Bootstrap result: both worktrees created; platform dependencies installed offline (`pnpm install --frozen-lockfile --offline`) and `autobyteus-server-ts` built (`pnpm -C autobyteus-server-ts build`, exit 0)
- Bootstrap blocker: None
- Current solution revision ID: `SR-001`
- Authorities read (requirements reading gate; 2026-12-09): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md`; repository `AGENTS.md`, `DESIGN.md` (rule 9 and its exceptions), `TESTING.md` (fresh-start build, test vault, SDK layer), `RELEASE.md` (Application SDK packages), `docs/custom-application-development.md`; Lead Radar `DESIGN.md`
- Investigation status: requirements investigation complete; cause of problem 2 reproduced

## Initial Request And Clarifications

- Original request: the Task text (Ryan, 2026-12-09, relayed by the Project Task Manager). Two problems in one ticket: (1) nothing can be deleted: Lead Radar's searches (failed ones included) and the agent run each search leaves in the Runs list; (2) a working application agent run shows "Offline" in the run view.
- The user's words: "We should be able to delete … maybe the platform should expose some kind of more capabilities … currently the agent we are able to run, but we're not able to delete … the boundary between how we communicate with the platform." And: "I think it's just normal agent or agent team run … It was really strange that it shows as offline."
- Constraints: no change of the published SDK contract versions without recording why (a contract change is a breaking SDK version); releasing Lead Radar or an AutoByteus beta needs the user's yes; reproduce on our own node, never the user's.
- Initial ambiguity: which side owns which part of a deletion; whether the Runs list itself should delete app runs; how the change reaches Lead Radar (SDK release order).

## Product And Domain Understanding

- Product area: AutoByteus applications (installed apps with a backend worker, a sandboxed page, and agent/team runs they start through `context.agentExecution`); the run view and Runs list of the AutoByteus web/desktop app; Lead Radar (separate repository).
- Actors: the user (Ryan); an installed application (Lead Radar today; Proofline, Brief Studio, Socratic Math Teacher and future team-based apps); the node.
- Terms: **binding** = the node's record of a run an application started (`bindingId`, `launchRequestId`, status `ATTACHED`/`TERMINATED`/`FAILED`/`ORPHANED`, runtime `AGENT_RUN` or `TEAM_RUN` with member runs). Lead Radar uses the search ID as `launchRequestId`, so each search has at most one binding. **Agent activity** = the list of an app's runs under the app (autobyteus-732). **Show application runs** = Settings switch that also lists app runs in the Runs list.

## Source Log

| Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-09 | User | Task screenshots `ctx_f4b1f09f41fe__10.png`, `ctx_2b4be892733d__11.png` | Problem evidence | Searches list with Done and two `Failed · 0 leads`; run view header "Offline" while `read_web_page` and `search_tavily` are RUNNING; the Runs list's Lead Radar rows have grey dots while the Project Task Manager row is green | Reproduce |
| 2026-12-09 | Code | Lead Radar `src/backend/index.ts`, `services/search-launch-service.ts`, `services/search-lifecycle-service.ts`, `services/search-run-monitor.ts`, `migrations/001_create_lead_radar_tables.sql`, `src/frontend/app.ts` (at `246f0ca`) | What a search stores and how it owns its run | Commands: `startSearch`, `stopSearch`, `saveDraftEdit`, `setDraftDecision`; no delete. Tables: `searches`, `leads`, `drafts` (FK lead), `companies`, `tavily_queries`, `tavily_results` (all keyed by `search_id`). The run is started with `launchRequestId = searchId`; a launch failure can leave a search with no binding | — |
| 2026-12-09 | Contract | `autobyteus-application-sdk-contracts/src/index.ts:226-240` (`ApplicationAgentExecution`) | What an app can ask of its runs | `startAgent`, `startAgentTeam`, `sendInput`, `subscribeEventStream`, `terminate`, `get`, `list`, `findByLaunchRequestId`. No delete | Confirms the user's view |
| 2026-12-09 | Code | `autobyteus-server-ts/src/application-engine/worker/application-handler-context-factory.ts:90-100`, `application-engine/runtime/protocol.ts:100-120`, `application-engine/services/application-engine-context-capability-handler.ts` | Where the app's context methods are implemented | The context is built by the node's own worker code, not by the SDK the app bundles; each method is one `invokeContextCapability` operation handled by `ApplicationOrchestrationHostService` | A new capability is node code + SDK types |
| 2026-12-09 | Code | `run-history/services/application-run-visibility.ts:49-55`, `agent-run-history-service.ts:270-275`, `team-run-history-service.ts:140-150` | The user's delete of an app run | `requireDeletable` refuses: "This run belongs to {app}. Remove the application to delete its runs." Agent delete = `catalogService.deleteRun` (row + run folder + ad-hoc Tasks) then `episodicCatalog.runDeleted`; team delete = `catalog.deleteTeamRun` + episodic + ad-hoc Tasks | Reuse for app deletion |
| 2026-12-09 | Doc | `tickets/done/application-full-mode-exit-732/requirements-doc.md` REQ-011, DEC-013, DEC-016, line 146 | Earlier decisions on app runs | App runs: Agent activity, read-only run view, hidden from Runs list unless "Show application runs"; "While the app is installed, its runs cannot be deleted (Archive is allowed)" (DEC-016, Solution Designer); the approved UI reference itself showed "Offline" in the run view, recorded only as a "reference-only limit" | This ticket changes DEC-016's "no delete" for app-initiated deletion only |
| 2026-12-09 | Code | `application-platform/runtime/build-application-platform-runtime.ts:135-160`, `application-platform/execution/application-execution-scope-kernel-builder.ts:157-215` | Where app runs live | All installed apps share one **application execution scope** (`application:studio`) with its **own** `AgentRunManager` and `AgentTeamRunManager`, separate from the node's process managers; the memory folder and run-history index are the node's (`appConfig.getMemoryDir()`; catalog state is shared per folder, `agent-run-history-catalog-state.ts`) | Cause of problem 2 |
| 2026-12-09 | Code | `services/agent-streaming/agent-stream-handler.ts:104-170, 494-496`, `services/agent-streaming/agent-run-follower.ts:28-60` | How the run view's stream finds the run | `connect` looks the run up in the node's `AgentRunService.getAgentRun` (process manager only). For an app run: no active run → first `AGENT_STATUS` is the metadata fallback `offline`, then the stored snapshot; the follower binds only through a standalone root or a team root, and "A run without a standalone root (an application's run) is never told" | Frozen, offline view |
| 2026-12-09 | Code | `agent-execution/services/agent-run-status-projection-service.ts`, `run-history/services/agent-run-history-service.ts:205-225` | Runs list row status | `getCatalogListStatusProjection` asks `AgentRunManager.getInstance()` (process manager) → an app run is always `offline` in the Runs list | Same cause |
| 2026-12-09 | Code | `run-history/services/studio-run-model-config-service.ts:43-66` | Why the resume read says active | For an app-owned run the resume config is forced to `isActive: true` with active editability (to lock model settings), whatever the run's state | The page's `isActive` for app runs is not a liveness signal |
| 2026-12-09 | Code | `autobyteus-web/services/runOpen/agentRunOpenCoordinator.ts:60-100`, `components/workspace/agent/AgentWorkspaceSurface.vue:15` | How the header status is set | Header = `context.state.currentStatus`: Initializing/Runs-row status at open, then the stream's `AGENT_STATUS` frames | Fix at the stream/status source, not the header |
| 2026-12-09 | Code | `application-orchestration/services/application-orchestration-host-service.ts:323-380` (`terminateRunBinding`, `endRunBinding`) | How an app/user stops an app run | Stop goes through the binding: observer detached, run terminated in the scope, terminal transition recorded | Delete will build on the same owner |
| 2026-12-09 | Code | `agent-execution/services/agent-run-service.ts:150-170` (`applicationRunOf`) | Node routes for app runs | The node already routes a Stop of an app run from the run view to the app's host (autobyteus-732 SR-007) — the only node path that knows app runs | Precedent for routing the stream/status the same way |
| 2026-12-09 | Doc | `docs/custom-application-development.md` "Versions and compatibility", "Links to outside sites" | SDK versioning precedent | SDK 0.1.2 added `openExternalLink` with contract versions unchanged (5/6/7/1) and a raised minimum AutoByteus (1.5.15-beta.14); the doc tells authors what happens on an older AutoByteus | Additive capability precedent |
| 2026-12-09 | Doc | `RELEASE.md:600-624` | SDK release order | "The minimum must be an existing `v*` release, so SDK changes ship after an AutoByteus release that carries them (the next beta suffices)." | Lead Radar's merge needs a beta and an SDK publish |
| 2026-12-09 | Code | `application-engine/worker/application-backend-definition-loader.ts:127`, `application-bundles/utils/application-backend-manifest.ts:189` | What a contract version bump would do | The node accepts exactly one backend definition contract version; a bump makes every installed app built on "7" refuse to load until rebuilt | Argues against a bump |
| 2026-12-09 | Doc | `autobyteus-server-ts/docs/modules/application_listing.md:38-53` | Can the listing gate a capability? | `requires` holds only the three contract versions; an unknown key shows "Needs a newer AutoByteus" | An additive capability is not gated by the listing (FU-001) |
| 2026-12-09 | Code | `applications/brief-studio/application.json:30`, `applications/socratic-math-teacher/application.json:19` | Team-based apps for verification | Both in-repo apps use `AGENT_TEAM` slots | Team status/delete can be verified with Brief Studio |
| 2026-12-09 | Command | `TZ=Europe/Berlin date` | Timestamps | 2026-12-09 06:59 CET at notes writing | — |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Supported Trigger Or Governing Contract | Current Supported Product Behavior Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence / Unknown |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | Lead Radar page, Searches list | The user starts searches; each is listed (Done / Failed / running) with its leads, drafts, companies; Stop and Run again exist | No way to delete a search; failed searches stay forever | `src/frontend/app.ts`, `lead-radar-renderer.ts`, `index.ts` commands; screenshot 10 | High (Read) |
| BEH-002 | Contract | `context.agentExecution` (SDK 0.1.2) | An app starts, messages, follows, stops, lists its runs | No delete; the app cannot remove a run or its memory | SDK contracts `index.ts:226` | High (Read) |
| BEH-003 | User | Runs list (with "Show application runs"), run row delete | The user deletes a run from the Runs list | For an installed app's run: refused, "Remove the application to delete its runs." Own runs: deleted with memory | `application-run-visibility.ts:49`; probe SD-01 | High (Reproduced) |
| BEH-004 | User | Opening an app's agent run (Agent activity, Runs list, link) | The normal run view opens read-only | Header "Offline" while the run works; the view shows the stored snapshot at opening and never updates; Stop stays; no composer, no "+", model read-only | Screenshot 11; probe SD-01 | High (Reproduced, native runtime, agent run) |
| BEH-005 | User | Runs list row of an app run (switch on) | Row shows a status dot | Grey (offline) while working | Screenshot 11 (rows "now", grey) vs PTM row green; `getCatalogListStatusProjection` | High (Read + screenshot) |
| BEH-006 | User | Opening an app's **team** run | Team view | Same lookup gap: team stream and team status ask the node's process team manager, not the app scope's | `kernel-builder.ts:189` (scope's own `AgentTeamRunManager`); `agent-run-follower.ts` `nodeAgentRunFollowSources` uses `getAgentTeamRunManager()` | Medium (Read; to reproduce with Brief Studio in design) |
| BEH-007 | User | Agent activity list under the app | Lists the app's runs with Working / Done / Stopped / Failed | Correct today (reads the scope's observer) | `application-agent-activity-service.ts:56-64` | High (Read) |
| BEH-008 | Operational | Removing an application | Its runs become ordinary history (listed, writable, deletable) | Unchanged by this ticket | 732 REQ-011 | High |

## Relevant Codebase And Technical Facts

| Path / Component / Contract | Current Responsibility Or Behavior | Requirement Implication | Architecture Question / Design Implication |
| --- | --- | --- | --- |
| `ApplicationExecutionScope` (one per Studio) | Owns app runs: own `AgentRunManager`/`AgentTeamRunManager`, own catalog service instances over the node's memory folder | Status and live view must come from where the run lives | Route the run view's stream/status lookups to the scope for app-owned runs (the `applicationRunOf` precedent), or make the node's lookups see both managers |
| `AgentStreamHandler.connect` / follower | Binds a session to a run found in the node's process `AgentRunService` | Live updates for app runs | Same |
| `AgentRunStatusProjectionService` | Status for Runs list rows and resume config | Runs list row status | Same |
| `StudioRunModelConfigService` | Forces `isActive: true` for app-owned runs | Must not be read as liveness | Design decides whether the forced value stays (it locks editing) |
| `ApplicationOrchestrationHostService` + engine capability protocol | Implements the app context's run operations per binding | New deletion capability belongs here | New operation `delete` (name in design); idempotent |
| `AgentRunHistoryService.deleteStoredRun` / `TeamRunHistoryService.deleteStoredTeamRun` | The user's delete: row, run folder, episodic catalog, ad-hoc Tasks | Same removal for app runs | Reuse the removal without the app-owner refusal, after the scope ended the run |
| Lead Radar `SearchLifecycleService`, repositories | Search state machine, SQL | Delete rule and SQL | New `deleteSearch` command; rows deleted in one transaction after the platform delete |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- Lead Radar `app.sqlite`: `searches`, `leads`, `drafts`, `companies`, `tavily_queries`, `tavily_results` (FKs to `searches`, `drafts` to `leads`).
- Node: binding rows in the app's `platform.sqlite` (`__autobyteus_run_bindings`), run lookup rows (global platform state), execution-event journal rows; the run's memory folder (`memory/agents/<runId>/…` for an agent run; team run folder for a team), run-history index rows, episodic catalog entries, ad-hoc Tasks delegated from the run.
- Evidence paths: Lead Radar migration 001; `application-run-binding-store.ts`, `application-run-lookup-store.ts`, `application-execution-event-journal-store.ts`; `agent-run-history-catalog-service.ts:270`.

### Structural Surfaces

- SDK contract `ApplicationAgentExecution` (published npm types), engine capability protocol (node-internal), orchestration host service, run-history services, agent stream handler, status projection, web run-open coordinator.
- Existing surfaces that can support the behavior: `endBinding` (stop by binding), history delete services, `applicationRunOf` routing.

### Potential Structural Impacts To Investigate

- API or external-contract change: Yes — a new method on the SDK's `ApplicationAgentExecution` (additive; see DEC-003).
- Persistence schema or invariant change: No new schema expected; deletion of existing records. Lead Radar: no schema change.
- Security or privacy boundary change: an app may delete only runs of its own bindings (ownership check by `applicationId`).
- Concurrency or lifecycle change: delete of a working run must stop it first; late run events after deletion; an open run view of a deleted run.
- Deployment / ownership boundary: application ↔ platform boundary recorded in docs (DEC-001).
- Confirmed: present.

## Runtime, Probe, Or Reproduction Findings

| Method / Command | Scenario | Observation | Established | Requirement Implication | Artifact / Evidence Path |
| --- | --- | --- | --- | --- | --- |
| Probe SD-01 on a built node (Lead Radar's real-node harness: imported Lead Radar package built from `246f0ca`, scripted model on the native runtime, Tavily stand-in, synthetic key). `RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=/home/autobyteus/workspace/autobyteus-80/autobyteus-server-ts SD_WS_MODULE=<ws> LEAD_RADAR_RELEASE_FILE=/nonexistent npx vitest run tests/e2e/sd01-application-run-status.e2e.test.ts --no-watch` (file copied into the Lead Radar worktree, then removed) | A search's run works (model holds its reply after `submit_profile`); the probe opens the run's stream as the run view does, then lets the run finish | Binding `ATTACHED`; `getAgentRunResumeConfig.isActive = true` (forced for app runs); stream: `CONNECTED`, `AGENT_STATUS: offline`, `AGENT_STREAM_SNAPSHOT`, then **no message at all** while the run continued and ended (search `failed`/incomplete, binding `TERMINATED`); the user's `deleteStoredRun` → `success: false`, "This run belongs to Lead Radar. Remove the application to delete its runs." | Reproduced (2 runs, same result) | BEH-003, BEH-004 | `probes/sd01-application-run-status.e2e.test.ts` |

- Temporary diagnostics: None (the probe is a separate test file, not a code change).
- Reproduction for implementation to start from: `probes/sd01-application-run-status.e2e.test.ts` (run as above). After the fix, the first `AGENT_STATUS` is a live status and messages follow while the run works.

## Stakeholder And User Evidence

| Source / Actor | Need, Problem, Or Constraint | Evidence Strength | Requirement Implication | Open Question |
| --- | --- | --- | --- | --- |
| Ryan (Task, 2026-12-09) | Delete searches incl. failed ones; their runs and memory handled consistently; same for other apps | Direct | REQ-001…004 | Release order (DEC-004) |
| Ryan | An app's agent/team run shows its real status like any run | Direct | REQ-005, REQ-006 | — |
| Ryan (memory, autobyteus-77) | Ask him only product questions; technical decisions are ours | Direct (earlier) | Decide boundary/SDK shape ourselves | — |

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version / Authority | Relevant Behavior Or Constraint | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| `@autobyteus/application-*` SDK | 0.1.2 on npm; contract versions 5/6/7/1 | New method = new SDK version; contract versions unchanged when additive | docs table; RELEASE.md | An app using it on an older AutoByteus fails that call |
| Application listing `requires` | frozen (DESIGN.md rule 9, 4th exception) | Gates only contract versions | `application_listing.md:53` | FU-001 |
| Lead Radar | `246f0ca`, 1.0.1, SDK ^0.1.2 from npm | Builds only on published packages | Lead Radar DESIGN.md | Its merge needs SDK 0.1.3 on npm |

## Persisted Data And State Facts

- Affected subjects: Lead Radar search rows and children; node binding/lookup/journal rows; run memory folders; history index rows; episodic catalog; ad-hoc Tasks from the run.
- Volume: per search one run; the user's node has tens of searches.
- Readers/writers: Lead Radar services; node orchestration; history catalogs; memory search index.
- Required semantics: deletion is the user's explicit, confirmed action and is permanent. Nothing else may change: other searches, other runs, the app's settings.
- Acceptable loss: everything the deleted search stored and its run's memory (that is the request).
- Remaining gap: files an agent wrote into the app's shared `workspace/` folder are not per run and are not removed (Lead Radar's agent writes none).

## Product Design Request Context

- Product Design request: `Not stated`. Lead Radar's delete control is a small addition decided in requirements (DEC-002).

## Product Design Findings

- N/A — no Product Design request.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/sd01-application-run-status.e2e.test.ts` | Solution Designer | Reproduction of BEH-003/BEH-004 on a real node | Agent run, native runtime | REQ-005, AC-007 | Current | Evidence only |
| `follow-ups.md` | Solution Designer (rows by any role) | Follow-ups | — | — | Current | — |
| `probes/sd02-application-run-deletion.e2e.test.ts`, `probes/sd02-run.log` | Solution Designer | Deletion prototype on a built node (SD-02) and its log | Agent run binding | REQ-001, REQ-009, AC-001, AC-005 | Current | Evidence only |
| `use-case-spines.md` | Solution Designer | Every use case's spine, ownership and overlap check, dependencies, owner→file mapping, validation, self-check | UC-001…006 | REQ-001…011 | Current (SR-004) | Design supplement, not behavior |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| UNK-001 | Unknown | Team-run status gap reproduced? | REQ-005 covers teams | Established by reading (A-05…A-08): every team observation path asks the General team owners only; an app team root does register in the process root directory. Not reproduced with Brief Studio in design (cost of a team scripted-model setup); API/E2E reproduces it before the fix and proves it after (AC-008) | Resolved by reading (High); verify in validation |
| RSK-001 | Risk | A new Lead Radar on an older AutoByteus: delete call fails | User confusion | Lead Radar names its minimum AutoByteus (README, as today) and shows a plain message; FU-001 for listing gating | Accepted in DEC-003 |
| UNK-002 | Unknown | Does the Runs list / an open run view react when a run is deleted elsewhere? | AC-005 | Runs list: re-reads every 5 s while shown (A-13), so a deleted run leaves on the next poll, as for the user's own delete in another window. Agent activity: re-reads only when the running feed's `state:workingCount` changes (A-14), so a delete of an ended run would leave a stale row: the design adds a change signal. An open run view keeps what it shows; reopening finds the run gone | Resolved (A-13, A-14) |

## Architecture Investigation Findings

Architecture phase, 2026-12-09. Paths relative to `autobyteus-server-ts/src` unless prefixed; line numbers at base `dc9113da0e`.

| ID | Source | Observation | Confidence |
| --- | --- | --- | --- |
| A-01 | `services/agent-streaming/agent-stream-handler.ts:104-170, 494-496` | `connect` binds only a run `agentRunService.getAgentRun` (the General process service) returns; otherwise it sends the stored snapshot and the projection's status (offline). Commands (`handleSendMessage`, interrupt, tool approval) use the same General lookup or the General coordinator | Read + SD-01 |
| A-02 | `services/agent-streaming/agent-run-follower.ts:28-60, 151-160` | The session's follow binds through a standalone root's agent-ready hook or a Team root of the General team manager; "a run without a standalone root (an application's run) is never told" | Read |
| A-03 | `services/agent-streaming/agent-stream-sequence.ts:183-235`; `application-platform/execution/application-execution-scope-kernel-builder.ts:124` | App runs (agents and team members, all `AgentRun`s of the scope's `AgentRunManager`) attach their stream sequence to the process-wide `AgentStreamSequences`; `follow(runId)` tells the current sequence, each new one (restore) and `null` at stop. The peer stream (`remote-collaboration/inbound/peer-agent-stream.ts`) already observes a run through its sequence alone, with no input state | Read |
| A-04 | `agent-execution/runtime/agent-run-activation-registry.ts:125-146`; `agent-execution/services/agent-run-activation-operation.ts:48-54` | A run's resources (its sequence) attach at `markPrepared`; the run is published to `getActiveRun` later, after an `await`. So at a new sequence's notice the run is not yet findable: an app-run follow must bind to the sequence itself, not look the run up | Read |
| A-05 | `agent-execution/services/agent-run-status-projection-service.ts:105-115` | The status projection (list rows' status/isActive, resume config, stream status) asks only the General `AgentRunManager` | Read + SD-01 |
| A-06 | `run-history/services/team-run-live-projection-service.ts:15-31`; `team-run-history-service.ts:82` | Team list rows' isActive and member statuses: General team manager only | Read |
| A-07 | `services/agent-streaming/agent-team-stream-handler.ts:101`; `services/agent-streaming/team-view-session.ts:80, 125-131` | The team view takes its live root from the General `teamRunService.getActiveTeamRun`; it switches modes on the root directory's registration of the team | Read |
| A-08 | `agent-team-execution/services/agent-team-run-manager.ts:137, 440, 471`; kernel builder 189-212 (no `activeRootDirectory` option) | An app's team run registers in the process-wide `ActiveCollaborationRootDirectory`; an app's agent run has no root and never registers | Read |
| A-09 | `agent-collaboration/execution/run-status-service.ts:208-243`; `compositions/collaboration-composition.ts:254, 318` | The run status feed (Runs list dots) observes a local run through `liveAgents(kind)` (General standalone roots / General team service) once its root registers: an app agent run never registers (stays offline / not found); an app team registers but the General team access finds no root | Read |
| A-10 | `compositions/late-application-host.ts`; `compositions/build-studio-server.ts:256, 387`; `agent-execution/runtime/general-process-run-supervisor.ts:330-399` | The studio already receives the app platform late through `LateApplicationHost` (`applicationRunOf`, `runVisibility`), bound once the platform exists; the supervisor gets it as `applicationHost` | Read |
| A-11 | `run-history/services/agent-run-history-service.ts:270-276`; `team-run-history-service.ts:140-149`; `agent-run-history-catalog-service.ts:270-287`; `team-run-history-catalog-service.ts:133-146` | The user's delete: owner refusal → delegated-work guard → catalog delete (row, folder, ad-hoc Tasks; refuses a run live in the **General** manager) → memory-search entry. A missing agent run answers success; a missing team run answers "not found" | Read + SD-02 |
| A-12 | `run-history/services/agent-run-history-catalog-state.ts:5-25`; `collaboration-run-history-catalog-core.ts:15` | Catalog state is one per memory folder, shared by the General and the application scope's catalog services: a delete through the General service is seen by the scope's | Read + SD-02 |
| A-13 | `autobyteus-web/composables/runHistory/useRunHistorySectionLoad.ts:7, 47-58` | The Runs list re-reads every 5 s while shown | Read |
| A-14 | `autobyteus-web/composables/applications/useApplicationAgentActivity.ts:40-54`; `stores/runningApplicationsStore.ts:26`; `application-orchestration/services/running-applications-feed.ts` | Agent activity re-reads when `revisionOf(app)` = `state:workingAgentCount` changes; the feed publishes only on engine status or working changes | Read |
| A-15 | `application-orchestration/services/application-orchestration-host-service.ts:323-376`; `application-engine/services/application-engine-context-capability-handler.ts:45`; `application-engine/runtime/protocol.ts:115`; `application-engine/worker/application-handler-context-factory.ts:95` | `terminate(bindingId)` path: worker → `invokeContextCapability` → capability handler → host `terminateRunBinding` → `endBinding` (detach observer, terminate the run in the scope, terminal transition with a `RUN_TERMINATED` journal event). Unknown binding → `null` | Read |
| A-16 | `application-orchestration/stores/application-run-binding-store.ts:14-45`; `application-run-lookup-store.ts`; `application-execution-event-journal-store.ts:16-38` | Binding rows and member rows (per-app `platform.sqlite`, `launch_request_id` unique), journal rows keyed by `launch_request_id` (+ `binding_json`), lookup rows in the global `orchestration.sqlite` by `binding_id`. Two databases: no single transaction | Read + SD-02 |
| A-17 | `run-history/services/delegated-work-guard.ts` | The delete guard refuses while a run the deleted run delegated to works on an open Task, and tells the `DelegationIndex` first | Read |
| A-18 | Lead Radar `src/backend/services/search-lifecycle-service.ts`, `event-handlers/on-run-ended.ts` | Every status write is a conditional `UPDATE … WHERE status = 'running'`: a late run event for a deleted search changes nothing | Read |
| A-19 | Lead Radar `src/frontend/lead-radar-renderer.ts:110-140, 156`; `docs/custom-application-development.md` "Application page isolation" | History rows are `<button>`s (a Delete cannot nest in them); Stop sits in the search detail. The page sandbox grants `allow-modals`: `confirm()` works | Read |
| A-20 | `autobyteus-application-sdk-contracts/src/index.ts:226-240`; `docs/custom-application-development.md:23-30`; `RELEASE.md:600-624` | `ApplicationAgentExecution` is a plain function bag; adding a function changes no contract version (0.1.2 precedent); the new SDK row's minimum is the first `v*` AutoByteus carrying the change | Read |

### SD-02 prototype: the deletion sequence on a real node

- Probe: `probes/sd02-application-run-deletion.e2e.test.ts`, output `probes/sd02-run.log`. Built node from this worktree with one throwaway line that skipped `requireDeletable` (reverted, node rebuilt clean afterwards); Lead Radar 1.0.1 source (`246f0ca`) imported; scripted model; Tavily stand-in; "Show application runs" on.
- Walk: a search ends (binding `TERMINATED`) → `deleteStoredRun(runId)` (the user's removal) → delete binding, member, journal rows (per-app DB) and lookup rows (global DB) → delete Lead Radar's rows of the search.
- Result: before, the run was listed in the Runs list and had its folder (`memory/agents/<runId>`, `work_journal/`); after removal: not listed, no folder; binding gone; Agent activity `[]`; Lead Radar no longer lists the search; a second removal of the same run answered success; a new search then started, ran and ended normally, and was listed.
- What it proves: the user's removal serves an app's ended run unchanged (shared catalog, General liveness passes once the app scope stopped it); deleting the binding records by `binding_id` / `launch_request_id` leaves the app and node working; an agent run's removal is idempotent. Not covered: a team run's removal (A-11: a missing team answers "not found", so the design treats it as deleted), and a running run (the existing `endBinding` stops it first).

## Requirement Implications

- The user's view on problem 1 is right: the SDK lets an app start and stop runs but not delete them, and the node refuses the user's own delete of an app run. Deletion therefore needs a platform capability for apps.
- The user's view on problem 2 is right and is broader than the header: the run view of an app run is a frozen snapshot (no live updates at all), and the Runs list row shows offline too. Cause: the node's run-view lookups ask the node's own run managers, while app runs live in the application scope's managers.
- The fix for problem 2 is platform-only; problem 1 is platform (capability) + SDK (types, version) + Lead Radar (command, UI).

## Notes For Architecture Design

- Map SCN-001…SCN-005. Verify team runs (UNK-001) and the deleted-run refresh path (UNK-002).
- Keep the read-only rules of autobyteus-732 G intact.
- Reuse the user's delete services for removal; the app path must stop the run in the scope first and must not pass the app-owner refusal.
- No contract version change (DEC-003); SDK 0.1.3 row and docs.

### SR-003 (DEC-007): what the application scope's copy does differently

First pass, 2026-12-09, comparing `application-platform/execution/application-execution-scope-kernel-builder.ts` with `agent-execution/runtime/general-process-run-supervisor.ts:120-372`. Each difference is a rule a single run machinery would have to carry per run (by who started it):

| ID | Concern | User's runs (General) | Application's runs (scope) |
| --- | --- | --- | --- |
| A-21 | Agent backends (`agentProviderFactoryBuilder.createForExecution`) | `applicationAgentTools: null`, `integrationRunAccess` given | `applicationAgentTools` given, `integrationRunAccess: null` ("no integration access in this step") |
| A-22 | Agent-tools MCP sessions | the process authority | a scoped authority (`agentToolMcpSessionAuthorities.begin({ scopeIdentity })`): blocks new sessions on quiesce, closes with the scope |
| A-23 | Published artifacts | general relay | `ApplicationPublishedArtifactRelayService` (delivers to the app) |
| A-24 | Platform input notices | runtime hand-over, restart reminders, tool-list, skill, background-task, agent-activity notices | runtime hand-over only |
| A-25 | Standalone roots / collaboration | each eligible run owned by a standalone root (delegation, messaging, restart resume) | `APPLICATION_HOST_STANDALONE_RUNS`: never a root |
| A-26 | Teams | follow their definition (`TeamMembershipPlanner`, change notices, `TeamDefinitionChangeListener`); full definition admission | `NO_TEAM_DEFINITION_FOLLOWING`; own `TeamChangeNoticeSource`; admits `agent_team` definitions only |
| A-27 | Runtime switching | `input.runtimeSwitching` | renewals only (`getDefaultRuntimeSwitchMemory`) |
| A-28 | Lifecycle | process lifetime; Orgs on top | `quiesce`/`close` of the whole scope on the app platform's stop only (`application-platform-lifecycle.ts:184`), `ApplicationExecutionShutdownCoordinator.stopAllRuns`. Correction (second pass): a package update restarts only the app's worker (`application-reentry-service.ts:65`), not its runs |

Reading: a single machinery needs an explicit per-run "who started it" with these eight rules, chosen at run creation and restore. That is more than a manager swap: backend factories (A-21) are built per manager today, so per-run selection reaches into how every run is created. Next: how each of A-21…A-28 is consumed at run creation, restore and stop; whether the app's runs need per-app (not per-platform) separation; recovery of bindings after restart.

Second pass, 2026-12-09 (read):

- **Per-app separation already exists without per-app managers.** Stopping one app ends only its runs through its bindings (`application-run-control-service.ts:59-61`: `listNonterminalBindings(applicationId)` → `endRunBinding(…, "application_stopped")`); tool calls are drained and closed per app (`toolCallLifecycle.quiesceAndDrain(applicationId)`); an app reaches only its own runs through its binding/lookup records. Per-app managers would add copies, not protection.
- **Teammates in an app's team message each other.** `send_message_to` by teammate address uses the member's team context (`send-message-to-dispatcher.ts`, `deliverLogicalMessage`); the app team manager has its own `TeamCommunicationStore`. Brief Studio's prompts rely on it (`brief-studio-agent-prompt-contract.test.ts`). Refused: `delegate_task` (`application-owned-member-delegation.test.ts`), addresses outside the team.
- **Every `AgentRunManager` dependency is profile-specific.** Its constructor takes the six backend factories (A-21), the activation registry over a resource manager (A-22 MCP sessions, A-23 relay, notices observer), the MCP session deactivator (A-22), `inputPreface`/`lifecycleObserver` (A-24) (`agent-run-manager.ts:62-74`). The activation registry holds one `AgentRunResourceManager` (`agent-run-activation-registry.ts:86`). The team manager's profile-specific options are the flat execution factory (over the agent manager), `membershipPlanner`, `changeNotices` and `communicationStore` (`agent-team-run-manager.ts:74-88`); its `activeRootDirectory` already defaults to the process directory in both.
- **The app platform reaches its runs only through the scope's narrow port** (`application-execution-scope.ts:47-104`: create/terminate/observe agent and team runs, live member, stream attach, artifacts, input). Restart: app bindings are re-observed (`application-orchestration-recovery-service.ts`, `attachBinding`), and runs come back on use through the scope's services (`resolveAgentRun`/`resolveActiveTeamRun`); general runs come back through their roots. Both entries are already separate callers.
- **Shape this suggests for one machinery:** one agent and one team run manager holding every live run; the per-manager dependencies become an explicit *execution profile* (General, Application), chosen once per run by the caller that creates or restores it (the studio's services pass General; the scope's port passes Application) and kept on the live run. The Application profile is still built without integrations, so A-21 stays structural (no per-call check). Platform stop becomes "stop the live runs of the Application profile". Open: how the activation registry and resource manager take a per-run profile; whether the scope's duplicated services over the same memory folder (metadata, catalogs, projection stores) collapse into the studio's; run-view sessions still need the read-only rule (DS-002).

Third pass, 2026-12-09 (read; git history and the remaining owners):

- **Why the copy exists (git history).** The second `AgentRunManager` first appears in `247795f5f4` (2026-07-29, "feat: add universal application dual-host foundation", `createApplicationRunAuthorities`): the same app package had to run in the studio and in a standalone host with no studio, so the app platform built its own run machinery. `universal-application-framework-latest-personal-integration` (2026-08-25) then fixed bugs caused by the split (BEH-013: an app member's `delegate_task` asked the studio's global `getTeamRunService()`; BEH-012: split definition services) by making every app path explicit and wrote "General-process and application run managers/sessions remain intentionally distinct", "Do not merge managers". `application-execution-scope-boundary-hardening` (`54eaac53a6`, 2026-08-26) wrapped the copy behind `ApplicationExecutionScope` with "Unifying general-process and application Agent/Team managers" out of scope. None of them re-examined the split; they hardened it.
- **The original reason no longer requires two copies.** The standalone host now builds the General supervisor too (`start-standalone-application-host.ts:245-290`, `createGeneralProcessRunSupervisor` with `integrationRunAccess: null`) and then the application platform with its scope. Both hosts already build both copies.
- **The run already records who started it.** An agent run's config carries `applicationExecutionContext` (`agent-run-config.ts:15`: `applicationId`, `bindingId`, `producer`), written by provisioning from the binding (`agent-run-provisioning-service.ts:304`) and persisted in run metadata (`agent-run-provisioning-service.ts:127`, `agent-run-metadata-store.ts`); a team member gets it from its team's `applicationBinding` (`team-flat-execution-callbacks.ts:91-99` → `flat-team-agent-execution-handle.ts:172`). Readers today: the artifact relay (`application-published-artifact-relay-service.ts:80`: no context → nothing), the agent-tools catalog (`agent-tool-mcp-catalog.ts:116`), standalone eligibility (`standalone-agent-run-eligibility.ts:9`), the publication service. So the per-run choice of rules can be read from the run's own record at activation and restore, in one place.
- **Profile-specific pieces, exactly.** Agent: the six backend factories (`createForExecution` with `applicationAgentTools`/`integrationRunAccess`, `agentToolMcpRunSessions`), the MCP session authority (`ScopedSessionLedger` per authority over one shared registry, `scoped-agent-tool-mcp-session-authority.ts:30-120`; capabilities `publishedArtifactPublisher`, `applicationAgentTools`), the artifact relay (`agent-run-resource-manager.ts:58`; the General one is a stub that never delivers: `createGeneralProcessPublishedArtifactRelayService`, relay file 149-159), the notices (`inputPreface`, `lifecycleObserver`). Team: the membership planner (`viewFor(tree)` takes the tree: `team-membership-planner.ts:47`, so "a team bound to an application keeps its members" can be its own rule), change notices (emitted only on membership change, so none for app teams). Everything else in the kernel builder (`application-execution-scope-kernel-builder.ts:80-330`, about 27 owners: registry, resource manager, memory recorder, file changes, memory location, context-file resolver, projection/snapshot stores, publication and projection services, metadata, both history catalogs, identity allocators, member context builder, flat team factory, tree and communication stores, provisioning, lifecycle, token usage, run and team services) is the same class as the General one over the same memory folder.
- **State held by the duplicated owners.** `StandaloneAgentRunLifecycleService` keeps per-run transition lanes and quarantines (`standalone-agent-run-lifecycle-service.ts:59-60`); `RunFileChangeService` is "the one process owner of live run file changes" in the General supervisor (`general-process-run-supervisor.ts:136`), yet the scope builds its own; the scope builds its own projection and snapshot stores (`new PublishedArtifactProjectionStore()`) where the General side uses the process ones; `PublishedArtifactPublicationService` falls back silently to process lookups and a stub relay when a dependency is missing (`published-artifact-publication-service.ts:74-92`). `AgentRunService` and `TeamRunService` hold no state of their own (no maps; only a method-local map in `team-run-service.ts:153`).
- **The studio's `AgentRunService` routes an app's run to the app's host** (`agent-run-service.ts:161-164`: `applicationRunOf` → `owned.terminate()`), which ends the binding through the scope. So the app cannot use the studio's service instance for Stop without a loop; the app's instance (no `applicationRunOf`, `APPLICATION_HOST_STANDALONE_RUNS`) is a real policy difference, not a copy of state.
- **Readers of the process live-run list (25 files) and what they need after a merge.** Should see app runs (they miss them today): status projection, team live projection, team history, team communication projection (studio team view messages), run file change projection (studio file changes), published artifact projection, background task view, workspace removal guard (`workspace-removal-guard.ts:35-38`: a workspace an app run uses can be removed today), runtime status count (`agent-runtime-status-composition.ts:47` adds the app count separately), the stream follower, run events (`run-events-composition.ts:64,127`). Must keep excluding app runs (they exclude them today only because the runs are elsewhere): the busy-run recorder (`busy-run-recorder.ts:85-92`: every live run placed in a root is recorded for restart reminders and resume; app team members are placed in their root, `roots.placeOf`), the global run-ID message router (`global-agent-run-message-router.ts:137-175`: "a live run without a collaboration root (a direct post)" would accept a user agent's message into an app's agent), the team definition listener (`general-process-run-supervisor.ts:246`, all live team runs). Neutral: `collaborator-root-port-resolver.ts`, remote outgoing files and notice publication find only runs they are given. The running-agents listing already filters by `startedByPerson` (`running-agents-listing.ts:53-54`).
- **Restart.** The node's restart resume wakes runs only through their roots (`restart-resume-composition.ts:31`), reading the process `AgentRunManager` ("application scopes have their own"). App runs come back only on the app's use through the scope's services; app bindings are re-observed (`application-orchestration-recovery-service.ts:95-112`).
- UNK-003 (superseded by the fourth pass below; kept for history): whether `CrossRunMessageDelivery.route` (run-ID messages between two runs of this node, through `RunningAgents.liveRoots`) can already reach a member of an app's team today, since app team roots are registered in the process root directory. The merged design states the rule either way (REQ-011).

### Fourth pass (2026-12-09): architecture review ARCH-REV-001 findings, checked in code

- **AR-002 confirmed: after the merge a user agent's run-ID message would reach an app team member.** Path: `GlobalAgentRunMessageRouter.deliver` → (sender has a member context) `CrossRunMessageDelivery.route` (`cross-run-message-delivery.ts:134-146`) → no Task relation → `deliverUnrelated` (`:247-258`) → `RunningAgents.rootOf(target)` (`running-agents.ts:27-34`) iterates the root directory's `liveRoots()`, which already holds app team roots today (app teams register their root), and asks each root kind's statuses; for `agent_team` that is the studio `TeamRunService.runAgents` (`running-agents-composition.ts:29-33`), which reads the team manager. Today the General team manager has no app team, so the answer is null and the router ends in "not running"; after the merge it finds the app team and `activeReceiverRoot` (`collaboration-composition.ts:275`, `CollaborationRootResolver.resolveActive`) delivers. UNK-003 is therefore answered by reading: not reachable today, reachable after the merge unless a rule is added. (Today's behavior: by reading, the statuses come only from the General managers.)
- **Indirect readers of the one team/agent manager (through `TeamRunService`, `RunningAgents`, `CollaborationRootResolver`, the root directory's `placeOf`), classified:**
  - Must exclude app runs (collaboration of the node): `RunningAgents.rootOf` / `statusesOf` → cross-run `deliverUnrelated` (`cross-run-message-delivery.ts:248`), the peer receiver (`remote-message-receiver.ts:104`), the running-agents listing (`running-agents-listing.ts:36,56`, already filters `startedByPerson`), the running-run recorder (`running-run-recorder.ts:108-115`, filters `startedByPerson` too), the running-run restorer's "already running" skip (`running-run-restorer.ts:81,94`, reads only recorded roots); the busy-run recorder (`busy-run-recorder.ts:85-92`, `roots.placeOf` places app team members); the router's direct post (`global-agent-run-message-router.ts:157-175`, an app's standalone agent run is not a root, so after the merge it is found by `getActiveRun` and would get a direct post).
  - Reached only with an identity a deciding path already chose (neutral): `CollaborationRootResolver.resolveActive/resolveOrRestore` (`collaboration-root-resolver.ts:56-90`) callers: cross-run receiver for Task-related runs (app runs are never in the delegation tree: they have no integrations, so no `delegate_task`), `deliverWorkPacket` (delegation), restart resumer and running-run restorer (recorded roots only), the peer receiver's `liveRoot` (after `rootOf`), the Model Routing switcher (`run-events-composition.ts:118-121`; no usage limit is published for app runs, MP-002); `collaboratorPortOf` (`collaboration-composition.ts:249-252`, `collaborator-root-port-resolver.ts`: the port of a run the caller names); `runOwnStatus` for Task executions (`task-run-control.ts:51`, app runs are not Task executions); the Org directory's live team trees (`general-process-run-supervisor.ts:250`, Org team IDs only).
  - Should see app runs: studio team view (`agent-team-stream-handler.ts:101,163,212,230,236`), team history GraphQL (`team-run-history.ts:125`), as DS-005/DS-021.
  - App side (the app's own): `application-agent-stream-runtime-source.ts:37`, `application-execution-scope.ts:78,169`, `TeamRunService.observeTeamRunLifecycle`.
  - Preserved, refusal only: a message to an app team's *team* run ID gets `TARGET_IS_TEAM_RUN` naming its coordinator (router `findTeamCoordinator` over the root directory; peer receiver `teamCoordinatorOf`), as today, because app team roots are registered today. The coordinator's run ID then answers "not running".
  - App team members messaging each other go through their own root (`senderRoot.ownsAgentRun`, router `:110-124`), before cross-run delivery, and never ask `RunningAgents`.
- **AR-003 confirmed: binding recovery restores app runs at startup.** `ApplicationPlatformLifecycle.recoverAfterListen` (`application-platform-lifecycle.ts:85-95`) → `resumeApplication` (`application-orchestration-recovery-service.ts:88-111`) → for each open binding `runObserverService.attachBinding` → `observeAgentRunLifecycle` → `resolveAgentRun`, which restores the run idle and swallows a restore error as null (`agent-run-service.ts:207-218`); a binding not attached is marked ORPHANED (`recovery_unavailable`). Order today: the platform is built inside the server build, before listen; `recoverAfterListen` runs after listen in both hosts (`server-runtime.ts:249`, `start-standalone-application-host.ts:332`). My earlier statement "at node startup nothing restores an app's run" (UC-010, A-28 context) was wrong: the node's *restart resume* does not, but the app platform's *binding recovery* does, idle, with no restart reminder.
- **AR-004:** the per-app database is the only place a binding ID is looked up (`ApplicationRunBindingStore` per app), so another app's binding ID is the same as an unknown one: nothing is found, nothing is deleted, the call resolves.
