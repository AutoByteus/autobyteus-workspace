# Use-Case Data-Flow Spines (SR-011)

autobyteus-80, one run machinery for the user's runs and the applications' runs (DEC-007, REQ-010, REQ-011), together with the deletion and status work of SR-002 that stays.

This file is the design's working ground. It lists every use case the merged run machinery serves, draws the data-flow spine of each, then checks ownership across all spines (who owns what, where two spines share an owner, where today two owners own the same thing), derives the dependencies from the spines, maps owners to files, and validates the result twice: does it work (each use case walked against the code), and is it cleaner (compared with keeping two copies, SR-002). `design-spec.md` (SR-005) carries the decisions and points here for the spines, ownership and mapping.

Evidence: `investigation-notes.md`, rows A-01…A-28 and the second and third passes (code citations are there; the main ones are repeated here where a decision rests on them).

## 1. How To Read The Spines

- Arrow chains are in call order. Each node names its governing owner; `[…]` after a node says what it owns or decides at that step.
- **Today** is drawn only where the target differs in a way that matters; otherwise only the target is drawn.
- "Application profile" and "General profile" are the two **run execution profiles** (section 2). "The manager" is the one `AgentRunManager`; "the team manager" is the one `AgentTeamRunManager`.
- Spine IDs continue the design spec's: DS-001…DS-006 are SR-002's (deletion and status, revised for SR-003), DS-007…DS-024 are new (DS-021…024 added in SR-004).

## 2. The Facts The Spines Carry

The merge adds no stored data. It reads facts every run already records, and it adds one in-memory structure.

