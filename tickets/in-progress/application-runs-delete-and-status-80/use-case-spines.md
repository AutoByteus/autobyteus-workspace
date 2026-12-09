# Use-Case Data-Flow Spines (SR-003)

autobyteus-80, one run machinery for the user's runs and the applications' runs (DEC-007, REQ-010, REQ-011), together with the deletion and status work of SR-002 that stays.

This file is the design's working ground. It lists every use case the merged run machinery serves, draws the data-flow spine of each, then checks ownership across all spines (who owns what, where two spines share an owner, where today two owners own the same thing), derives the dependencies from the spines, maps owners to files, and validates the result twice: does it work (each use case walked against the code), and is it cleaner (compared with keeping two copies, SR-002). `design-spec.md` (SR-003) carries the decisions and points here for the spines, ownership and mapping.

Evidence: `investigation-notes.md`, rows A-01…A-28 and the second and third passes (code citations are there; the main ones are repeated here where a decision rests on them).

## 1. How To Read The Spines

- Arrow chains are in call order. Each node names its governing owner; `[…]` after a node says what it owns or decides at that step.
- **Today** is drawn only where the target differs in a way that matters; otherwise only the target is drawn.
- "Application profile" and "General profile" are the two **run execution profiles** (section 2). "The manager" is the one `AgentRunManager`; "the team manager" is the one `AgentTeamRunManager`.
- Spine IDs continue the design spec's: DS-001…DS-006 are SR-002's (deletion and status, revised for SR-003), DS-007…DS-020 are new.

## 2. The Facts The Spines Carry

The merge adds no stored data. It reads facts every run already records, and it adds one in-memory structure.