| Fact | Where it lives | Written by | Read by (target) | Meaning |
| --- | --- | --- | --- | --- |
| `applicationExecutionContext` (`applicationId`, `bindingId`, `producer`) | agent run config, persisted in the run's metadata | `AgentRunProvisioningService` from the binding (`agent-run-provisioning-service.ts:304`, `:127`); for a team member, the team's callbacks from the team's `applicationBinding` (`team-flat-execution-callbacks.ts:91-99`) | **the manager (profile choice, new; the only new reader)**, artifact relay, agent-tools catalog, standalone eligibility, publication service | This agent run was started for an application's binding. Never changes for the run's life. |
| `applicationBinding` (`applicationId`, `bindingId`) | team run execution tree, persisted with the team | team launch for a binding | team callbacks (members' context), **membership planner (keep members, new)**, **app stop (list the app's teams, new)** | This team run belongs to an application's binding. |
| Run lookup row (run ID → app ID, binding ID) | global lookup store | binding launch / recovery (`application-orchestration-recovery-service.ts:95-100`) | `applicationRunOf` (studio's read-only rule and Stop routing), SR-002's deletion | An **installed** application owns this run now. After the app is removed its runs are ordinary history (732 DEC-016), so this answer can be "none" while the run's own record still says it was started by an app. |
| `executionProfileKind` (new, in memory only) | the live `AgentRun` | the manager, once, when it constructs the run (from `profileKindOf(config)`) | coordinator (app stop), `RunningAgents` (collaboration exclusion) | The profile this live run was built with. Readers of a live run read this result; they do not work it out again from the config (one owner derives it, Principle 14). Readers of a stored run (eligibility, relay, catalog) keep reading the record as today. |
| **Run execution profile** (new, in memory only) | the manager: `general` (always) and `application` (attached by the app platform) | the process run supervisor (General) and the application profile builder (Application; the scope attaches it) | the manager at every activation; the resource manager at attach and release | The rules a run runs with. Chosen from the run's own record: `applicationExecutionContext` present → Application, else General. Not stored: it is derived from the stored fact every time, so it cannot drift from it. |

Run execution profile, its fields (each has a reader):

| Field | Meaning | General profile | Application profile | Read by |
| --- | --- | --- | --- | --- |
| `kind` | which profile | `general` | `application` | manager (stamps it on the run as `executionProfileKind`) |
| `backendFactories` (six, by runtime kind) | how the run's runtime session is built | built with `integrationRunAccess` (credential proxy), `applicationAgentTools: null`, the General MCP session authority | built with `integrationRunAccess: null`, `applicationAgentTools`, the application MCP session authority | manager `beginActivation` |
| `runSessions` | the run's Agent Tools MCP sessions (deactivate on release) | General authority's ledger | application authority's ledger | manager (failed activation), resource manager (release) |
| `artifactRelay` | delivers a published artifact to the app | none | `ApplicationPublishedArtifactRelayService` (binding reader, delivery sink) | resource manager attach; the one publisher for a run no longer live (SR-005) |
| `inputPreface`, `lifecycleObserver` | platform notices with the next input | hand-over, restart reminders, tool list, skills, background tasks, usage limits, agent activity, team change notices | hand-over only | manager (new `AgentRun`), resource manager (release) |

Example (Lead Radar's search run, read from its metadata on a restore):

```json
{ "runId": "lead_radar_agent_7f3c…", "runtimeKind": "codex_app_server",
  "applicationExecutionContext": { "applicationId": "lead-radar", "bindingId": "73f8ba35-…",
    "producer": { "agentRunId": "lead_radar_agent_7f3c…", "displayName": "Lead Radar" } } }
```
→ profile `application`. The same JSON without `applicationExecutionContext` (a run the user started) → profile `general`.

## 3. Use Cases And Their Spines

Status per Principle 1: `New`, `Changed` (behavior the requirements change), `Refactored` (same behavior for its user, code reorganized), `Passing through` (unchanged behavior whose spine runs through code this change touches).

| Use case | Actor / trigger → outcome (refusals included) | Requirement / scenario | Spines | Status |
| --- | --- | --- | --- | --- |
| UC-006 | App `startAgent` → run live with the app's tools and no integrations; refused while the app platform quiesces or is closed | REQ-010; SCN-007 | DS-007 | Refactored |
| UC-007 | App `startAgentTeam` → team live, members with the app's rules; members message each other | REQ-010; SCN-007 | DS-008, DS-009 | Refactored |
| UC-008 | App agent calls a tool → app tools offered, integrations absent | REQ-010; SCN-008 | DS-010 | Refactored |
| UC-009 | App agent publishes an artifact → the app receives it (also after the run ended) | REQ-010; SCN-007 | DS-011 | Refactored |
| UC-010 | App sends input to a stopped run; node start re-observes open bindings → run restored idle with the app's rules, binding ATTACHED; refused with a clear error if the Application profile is missing | REQ-010; SCN-010; AC-014 | DS-012 | Refactored |
| UC-011 | App terminates its run; user presses Stop in an app run's view → run ended, binding TERMINATED | REQ-010; SCN-009 | DS-013 | Refactored |
| UC-012 | User stops one app (app list) → only that app's runs end | REQ-010; SCN-009 | DS-014 | Passing through |
| UC-013 | App platform stops (server shutdown) → every app run ends, user runs keep running until process close | REQ-010; SCN-009 | DS-015 | Refactored |
| UC-014 | User starts and uses his own agent/team run → General rules, as today | REQ-010 | DS-016 | Refactored |
| UC-015 | A team definition changes → user teams follow it, app teams keep their members | REQ-010; SCN-012 | DS-017 | Refactored |
| UC-016 | Node restart → reminders and resume for user runs only | REQ-011; SCN-010 | DS-018 | Refactored |
| UC-017 | User agent (or a peer node) messages a run by ID, or lists running agents → an app's run answers "not running" and is not listed; app teammates still message each other | REQ-011; SCN-011; AC-015 | DS-019 | Refactored |
| UC-018 | Settings runtime update → waits for app agents using the runtime | REQ-010 | DS-020 | Refactored |
| UC-019 | Workspace removal → blocked while an app run uses the workspace (today it is not) | REQ-010 | DS-022 | Changed |
| UC-004 | User opens an app's agent run → real status, live, read-only; a command is refused (`RUN_OWNED_BY_APPLICATION`) | REQ-005, REQ-007; AC-007, AC-009 | DS-001 | Changed |
| UC-020 | Runs list holds an app run → real status dots | REQ-006; AC-008 | DS-002 | Changed |
| UC-021 | User opens an app's team; Runs list team rows → live; commands refused | REQ-006; AC-008 | DS-005, DS-021 | Changed |
| UC-001 | Lead Radar Delete → search, its rows and its run gone; an error message when the run cannot be deleted | REQ-003, REQ-004 | DS-003 | New |
| UC-002 | App `delete(bindingId)` → binding and runs gone, Agent activity re-reads; unknown or another app's ID resolves with nothing changed; refused (rejects) while a run is live or a delegated run works | REQ-001, REQ-002, REQ-009; AC-001…006 | DS-004, DS-006 | New |
| UC-022 | Standalone application host runs an app → UC-006, UC-007, UC-008, UC-009, UC-010, UC-011, UC-012, UC-013 there | REQ-010; SCN-013 | DS-007…DS-015 | Refactored |
| UC-003 | User presses Delete on an app's run in the Runs list → refused with a message pointing to the app | REQ-008; AC-010 | DS-023 | Changed (message) |
| UC-023 | User deletes or archives his own run → refused while live, as today | — (preserved) | DS-024 | Passing through: its liveness check (`releaseForHistory`) now serves UC-002 too |

### UC-006 — DS-007: an app starts an agent run

Today: `… ApplicationExecutionScope.createAgentRun → scope's own AgentRunService → scope's own provisioning → scope's own lifecycle → scope's own AgentRunManager (factories without integrations) → scope's own registry and resource manager`. The run is live only in the scope.

Target:

`App backend (context.agentExecution.startAgent) → engine capability handler → ApplicationOrchestrationHostService.startAgent [binding ownership, launch request] → ApplicationRunBindingLaunchService.startAgentRunBinding [binding record] → ApplicationExecutionScope.createAgentRun [the app platform's admission: refuses once quiescing, as today (`assertAcceptingRuns`)] → AgentRunService (the one) .createAgentRun [prepare → activate; no owner routing] → AgentRunProvisioningService.prepareAgentRun [writes applicationExecutionContext into config and metadata] → StandaloneAgentRunLifecycleService.activateRunAgent [per-run transition lane] → AgentRunManager.beginActivation [profile = Application, from config.applicationExecutionContext; Application profile attached, else throws; stamps run.executionProfileKind] → Application profile backend factory [runtime session with app tools, no integrations, app MCP session] → AgentRunActivationRegistry claim/prepare/publish [the one live-run index] → AgentRunResourceManager.attach(run, profile) [file changes, app relay, memory recorder, stream sequence, work journal] → binding ATTACHED → run live in the one manager`

Owner of the decision "which rules": `AgentRunManager` (one rule, `profileKindOf(config)`), at the one place every activation passes.

### UC-007 — DS-008: an app starts a team run

`App backend (startAgentTeam) → capability handler → ApplicationOrchestrationHostService.startAgentTeam → ApplicationRunBindingLaunchService.startAgentTeamRunBinding → ApplicationExecutionScope.createTeamRun → TeamRunService (the one) .createTeamRun [DefinitionAdmissionService.requireAvailable("agent_team"): admits application-owned Teams (`definition-admission-service.ts:131-133`); SR-005 replaces the scope's exists-only admission, so an invalid app team is refused here with the coded error] → AgentTeamRunManager.createTeamRun [tree with applicationBinding; registers the root in the process root directory, as today] → FlatTeamExecutionFactory → member: ConfiguredAgentExecutionFactory → team callbacks.applicationExecutionContext(member) [from the tree's applicationBinding] → AgentRunManager.beginActivation [profile = Application] → … as DS-007 from the factory on`

DS-009 (bounded local, inside the team root, unchanged): `member A send_message_to(recipient_address "/writer") → dispatcher → member's team context deliverLogicalMessage → RootTeamRun → TeamCommunicationStore (the one store) → member B's input`. Unchanged by the merge. The store is file-backed (`team-communication-store.ts:19-21`), so two instances never held two copies of the data; one instance remains. The studio's team messages projection reads a live team from the team manager and otherwise the saved log (`team-communication-projection-service.ts:50-57`): today an app team is read from the saved log, after the merge from the live run.

### UC-008 — DS-010: an app's agent calls a tool

`Runtime session (built by the Application profile's factory) → agent-tools MCP endpoint (/mcp/agent-tools/:sessionId) → AgentToolMcpSessionRegistry → session of the application authority [capabilities: applicationAgentTools, the app's publisher] → AgentToolMcpCatalog [app routes when the run's applicationExecutionContext and the capability are present, agent-tool-mcp-catalog.ts:116] → app tool call lane → app backend`

Integrations: the Application profile's factories were built with `integrationRunAccess: null`, so the runtime environment carries no integration variables (`codex-thread-bootstrapper.ts:221`, `claude-session-query-options.ts:51`, `autobyteus-agent-run-backend-factory.ts:449` all read `this.integrationRunAccess`). No per-call check exists or is needed: the boundary is which factory built the session, chosen once by DS-007's rule.

### UC-009 — DS-011: artifact publication reaches the app (return/event spine)

`App agent publishes (publish_artifacts tool) → application authority's session → the process's one PublishedArtifactPublicationService (SR-005) [projection, snapshot; the one live-run index] → ARTIFACT_PERSISTED on the run → Application profile's artifact relay (attached by the resource manager) [binding lookup] → delivery queue → app backend (onArtifact)`

Run no longer live (l.198): `publisher → AgentRunManager.executionProfile(profileKindOf(context)).artifactRelay → delivery queue`. General runs: the same publisher; the General profile has no relay (today: a stub relay that never delivers, removed).

### UC-010 — DS-012: the app sends input; the run comes back after a restart

`App backend (sendInput) → ApplicationOrchestrationHostService.sendRunInput → ApplicationExecutionScope.postAgentInput → AgentRunService (the one) .resolveAgentRun [live? else restore] → StandaloneAgentRunLifecycleService.activateRunAgent → AgentRunManager.beginActivation (restore) [config from metadata carries applicationExecutionContext → Application profile] → … → run.postUserMessage`

Team: `scope.postTeamInput → TeamRunService (the one) .resolveActiveTeamRun → AgentTeamRunManager restore [stored tree with applicationBinding; planner keeps members] → members as DS-008`.

At node startup the app platform's binding recovery restores each open binding's run idle (review AR-003 correction; the first version said nothing restores it):

`Node start → (platform built: Application profile attached) → listen → ApplicationPlatformLifecycle.recoverAfterListen → ApplicationOrchestrationRecoveryService.resumeApplication → for each open binding: runObserverService.attachBinding → ApplicationExecutionScope (observe) → AgentRunService .observeAgentRunLifecycle → resolveAgentRun [live? else restore] → AgentRunManager.beginActivation (restore) [record says application → Application profile] → run idle; binding stays ATTACHED`

A restore failure is swallowed by `resolveAgentRun` and the binding is marked ORPHANED (`application-orchestration-recovery-service.ts:100-111`, `agent-run-service.ts:207-218`). So the order is an invariant, not an accident: **the Application profile is attached during the platform build, before `recoverAfterListen`, in both hosts** (`server-runtime.ts:249`; `start-standalone-application-host.ts:332`). Test: restart with an open ATTACHED binding → still ATTACHED, its run live with `executionProfileKind` application. The node's own restart resume still skips app runs (DS-018): there is no restart reminder, and the app's next input continues the run.

### UC-011 — DS-013: Stop of one app run

Governing owner: `ApplicationOrchestrationHostService` (the binding's terminate sequence); the run service and the manager are steps on it.

App's Stop: `App backend (terminate) → ApplicationOrchestrationHostService.terminateRunBinding → endRunBinding → ApplicationExecutionScope.terminateAgentRun → AgentRunService.terminateAgentRunAsOwner [the caller is the owner: no routing] → standaloneRuns.stopRoot [null: not eligible, by the run's record] → AgentRunManager.terminateAgentRun → release (resource manager with the run's profile) → history recordRunTerminated → binding TERMINATED`

User's Stop in the app run's view (unchanged): `Run view Stop → AgentRunService.terminateAgentRun [routed] → applicationRunOf(runId) [installed app owns it] → owned.terminate() → host terminateRunBinding → … as above`. SR-005: one service; the caller's intent is the method (`terminateAgentRun` routes, `terminateAgentRunAsOwner` does not), so the owner never enters the routing and nothing loops. SR-004 had two instances for this, the application one built without `applicationRunOf` (behavior by absence, Principle 13). Team: `terminateTeamRun` / `terminateTeamRunAsOwner`, same shape.

### UC-012 — DS-014: the user stops one app

Unchanged: `App list Stop → ApplicationRunControlService.stop(appId) → event dispatch suspended → tool calls drained and closed for the app → for each non-terminal binding of the app: host endRunBinding(…, "application_stopped") → DS-013 → worker stopped`. Only that app's runs end (per-app separation rests on bindings, not on managers).

### UC-013 — DS-015: the app platform stops

Today: `ApplicationPlatformLifecycle.stop → executionLifecycle.quiesce (scope blocks new sessions) → … → executionLifecycle.close → ApplicationExecutionShutdownCoordinator.stopAllRuns (the scope's team manager, then its agent manager) → scope's MCP authority close`.

Target: `ApplicationPlatformLifecycle.stop → ApplicationExecutionScope.quiesce [scope state QUIESCED: its port refuses new runs, as today; application authority blocks new sessions] → … → ApplicationExecutionScope.close → ApplicationExecutionShutdownCoordinator.stopApplicationRuns [live team runs whose tree has applicationBinding, stopped first; then live agent runs whose executionProfileKind is application] → application authority close → detach the Application profile (any later Application activation throws)`. The user's runs keep running; the process's own close stops them later as today.

Admission has one owner, the scope (as today: `application-execution-scope.ts:47-60`, `assertAcceptingRuns`); the manager adds no per-profile admission. After detach, the manager's rule throws for an Application run, which is the profile's absence, not a second admission policy. The process close still closes the managers' admission for every run (`general-process-run-supervisor.ts:442-444`, unchanged).

### UC-014 — DS-016: the user's own run (regression guard)

`Studio (GraphQL/stream) → AgentRunService → provisioning [no applicationExecutionContext] → standalone root (eligible) or lifecycle → AgentRunManager.beginActivation [profile = General] → General factories (integrations, no app tools) → registry → resource manager (General: no relay, all notices)`. Same as today except that the manager now picks the profile instead of being the General one. Teams: `TeamRunService (studio) → AgentTeamRunManager [tree without applicationBinding: follows its definition]`.

### UC-015 — DS-017: a team definition changes

`Definition saved → AgentDefinitionChangeSignal → TeamDefinitionChangeListener [every live team run of the one team manager] → TeamMembershipPlanner.viewFor(tree) [tree has applicationBinding → null: keeps its members] → followLiveTeamRun only for the user's teams → TeamChangeNoticeSource (members of changed teams only)`. Today the app teams were not in the list at all; after the merge the planner's own rule keeps them (replaces `NO_TEAM_DEFINITION_FOLLOWING`).

### UC-016 — DS-018: node restart, the user's runs only

`Shutdown → BusyRunRecorder.entries [live runs of the manager that are busy and placed in a root; asks RunningAgents.isOutsideCollaboration(runId) and skips an application's run] → busy-run record → next start: RestartResumer.takePreviousSession → reminders → resumeAfterRestart through roots`. Today app team members are excluded only because they live in another manager; after the merge the recorder asks the one owner of the rule (DS-019) instead of deciding it. An application's run comes back through its app (DS-012). Running-run recorder: reads `RunningAgents` (which leaves app runs out) and roots started by a person (`running-run-recorder.ts:108-115`).

### UC-017 — DS-019: messaging by run ID never reaches an app's run from outside

Governing owner of the rule: **`RunningAgents`**, the node's one answer to "is this agent running here, and in which root" for collaboration (review AR-002: the first version put the rule in the router's last step, after the cross-run path that would already have delivered).

Rule: an application's run is not running for the node's collaboration. `RunningAgents.isOutsideCollaboration(agentRunId)` is true when the live run's `executionProfileKind` is application; `statusesOf(root)` leaves such agents out, so `rootOf` never answers an app team member and an app team root has no running agents.

- Cross-run: `User agent send_message_to(target_agent_run_id) → GlobalAgentRunMessageRouter.deliver [own root? no] → CrossRunMessageDelivery.route [no Task relation] → deliverUnrelated → RunningAgents.rootOf(target) → null → router: team-run refusal? no → direct-post lane: RunningAgents.isOutsideCollaboration(target) → TARGET_AGENT_RUN_NOT_ACTIVE ("not running"), as today`.
- Peer: `Peer node → RemoteMessageReceiver.acceptRunMessage → RunningAgents.rootOf(target) → null → TARGET_NOT_RUNNING`, as today.
- Direct post (an app's standalone agent run, which is not a root): the router asks `RunningAgents.isOutsideCollaboration` before posting; it no longer owns a rule of its own.
- Listing and restart: the running-agents listing and the running-run recorder read `RunningAgents` (app runs left out; both also filter `startedByPerson`); the busy-run recorder asks `isOutsideCollaboration` (DS-018).
- Inside the app's team: members reach each other through their own root (`senderRoot.ownsAgentRun`, before cross-run delivery), which never asks `RunningAgents` (DS-009, unchanged).
- Preserved refusal: a message to an app team's *team* run ID is refused with its coordinator's ID, as today (app team roots are registered today); the coordinator's ID then answers "not running".

Tests (replacing UNK-003): before and after the merge, a user agent's message to an app team member and to an app's standalone agent answers "not running"; a peer's message to an app team member answers not running; an app team member's message to its teammate is delivered; the busy-run record leaves out a busy app team member.

Why "not running" and not a new refusal: an app's run is not something a user agent can address today; the answer it gets today is "not running". Keeping the same answer preserves behavior (REQ-011) and reveals nothing about app runs.

### UC-018 — DS-020, DS-022: Settings guards

Runtime update: `Settings → runtime update → AgentRuntimeStatus.countActiveAgentRuns(runtimeKind) [the one manager: every live run of that runtime]`. Today it adds the process count and the app scope's count (`agent-runtime-status-composition.ts:47`); the app add-on and `countActiveAgentRuns` on the scope are removed.

DS-022, workspace removal: `Workspaces → WorkspaceRemovalGuard [live runs of the one manager and team manager using the workspace]`. Today it misses app runs (`workspace-removal-guard.ts:35-38`); after the merge an app run using the workspace blocks its removal, like any run. A correction that comes with the merge (recorded in requirements as part of REQ-010's "same machinery").

### UC-004 — DS-001: the user opens an app's agent run (bug fix)

SR-002: the stream handler looked the run up in the General owners, found nothing, showed the snapshot as offline; SR-002 added `NodeLiveRuns` to look in both places.

Target: `Run view → AgentStreamHandler.connect → applicationRunOf(runId) [installed app owns it → read-only session] → AgentRunService (studio).getAgentRun → the one manager [live run, real status at connect] → AgentStreamSequences.follow(runId) [the run has no root; follow by its sequence so a restore while open rebinds] → session bound to the sequence (snapshot + frames, no input state) → … → sequence ends → stopped status`. Commands from this session are refused (`RUN_OWNED_BY_APPLICATION`). No `NodeLiveRuns`, no late live-runs facet.

### UC-020 — DS-002: Runs list status (bug fix)

`Runs list → RunStatusService.hold → RunStatusEntry.start → applicationRunOf(runId) → own agents → the one manager [current status] + AgentStreamSequences.follow [AGENT_STATUS frames] → RUN_STATUS_CHANGED`. App team runs follow as today through their root's registration (their roots are registered in the process root directory). The status projection (list rows, resume config) reads the one manager and needs no change.

### UC-021 — DS-005, DS-021: team view and team rows (bug fix)

DS-005 (governing owner `TeamViewSession`): `Team view → AgentTeamStreamHandler.connect → the one team manager .getActiveTeamRun [app teams are in it] → TeamViewSession (live) → … ; commands → applicationRunOf → refused`. DS-021 (governing owner `TeamRunHistoryService`), history rows: `TeamRunHistoryService → TeamRunLiveProjectionService → the one team manager` (unchanged code; now finds app teams).

### UC-001 — DS-003 and UC-002 — DS-004, DS-006: deletion

The deletion design of SR-002, carried in full into the design spec (Data Contract, DS-003/DS-004 chains, interfaces, files, examples; review AR-001), with one change found by the overlap check (Pass 2, §4.4): SR-002's separate host check "nothing of this binding is still live" is dropped. The shared removal already refuses a live run (`agent-run-history-catalog-service.ts:275`, `releaseForHistory`; `team-run-history-catalog-service.ts:137,183`, `withInactiveHistoryMutation`), and after the merge those checks see app runs because they read the one managers. SR-002 needed its own check only because the catalogs could not see the copy's runs.

`Lead Radar Delete → confirm → deleteSearch → SearchDeletionService → findByLaunchRequestId → agentExecution.delete(bindingId) → engine protocol → capability handler → ApplicationOrchestrationHostService.deleteRunBinding [binding in the caller's database? else resolve → end if open → AgentRunHistoryService.deleteApplicationRun / TeamRunHistoryService.deleteApplicationTeamRun → lookup rows → binding, member, journal rows → RunningApplicationsFeed.agentActivityChanged] → Lead Radar unwatchSearchRun → its rows deleted in one `BEGIN IMMEDIATE` transaction → search-changed`.

### UC-003 — DS-023: the user deletes an app's run in the Runs list

`Runs list Delete → AgentRunHistoryService.deleteStoredRun → applicationRuns.requireDeletable(runId) [installed app owns it → refuse] → message "This run belongs to {app}. Delete it in {app}, or remove the application to delete its runs."` (`agent-run-history-service.ts:270-271`; team: `team-run-history-service.ts:140-141`). Only the message changes (`application-run-visibility.ts`).

### UC-023 — DS-024: the user deletes or archives his own run (passing through)

`Runs list Delete/Archive → AgentRunHistoryService.deleteStoredRun → catalog.deleteRun → StandaloneRunLiveness.releaseForHistory [the one manager: live → refuse "Run is active…"; lingering root → end it] → remove row and folder → ad-hoc Tasks` (`agent-run-history-catalog-service.ts:271-286`); team: `catalog.deleteTeamRun` inside `withInactiveHistoryMutation` (`team-run-history-catalog-service.ts:137,183`). Unchanged code; after the merge the same check also guards UC-002's removal.

### UC-022 — the standalone application host

Today it builds the General supervisor and the app platform with its own scope copy (`start-standalone-application-host.ts:245-290`). Target: the same composition as the studio: the process run supervisor with the General profile (`integrationRunAccess: null` on this host, as today), and the app platform attaches the Application profile. DS-007…DS-015 hold unchanged. SR-005: the supervisor's `applicationHost` input (`applicationRunOf`, `runVisibility`) was optional and this host left it out (`general-process-run-supervisor.ts:330,350,399`; only `build-studio-server.ts:333` passes it), so its run services did not route app runs and its history did not refuse them; required now, and this host passes its late application host as the studio does. SR-006 (review AR-010): the agent history got app-run visibility by a second optional route, `composeCollaboration`'s `applicationRunVisibility?` (`collaboration-composition.ts:198,358,363`; only `build-studio-server.ts:361` passes it), and both history services read it with `?.`/`?? null`. Both are required now and fed from the same late application host, which the host binds to the platform's `hostManagement` after the platform build and releases on close (SR-007, review AR-013); test: the user's delete of an app agent run and of an app team run is refused in the standalone host.

### UC-024 — DS-025: the user continues a run of an app he removed (SCN-014, review AR-009)

Status: Changed (today the run is continued in the user's copy, with his integrations; DEC-008 decides it keeps the Application rules from its record).

`Runs list → run view (applicationRunOf → null: the lookup rows went with the app, 732 DEC-016; ordinary history, commands allowed) → send → AgentRunService.resolveAgentRun → restoreAgentRun → standaloneRuns.resolveRootAndEnsureAgent [null: not eligible, by the record] → StandaloneAgentRunLifecycleService.activateRunAgent → AgentRunManager.beginActivation (restore) → profileKindOf(config) = application → executionProfile(application) [attached by the running platform; detached → ApplicationExecutionUnavailableError, the send fails with its message] → Application backend factory (no integrations; app tools refuse: the app is not installed) → stamp application → run.postUserMessage`. `RunningAgents` leaves it out of the node's collaboration (DS-019). Nothing is built for UC-024 beyond the profile rule. Test: the run is restored with `executionProfileKind` application, has no integration variables, and answers "not running" to a user agent.

## 4. Area, Owners And The Overlap Check

### 4.1 Area

The owners and files on the spines of UC-006, UC-007, UC-008, UC-009, UC-010, UC-011, UC-012, UC-013, UC-014, UC-015, UC-016, UC-017, UC-018, UC-019, UC-004, UC-020, UC-021, UC-001, UC-002, UC-022, UC-003, UC-023, existing and planned. Server (`autobyteus-server-ts/src`): run machinery (`agent-execution/services/agent-run-manager.ts`, `agent-run-resource-manager.ts`, `standalone-agent-run-lifecycle-service.ts`, `agent-run-service.ts`, `agent-run-provisioning-service.ts`, `standalone-run-ports.ts`; `agent-execution/runtime/agent-run-activation-registry.ts`, `general-process-run-supervisor.ts`; `agent-execution/domain/agent-run.ts`), teams (`agent-team-execution/services/agent-team-run-manager.ts`, `team-run-service.ts`, `membership/team-membership-planner.ts`, `team-flat-execution-callbacks.ts`), application platform (`application-platform/execution/*`, `application-platform/runtime/build-application-platform-runtime.ts`, `application-platform-runtime-contracts.ts`, `application-platform-lifecycle.ts`, `create-application-orchestration-services.ts`), orchestration (`application-orchestration/services/application-orchestration-host-service.ts`, `application-orchestration-recovery-service.ts`, `application-run-control-service.ts`, `application-published-artifact-relay-service.ts`, `running-applications-feed.ts`, `application-owned-run-lookup.ts`; `stores/application-run-binding-store.ts`, `application-run-lookup-store.ts`), engine (`application-engine/runtime/protocol.ts`, `services/application-engine-context-capability-handler.ts`, `worker/application-handler-context-factory.ts`), collaboration (`agent-collaboration/running/running-agents.ts`, `running-agents-listing.ts`; `agent-collaboration/communication/cross-run-message-delivery.ts`; `agent-collaboration/execution/run-status-service.ts`; `agent-communication/services/global-agent-run-message-router.ts`; `remote-collaboration/inbound/remote-message-receiver.ts`), restart (`restart-resume/busy-run-recorder.ts`, `running-run-recorder.ts`, `running-run-restorer.ts`), observation (`services/agent-streaming/agent-stream-handler.ts`, `agent-run-follower.ts`, `agent-team-stream-handler.ts`, `team-view-session.ts`), history (`run-history/services/agent-run-history-service.ts`, `team-run-history-service.ts`, `agent-run-history-catalog-service.ts`, `team-run-history-catalog-service.ts`, `standalone-run-liveness.ts`, `application-run-visibility.ts`, `team-run-live-projection-service.ts`; `agent-execution/services/agent-run-status-projection-service.ts`), publication (`services/published-artifacts/published-artifact-publication-service.ts`), tools (`agent-tools/mcp/scoped-agent-tool-mcp-session-authority.ts`, `agent-tool-mcp-catalog.ts`), compositions (`compositions/build-studio-server.ts`, `running-agents-composition.ts`, `restart-resume-composition.ts`, `agent-runtime-status-composition.ts`, `collaboration-composition.ts`, `collaboration-root-resolver.ts`), guards (`workspaces/…/workspace-removal-guard.ts`), the standalone host (`standalone-application-host/start-standalone-application-host.ts`), `server-runtime.ts`. Outside the server: the SDK contracts, the web store, Lead Radar's backend and frontend files. The full list with each file's change is §6.

### 4.2 Owner descriptions (Principle 6 headings)

Existing owners from the code with lines; planned owners from the design; modified owners as Now / After. "none" was checked.

```text
AgentRunManager (agent-execution/services/agent-run-manager.ts; existing, modified)
- Decides: Now: activation admission at process close, the activation sequence with its one set of factories (l.141-184).
           After: + which profile a run gets (profileKindOf(config)); refuses an Application run while that profile is absent (ApplicationExecutionUnavailableError).
- Holds or writes: Now: its factories and admission flag. After: the General profile (from construction), the Application profile (attach to detach), admission flag.
- Creates: AgentRun objects. After: each with executionProfileKind, set once.
- Starts: runtime sessions, through the profile's backend factory.
- Publishes to: profile.lifecycleObserver.runPublished.
- Used by: UC-006, UC-007, UC-010, UC-011, UC-013, UC-014 (DS-007, 008, 012, 013, 015, 016); reads (getActiveRun, listActiveRuns, l.196-210) by UC-016, UC-017, UC-018, UC-019, UC-004, UC-020, UC-021, UC-023.
- Does not own: the app platform's admission (ApplicationExecutionScope); "outside collaboration" (RunningAgents); the live-run index (registry); attachments (resource manager).

AgentRunActivationRegistry (agent-execution/runtime/agent-run-activation-registry.ts:79; existing, modified)
- Decides: claim conflicts for one run ID.  Holds: the live-run index and claims.  Creates: none.  Starts: none.
- Publishes to: the resource manager (attach). After: passes the run's profile with the run.
- Used by: DS-007, 012, 016.  Does not own: profile choice (manager).

AgentRunResourceManager (agent-execution/services/agent-run-resource-manager.ts:74; existing, modified)
- Decides: attach and release order.  Holds: each live run's attachments.
- Starts: file-change tracking, memory recorder, stream sequence, work journal; Now: one relay and one session ledger for all its runs. After: the run's profile's relay and session ledger.
- Publishes to: profile.lifecycleObserver.runReleased; profile.runSessions.deactivateForRun.
- Used by: DS-007, 011, 013, 015.  Does not own: which profile (manager).

AgentRunExecutionProfile + profileKindOf (agent-execution/runtime/agent-run-execution-profile.ts; planned)
- Decides: profileKindOf(config): "application" when applicationExecutionContext is present, else "general" (pure).
- Holds: kind, backendFactories, runSessions, artifactRelay, inputPreface, lifecycleObserver (data).  Creates/Starts/Publishes: none.
- Used by: the manager (every activation), the resource manager.  Does not own: when a profile exists (supervisor, scope).

Process run supervisor (agent-execution/runtime/general-process-run-supervisor.ts -> process-run-supervisor.ts; existing, modified and renamed)
- Decides: process close order (l.442-444).
- Holds: the process's run machinery for its lifetime.
- Creates: Now: managers, registry, resource manager, lifecycle service, studio AgentRunService/TeamRunService, General factories (l.166-188), the standalone root manager (l.295).
           After: + the General profile and General publisher, the application AgentRunService/TeamRunService instances, ApplicationRunAccess.
- Starts: the team definition listener (l.246).  Publishes to: none.
- Used by: UC-014 and every composition.  Does not own: the Application profile's contents (profile builder) or lifetime (scope).

TeamMembershipPlanner (agent-team-execution/membership/team-membership-planner.ts; existing, modified)
- Decides: Now: whether a team follows its definition, unless built with NO_TEAM_DEFINITION_FOLLOWING (l.97, l.135: the copy's planner). After: viewFor(tree) is null for a tree with applicationBinding (l.47).
- Holds/Creates/Starts/Publishes: none.  Used by: UC-007, UC-010, UC-015.  Does not own: team restore (team manager).

AgentTeamRunManager (agent-team-execution/services/agent-team-run-manager.ts; existing, kept)
- Decides: team activation/restore, root admission (l.92, l.241), inactive history mutation (withInactiveHistoryMutation).  Holds: live team roots.
- Creates: team runs (members through the one agent manager).  Starts: member runs.  Publishes to: root directory registration.
- Used by: UC-007, UC-010, UC-013, UC-015, UC-021, UC-023.  Does not own: following rule (planner).

StandaloneAgentRunLifecycleService (existing, kept): Decides/Holds: per-run transition lanes and quarantines (standalone-agent-run-lifecycle-service.ts:59-60). Used by DS-007, 012, 013, 016. One instance after the merge (two today).

AgentRunService (agent-execution/services/agent-run-service.ts; existing, modified; one instance, SR-005)
- Decides: where a routed Stop goes (peer node, installed app's host via applicationRunOf, else local; l.153-200); restore-or-null for resolve (l.207-218). Now: two instances, the application one without peerRunOf/applicationRunOf and with APPLICATION_HOST_STANDALONE_RUNS. After: one; peerRunOf and applicationRunOf required; terminateAgentRunAsOwner for the owner (the app's scope); root eligibility asked of the one root manager, which decides it from the run's record.
- Holds: none (checked: no maps).  Creates: none (asks provisioning and the manager).  Starts: none.  Publishes to: lifecycle observers it is asked for.
- Used by: studio UC-014, UC-004, UC-024, UC-011 (routed Stop); the app's scope UC-006, UC-010, UC-011 (owner's Stop).  Does not own: live runs (manager), root eligibility (root manager), team definition admission (DefinitionAdmissionService).
TeamRunService (agent-team-execution/services/team-run-service.ts; same pattern, one instance): runAgents (l.101), observeTeamRunLifecycle (l.331), terminateTeamRun (routed, l.307-317) and terminateTeamRunAsOwner (new); app teams admitted by the process DefinitionAdmissionService (the scope's exists-only admission removed).

ApplicationExecutionScope (application-platform/execution/application-execution-scope.ts; existing, modified)
- Decides: the app platform's admission of new runs (assertAcceptingRuns, l.47-60; OPEN -> QUIESCED -> CLOSED, l.188-212).
- Holds or writes: Now: its state and its kernel (a copy of the run machinery). After: its state and the profile's detach handle.
- Creates: Now: the kernel via the kernel builder. After: the Application profile via the profile builder, attached through ApplicationRunAccess.
- Starts: none.  Publishes to: none.
- Used by: UC-006, UC-007, UC-008, UC-009, UC-010, UC-011, UC-012, UC-013, UC-022 (the platform's one entry into runs).  Does not own: live runs, profile choice, deletion liveness (history catalogs, Pass 2).

Application profile builder (application-platform/execution/application-execution-profile-builder.ts; planned, replaces the kernel builder)
- Creates: the Application backend factories (integrationRunAccess null, applicationAgentTools), the application MCP session authority (its sessions get the process's one publisher), the artifact relay, the hand-over notice.
- Decides/Holds/Starts/Publishes: none.  Used by: the scope at build.  Does not own: when the profile is attached (scope).

ApplicationExecutionShutdownCoordinator (application-platform/execution/application-execution-shutdown-coordinator.ts; existing, modified)
- Decides: stop order, teams then agents (l.17-30). After: + which live runs are the app's: trees with applicationBinding; runs with executionProfileKind application.
- Starts: the stop operations.  Holds: the in-flight stop promise (l.18).  Used by: UC-013.  Does not own: per-app stop (run control).

ApplicationOrchestrationHostService (application-orchestration/services/application-orchestration-host-service.ts; existing, modified)
- Decides: binding sequences: start (l.196), terminate (l.323), end (l.337-346). After: + the delete sequence (end if open -> remove runs -> lookup rows -> binding rows -> feed) and its ownership check (the caller's database only).
- Holds or writes: through the binding and lookup stores.  Publishes to: After: RunningApplicationsFeed.agentActivityChanged.
- Used by: UC-006, UC-007, UC-010, UC-011, UC-012, UC-002.  Does not own: whether a run is live for deletion (history catalogs); removal steps (history services).

ApplicationOrchestrationRecoveryService (application-orchestration-recovery-service.ts; existing, kept)
- Decides: which bindings are re-observed and which are orphaned at startup (l.88-111).  Writes: binding status ORPHANED.  Used by: UC-010.  Does not own: when the profile is attached (scope, invariant).

ApplicationRunControlService (existing, kept): Decides: stopping one app (application-run-control-service.ts:59-61). Used by UC-012.

RunningAgents (agent-collaboration/running/running-agents.ts; existing, modified)
- Decides: Now: which agents run on this node and in which root (l.27-40); a team's coordinator (l.50-55). After: + an application's run is not running for the node's collaboration (isOutsideCollaboration; statusesOf leaves such agents out).
- Holds/Creates/Starts/Publishes: none.
- Used by: UC-017 (cross-run delivery l.248, peer receiver l.104, listing l.36/56, router direct post), UC-016 (running-run recorder l.108-115, busy-run recorder).
- Does not own: which profile a run has (manager, read through executionProfileKind).

BusyRunRecorder (restart-resume/busy-run-recorder.ts; existing, modified)
- Decides: Now: which runs to record: live, busy, placed in a root (l.85-92). After: same, minus those RunningAgents says are outside collaboration (asks, does not decide).
- Holds or writes: busy-runs.json.  Starts: a 2-second check timer (l.13-18).  Used by: UC-016.

GlobalAgentRunMessageRouter (agent-communication/services/global-agent-run-message-router.ts; existing, modified)
- Decides: route order for send_message_to (own root, cross-run, team-run refusal, direct post; l.105-175). After: asks RunningAgents before a direct post.
- Publishes to: the target run's input.  Used by: UC-017.
CrossRunMessageDelivery (l.134-258), RemoteMessageReceiver (l.104), RunningAgentsListing, RunningRunRecorder, RunningRunRestorer: existing, kept; they reach runs through RunningAgents.

AgentStreamHandler (services/agent-streaming/agent-stream-handler.ts:104; existing, modified)
- Decides: Now: the session's run and commands. After: + app-run observer mode (applicationRunOf at connect), command refusal RUN_OWNED_BY_APPLICATION.
- Holds: sessions.  Starts: sequence follow (followApplicationRun, agent-run-follower.ts).  Publishes to: the web socket.  Used by: UC-004.
RunStatusEntry (agent-collaboration/execution/run-status-service.ts:63, start l.208; existing, modified): Holds a held run's statuses; After: app-run source by sequence. Used by UC-020.
AgentTeamStreamHandler / TeamViewSession (team-view-session.ts:63; existing, modified): After: refuse commands on an app team's session. Used by UC-021.

AgentRunHistoryService / TeamRunHistoryService (run-history/services; existing, modified)
- Decides: the owner refusal for the user's delete (requireDeletable, agent l.270-271, team l.140-141).
- Writes: through the catalogs.  After: + deleteApplicationRun / deleteApplicationTeamRun (no owner refusal; absent = deleted), sharing one private removal with the user's entry.
- Used by: UC-002, UC-003, UC-023.  Does not own: liveness (catalogs).
AgentRunHistoryCatalogService (agent-run-history-catalog-service.ts:271-286; existing, kept) and TeamRunHistoryCatalogService (l.137, l.183; kept)
- Decides: a live run cannot be deleted or archived (StandaloneRunLiveness.releaseForHistory, standalone-run-liveness.ts:48-60; team manager withInactiveHistoryMutation).  Writes: catalog rows, run folders.
- Used by: UC-002, UC-023.

ApplicationRunBindingStore, ApplicationRunLookupStore (existing, modified): write binding, member, journal and lookup rows; After: + deleteBinding (one transaction), deleteBindingLookups. Used by UC-002.
RunningApplicationsFeed (running-applications-feed.ts; existing, modified): Holds the last published entry per app; publishes on status and working changes (l.49-77). After: + agentActivityRevision, agentActivityChanged. Used by UC-002.
PublishedArtifactPublicationService (services/published-artifacts/published-artifact-publication-service.ts; existing, modified; one instance, SR-005): Decides projection/snapshot writes and relay for a run no longer live (l.198). Now: silent fallbacks (l.57, l.74-92) and a second instance in the kernel builder (l.133-139). After: one, built by the supervisor with required dependencies; the relay from the run's profile. Used by UC-009.
ApplicationPublishedArtifactRelayService (existing, modified): Decides delivery per binding (l.80). Now: also a stub General relay (l.149-159), removed. Used by UC-009.
Agent runtime status composition (compositions/agent-runtime-status-composition.ts:24, 47; modified): counts live runs of a runtime; After: one count. UC-018.
WorkspaceRemovalGuard (workspace-removal-guard.ts:35-38; kept): refuses removal of a workspace a live run uses. UC-019.
Lead Radar SearchDeletionService (planned): Decides the order run -> unwatch -> rows; Publishes search-changed. SearchRepository (modified): deleteSearch SQL. SearchRunMonitor (kept): unwatchSearchRun. UC-001.
```

### 4.3 Existing-owner search (before creating anything)

Searched in every server package (`autobyteus-server-ts/src`), the web stores and Lead Radar's `src`, 2026-12-09.

| Planned item | Search terms | Existing holders found | Decision |
| --- | --- | --- | --- |
| The rules a run runs with (profile) | `integrationRunAccess`, `applicationAgentTools`, `ExecutionProfile`, `kernel` | 20 files hold `integrationRunAccess`, 13 `applicationAgentTools`: the factories and the MCP layer that consume them; the only place that chooses them per run family is the kernel builder (`application-execution-scope-kernel-builder.ts:148-155`) and the supervisor (`general-process-run-supervisor.ts:166-188`). No `ExecutionProfile` exists | New type; the kernel builder's choice moves into it (kernel builder removed) |
| "This run was started by an app" | `applicationExecutionContext`, `applicationBinding`, `isApplicationRun`, `isApplicationOwned` | the stored fields (provisioning l.304, team callbacks l.91-99); `isApplicationOwnedAgentId` (`agent-definition-service.ts:78`) is about *definitions* an app owns, another subject | Reuse the stored field; derive once in the manager (`executionProfileKind`) |
| "An installed app owns this run now" | `applicationRunOf` | `application-owned-run-lookup.ts` (9 files use it) | Reuse; a different fact from the above (§4.4 Pass 3) |
| "Is this agent running for collaboration" | `RunningAgents`, `rootOf`, `liveRoots`, `placeOf`, `startedByPerson` | `running-agents.ts` (the node's one answer, autobyteus-492); `startedByPerson` in the listing and the two restart recorders | Extend `RunningAgents` |
| "A run must not be live to be deleted" | `releaseForHistory`, `hasActiveRun`, `withInactiveHistoryMutation`, `isLive` | `standalone-run-liveness.ts:48`, `agent-run-history-catalog-service.ts:275`, `team-run-history-catalog-service.ts:137,183`; `isLive` exists only in Org containers (another subject) | Reuse the catalogs' checks; SR-002's planned `isLive` dropped (§4.4 Pass 2) |
| Delete a binding's rows | `deleteBinding`, `removeBinding`, `replaceBindingLookups` | none for binding rows; the lookup store's `replaceBindingLookups` already holds the delete SQL | Extend both stores |
| Tell Agent activity to re-read | `revisionOf`, `agentActivity`, `workingAgentCount` | web `runningApplicationsStore.ts:26` (`revisionOf` = state:workingCount); server `agentActivity` is the app query and a platform notice, not a change signal | Extend the feed and `revisionOf` |
| Delete a Lead Radar search | `delete`, `remove` in Lead Radar `src/backend` | `lead-repository.ts`, `company-repository.ts` (row deletes for their tables), `search-run-monitor.ts` (`unwatchSearchRun`) | New `SearchDeletionService` (sequence owner, per Lead Radar's DESIGN.md one rule owner per service) over the existing repositories and monitor |

### 4.4 Overlap check (Principle 10)

**Pass 1 — the first SR-003 draft (self-check, §8):**

| Item | Owners (lines) | Verdict | Owner chosen / reason | What changed |
| --- | --- | --- | --- | --- |
| Admission of new app runs | scope `assertAcceptingRuns` (l.47-60); planned manager per-profile admission | One owner | same rule, same input (platform state); "the platform stops taking runs" would need both edited → the scope | manager admission per profile not added |
| "Is this live run an app's" | planned checks of `config.applicationExecutionContext` in manager, recorder, router, coordinator | One owner | same value from the same input → the manager derives it once (`executionProfileKind`) | the others read the stamp |
| Who builds run service instances | supervisor; planned profile builder | One owner | same construction → the supervisor | the platform gets `ApplicationRunAccess` |
| Two governing owners on one spine | DS-005, DS-013, DS-020 | — | spines split; DS-013's owner the host | DS-021, DS-022 added |

**Pass 2 — after architecture review AR-002 and the existing-owner search:**

| Item | Owners (lines) | Verdict | Owner chosen / reason | What changed |
| --- | --- | --- | --- | --- |
| "An app's run is outside the node's collaboration" | planned rule in the router's last step; planned rule in the busy-run recorder; reachable unguarded through `RunningAgents.rootOf` (`running-agents.ts:27-34`) from cross-run delivery (l.248) and the peer receiver (l.104) | One owner | one rule; "let a user's agent message app runs" would need every copy edited → `RunningAgents`, already the node's one answer to "is this agent running here" | the router and recorder ask `RunningAgents`; no rule of their own |
| "A run must not be live to be deleted" | planned `ApplicationExecutionScope.isLive` (SR-002/003); `releaseForHistory` (`agent-run-history-catalog-service.ts:275`); `withInactiveHistoryMutation` (`team-run-history-catalog-service.ts:137,183`) | One owner | same rule, same input (the one managers after the merge); "allow deleting a run while it stops" would need both edited → the catalogs' existing checks. SR-002 needed its own only because the catalogs could not see the copy's runs | `isLive` dropped from the scope, `ApplicationRunAccess` and the host; the removal's refusal becomes `delete`'s rejection message |
| Startup restore of app runs | binding recovery (`application-orchestration-recovery-service.ts:88-111`); the node's restart resume | Separate owners | different input and consequence: recovery re-observes open *bindings* and restores idle (l.95-111); restart resume continues *busy roots* with a reminder (`restart-resumer.ts:167`). "Resume an app run's interrupted turn after restart" would change only recovery | AR-003: recovery named on DS-012; attach-before-recovery invariant |

**Pass 3 — re-check of every "separate owners" verdict, and of instances that look like two owners:**

| Item | Owners (lines) | Verdict | Code-backed reason, and a requirement change that touches only one |
| --- | --- | --- | --- |
| Run command policy | (SR-004: `AgentRunService` studio and application instances, a recorded deviation) | superseded: one instance (Pass 4, §10) | — |
| Artifact publishing | (SR-004: General and Application publisher instances, a recorded deviation) | superseded: one instance (Pass 4, §10) | — |
| MCP session ledger | `ScopedAgentToolMcpSessionAuthority` General and application instances | One owner (one class), two ledgers | Each profile's sessions are deactivated and closed with that profile (platform stop closes only the app's) |
| Stopping app runs | `ApplicationRunControlService` (per app, l.59-61) and `ApplicationExecutionShutdownCoordinator` (all, l.17-30) | Separate owners | Different trigger and consequence: per-app stop ends each binding (records TERMINATED, `application_stopped`); platform stop leaves bindings open to be re-observed at the next start. "Platform stop marks bindings ended" would change only the coordinator |
| "App run" facts | `applicationRunOf` (lookup store: an installed app owns it now) and `executionProfileKind` (run config: started by an app) | Separate owners | Different input (lookup rows vs run config) and they differ after the app is removed (732 DEC-016; DEC-008). "After removing an app the user may delete its runs" changes only `applicationRunOf`'s answer; "removed apps' runs get integrations" would change only the profile rule |
| Admission | scope (app platform's runs, l.47-60) and supervisor (process close, l.442-444) | Separate owners | Different subject and trigger: platform stop (QUIESCED) vs process exit. "Restart the app platform without restarting the node" changes only the scope |
| Restart records | `BusyRunRecorder` (busy runs, `busy-runs.json`) and `RunningRunRecorder` (running roots) | Separate owners (existing, not changed here) | Different subject: busy turns to remind vs running roots to restore (autobyteus-448 / 638). Both now ask `RunningAgents`, so the app exclusion is not repeated |

Pass 4 finds nothing new. The file mapping (§6) keeps each item in one owner: the rule in `running-agents.ts` only; liveness in the catalogs only; the profile choice in `agent-run-manager.ts` only.

### 4.5 Today against the target: what the merge stops owning twice

| Concern | Today (owners) | Target (owner) | Effect |
| --- | --- | --- | --- |
| Which agent runs are live | General manager **and** scope manager (and SR-002 would add `NodeLiveRuns` to combine them) | the one `AgentRunManager` | Every studio reader sees app runs; the status bug's cause is gone |
| Which team runs are live | General team manager **and** scope team manager | the one `AgentTeamRunManager` | Team view, team rows, definition listener read one owner |
| Which rules a run gets | implicit: which manager it was created in (the caller chose by calling one copy) | explicit rule in the manager, from the run's own record | One rule, testable; a restore can never pick the other copy |
| A run's transition lanes and quarantines | two lifecycle services (disjoint by accident of routing) | one lifecycle service | No second lane for the same run ID |
| Live file changes | the process `RunFileChangeService` ("the one process owner") **and** the scope's own | one | The studio's file-change view of a live app run reads the live projection instead of the saved one (`run-file-change-projection-service.ts:95-99`) |
| Team messages store | General instance **and** the scope's (file-backed: one copy of the data, two instances) | one instance | The studio reads a live app team's messages from the live run instead of the saved log |
| Artifact projection and snapshot stores | process stores **and** the scope's new ones | process stores | One cache per folder |
| History catalogs, metadata | two instances over one folder (state shared per folder by module state) | one instance | No reliance on module-level state sharing |
| Stopping all app runs | scope coordinator over the scope's managers | scope coordinator over the one managers, filtered by profile / `applicationBinding` | Same outcome; the filter is an explicit rule |
| Runtime count for Settings | process count + scope count | one count | Removes the add-on |
| "App run or not" for observation (studio) | `applicationRunOf` (installed app owns it) | same | Kept: it is a different fact (ownership now), not the run's record (started by) |
| "App run or not" for rules | which copy | derived once by the manager from `applicationExecutionContext`, stamped as `run.executionProfileKind`; the coordinator, recorder and router read the stamp | One owner derives it; the coordinator and `RunningAgents` read the result (self-check correction: the first draft had each reader test the config itself) |
| "An application's run is outside the node's collaboration" | implicit: the copy hid app runs from `RunningAgents`, the router and the recorder | `RunningAgents` owns the rule; the router and busy-run recorder ask it | Review AR-002: the first version gave the rule to the router and the recorder separately, and missed cross-run and peer delivery |
| Admission of new app runs | the scope's state (`assertAcceptingRuns`) | the scope's state, unchanged | Self-check correction: the first draft also gave the manager a per-profile admission, a second owner of the same rule; removed |
| Who builds run service instances | the supervisor (General) **and** the kernel builder (application copies) | the process run supervisor builds the one instance of each (SR-005) | Self-check correction: the first draft had the profile builder build the policy instances from a bag of shared owners passed to the platform; the platform now receives only what its port needs |
| Is a binding's run live (deletion) | — (SR-002: `NodeLiveRuns` + a host check) | the history catalogs' existing checks (`releaseForHistory`, `withInactiveHistoryMutation`), which read the one managers | One owner for the user's delete and the app's (§4.4 Pass 2) |
| Stopping app runs | per app through bindings (run control) **and** all at once through the scope's managers | unchanged split: per app through bindings; platform stop through the scope over the one managers | Two events, two owners, as today: one app's Stop records each binding's end; a platform stop does not (bindings are re-observed at the next start) |

Spines that share an owner and need the same answer from it (checked): DS-007/008/012/016 all pass `AgentRunManager.beginActivation`; they need the profile choice to be the same function of the run's record, which it is (one rule, one place). DS-015 needs "is this live run an application's" and reads `run.executionProfileKind`, the manager's result; DS-018 and DS-019 need "is this run outside the node's collaboration" and ask `RunningAgents`, which reads the same stamp. DS-015 and DS-017 both need "is this team an application's"; they read the stored `applicationBinding` of the tree (a stored fact nobody derives). DS-020 and DS-022 need every live run; the existing `listActiveRuns()` serves them.

## 5. Dependencies Derived From The Spines

Allowed (each follows a spine edge):

- `application-platform/execution` (scope) → `ApplicationRunAccess`, one object the process run supervisor builds and the composition root passes into the platform's build input: the process's one `AgentRunService` and `TeamRunService` (narrowed `Pick`s, owner's terminate; members exactly as the design spec's Dependency Rules, SR-005/AR-006), the one publisher and projection service, run rows built by the supervisor (never catalog services), the managers' narrow reads (`getActiveRun`, `listActiveRuns`, `getActiveTeamRun`, `listActiveTeamRuns`), the memory location service (for `resolveTeamMemberLocation`), the process catalogs (for run rows), and `attachApplicationProfile`. Nothing else of the machinery.
- The manager → profiles (data), registry, memory recorder, input normalizer, run passes. Never → application-platform or application-orchestration.
- Resource manager → each profile's `runSessions`, `artifactRelay`, `lifecycleObserver` (as fields of the profile it is given per run).
- Team manager → membership planner, flat team factory (over the one agent manager), stores.
- Studio views → the one managers (as today) and `applicationRunOf` (as today).
- `ApplicationExecutionShutdownCoordinator`, `RunningAgents` → `run.executionProfileKind` (`RunningAgents` through an `executionProfileKindOf(agentRunId)` read of the manager's live run (AR-008: `profileKindOf` names only the rule over a config), passed by `running-agents-composition.ts`).
- `BusyRunRecorder`, `GlobalAgentRunMessageRouter`, `CrossRunMessageDelivery`, `RemoteMessageReceiver`, listing, running-run recorder → `RunningAgents` (the last four already do).
- Deletion: capability handler → host; host → binding and lookup stores, history services' application entries (narrowed, passed in by the composition root), feed; history services → catalogs (existing), whose liveness checks read the one managers (existing: `standalone-run-liveness.ts:26-31` through `AgentRunManager.getInstance()`, a process lookup it already has; the team catalog through the team manager). Lead Radar's service → its context's `agentExecution`, `SearchRunMonitor`, `SearchRepository`.

Forbidden:

- Any code in `application-platform` or `application-orchestration` constructing `AgentRunManager`, `AgentTeamRunManager`, a registry, a resource manager or any run service (architecture boundary test rewritten to this rule). The run services and the publisher exist once, built by the process run supervisor; only `application-platform/execution` calls `terminateAgentRunAsOwner`/`terminateTeamRunAsOwner` (architecture test).
- The run machinery (`agent-execution`, `agent-team-execution`) importing application-platform types beyond `ApplicationExecutionContext` (already in `application-orchestration/domain/models.ts`; it moves to `agent-execution/domain` if the import direction check flags it — implementation checks).
- A profile chosen by a caller argument. The caller does not say which rules a run gets; the run's record does.
- Studio commands reaching an app's run (read-only rule unchanged).
- A collaboration path reading `executionProfileKind` or `applicationExecutionContext` to decide collaboration itself (it asks `RunningAgents`).
- The host checking liveness itself (the removal refuses a live run).

Late connection (Principle 13): the Application profile is attached after the process run supervisor exists, because its ingredients (app tools capability, binding reader, delivery sink) are built by the app platform, which needs the run services first (`build-studio-server.ts:256`, `createLateApplicationHost`). Conditions: (1) nothing activates an Application-profile run before the attach: only the app platform creates or restores app runs (DS-007, DS-012), including its binding recovery at startup, which runs in `recoverAfterListen` after the platform build that attaches the profile, in both hosts (invariant, tested); the node's restart resume skips them (DS-018); the studio's Stop routes to the app host (DS-013); (2) a missing profile fails loudly: `beginActivation` for a run whose record says application throws `ApplicationExecutionUnavailableError` ("The application platform is not running; this run belongs to an application."), never falls back to General; (3) no hidden cycle: the manager does not call the platform; the platform calls the manager.

## 6. Change Inventory (every file in the area)

Server (`autobyteus-server-ts/src`):

| File | Change | Owns after the change | Replaced by / note |
| --- | --- | --- | --- |
| `agent-execution/runtime/agent-run-execution-profile.ts` | Add | profile type, `profileKindOf`, `ApplicationExecutionUnavailableError` | — |
| `agent-execution/services/agent-run-manager.ts` | Modify | profile choice and stamp; attach returning detach | — |
| `agent-execution/domain/agent-run.ts` | Modify | `executionProfileKind` (read-only) | — |
| `agent-execution/runtime/agent-run-activation-registry.ts`, `agent-execution/services/agent-run-activation-operation.ts` | Modify | carry the run's profile to the resource manager | — |
| `agent-execution/services/agent-run-resource-manager.ts` | Modify | per-run sessions, relay, observer from the profile | — |
| `agent-execution/runtime/general-process-run-supervisor.ts` (+ `-input.ts`) | Rename/Move + Modify | `process-run-supervisor.ts`: the one machinery, General profile, the one publisher and run services, `ApplicationRunAccess`; `applicationHost` input required | 15 files, 106 references renamed |
| `agent-execution/services/standalone-agent-run-lifecycle-service.ts` | Keep | lanes, quarantines (one instance now) | — |
| `agent-execution/services/agent-run-service.ts`, `agent-team-execution/services/team-run-service.ts` | Modify (SR-005) | routed Stop and owner's Stop; `peerRunOf`/`applicationRunOf` required; one instance each | the application policy instances |
| `application-orchestration/domain/application-execution-producer-projector.ts` → `agent-execution/domain/application-execution-context.ts` (+ `APPLICATION_EXECUTION_CONTEXT_KEY`) | Rename/Move (SR-011) | the run's record codec; imports only the contracts package | importers: metadata store, `publish-artifacts-tool.ts:9,18` and its test, journal store, target authorization service, AutoByteus backend factory |
| `agent-execution/domain/agent-run-config.ts`, `services/agent-run-provisioning-service.ts`, `runtime/agent-run-execution-profile.ts`, `agent-team-execution/local/flat-team-execution-callbacks.ts:2` | Modify (SR-011; the last one ARCH-REV-009 AR-018) | `ApplicationExecutionContext` from `@autobyteus/application-sdk-contracts` | the `models.ts` re-export |
| `agent-execution/services/standalone-run-ports.ts` | Modify (SR-005) | port types | `APPLICATION_HOST_STANDALONE_RUNS` removed; the root manager's eligibility rule |
| `agent-execution/services/agent-run-provisioning-service.ts` | Keep | writes `applicationExecutionContext` (l.127, l.304) | — |
| `agent-execution/services/agent-run-status-projection-service.ts` | Keep | list/status projection; now sees app runs | — |
| `agent-team-execution/membership/team-membership-planner.ts` | Modify | app-bound tree → null | `NO_TEAM_DEFINITION_FOLLOWING` removed |
| `agent-team-execution/services/agent-team-run-manager.ts`, `team-run-service.ts`, `team-flat-execution-callbacks.ts` | Keep | team machinery (one instance now) | — |
| `application-platform/execution/application-execution-profile-builder.ts` | Add | Application profile | replaces the kernel builder |
| `application-platform/execution/application-execution-scope-kernel-builder.ts` (+ its test) | Remove | — | profile builder + the one machinery |
| `application-platform/execution/application-execution-scope.ts`, `-contracts.ts` | Modify | port over `ApplicationRunAccess`; admission; profile lifetime | kernel type replaced |
| `application-platform/execution/application-execution-shutdown-coordinator.ts` | Modify | stop the app's runs (tree binding, run stamp) | — |
| `application-platform/execution/application-execution-run-rows.ts` → `run-history/services/application-run-rows.ts` | Rename/Move (SR-006, AR-011) | run rows over the process catalogs, built by the supervisor | the platform imports the `ApplicationRunRows` type |
| `run-history/services/agent-run-history-service.ts`, `team-run-history-service.ts`, `compositions/collaboration-composition.ts` | Modify (SR-006, AR-010; SR-008 one name) | history services: `applicationRunVisibility` required; `composeCollaboration`: `applicationHost` required | the optional inputs |
| `application-platform/runtime/build-application-platform-runtime.ts`, `application-platform-runtime-contracts.ts` | Modify | input `ApplicationRunAccess`; `hostManagement.activeAgentRuns` removed | one count in the manager |
| `application-platform/runtime/application-platform-lifecycle.ts` | Keep | `recoverAfterListen` (order is the invariant, tested) | — |
| `application-platform/runtime/create-application-orchestration-services.ts` | Modify | wires the host with removal entries and the feed | — |
| `application-orchestration/services/application-orchestration-host-service.ts` | Modify | + `deleteRunBinding` | — |
| `application-orchestration/services/application-orchestration-recovery-service.ts`, `application-run-control-service.ts`, `application-owned-run-lookup.ts` | Keep | recovery, per-app stop, `applicationRunOf` | — |
| `application-orchestration/services/application-published-artifact-relay-service.ts` | Modify | app relay only | `createGeneralProcessPublishedArtifactRelayService` removed (`artifactRelay: null`) |
| `application-orchestration/services/running-applications-feed.ts` | Modify | + `agentActivityRevision` | — |
| `application-orchestration/stores/application-run-binding-store.ts`, `application-run-lookup-store.ts` | Modify | + `deleteBinding`, `deleteBindingLookups` | — |
| `application-engine/runtime/protocol.ts`, `services/application-engine-context-capability-handler.ts`, `worker/application-handler-context-factory.ts` | Modify | `delete` operation | — |
| `application-agent-streaming/services/application-agent-stream-runtime-source.ts` | Modify | built over the one managers | scope's own stream source |
| `agent-collaboration/running/running-agents.ts`, `compositions/running-agents-composition.ts` | Modify | the collaboration rule | — |
| `agent-collaboration/running/running-agents-listing.ts`, `agent-collaboration/communication/cross-run-message-delivery.ts`, `remote-collaboration/inbound/remote-message-receiver.ts`, `restart-resume/running-run-recorder.ts`, `running-run-restorer.ts` | Keep | ask `RunningAgents` (unchanged code) | — |
| `agent-communication/services/global-agent-run-message-router.ts` (+ composition) | Modify | asks `RunningAgents` before a direct post | — |
| `restart-resume/busy-run-recorder.ts`, `compositions/restart-resume-composition.ts` | Modify | asks `RunningAgents` | comment l.31 "application scopes have their own" removed |
| `services/agent-streaming/agent-stream-handler.ts`, `agent-run-follower.ts` | Modify | app-run observer mode, `followApplicationRun`, command refusal | follower sentence about app runs never told removed |
| `services/agent-streaming/agent-team-stream-handler.ts`, `team-view-session.ts` | Modify | refuse commands on an app team session | — |
| `agent-collaboration/execution/run-status-service.ts` | Modify | app-run status source | — |
| `run-history/services/agent-run-history-service.ts`, `team-run-history-service.ts` | Modify | + application entries, shared removal | per-call `requireDeletable` moves to the user's entries |
| `run-history/services/agent-run-history-catalog-service.ts`, `team-run-history-catalog-service.ts`, `standalone-run-liveness.ts`, `team-run-live-projection-service.ts` | Keep | liveness for history changes; team projection | — |
| `run-history/services/application-run-visibility.ts` | Modify | refusal message (UC-003) | — |
| `services/published-artifacts/published-artifact-publication-service.ts` | Modify | required dependencies | silent fallbacks, `createGeneralProcessActiveRunReader`, `getGeneralProcessPublishedArtifactPublisher` removed |
| `agent-tools/mcp/scoped-agent-tool-mcp-session-authority.ts`, `agent-tool-mcp-catalog.ts` | Keep | two ledgers, app routes by the run's context | — |
| `compositions/build-studio-server.ts`, `standalone-application-host/start-standalone-application-host.ts` | Modify | composition order; pass `ApplicationRunAccess` | — |
| `compositions/agent-runtime-status-composition.ts` | Modify | one count | app add-on (l.47) removed |
| `compositions/collaboration-composition.ts`, `collaboration-root-resolver.ts`, `server-runtime.ts` | Keep | — (order of `recoverAfterListen` unchanged) | — |
| workspace removal guard (`workspace-removal-guard.ts`) | Keep | now sees app runs | — |
| `tests/architecture/application-framework-boundaries.test.ts`, `tests/unit/application-platform/application-platform-runtime-isolation.test.ts` | Modify | rule: no run machinery built in the app platform; one manager per process | old split rules |

Outside the server: `autobyteus-application-sdk-contracts/src/index.ts` (Modify: `delete`); `autobyteus-web/stores/runningApplicationsStore.ts` (Modify: `revisionOf`); docs and `GLOSSARY.md` (Modify, list in the design spec); Lead Radar `src/backend/services/search-deletion-service.ts` (Add), `repositories/search-repository.ts`, `index.ts`, `src/frontend/app.ts`, `lead-radar-renderer.ts`, `package.json`, `DESIGN.md`, `README.md`, tests (Modify), `services/search-run-monitor.ts` (Keep).

## 7. Validation

### 7.1 The walk (Principle 19): every use case, refusals included, through the target spines

| Use case / check | Walk | Evidence | Result | Test that proves it |
| --- | --- | --- | --- | --- |
| UC-006 | Provisioning writes the context before activation; the manager reads it at `beginActivation`; Application factories | `agent-run-provisioning-service.ts:304`; `agent-run-manager.ts:141-160` | Pass | profile rule and stamp |
| UC-006 refused | Scope QUIESCED/CLOSED → `assertAcceptingRuns` throws before any run service | `application-execution-scope.ts:47-60` | Pass | existing scope tests |
| UC-007 | Members get the context from the tree's binding before activation; planner keeps members | `team-flat-execution-callbacks.ts:91-99`; planner l.47 | Pass | planner rule |
| UC-007 teammates | Member → own root `ownsAgentRun` → delivered, never asks `RunningAgents` | router l.110-124 | Pass | app teammate → teammate delivered |
| UC-008 | Application factories built with `integrationRunAccess: null` | kernel builder l.148-155 today; same in the profile builder | Pass | per-runtime: no integration variables |
| UC-009 | Relay from the run's profile; the one publisher relays after the run ended through `executionProfile(application).artifactRelay` (SR-005) | `agent-run-resource-manager.ts:94`; publication l.198 | Pass | existing relay suites |
| UC-010 input | Restore reads metadata with the context → Application | metadata store; provisioning l.127 | Pass | — |
| UC-010 startup | Profile attached in the platform build; recovery after listen restores idle | `server-runtime.ts:249`; standalone host l.332; recovery l.88-111 | **Fixed** (AR-003: the first version said nothing restores) | restart keeps ATTACHED, run Application (both hosts) |
| UC-010 refused | Application run with no profile → throws; recovery would orphan, so the order is tested | `agent-run-service.ts:207-218` | Pass | restore without profile throws |
| UC-011 | App's scope calls `terminateAgentRunAsOwner` (no routing); user's routed `terminateAgentRun` goes to the host (SR-005) | `agent-run-service.ts:153-200`; host l.323 | Pass | owner's vs routed Stop tests; architecture test for `…AsOwner` callers |
| UC-024 | Removed app's run continued: Application rules from its record (DS-025) | `profileKindOf`; DEC-008 | Pass | UC-024 test (design spec test list) |
| UC-012 | Per-app stop through bindings | `application-run-control-service.ts:59-61` | Pass (passing through) | existing suites |
| UC-013 | Coordinator: trees with binding, then runs with Application stamp; user runs untouched | coordinator l.17-30 | Pass | app stop leaves user runs |
| UC-014 | No context → General; General factories as today | supervisor l.166-188 | Pass | existing suites |
| UC-015 | Listener over all live teams; planner null for app trees | supervisor l.246; planner l.47 | Pass | app team keeps members |
| UC-016 | Busy-run recorder asks `RunningAgents`; running-run recorder reads it | `busy-run-recorder.ts:85-92`; `running-run-recorder.ts:108-115` | **Fixed** (AR-002: rule moved to one owner) | busy app member not recorded |
| UC-017 cross-run | `deliverUnrelated` → `rootOf` leaves app runs out → router direct-post lane asks `RunningAgents` → not running | `cross-run-message-delivery.ts:247-258`; router l.157-175 | **Fixed** (AR-002) | user agent → app team member / app agent: not running (before and after) |
| UC-017 peer | `acceptRunMessage` → `rootOf` → null → not running | `remote-message-receiver.ts:104` | **Fixed** (AR-002) | peer → app team member: not running |
| UC-017 listing | listing reads `RunningAgents` (and `startedByPerson`) | `running-agents-listing.ts:36,56` | Pass | — |
| UC-017 team ID | `TARGET_IS_TEAM_RUN` with the coordinator, as today | router `findTeamCoordinator` | Pass (preserved) | — |
| UC-018 / UC-019 | One count; guard sees app runs | `agent-runtime-status-composition.ts:24,47`; `workspace-removal-guard.ts:35-38` | Pass | — |
| UC-004 | `applicationRunOf` → observer session; status from the one manager; follow by sequence | A-01…A-04 | Pass | SD-01 as a server test |
| UC-004 refused | command frame → `RUN_OWNED_BY_APPLICATION`, nothing else | stream handler | Pass | command refusal test |
| UC-020, UC-021 | Status entry and team view read the one managers; team commands refused | A-05…A-09 | Pass | AC-008 |
| UC-001 | Lead Radar: binding → delete → unwatch → rows in one transaction → notify | SD-02 | Pass | Lead Radar e2e |
| UC-001 refused | delete rejects → message shown, search and run kept | — | Pass | service unit test with a failing context |
| UC-002 | Host: caller's DB → end if open → removal → lookup → binding rows → feed | SD-02; host l.323-346 | **Fixed** (Pass 2: the separate liveness check dropped; the removal's own check now sees app runs) | deletion tests |
| UC-002 still live / delegated working | removal refuses (`releaseForHistory` l.275; team `withInactiveHistoryMutation` l.183; work guard) → reject with its message; binding kept; retry completes | catalogs | Pass | refusal tests |
| UC-002 unknown / other app's ID | not in the caller's DB → resolve, nothing changed | per-app store | **Fixed** (AR-004: stated) | AC-006 test |
| UC-002 retry after a crash | binding rows last → binding findable → steps idempotent | order | Pass | partial-delete test |
| UC-022 | Standalone host: same composition; attach in the build; recover after listen | standalone host l.245-290, l.332 | Pass | standalone lifecycle suite |
| UC-003 | `requireDeletable` refuses; new message | `agent-run-history-service.ts:270-271` | Pass | AC-010 |
| UC-023 | liveness unchanged; now also serves UC-002 | `standalone-run-liveness.ts:48-60` | Pass (passing through) | existing suites |
| Dependencies | Each edge in §5 is used by a spine step: `ApplicationRunAccess` members by the scope's port (create/input/observe/terminate/live member/run rows/attach); `RunningAgents` → manager read by UC-016/UC-017; host → history entries/stores/feed by UC-002. Hidden edge removed: `isLive` (no step after Pass 2). Missing edge found: the router and busy-run recorder had no way to reach `RunningAgents` → constructor input added | §5 | **Fixed** | — |
| Change inventory | Every area file listed with its change; every removal names its replacement (§6, design spec removal plan) | §6 | Pass | — |
| Claims | Each statement about code cites file and line (this file, investigation fourth pass) | — | Pass | — |

### 7.2 Is it cleaner (compared with SR-002, keeping the copy)

| Measure | SR-002 (keep the copy, add a combined view) | SR-003 (one machinery, two profiles) |
| --- | --- | --- |
| Owners of "which runs are live" | 2 managers + `NodeLiveRuns` + the late `liveRuns` facet | 1 manager, 1 team manager |
| Copies of run services over the same memory folder | about 27 owners twice | none (SR-005): one `AgentRunService`, `TeamRunService` and publisher; two MCP session ledgers (separate state per profile) |
| Studio readers that must know apps exist to see their runs | 5 changed to ask `NodeLiveRuns`; the others keep missing live app runs: some show nothing live (background tasks view, run events, workspace guard misses them, runtime count needs the add-on), some fall back to the saved copy (file changes, team messages) | 0: they read the one manager |
| Places that decide a run's rules | implicit (which copy the caller used) | 1 rule (`profileKindOf`) + 1 team rule (planner) |
| Readers that must exclude app runs | 0 (they are elsewhere) | 1 collaboration rule in `RunningAgents` (asked by cross-run, peer, router, both recorders, listing) and the planner rule — stated, tested |
| Code removed | none | kernel builder (383 lines), `NO_TEAM_DEFINITION_FOLLOWING`, the stub relay, the app runtime add-on, the scope's `countActiveAgentRuns`, silent fallbacks in the publication service |
| Code added | `NodeLiveRuns`, scope live-runs facet, late host field | profile type and rule, the run's stamped kind, attach/detach, the `RunningAgents` rule (asked by the router and busy-run recorder), the coordinator filter and the planner rule, profile builder, `ApplicationRunAccess` |
| Size / risk | Large / High | Large / High (wider: run creation path of every run) |

Conclusion: SR-003 has fewer owners, one rule instead of an implicit choice, and fixes the whole class of "studio reader blind to app runs" instead of five instances. Its cost is that the node's collaboration must now state an exclusion that the split gave for free; that rule has one owner (`RunningAgents`), and every collaboration path asks it. The security boundary stays structural: an app run's session is built by factories that never had integrations.

## 8. Self-Check Of This Design (2026-12-09)

Done after the first version was sent, at the user's request: walk every spine, check every concern for a second owner in the target, check the removal list against the spines. What it found and changed:

| # | Check | Finding | Change |
| --- | --- | --- | --- |
| 1 | Overlap | App admission had two owners: the scope's existing state gate (`assertAcceptingRuns`) and a new per-profile admission in the manager | Manager admission per profile removed; the scope keeps the rule as today; after detach the manager throws for app runs (absence of the profile, not a policy) |
| 2 | Overlap (Principle 14) | Four readers each tested `config.applicationExecutionContext` themselves (manager, recorder, router, coordinator) | The manager derives it once and stamps `run.executionProfileKind`; the others read the stamp |
| 3 | Overlap | Run service instances were built in two places (supervisor; profile builder from a bag of shared owners) | The supervisor builds all of them; the platform receives `ApplicationRunAccess` (only what its port needs); the profile builder builds only the profile |
| 4 | Unnecessary API | `listActiveRuns(kind)` and `closeActivationAdmission(kind)` served only the removed admission and the filter now done on the stamp | Not added |
| 5 | Spine owners ("A + B") | DS-005 (view + rows), DS-013 (host + service), DS-020 (runtime + workspace) named two owners | DS-005 split into DS-005/DS-021; DS-013's owner is the host; DS-020 split into DS-020/DS-022 |
| 6 | Deviation not recorded | Two publication service instances (one per MCP authority) are the same kind of choice as the two run service instances | Recorded with its reason (design spec) |
| 7 | Removal list | Dead after the change but not listed: `createGeneralProcessActiveRunReader`, `getGeneralProcessPublishedArtifactPublisher`, the scope's own instances of `TeamChangeNoticeSource`, tree and communication stores (with the kernel builder), the build input fields only the copy used | Added to the design's removal plan. Checked not dead: `getDefaultRuntimeSwitchMemory` (still used by `configured-agent-activation-planner.ts:132`), `APPLICATION_HOST_STANDALONE_RUNS` (the application policy instance) |
| 8 | Claims checked against code | "Studio misses app team messages / file changes" was overstated: both fall back to the saved copy for a run the process manager does not have (`team-communication-projection-service.ts:50-57`, `run-file-change-projection-service.ts:95-99`) | Reworded: after the merge they read the live run instead of the saved copy |

What this check did not do: build or run the merged design. The claims in 7.1 rest on reading; the "open check" column lists the tests that prove them in implementation.

## 9. Architecture Review Round 1 (ARCH-REV-001, Fail) And What Changed (SR-004)

| Finding | What was wrong in this file | Change |
| --- | --- | --- |
| AR-001 | UC-001/UC-002 and the owners → files row said "as SR-002"; the deletion design existed only in git history | The design spec carries the deletion design in full again (contract, order, idempotence, interfaces, files, examples); the row points there |
| AR-002 | The collaboration exclusion sat in the router's last step and the recorder; cross-run delivery and the peer receiver reached app team members first. The live-run readers were classified by direct manager references only | One owner, `RunningAgents`; the router and the recorder ask it; indirect readers classified (investigation fourth pass); before/after tests |
| AR-003 | UC-010 said nothing restores an app run at startup; binding recovery does | UC-010 corrected; attach-before-recovery is a stated, tested invariant in both hosts; AC-014 wording aligned |
| AR-004 | — (design spec and AC-006) | AC-006 wording and the design spec say how another app's ID resolves |
| AR-005 | — (investigation inventory) | Rows added |

## 10. SR-005: Re-Check Against The Renumbered Principles (Pass 4)

Trigger: the design principles were renumbered and sharpened (Principle 8: an indirection that only forwards, and a component whose rules branch on which side or context it runs in, holds two roles; Principle 13: no behavior decided by an absent or optional collaborator). SR-004 passed review with three seams the reviewer accepted as recorded deviations. Read against these principles, each repeats a rule or decides by absence, so SR-005 removes them. No requirement changes; no use case changes outcome except UC-007's invalid team (refused earlier) and UC-022 (the standalone host now routes and refuses app runs as the studio does).

| Seam in SR-004 | Evidence | Principle | SR-005 |
| --- | --- | --- | --- |
| Two `AgentRunService`/`TeamRunService` instances; the application one built without `peerRunOf`/`applicationRunOf` | `agent-run-service.ts:124-127,149-150,155,162`; `team-run-service.ts:129-132,142-143,308,311` (`?.(runId) ?? null`) | 13 (by absence), 8 (one class, two roles by placement) | One instance each; both inputs required; caller's intent by name: routed `terminateAgentRun`, owner's `terminateAgentRunAsOwner` (team: same) |
| `APPLICATION_HOST_STANDALONE_RUNS` answers "not eligible" for every run | `standalone-run-ports.ts:74-87` vs `standalone-agent-run-eligibility.ts:8-9`, applied at `standalone-agent-run-root-manager.ts:140,161,219,241,341` | 10 (two owners of one rule) | Removed; the one root manager decides from the run's record |
| Two publishers; every dependency optional with a process fallback | `published-artifact-publication-service.ts:61-90,198`; kernel builder l.133-139 | 13, 10 | One publisher, required deps; the non-live relay from `executionProfile(profileKindOf(context))` |
| The scope's exists-only team admission beside `DefinitionAdmissionService` | kernel builder l.331-339; `definition-admission-service.ts:113-120,143-165` | 10 | One admission (the process's) |
| Supervisor input `applicationHost?`; the standalone host leaves it out | `general-process-run-supervisor-input.ts:62`; `general-process-run-supervisor.ts:330,350,399`; `build-studio-server.ts:333` | 13 | Required; both hosts pass their late application host. SR-006 (AR-010): the second route, `composeCollaboration`'s `applicationRunVisibility?` into `AgentRunHistoryService`, and both history services' optional input, missed in SR-005; required now |
| Two MCP session authorities | profile builder; supervisor | — | Kept: each holds its own sessions and is closed with its profile (state, not configuration) |

ARCH-REV-002 Low findings, answered in the same revision: AR-006 (`ApplicationRunAccess` members listed exactly with their users; no catalog services; the profile builder needs no stores now), AR-007 (three stale statements corrected: deletion-order example, scope files row, §2 profile writer), AR-008 (`executionProfileKindOf(agentRunId)` for `RunningAgents`' read), AR-009 (UC-024 / DS-025 with walk and test).

What this did not do: build or run anything. The new claims rest on the code lines above; the tests are in the design spec's test list.

## 11. SR-006: Architecture Review Round 3 (ARCH-REV-003, Fail) And The Updated Skill

| Finding | What was wrong | Change |
| --- | --- | --- |
| AR-010 (Medium) | Pass 4 fixed `applicationHost?` for the supervisor but missed the same smell one step away: `AgentRunHistoryService` got app-run visibility through `composeCollaboration`'s optional input, which only the studio passes; both history services read it with `?.requireDeletable` / `?? null`. So the standalone host refused the user's delete of an app team run but not of an app agent run | `applicationRunVisibility` required in both history services and the input (named `applicationHost`, SR-008) of `composeCollaboration`; both hosts feed it from their one late application host; standalone-host refusal test (UC-022, UC-003) |
| AR-011 (Low) | "Run rows built by the supervisor" needed a factory from `application-platform`: a back edge into `agent-execution` that §5 forbids | Factory and type move to `run-history/services/application-run-rows.ts` |
| AR-012 (Low) | Citations used the previous principle numbering (overlap check was 18) | Citations renumbered to the current principles (overlap 10, owner headings 6, use cases 1, visible dependencies 13, derived data 14, naming 9, data contract 3) |
| Updated skill | One use-case identity runs through requirements, design, reviews and tests | The design's U1…U22 are renamed to the requirements doc's `UC-001…UC-024`, whose Use Cases table now lists every one (evidence-only) |
| Updated skill | A fixed design mistake goes into the project's own design cases | `DESIGN.md`, "Anti-patterns from this repository": "A second instance of a service told apart by what it was not given" |

Search for the same smell left in the owners SR-005/SR-006 touch (run, executed 2026-12-09: `grep -E "^\s+[a-zA-Z]+\?: "` over the constructor inputs of `agent-run-service.ts`, `team-run-service.ts`, `agent-run-manager.ts`, `agent-run-resource-manager.ts`, `general-process-run-supervisor-input.ts`, both history services, `collaboration-composition.ts`, the scope, `running-agents.ts`, `busy-run-recorder.ts`, then each one's use):

| Found | Use | Verdict |
| --- | --- | --- |
| `peerRunOf?`, `applicationRunOf?` (run services); `applicationHost?` (supervisor); `applicationRunVisibility?` (history services, `composeCollaboration`) | `?.()` / `?? null` | By absence: required (SR-005, SR-006) |
| `platformInputNotices?` (supervisor input; `general-process-run-supervisor.ts:167,193-194`, `?? null`) and `runtimeSwitching?` (`:291`, `?? null`) | both hosts pass them (`build-studio-server.ts:329,331`; `start-standalone-application-host.ts:269,275`) | Required (SR-006): the General profile's `inputPreface`/`lifecycleObserver` are required fields, so the input that fills them is too |
| `inputPreface?`, `lifecycleObserver?` (manager, resource manager) | move into the profile | Required profile fields (SR-003 design) |
| `agentRunManager?`, `metadataService?`, `catalogService?`, `workspaceManager?` and similar (run services, history services) | `?? X.getInstance()` / `?? new X(memoryDir)`: the same process owner the supervisor passes | Existing lookups the change only uses; they never change behavior (they resolve to the one process owner, which after the merge is the only one). Kept, Principle 13 "an older lookup the change only uses stays" |
| `orgContainers?` (supervisor, `:248`, `?? createOrgContainerDirectory(memoryDir)`) | the standalone host has no Orgs | Kept: the default builds the same directory over the same folder; nothing is skipped |
| Create-input fields (`delegatedFrom?`, `projectId?`, `llmConfig?` …), `now?`/`intervalMs?` | data and test clocks | Not collaborators |

## 12. SR-008: Architecture Review Round 5 (ARCH-REV-005, Fail)

| Finding | What was wrong | Change |
| --- | --- | --- |
| AR-014 (Medium) | The planned graph allowed the supervisor (`agent-execution/runtime`) to import the `LateApplicationHost` type from `compositions/late-application-host.ts`, and `compositions/` imports `agent-execution`: a cycle with the composition root (built so at `process-run-supervisor-input.ts:26,66`) | The input is typed `{ applicationRunOf: ApplicationRunOf; runVisibility: ApplicationRunVisibility }` from `runtime-management/domain/application-owned-run.ts` and `run-history/services/application-run-visibility.ts`; the late host satisfies it structurally. Forbidden row `agent-execution`/`agent-team-execution` → `compositions`, asserted by the boundary test |
| AR-015 (1) | The kept `agent-execution` ↔ `run-history` two-way dependency was not recorded | Recorded with its reason; FU-004 to untangle |
| AR-015 (2) | The visibility's registration into the `WorkspaceManager` singleton was not declared | Declared with the other dependencies static imports do not show; its absence fallback is FU-005 |
| AR-015 (3) | Ends named by class only | Every end named by path or module |
| AR-015 (4) | `composeCollaboration`'s input named two ways | `applicationHost` |

## 13. SR-009: Architecture Review Round 6 (ARCH-REV-006, Fail)

| Finding | What was wrong | Change |
| --- | --- | --- |
| AR-016 (Medium) | The change's forward edges `application-orchestration` → `run-history` (the removal `Pick`, `ApplicationRunRows`) closed a two-way module dependency with two existing back edges that sit with the wrong owner: `run-history/services/studio-run-model-config-service.ts:5` imports a port declared inside its implementer (`application-orchestration/services/application-run-ownership-service.ts:15-31`), and `run-history/store/agent-run-metadata-*.ts` read `ApplicationExecutionContext` through `application-orchestration/domain/models.ts:13` | The port (`hasLiveRunOwnership` with its input types) moves to `runtime-management/domain/application-owned-run.ts`, beside the other "which app owns this run" ports; the context type comes from the contracts package; `application-orchestration/domain` is a recorded leaf; forbidden row `run-history/**` → `application-orchestration/services`/`stores`, asserted by the boundary test. The two ports for one fact (`hasLiveRunOwnership` vs `applicationRunOf`/`ownersOfRuns`) stay as they are: FU-006 |

Lesson (also in my semantic memory): before handing off a planned graph, compute which module pairs the planned edges make two-way, not only whether each edge points the right way.

## 14. SR-010: Architecture Review Round 7 (ARCH-REV-007, Fail)

| Finding | What was wrong | Change |
| --- | --- | --- |
| AR-017 (Medium) | SR-009 called `application-orchestration/domain/**` a leaf, checked with `grep -h "^import"`, which misses multi-line imports; two files there import `application-bundles/services` and `application-communication-limits`. A boundary test built as written would fail on today's code | Option 1 of the review: `run-history/**` may import only `application-orchestration/domain/application-execution-producer-projector.ts`; the rest of `application-orchestration/**` is forbidden; the test asserts the projector imports only `@autobyteus/application-sdk-contracts`. Checked with a regex parser over whole files (`from`/`import(` specifiers, multi-line included): the projector imports only the contracts package; after SR-009's moves, the projector is `run-history`'s only import from `application-orchestration` (today's other three: the ownership port and two `models.js` type re-exports, which SR-009 moves) |

Option 2 (move the projector to a module that imports only the contracts package) was not taken: it is cleaner in the graph, but it moves a file read by three modules plus a frozen migration copy (`app-data-migrations/frozen/.../application-execution-producer-projector.ts`, which must not change), for no runtime gain; the file-level allow states the same boundary.

## 15. SR-011: Code Review CRR-003 (CR-004) And Case 12

| Finding | What was wrong | Change |
| --- | --- | --- |
| CR-004 (Medium) | SR-010 kept `run-history/store/agent-run-metadata-store.ts:15` → `application-orchestration/domain/application-execution-producer-projector.ts` as an allowed edge. With the change's forward edges (`ApplicationRunRemoval`, `ApplicationRunRows`) it made `application-orchestration` ↔ `run-history` two-way. Updated Principle 11 asks first whether a backward edge is a need at all: it is not. The projector parses a shape the contracts package owns and is read by `run-history`, `agent-tools` and orchestration; it sat in orchestration only by history | The projector and `APPLICATION_EXECUTION_CONTEXT_KEY` move to `agent-execution/domain/application-execution-context.ts`, beside `agent-run-config.ts`, which carries the context on every run; `agent-execution` reads `ApplicationExecutionContext` from the contracts package (four type imports went through `application-orchestration/domain/models.ts`, a re-export: the second misplaced piece Case 12 names). No new module edge: every importer's module already depends on `agent-execution`. Removed: `run-history` → orchestration, `agent-execution` → orchestration. `agent-tools` → orchestration stays (pre-existing, `models.js` in `agent-tool-mcp-session.ts` and `publish-artifacts-tool.ts`). Checked against the implementation engineer's head graph (`/tmp/ar80/graph/head.json`) |

Not taken: the contracts package (`@autobyteus/application-sdk-contracts`) as the projector's home. It owns the shape, but it is a published SDK package of types; adding a runtime parser is a published-API change with an npm release (DEC-003, RELEASE.md), for no reader outside this server.

Why it took three rounds (ARCH-REV-006, ARCH-REV-007, CRR-003): each round fixed one edge. Case 12's lesson applies: building the module graph once (base vs branch, AST) shows all of them; I now do that before handing off a graph.