| Fact | Where it lives | Written by | Read by (target) | Meaning |
| --- | --- | --- | --- | --- |
| `applicationExecutionContext` (`applicationId`, `bindingId`, `producer`) | agent run config, persisted in the run's metadata | `AgentRunProvisioningService` from the binding (`agent-run-provisioning-service.ts:304`, `:127`); for a team member, the team's callbacks from the team's `applicationBinding` (`team-flat-execution-callbacks.ts:91-99`) | **the manager (profile choice, new)**, artifact relay, agent-tools catalog, standalone eligibility, publication service, **busy-run recorder and run-ID router (exclusion, new)** | This agent run was started for an application's binding. Never changes for the run's life. |
| `applicationBinding` (`applicationId`, `bindingId`) | team run execution tree, persisted with the team | team launch for a binding | team callbacks (members' context), **membership planner (keep members, new)**, **app stop (list the app's teams, new)** | This team run belongs to an application's binding. |
| Run lookup row (run ID → app ID, binding ID) | global lookup store | binding launch / recovery (`application-orchestration-recovery-service.ts:95-100`) | `applicationRunOf` (studio's read-only rule and Stop routing), SR-002's deletion | An **installed** application owns this run now. After the app is removed its runs are ordinary history (732 DEC-016), so this answer can be "none" while the run's own record still says it was started by an app. |
| **Run execution profile** (new, in memory only) | the manager: `general` (always) and `application` (attached by the app platform) | composition (General) and `ApplicationExecutionScope` (Application) | the manager at every activation; the resource manager at attach and release | The rules a run runs with. Chosen from the run's own record: `applicationExecutionContext` present → Application, else General. Not stored: it is derived from the stored fact every time, so it cannot drift from it. |

Run execution profile, its fields (each has a reader):

| Field | Meaning | General profile | Application profile | Read by |
| --- | --- | --- | --- | --- |
| `kind` | which profile | `general` | `application` | manager (admission per profile, listing for app stop and counting) |
| `backendFactories` (six, by runtime kind) | how the run's runtime session is built | built with `integrationRunAccess` (credential proxy), `applicationAgentTools: null`, the General MCP session authority | built with `integrationRunAccess: null`, `applicationAgentTools`, the application MCP session authority | manager `beginActivation` |
| `runSessions` | the run's Agent Tools MCP sessions (deactivate on release) | General authority's ledger | application authority's ledger | manager (failed activation), resource manager (release) |
| `artifactRelay` | delivers a published artifact to the app | none | `ApplicationPublishedArtifactRelayService` (binding reader, delivery sink) | resource manager attach |
| `inputPreface`, `lifecycleObserver` | platform notices with the next input | hand-over, restart reminders, tool list, skills, background tasks, usage limits, agent activity, team change notices | hand-over only | manager (new `AgentRun`), resource manager (release) |

Example (Lead Radar's search run, read from its metadata on a restore):

```json
{ "runId": "lead_radar_agent_7f3c…", "runtimeKind": "codex_app_server",
  "applicationExecutionContext": { "applicationId": "lead-radar", "bindingId": "73f8ba35-…",
    "producer": { "agentRunId": "lead_radar_agent_7f3c…", "displayName": "Lead Radar" } } }
```
→ profile `application`. The same JSON without `applicationExecutionContext` (a run the user started) → profile `general`.

## 3. Use Cases And Their Spines

| Use case | Requirement / scenario | Spines | Kind |
| --- | --- | --- | --- |
| U1 An app starts an agent run | REQ-010; SCN-007 | DS-007 | changed path, preserved outcome |
| U2 An app starts a team run; members talk to each other | REQ-010; SCN-007 | DS-008, DS-009 | changed path, preserved outcome |
| U3 An app's agent calls a tool (app tools yes, integrations no) | REQ-010; SCN-008 | DS-010 | preserved security boundary |
| U4 An app's agent publishes an artifact; the app receives it | REQ-010; SCN-007 | DS-011 | preserved |
| U5 The app sends input; the run comes back after a node restart | REQ-010; SCN-010 | DS-012 | preserved |
| U6 The app stops its run; the user presses Stop on an app's run | REQ-010; SCN-009 | DS-013 | preserved |
| U7 The user stops an app (Stop in the app list) | REQ-010; SCN-009 | DS-014 | preserved |
| U8 The app platform stops (server shutdown); the user's runs are not touched by it | REQ-010; SCN-009 | DS-015 | preserved |
| U9 The user starts and uses his own agent or team run | REQ-010 preserved | DS-016 | preserved, regression guard |
| U10 A team definition changes: the user's teams follow, an app's teams keep their members | REQ-010; SCN-012 | DS-017 | preserved |
| U11 Node restart: restart reminders and resume cover the user's runs only | REQ-011; SCN-010 | DS-018 | preserved |
| U12 A user's agent messages a run by ID or lists running agents: never an app's run | REQ-011; SCN-011 | DS-019 | preserved |
| U13 Settings: a runtime update waits for the app agents using it; a workspace in use by an app run is not removed | REQ-010 | DS-020 | preserved (runtime) / corrected (workspace) |
| U14 The user opens an app's agent run: real status, live, read-only | REQ-005, REQ-007 | DS-001 | the bug fix |
| U15 Runs list status of an app's run | REQ-006 | DS-002 | the bug fix |
| U16 Team view of an app's team | REQ-006 | DS-005 | the bug fix |
| U17 Lead Radar deletes a search | REQ-003, REQ-004 | DS-003 | feature |
| U18 An app deletes a binding and its runs | REQ-001, REQ-002 | DS-004, DS-006 | feature |
| U19 The standalone application host runs an app | REQ-010; SCN-013 | DS-007…DS-015 in that host | preserved |

### U1 — DS-007: an app starts an agent run

Today: `… ApplicationExecutionScope.createAgentRun → scope's own AgentRunService → scope's own provisioning → scope's own lifecycle → scope's own AgentRunManager (factories without integrations) → scope's own registry and resource manager`. The run is live only in the scope.

Target:

`App backend (context.agentExecution.startAgent) → engine capability handler → ApplicationOrchestrationHostService.startAgent [binding ownership, launch request] → ApplicationRunBindingLaunchService.startAgentRunBinding [binding record] → ApplicationExecutionScope.createAgentRun [admission of the app platform: open/quiesced] → AgentRunService (application instance) .createAgentRun [prepare → activate; no owner routing] → AgentRunProvisioningService.prepareAgentRun [writes applicationExecutionContext into config and metadata] → StandaloneAgentRunLifecycleService.activateRunAgent [per-run transition lane] → AgentRunManager.beginActivation [profile = Application, from config.applicationExecutionContext; Application admission open] → Application profile backend factory [runtime session with app tools, no integrations, app MCP session] → AgentRunActivationRegistry claim/prepare/publish [the one live-run index] → AgentRunResourceManager.attach(run, profile) [file changes, app relay, memory recorder, stream sequence, work journal] → binding ATTACHED → run live in the one manager`

Owner of the decision "which rules": `AgentRunManager` (one rule, `profileKindOf(config)`), at the one place every activation passes.

### U2 — DS-008: an app starts a team run

`App backend (startAgentTeam) → capability handler → ApplicationOrchestrationHostService.startAgentTeam → ApplicationRunBindingLaunchService.startAgentTeamRunBinding → ApplicationExecutionScope.createTeamRun → TeamRunService (application instance) .createTeamRun [admits agent_team definitions only] → AgentTeamRunManager.createTeamRun [tree with applicationBinding; registers the root in the process root directory, as today] → FlatTeamExecutionFactory → member: ConfiguredAgentExecutionFactory → team callbacks.applicationExecutionContext(member) [from the tree's applicationBinding] → AgentRunManager.beginActivation [profile = Application] → … as DS-007 from the factory on`

DS-009 (bounded local, inside the team root, unchanged): `member A send_message_to(recipient_address "/writer") → dispatcher → member's team context deliverLogicalMessage → RootTeamRun → TeamCommunicationStore (the one store) → member B's input`. Unchanged by the merge; the store becomes the process one, which the studio's team view projection already reads (`team-communication-projection-service.ts:35`).

### U3 — DS-010: an app's agent calls a tool

`Runtime session (built by the Application profile's factory) → agent-tools MCP endpoint (/mcp/agent-tools/:sessionId) → AgentToolMcpSessionRegistry → session of the application authority [capabilities: applicationAgentTools, the app's publisher] → AgentToolMcpCatalog [app routes when the run's applicationExecutionContext and the capability are present, agent-tool-mcp-catalog.ts:116] → app tool call lane → app backend`

Integrations: the Application profile's factories were built with `integrationRunAccess: null`, so the runtime environment carries no integration variables (`codex-thread-bootstrapper.ts:221`, `claude-session-query-options.ts:51`, `autobyteus-agent-run-backend-factory.ts:449` all read `this.integrationRunAccess`). No per-call check exists or is needed: the boundary is which factory built the session, chosen once by DS-007's rule.

### U4 — DS-011: artifact publication reaches the app (return/event spine)

`App agent publishes (publish_artifacts tool) → application authority's publisher (PublishedArtifactPublicationService, Application profile instance) [projection, snapshot; the one live-run index] → ARTIFACT_PERSISTED on the run → Application profile's artifact relay (attached by the resource manager) [binding lookup] → delivery queue → app backend (onArtifact)`

General runs: General publisher instance, no relay (today: a stub relay that never delivers, removed).

### U5 — DS-012: the app sends input; the run comes back after a restart

`App backend (sendInput) → ApplicationOrchestrationHostService.sendRunInput → ApplicationExecutionScope.postAgentInput → AgentRunService (application instance) .resolveAgentRun [live? else restore] → StandaloneAgentRunLifecycleService.activateRunAgent → AgentRunManager.beginActivation (restore) [config from metadata carries applicationExecutionContext → Application profile] → … → run.postUserMessage`

Team: `scope.postTeamInput → TeamRunService (application instance) .resolveActiveTeamRun → AgentTeamRunManager restore [stored tree with applicationBinding; planner keeps members] → members as DS-008`.

At node startup nothing restores an app's run: app bindings are only re-observed (`application-orchestration-recovery-service.ts:95-112`), and the node's restart resume skips app runs (DS-018).

### U6 — DS-013: Stop of one app run

App's Stop: `App backend (terminate) → ApplicationOrchestrationHostService.terminateRunBinding → endRunBinding → ApplicationExecutionScope.terminateAgentRun → AgentRunService (application instance) .terminateAgentRun [no owner routing; not a root] → AgentRunManager.terminateAgentRun → release (resource manager with the run's profile) → history recordRunTerminated → binding TERMINATED`

User's Stop in the app run's view (unchanged): `Run view Stop → AgentRunService (studio instance) .terminateAgentRun → applicationRunOf(runId) [installed app owns it] → owned.terminate() → host terminateRunBinding → … as above`. The two instances exist because this routing is the studio's policy and would loop if the app used it.

### U7 — DS-014: the user stops one app

Unchanged: `App list Stop → ApplicationRunControlService.stop(appId) → event dispatch suspended → tool calls drained and closed for the app → for each non-terminal binding of the app: host endRunBinding(…, "application_stopped") → DS-013 → worker stopped`. Only that app's runs end (per-app separation rests on bindings, not on managers).

### U8 — DS-015: the app platform stops

Today: `ApplicationPlatformLifecycle.stop → executionLifecycle.quiesce (scope blocks new sessions) → … → executionLifecycle.close → ApplicationExecutionShutdownCoordinator.stopAllRuns (the scope's team manager, then its agent manager) → scope's MCP authority close`.

Target: `ApplicationPlatformLifecycle.stop → ApplicationExecutionScope.quiesce [application authority blocks new sessions; manager and team manager close Application admission] → … → ApplicationExecutionScope.close → ApplicationExecutionShutdownCoordinator.stopApplicationRuns [team manager: live team runs whose tree has applicationBinding, stopped first; then manager: live runs of the Application profile] → application authority close → manager.detachApplicationProfile`. The user's runs keep running; the process's own close stops them later as today.

Bounded local spine (manager): `closeActivationAdmission(kind) → beginActivation refuses that kind → listActiveRuns(kind) → terminate each`.

### U9 — DS-016: the user's own run (regression guard)

`Studio (GraphQL/stream) → AgentRunService (studio instance) → provisioning [no applicationExecutionContext] → standalone root (eligible) or lifecycle → AgentRunManager.beginActivation [profile = General] → General factories (integrations, no app tools) → registry → resource manager (General: no relay, all notices)`. Same as today except that the manager now picks the profile instead of being the General one. Teams: `TeamRunService (studio) → AgentTeamRunManager [tree without applicationBinding: follows its definition]`.

### U10 — DS-017: a team definition changes

`Definition saved → AgentDefinitionChangeSignal → TeamDefinitionChangeListener [every live team run of the one team manager] → TeamMembershipPlanner.viewFor(tree) [tree has applicationBinding → null: keeps its members] → followLiveTeamRun only for the user's teams → TeamChangeNoticeSource (members of changed teams only)`. Today the app teams were not in the list at all; after the merge the planner's own rule keeps them (replaces `NO_TEAM_DEFINITION_FOLLOWING`).

### U11 — DS-018: node restart, the user's runs only

`Shutdown → BusyRunRecorder.entries [live runs of the manager that are busy and placed in a root, excluding runs with applicationExecutionContext] → busy-run record → next start: RestartResumer.takePreviousSession → reminders → resumeAfterRestart through roots`. Today app team members are excluded only because they live in another manager; after the merge the recorder states the rule (an application's run comes back through its app, DS-012). Running-run recorder: lists roots started by a person (`running-agents-listing.ts:53-54`), already excludes app teams.

### U12 — DS-019: messaging by run ID never reaches an app's run from outside

`User agent send_message_to(target_agent_run_id) → SendMessageToDispatcher → GlobalAgentRunMessageRouter.deliver [own root → cross-run → team-run refusal → live run: target has applicationExecutionContext and is not in the sender's own root → TARGET_AGENT_RUN_NOT_ACTIVE ("not running"), as today] → direct post only to the node's own runs`. App team members reach each other through their team (DS-009), unchanged. `list_running_agents` lists roots started by a person (unchanged). UNK-003: implementation checks `CrossRunMessageDelivery.route` with a test before and after.

Why "not running" and not a new refusal: an app's run is not something a user agent can address today; the answer it gets today is "not running". Keeping the same answer preserves behavior (REQ-011) and reveals nothing about app runs.

### U13 — DS-020: Settings guards

Runtime update: `Settings → runtime update → AgentRuntimeStatus.countActiveAgentRuns(runtimeKind) [the one manager: every live run of that runtime]`. Today it adds the process count and the app scope's count (`agent-runtime-status-composition.ts:47`); the app add-on and `countActiveAgentRuns` on the scope are removed.

Workspace removal: `Workspaces → WorkspaceRemovalGuard [live runs of the one manager and team manager using the workspace]`. Today it misses app runs (`workspace-removal-guard.ts:35-38`); after the merge an app run using the workspace blocks its removal, like any run. A correction that comes with the merge (recorded in requirements as part of REQ-010's "same machinery").

### U14 — DS-001: the user opens an app's agent run (bug fix)

SR-002: the stream handler looked the run up in the General owners, found nothing, showed the snapshot as offline; SR-002 added `NodeLiveRuns` to look in both places.

Target: `Run view → AgentStreamHandler.connect → applicationRunOf(runId) [installed app owns it → read-only session] → AgentRunService (studio).getAgentRun → the one manager [live run, real status at connect] → AgentStreamSequences.follow(runId) [the run has no root; follow by its sequence so a restore while open rebinds] → session bound to the sequence (snapshot + frames, no input state) → … → sequence ends → stopped status`. Commands from this session are refused (`RUN_OWNED_BY_APPLICATION`). No `NodeLiveRuns`, no late live-runs facet.

### U15 — DS-002: Runs list status (bug fix)

`Runs list → RunStatusService.hold → RunStatusEntry.start → applicationRunOf(runId) → own agents → the one manager [current status] + AgentStreamSequences.follow [AGENT_STATUS frames] → RUN_STATUS_CHANGED`. App team runs follow as today through their root's registration (their roots are registered in the process root directory). The status projection (list rows, resume config) reads the one manager and needs no change.

### U16 — DS-005: team view of an app's team (bug fix)

`Team view → AgentTeamStreamHandler.connect → the one team manager .getActiveTeamRun [app teams are in it] → TeamViewSession (live) → … ; commands → applicationRunOf → refused`. History rows: `TeamRunHistoryService → TeamRunLiveProjectionService → the one team manager` (unchanged code; now finds app teams).

### U17 — DS-003 and U18 — DS-004, DS-006: deletion

As SR-002, with one change: the host's check "nothing of this binding is still live" asks the one manager and team manager (through the app port: `ApplicationExecutionScope.isLive(runRefs)`), and the delete safety check (`standalone-run-liveness.ts`) sees app runs because they are in the one manager.

`Lead Radar Delete → confirm → deleteSearch → SearchDeletionService → findByLaunchRequestId → agentExecution.delete(bindingId) → engine protocol → capability handler → ApplicationOrchestrationHostService.deleteRunBinding [end if open → nothing live → AgentRunHistoryService.deleteApplicationRun / TeamRunHistoryService.deleteApplicationTeamRun → lookup rows → binding, member, journal rows → RunningApplicationsFeed.agentActivityChanged] → Lead Radar deletes its rows in one transaction → search-changed`.

### U19 — the standalone application host

Today it builds the General supervisor and the app platform with its own scope copy (`start-standalone-application-host.ts:245-290`). Target: the same composition as the studio: the process run supervisor with the General profile (`integrationRunAccess: null` on this host, as today), and the app platform attaches the Application profile. DS-007…DS-015 hold unchanged.

## 4. Ownership Across The Spines

### 4.1 Owners and what each owns

| Owner | Owns (state, lifecycle, rule) | Spines |
| --- | --- | --- |
| `AgentRunManager` (one per process) | the set of live agent runs (through the registry); **the profile rule** (`profileKindOf(config)`); per-profile activation admission; activation and termination sequences | DS-001, 002, 004, 007, 008, 012, 013, 015, 016, 018, 019, 020 |
| `AgentRunExecutionProfile` (two instances, data) | the rules a run runs with (fields in section 2) | DS-007, 010, 011, 015, 016 |
| `AgentRunActivationRegistry` (one) | live-run index, claim/publish/remove | DS-007, 012, 016 |
| `AgentRunResourceManager` (one) | a live run's attachments, released with the run's profile's sessions and observer | DS-007, 011, 013, 015 |
| `AgentTeamRunManager` (one) | live team roots, restore, follow | DS-005, 008, 012, 015, 016, 017 |
| `TeamMembershipPlanner` (one) | whether and how a team follows its definition (**rule: a team bound to an application keeps its members**) | DS-008, 012, 017 |
| `StandaloneAgentRunLifecycleService` (one) | per-run transition lanes, quarantines, activate/terminate/restore | DS-007, 012, 013, 016 |
| `AgentRunProvisioningService`, metadata, history catalogs, file changes, memory recorder, projection/snapshot stores, publication projection, identity allocators, member context builder, flat team factory, tree and communication stores, token usage (one each) | as today on the General side | all run spines |
| `AgentRunService` — studio instance | the studio's entry and its owner routing (peer → node, installed app → host, eligible → root) | DS-001, 013, 016 |
| `AgentRunService` — application instance | the app's entry; no owner routing (the app is the owner), never a root | DS-007, 012, 013 |
| `TeamRunService` — studio / application instances | same split; application instance admits team definitions only | DS-005, 008, 012, 016 |
| `ApplicationExecutionScope` | the app platform's run port (create, input, observe, terminate, live member, stream attach, artifacts, liveness for delete); **the Application profile's lifecycle** (build, attach, quiesce, close, detach) | DS-004, 007, 008, 011, 012, 013, 015 |
| `ApplicationExecutionShutdownCoordinator` | the stop order of the app's runs (teams first, then agents) | DS-015 |
| Process run supervisor (renamed from `GeneralProcessRunSupervisor`) | composition and lifetime of the one run machinery and the General profile; process close | DS-016, 015 (process close) |
| `ApplicationOrchestrationHostService` | binding sequences: start, input, terminate, end, delete | DS-004, 007, 008, 012, 013, 014 |
| `ApplicationRunControlService` | stopping one app | DS-014 |
| `AgentStreamHandler`, `RunStatusEntry`, `TeamViewSession` | the studio's observation of a run; read-only rule for app runs | DS-001, 002, 005 |
| `BusyRunRecorder` | which runs restart resume covers (**rule: not an application's run**) | DS-018 |
| `GlobalAgentRunMessageRouter` | run-ID message routing (**rule: an application's run is not a target from outside its root**) | DS-019 |
| `AgentToolMcpCatalog`, MCP session authorities (two ledgers, one registry) | tools a session offers; a session's capabilities and lifetime | DS-010, 011 |

### 4.2 Overlap check: what is owned twice today, and by whom in the target

| Concern | Today (owners) | Target (owner) | Effect |
| --- | --- | --- | --- |
| Which agent runs are live | General manager **and** scope manager (and SR-002 would add `NodeLiveRuns` to combine them) | the one `AgentRunManager` | Every studio reader sees app runs; the status bug's cause is gone |
| Which team runs are live | General team manager **and** scope team manager | the one `AgentTeamRunManager` | Team view, team rows, definition listener read one owner |
| Which rules a run gets | implicit: which manager it was created in (the caller chose by calling one copy) | explicit rule in the manager, from the run's own record | One rule, testable; a restore can never pick the other copy |
| A run's transition lanes and quarantines | two lifecycle services (disjoint by accident of routing) | one lifecycle service | No second lane for the same run ID |
| Live file changes | the process `RunFileChangeService` ("the one process owner") **and** the scope's own | one | The studio's file-change view works for app runs |
| Team messages store | General store **and** the scope's | one | The studio's team view shows app teams' messages |
| Artifact projection and snapshot stores | process stores **and** the scope's new ones | process stores | One cache per folder |
| History catalogs, metadata | two instances over one folder (state shared per folder by module state) | one instance | No reliance on module-level state sharing |
| Stopping all app runs | scope coordinator over the scope's managers | scope coordinator over the one managers, filtered by profile / `applicationBinding` | Same outcome; the filter is an explicit rule |
| Runtime count for Settings | process count + scope count | one count | Removes the add-on |
| "App run or not" for observation (studio) | `applicationRunOf` (installed app owns it) | same | Kept: it is a different fact (ownership now), not the run's record (started by) |
| "App run or not" for rules | which copy | `applicationExecutionContext` | Two facts, two meanings, both recorded in section 2 |

Spines that share an owner and need the same answer from it (checked): DS-007/008/012/016 all pass `AgentRunManager.beginActivation`; they need the profile choice to be the same function of the run's record, which it is (one rule, one place). DS-015 and DS-020 both list live runs by profile; one listing method serves both.

## 5. Dependencies Derived From The Spines

Allowed (each follows a spine edge):

- `application-platform/execution` (scope) → the run services' application instances (`AgentRunService`, `TeamRunService`), the managers' narrow reads (`getActiveRun`, `getActiveTeamRun`, `listActiveRuns(kind)`, `listActiveTeamRuns`), `attachApplicationProfile`. Given by the composition root through the platform's build input.
- The manager → profiles (data), registry, memory recorder, input normalizer, run passes. Never → application-platform or application-orchestration.
- Resource manager → each profile's `runSessions`, `artifactRelay`, `lifecycleObserver` (as fields of the profile it is given per run).
- Team manager → membership planner, flat team factory (over the one agent manager), stores.
- Studio views → the one managers (as today) and `applicationRunOf` (as today).
- `BusyRunRecorder`, `GlobalAgentRunMessageRouter` → the run's `config.applicationExecutionContext` (a field of the run they already read).

Forbidden:

- Any code in `application-platform` or `application-orchestration` constructing `AgentRunManager`, `AgentTeamRunManager`, a registry, a resource manager or any run service other than the two application instances (architecture boundary test rewritten to this rule).
- The run machinery (`agent-execution`, `agent-team-execution`) importing application-platform types beyond `ApplicationExecutionContext` (already in `application-orchestration/domain/models.ts`; it moves to `agent-execution/domain` if the import direction check flags it — implementation checks).
- A profile chosen by a caller argument. The caller does not say which rules a run gets; the run's record does.
- Studio commands reaching an app's run (read-only rule unchanged).

Late connection (Principle 16): the Application profile is attached after the process run supervisor exists, because its ingredients (app tools capability, binding reader, delivery sink) are built by the app platform, which needs the run services first (`build-studio-server.ts:256`, `createLateApplicationHost`). Conditions: (1) nothing activates an Application-profile run before the attach: only the app platform creates or restores app runs (DS-007, DS-012), and the node's restart resume skips them (DS-018); the studio's Stop routes to the app host (DS-013); (2) a missing profile fails loudly: `beginActivation` for a run whose record says application throws `ApplicationExecutionUnavailableError` ("The application platform is not running; this run belongs to an application."), never falls back to General; (3) no hidden cycle: the manager does not call the platform; the platform calls the manager.

## 6. Owners To Files

| Owner | File (target) | Change |
| --- | --- | --- |
| `AgentRunExecutionProfile`, `profileKindOf` | `agent-execution/runtime/agent-run-execution-profile.ts` | Add |
| `AgentRunManager` | `agent-execution/services/agent-run-manager.ts` | Modify: options take `general` profile; `attachApplicationProfile`/detach; per-kind admission; `listActiveRuns(kind?)`; `beginActivation` chooses profile |
| `AgentRunActivationRegistry` | `agent-execution/runtime/agent-run-activation-registry.ts` | Modify: attach passes the run's profile to the resource manager |
| `AgentRunResourceManager` | `agent-execution/services/agent-run-resource-manager.ts` | Modify: per-run `runSessions`, `artifactRelay`, `lifecycleObserver` from the profile; shared deps unchanged |
| Process run supervisor | `agent-execution/runtime/general-process-run-supervisor.ts` → `process-run-supervisor.ts` (+ `-input.ts`) | Rename and modify: builds the General profile; exposes `attachApplicationProfile` and the application run service instances' ingredients |
| `TeamMembershipPlanner` | `agent-team-execution/membership/team-membership-planner.ts` | Modify: application-bound tree → null; remove `NO_TEAM_DEFINITION_FOLLOWING` |
| `ApplicationExecutionScope` | `application-platform/execution/application-execution-scope.ts`, `-contracts.ts` | Modify: builds the Application profile; uses the shared machinery; liveness for delete |
| Application profile build | `application-platform/execution/application-execution-profile-builder.ts` | Add (replaces the kernel builder): factories, authority, relay, publisher, notices, the two application service instances |
| Kernel builder | `application-platform/execution/application-execution-scope-kernel-builder.ts` | Remove |
| Shutdown coordinator | `application-platform/execution/application-execution-shutdown-coordinator.ts` | Modify: stop application runs of the shared managers |
| Run rows | `application-platform/execution/application-execution-run-rows.ts` | Modify: the process catalogs |
| Platform build | `application-platform/runtime/build-application-platform-runtime.ts`, `application-platform-runtime-contracts.ts` | Modify: receives the run machinery; drops `activeAgentRuns` |
| Compositions | `compositions/build-studio-server.ts`, `standalone-application-host/start-standalone-application-host.ts`, `compositions/agent-runtime-status-composition.ts`, `compositions/restart-resume-composition.ts` | Modify |
| Publication | `services/published-artifacts/published-artifact-publication-service.ts` | Modify: required deps, no silent fallbacks; relay `null` or the app's |
| Relay | `application-orchestration/services/application-published-artifact-relay-service.ts` | Modify: remove `createGeneralProcessPublishedArtifactRelayService` |
| Busy-run recorder | `restart-resume/busy-run-recorder.ts` | Modify: exclusion rule |
| Router | `agent-communication/services/global-agent-run-message-router.ts` | Modify: exclusion rule |
| Studio observation | `services/agent-streaming/agent-stream-handler.ts`, `agent-run-follower.ts`, `agent-team-stream-handler.ts`, `agent-collaboration/execution/run-status-service.ts` | Modify (SR-002's app-run session and status source, without `NodeLiveRuns`) |
| Deletion | as SR-002 (history services, host, stores, feed, protocol, SDK, web, Lead Radar) | as SR-002 |
| Boundary tests | `tests/architecture/application-framework-boundaries.test.ts`, `tests/unit/application-platform/application-platform-runtime-isolation.test.ts`, `application-execution-scope-kernel-builder.test.ts` | Rewrite to the new rule / remove with the kernel builder |

## 7. Validation

### 7.1 Does it work (each use case walked)

| Use case | Walk | Evidence | Open check for implementation |
| --- | --- | --- | --- |
| U1 | Provisioning writes the context before activation; the manager reads it at `beginActivation` from `config` | `agent-run-provisioning-service.ts:304`; `agent-run-manager.ts:141-160` reads `config` first | — |
| U2 | Members get the context from the tree's binding before their activation | `team-flat-execution-callbacks.ts:91-99`, `flat-team-agent-execution-handle.ts:172` | A member activation without callbacks (none in production; tests) |
| U3 | Integration access is a constructor input of each factory; the Application profile's factories get `null` | `application-execution-scope-kernel-builder.ts:148-155` today; same call in the profile builder | Test per runtime: an app run's session env has no integration variables |
| U4 | Relay attaches per run from the profile; publication instance per authority | `agent-run-resource-manager.ts:94`; `build-studio-server.ts:277-283`, kernel builder 141-146 | — |
| U5 | Restore reads metadata including the context; the manager picks Application | `agent-run-metadata-store.ts`, provisioning 127 | Restore of a run whose app platform is not attached throws (test) |
| U6 | App instance has no owner routing; studio instance routes to the host | `agent-run-service.ts:161-164` | — |
| U7 | Per-app stop uses bindings, independent of managers | `application-run-control-service.ts:59-61` | — |
| U8 | Stop lists runs by profile / binding; teams first | coordinator today (team then agent) | User runs untouched by platform stop (test) |
| U9 | No context → General; General factories as today | `general-process-run-supervisor.ts:166-188` | Existing suites stay green |
| U10 | Planner gets the tree; returns null for app teams | `team-membership-planner.ts:47` | Test: app team keeps members on a definition change |
| U11 | Recorder reads each live run; rule on its config | `busy-run-recorder.ts:85-92` | Test: app team member busy at shutdown is not recorded |
| U12 | Router reads the target run; rule on its config | `global-agent-run-message-router.ts:157-175` | UNK-003 test before/after |
| U13 | One manager counts all; guard lists all | `agent-runtime-status-composition.ts:24,47`; `workspace-removal-guard.ts:35-38` | — |
| U14–U16 | Studio readers find app runs in the one managers; app sessions follow by sequence and refuse commands | A-01…A-09 (cause); A-03 (sequences process-wide) | SD-01 turned into a server test |
| U17–U18 | SR-002's deletion; liveness through the one managers | SD-02 | — |
| U19 | Standalone host already builds both; it attaches the profile instead | `start-standalone-application-host.ts:245-290` | Standalone lifecycle suite |

### 7.2 Is it cleaner (compared with SR-002, keeping the copy)

| Measure | SR-002 (keep the copy, add a combined view) | SR-003 (one machinery, two profiles) |
| --- | --- | --- |
| Owners of "which runs are live" | 2 managers + `NodeLiveRuns` + the late `liveRuns` facet | 1 manager, 1 team manager |
| Copies of run services over the same memory folder | about 27 owners twice | 2 policy instances (`AgentRunService`, `TeamRunService`) with no own state; everything else once |
| Studio readers that must know apps exist to see their runs | 5 changed to ask `NodeLiveRuns`; about 8 more still blind (file changes, team messages, artifacts, background tasks, workspace guard, run events, runtime count…) | 0: they read the one manager |
| Places that decide a run's rules | implicit (which copy the caller used) | 1 rule (`profileKindOf`) + 1 team rule (planner) |
| Readers that must exclude app runs | 0 (they are elsewhere) | 2 explicit rules (busy-run recorder, run-ID router) and the planner rule — stated, tested |
| Code removed | none | kernel builder (383 lines), `NO_TEAM_DEFINITION_FOLLOWING`, the stub relay, the app runtime add-on, the scope's `countActiveAgentRuns`, silent fallbacks in the publication service |
| Code added | `NodeLiveRuns`, scope live-runs facet, late host field | profile type and rule, attach/detach, per-kind admission/listing, 2 exclusion rules, profile builder |
| Size / risk | Large / High | Large / High (wider: run creation path of every run) |

Conclusion: SR-003 has fewer owners, one rule instead of an implicit choice, and fixes the whole class of "studio reader blind to app runs" instead of five instances. Its cost is that three readers must now state an exclusion that the split gave for free; those rules are named, owned and tested. The security boundary stays structural: an app run's session is built by factories that never had integrations.
