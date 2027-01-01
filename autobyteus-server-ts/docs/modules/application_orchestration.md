# Application Orchestration

## Scope

Owns application-authored runtime orchestration after an application backend is running: list available execution resources, start bound agents and teams, persist durable run bindings keyed by app-owned `launchRequestId`, route live input/termination to those bindings, append runtime lifecycle events to the durable journal, dispatch those lifecycle events back into application event handlers with at-least-once semantics, relay published-artifact events live to bound applications, expose published-artifact reads for in-scope apps, rebuild run lookups on restart, and gate live traffic until startup recovery completes.

## TS Source

- `src/application-orchestration`
- `src/application-platform`
- `src/startup/agent-tool-loader.ts`
- `src/compositions/build-studio-server.ts`
- `src/compositions/build-standalone-application-server.ts`

## Main Service And Supporting Owners

- `src/application-orchestration/services/application-orchestration-host-service.ts`
- `src/application-orchestration/services/application-run-binding-launch-service.ts`
- `src/application-orchestration/services/application-execution-resource-resolver.ts`
- `src/application-platform/launch-configuration/application-launch-configuration-service.ts`
- `src/application-platform/launch-configuration/application-launch-resource-baseline-builder.ts`
- `src/application-platform/launch-configuration/application-launch-host-capability-validator.ts`
- `src/application-platform/launch-configuration/application-portable-launch-config-policy.ts`
- `src/application-orchestration/services/application-run-observer-service.ts`
- `src/application-orchestration/services/application-bound-run-lifecycle-gateway.ts`
- `src/application-orchestration/services/application-execution-event-ingress-service.ts`
- `src/application-orchestration/services/application-execution-event-dispatch-queue.ts`
- `src/application-orchestration/services/application-execution-event-dispatch-service.ts`
- `src/application-orchestration/services/application-orchestration-recovery-service.ts`
- `src/application-orchestration/services/application-orchestration-startup-gate.ts`
- `src/application-orchestration/services/application-published-artifact-relay-service.ts`
- `src/application-orchestration/services/application-published-artifact-delivery-queue.ts`
- `src/application-orchestration/services/application-published-artifact-delivery-service.ts`
- `src/application-orchestration/stores/application-launch-override-store.ts`
- `src/application-orchestration/services/application-launch-save-service.ts` (Save, Reset and a chat's pick, autobyteus-98)
- `src/application-orchestration/services/application-run-binding-continuation-service.ts`
- `src/application-orchestration/services/application-saved-launch-switches.ts` (one conversation's switch for a Save)
- `src/application-orchestration/stores/application-run-binding-store.ts`
- `src/application-orchestration/stores/application-run-lookup-store.ts`
- `src/application-orchestration/stores/application-execution-event-journal-store.ts`
- `src/application-orchestration/stores/application-stop-marks-store.ts` (record C, autobyteus-732)
- `src/application-orchestration/services/application-run-control-service.ts` (Enter and Stop)
- `src/application-orchestration/services/application-agent-activity-service.ts` (Agent activity)
- `src/application-orchestration/services/running-applications-feed.ts` (`/ws/applications/running`)
- `src/application-orchestration/services/application-run-owners.ts` (which installed app owns a run or folder)
- `src/application-platform/execution/application-execution-scope.ts`
- `src/application-platform/execution/application-execution-scope-contracts.ts`
- `src/application-platform/execution/application-execution-profile-builder.ts` (the Application execution profile the scope attaches to the process run manager, autobyteus-80)
- `src/application-platform/execution/application-execution-shutdown-coordinator.ts`
- `src/application-platform/runtime/create-application-orchestration-services.ts`

## Authority Boundary

- The generic Applications host no longer owns platform-level `applicationSession` creation, retained session snapshots, or execution-mode orchestration.
- Application backends own the decision to start runtime work by calling `context.agentExecution.startAgent(...)` or `startAgentTeam(...)` from inside the application worker.
- `launchRequestId` is an app-generated, non-empty correlation identifier for one launch request. The platform persists and echoes it, while business identity stays in app-owned state. It supports recovery lookup and is not an idempotent-start guarantee.
- Runtime-originated artifact publication is a runtime-wide concern owned by the shared published-artifact subsystem. Application orchestration does not validate the tool payload or persist artifact truth; it only relays bound-run `ARTIFACT_PERSISTED` events and exposes reads through `context.publishedArtifacts`.
- Lifecycle journals are authoritative for `RUN_STARTED`, `RUN_TERMINATED`, `RUN_FAILED`, `RUN_ORPHANED`, and, since autobyteus-752, the computer families `COMPUTER_READY` and `COMPUTER_REMOVED`. Published artifacts do not append a second `ARTIFACT` journal family.
- Recovery and startup gating are first-class owners. Callers should not bypass them with ad hoc resume logic.

## Named Backend Context Capabilities

`ApplicationHandlerContext` exposes three orchestration capabilities, plus the application's computers:

- `agentExecution.startAgent(...)`, `startAgentTeam(...)`, `sendInput(...)`, `terminate(...)`, `delete(...)` (autobyteus-80), `reopen(...)` and `shutDownIfIdle(...)` (autobyteus-789), optional `switchModel(...)` and `continueTurn(...)` (autobyteus-844), `get(...)`, `list(...)`, and `findByLaunchRequestId(...)`
- `agentResources.listAvailable(...)` and `getConfigured(...)`
- `publishedArtifacts.list(runId)` and `readRevision({ runId, revisionId })`
- `computers.list()` and `computers.remove(computerId)` (autobyteus-752; the engine's `computers` capability, served by `ApplicationComputerService`; see [computers.md](./computers.md#computers-for-applications))

`agentResources.listAvailable(...)` returns both:

- bundled application resources discovered from the owning bundle (`source = bundle`), and
- shared agent / team definitions that remain visible to the application (`source = shared`).

`agentResources.getConfigured(slotKey)` resolves one manifest-declared entry after validating that the entry exists for the application and that its default (always the application's own agent or team, `source = bundle`) still resolves. The resource is always that own agent or team; the user's saved run settings are overlaid on its defaults (autobyteus-774).

This read-time validation is authoritative: an invalid manifest default fails here before app launch code can call `startAgent(...)` or `startAgentTeam(...)`.

`startAgent(...)` and `startAgentTeam(...)` require:

- an app-owned `launchRequestId`,
- a concrete `executionResourceRef` (`bundle` or `shared`, `AGENT` or `AGENT_TEAM`),
- launch configuration for the matching runtime kind, and
- optional `initialInput`.

The orchestration host validates the resource choice and explicit start kind, launches the underlying agent/team run, persists one durable binding together with `launchRequestId`, registers lifecycle observation, optionally forwards the initial input only after the synthetic `RUN_STARTED` event path is appended, and returns the binding summary. Runtime skill exposure still comes from the selected agent/team definitions: agent starts and each team leaf member use configured skills only, and `GLOBAL_DISCOVERY` values in app-authored inputs are rejected rather than normalized into broader access.

Team-member selection and runtime dispatch keep public logical identity and private runtime identity distinct. `ApplicationAgentTargetAddress` is exactly `{ bindingId, memberAddress }`: `null` selects the bound Agent or Team root, while a canonical rooted address such as `/tutor` selects one configured Team member. `ApplicationAgentTargetAuthorizationService` is the sole binding/member-to-physical translator. It reads and authorizes the binding once, resolves the exact Agent/Team run IDs, and returns one frozen descriptor containing the public address, binding evidence, and private scope-owned runtime target. Input and streaming consume only that resolved runtime target; they do not reinterpret the public address or reload the binding. Launch-time `initialInput.targetMemberAddress` follows the same binding-owned member projection before runtime dispatch.

Application Team binding members and execution producers omit the redundant application-role `runtimeKind`; their enclosing `AGENT_RUN` / `TEAM_RUN` subject supplies that role. The persisted physical Team-member row retains its private non-null storage constant. Provider and launch runtime kinds remain unchanged.

**A binding's members are its run's current ones** (autobyteus-87). An application's Team run follows its Team
definition ([Agent Team Execution](./agent_team_execution.md#membership-follows-the-definition)). The run reports its
members to the binding's observer when it is attached and after each change; the observer, the binding's one writer
while the run is open, stores them and replaces the binding's lookups. The members that left are kept apart in
`formerMembers`, each with its run ID and the address it had (absent means none, so an older record is read as before):
their runs stay the application's for ownership, published artifacts, memory and deletion (`bindingRunIds`), but they
are not in `members`, and input to one is refused like any address the team does not have. Addresses are unique only
within `members`; no run is in both lists. The public binding carries both lists, because an application has to tell
whose a file or a computer is, also when its member left while it was still working: `applicationMemberOfRun(binding,
agentRunId)` in the SDK contracts is the one lookup, used by the computer event relay, Brief Studio and Socratic Math
Teacher. A page connected to the whole team hears a member that joined after it connected: a producer is named from the
event's own member.

`publishedArtifacts.list(runId)` and `readRevision({ runId, revisionId })` provide application-owned read access to the shared published-artifact store after validating that the requested run still belongs to the calling application. These reads are for application/runtime consumers such as Brief Studio and Socratic reconciliation; the current web Artifacts tab is not a consumer of this API.

### Continuing a binding: reopen and idle shutdown (autobyteus-789)

`ApplicationRunBindingContinuationService` owns both orders; the host's `reopenRunBinding` and `shutDownRunBindingIfIdle`
are thin entries (startup gate, `requireApplicationActive`). Neither writes a status itself: the observer writes
ATTACHED, the terminal transition service writes TERMINATED.

- **Reopen** (`agentExecution.reopen(bindingId)`): a TERMINATED binding's run is restored through its owner's restore that
  reports its reason (agent `restoreAgentRun`, which rethrows; team `restoreForInput`, whose refusal becomes an error with
  its text), then observed again with `attachBinding(binding, { awaitInitialAttached: true })`, which waits until ATTACHED
  is persisted and appends no `RUN_STARTED` (the app asked). ATTACHED, TERMINATING and FAILED bindings are answered as
  they are. A failed restore rejects `ApplicationAgentTargetError` code `RUN_NOT_RESTORED` with the node's text; an
  unknown or ORPHANED binding, or a run that ended again before it was observed, rejects `TARGET_NOT_AVAILABLE`. The
  binding then stays TERMINATED.
- **Idle shutdown** (`agentExecution.shutDownIfIdle(bindingId)`): an ATTACHED or FAILED binding's run ends only when its
  owner prepares its termination because it is quiet (agent: `AgentRunService.prepareIdleShutdownAsOwner` over
  `AgentRunManager.tryPrepareAgentRunTerminationIfQuiescent`; team: `TeamRunService.prepareIdleShutdownAsOwner` over
  `RootTeamRun.tryPrepareShutdownIfQuiet`, the first half of the delegated Team's `shutDownIfQuiet`). Order: prepare →
  detach the observer → finish (an accepted finish is recorded in the history catalog as the owner's Stop records it) →
  terminal transition TERMINATED with reason `idle_shutdown` (`endedWhileWorking: false`). Before `finish`, a failure
  cancels the preparation, observes the run again and rethrows; after it, a finish that is not accepted is followed by
  the owner's Stop, and the transition is written either way. Not quiet or not active: nothing changes,
  `{ shutDown: false }`.
- **A change of the runtime's account** does not end a binding: its run is stopped and started again at once, and the
  binding and its event stream follow the run ID ([Runtime accounts](agent_runtimes.md#runtime-accounts)).
- **One operation at a time per binding:** `ApplicationBindingOperationQueue` (one instance, built in
  `create-application-orchestration-services.ts`) runs a binding's `sendRunInput`, reopen, idle shutdown, terminate, end
  and delete as well as model change and continuation one after another, so an idle shutdown never runs between
  an admitted input and its turn.
- **Model change** checks the observed launch and, for a card, that its failure is still open. A live single agent
  must be quiet, and is switched without its binding ending (`switchBoundRunInPlace` with `idle`: stop, commit, start,
  all in one turn of the run's transition lane). Its page and the app's backend are told of no end, unless the new
  runtime does not start: then the binding ends, as after a Save (below). An ended agent only gets the launch committed.
  For a Team, reopen if ended and switch only the named member through the Team's own gate. A header change starts no
  turn. A successful pick is saved in Configure (below).
- **A new session or the same one** is the run's own switch rule. Another agent runtime starts a new session, and so
  does another model of AutoByteus's own runtime that is not known to hold at least the current model's context; only
  such a switch leaves a row ("Agent runtime changed …" or "Model changed …") and gives the next message the hand-over.
  Another model of Codex or Claude, a larger model of AutoByteus's own runtime and a new thinking level keep the session
  and leave no row.
- **Another pick before the next message** depends on whether the switch has happened yet. A live agent has already
  started on the pick, so the next one is a switch of its own, also when it goes back to where it came from: where that
  starts a new session it leaves another row. A stopped agent and a team member switch with their next message, so the
  pending choice is edited: taking it back leaves no row and the old session goes on.
- **Continue** is a separate queued call: reopen an ended binding, then let the run owner claim the failed turn
  and deliver a continuation notice. A second client cannot continue the same failure again. No message is
  replayed, and a committed model change survives a failed continuation.
- **Interrupt** (`interruptRun`, the page's Stop): the authorized ATTACHED or FAILED binding's run is interrupted through
  the run's own `interrupt` (team: the root's member command `kind: "interrupt"`). A team address without a member
  interrupts every member at work as the Team run knows them (`interruptTeam`): the current ones, and those removed or
  replaced while working that are finishing their turn (autobyteus-87). The run stays open.
- **After a replacement** (`takeUpOpenConversationsAgain`, autobyteus-87): reentry asks for the returned application's
  open conversations to be taken up on the version now in place, in two passes, each binding in its queue. First, each
  ATTACHED or FAILED binding whose owner can prepare a quiet end has its observer detached and its run ended. Then each
  one that was ended is read again, restored and observed again, so its agents' texts are read anew (what a continued
  conversation is told [depends on the runtime](./prompt_engineering.md#when-the-texts-are-read)) and its members
  follow the new definition; one stopped in between stays stopped. All are ended before the first is restored because
  a live run holds the workspace's [skill folders](./skills.md) of the old version, and a new run with a skill of the same
  name in another folder could not start. A run that is not loaded or not quiet is left as it is, with no event to the
  app. A restore that fails ends the binding as idle does (TERMINATED, `idle_shutdown`), so a later `reopen` can try
  again. An application that was running was stopped before the replacement and has no open binding.

### A Save reaches the conversations already there (autobyteus-98)

`ApplicationLaunchSaveService` owns a Save or Reset in Configure and a pick in a chat; the host's
`upsertApplicationLaunchOverride`, `removeApplicationLaunchOverride` and `switchConversationModel` are thin entries.

What a switch does, who stops an agent that works and what happens when it fails is the platform's
[standard switch](../design/runtime_switch.md): stop, update, hand over, with no waiting, no way back and nothing
remembered to try later. What is the application's own:

- **Which conversations:** every binding of the application that is not ORPHANED and runs the entry's agent or team; for
  a team, each member separately. One is reached when the effective runtime, model or model settings of its agent or
  member differ before and after the change; a folder change alone reaches none. A saved override that could not be read
  before counts as every one differing; a change that leaves no usable launch switches nothing.
- **When, and to what:** once, at the Save, at most four bindings at once, each in one operation of its binding's queue
  (`switchToSaved` of the continuation service). It reads there what Configure gives that agent or member then, so with
  a second Save, or a pick, during the first the last choice counts everywhere. A conversation already on it is not
  stopped. A member is the one at the entry's address, if it still is the entry's agent: after an update of the
  application it may not be, and a member that joins later starts by the rule for members that join.
- **An agent that works** is stopped (its turn interrupted, for at most 10 seconds, then its runtime released; Codex's
  release may take 10 seconds more), switched, and told to go on by the platform notice *agent runtime or model change*
  (`runtime-change-notice.ts`, sender `system.runtime_change`), which says that its previous turn did not finish, when
  it was in one, and that its background tasks were stopped. Its pages are told before the notice, so they show the new
  launch while the continued turn runs. Another runtime's agent gets the hand-over in front of it. It *works* when its
  status is `initializing` or `running`, or a background task of it runs; Codex reports none, so it is asked for one
  second (`conversationRuns.workOf`), and no answer counts as none. A single agent's steps are one turn of its run's
  lane (`switch-bound-run-as-owner.ts`); a member's are one gated Team save (`updateSelections` with `mayStop: "all"`),
  which stops this member only.
- **A single agent whose run the switch leaves down** (its new runtime did not start, or nothing was saved and the one
  it had did not start again) has its binding ended in the same operation, also a FAILED one: observer detached,
  TERMINATED with reason `runtime_terminated`, then its pages told. Nobody else ends a failed binding, and a chat brings
  back only an ended conversation. The next message or Continue reopens it and shows why it cannot start. A team's
  binding is not ended, its Team lives on; neither is one whose run could not be stopped, or was down before a switch
  that was refused.
- **The answer** of `PUT` and `DELETE` is the configuration view plus `conversationSwitches`
  (`ApplicationConversationSwitches` of `@autobyteus/agent-presentation-contracts`): conversations `switched`, and,
  counted by reason, `notStarted` (saved for them, but the new runtime did not start) and `notSwitched`.
- **A pick in a chat** that switched its conversation is saved as the choice of that agent or member, with everything
  else of the saved override kept, and reaches the application's other conversations like a Save. Unlike Configure's
  Save, this save does not check whether the models can be used now: the switch has just accepted the picked one, and
  another member's model, or the team's shared one, may be down, which is often why the person picks. Configure shows
  such a model as it does at any time, and a new conversation still needs every model usable. The pick stands when
  saving it fails.
- **An open page** of a switched conversation is told by a `TURN_COMPLETED` with no turn, unless a turn of it is open
  (see [Application communication model](application_communication_model.md)).

## Resource Configuration And Availability

The application-platform launch-configuration boundary owns portable package
defaults and optional Studio overrides for manifest-declared
`executionResourceSlots[]`. An entry is `{ slotKey, defaultExecutionResourceRef }`
and the default names the application's own agent or team; the user changes its
run settings, never which agent or team is used (autobyteus-774). Older entries
may carry other keys (`name`, `required`, `supportedLaunchConfig`, ...); the
reader ignores them. Every slot view names the resource (`resourceName`) and
keeps three meanings separate:

- `packageBaseline`: the bundle-owned resource and complete kind-aware
  launch configuration shipped in the package;
- `savedOverride`: a sparse, host-owned Studio override (run settings only),
  when one exists; and
- `effectiveConfiguration`: the package baseline with a valid saved override
  overlaid on top.

The absence of a saved override means the package baseline is effective. A
saved override that becomes invalid is preserved and surfaced with
`savedOverrideState = INVALID`, issue detail, and no effective configuration;
the platform does not silently repair or delete it. Explicit reset removes the
override and reveals the package baseline again.

Package baselines must be bundle-owned, complete for every entry (every entry
counts toward readiness), and portable across Studio and standalone. Saving an
override re-resolves the current definitions before it stores it, and refuses an
AutoByteus model that cannot be used. Neither saving nor calling a launch
runnable reads a provider key or a sign-in, or asks a runtime (below). Agent
configurations can include
`runtimeKind`, `llmModelIdentifier`, `llmConfig` and `workspaceRootPath`. Team
configurations use shared defaults plus member runtime/model/`llmConfig`
overrides, with `workspaceRootPath` on the shared defaults. Saved members are
matched to the team's current members by address and agent: a member that left
the team, or whose agent changed, is dropped and follows the team; a member
that joined follows the team. A stored row written before autobyteus-774 may
name another team in `resource_ref_json`; the column is no longer read (new
rows write it `NULL`), so the application's own team is used with the row's
run settings.
For an effective saved/seeded model, host validation (the standalone host's
start check, below) resolves the exact current
descriptor through `ModelCatalogService.resolveExactCurrentLlmModel`, rather
than treating the selection-facing offered list as the authority for an
existing value. A Claude `default` omitted as a redundant new choice can
therefore remain a valid effective Agent or Team leaf, with its exact ID and
credential/schema evidence intact. A genuinely missing raw current model still
fails validation; exact-current resolution is not a bypass for a newly changed
model or a silent conversion to a recommended sibling.

Application agent-execution launch inputs carry no skill setting. Every launched
agent or team member uses the skills of its agent definition (`skillScope` /
`skillNames`). A skill-access property still sent by an application bundle
built against the older SDK is not read.

`ApplicationLaunchConfigurationService` is the semantic owner behind the
legacy-named launch-setup routes:

- `GET /applications/:applicationId/execution-resource-configurations`
- `PUT /applications/:applicationId/execution-resource-configurations/:slotKey` (body `{ launchOverride }`)
- `DELETE /applications/:applicationId/execution-resource-configurations/:slotKey`

`PUT` validates and re-resolves current
definitions before storing a sparse override. `DELETE` is the explicit reset
operation. The `GET` view also names the application's own folder for its agents and teams
(`defaultWorkspaceRootPath`, `<data>/applications/<folder name>/workspace`, record L of autobyteus-732): the agent and team
editors show it as the Default folder whether or not a custom folder is saved. Application readiness is reported as `RUNNABLE`,
`INVALID_PACKAGE`, or `HOST_REQUIREMENT_MISSING`; saved-override validity is
reported separately so an invalid override cannot be confused with a missing
package default.

The view is read from this computer's disk: the package, the agent definitions
and the saved run settings. It asks no agent runtime whether it is there, is
signed in or offers a model, and nothing that opens an application does
(autobyteus-68). `RUNNABLE` therefore says that the package and every saved
choice are valid, not that a runtime can run them: the agent's start or its
message says that, with the sentence every other agent gets (a runtime that is
not signed in, a missing key, a Codex that is not installed). In the view,
`HOST_REQUIREMENT_MISSING` means that a saved choice is not valid.

Only the issue's scope decides what quarantines: `PACKAGE` issues are definition
errors and quarantine the application; `HOST_OVERRIDE` and `HOST_CAPABILITY`
issues (a saved run setting no longer works, or this computer lacks something)
never do, so the application stays `ACTIVE` with its setup readable and savable.
A launch while a saved choice is not valid is refused with 409
`APPLICATION_SETUP_REQUIRED`. `HOST_CAPABILITY` issues are not part of the view.
They are raised in two places: Save refuses an AutoByteus model that cannot be
used, and the standalone host's start asks
`ApplicationLaunchHostCapabilityValidator` about every entry
(`ApplicationDefinitionRuntimeReadiness`, for selected applications only) and
fails on what it reports, because that host has no Settings page where a person
could sign in.

Application backends still keep business launch timing app-owned. They consume
the resolved effective configuration through the shared helpers in
`@autobyteus/application-backend-sdk` to build the concrete runtime launch
input each app needs.

Each `ApplicationPlatformRuntime` owns one private `ApplicationExecutionScope`.
The scope owns no run machinery: the applications' runs live in the process's
one `AgentRunManager` and `AgentTeamRunManager`, built by the
`ProcessRunSupervisor`, which hands the platform `ApplicationRunAccess` (the run
services, reads, rows, publisher and the profile attach). `ApplicationExecutionScope.create(...)`
builds the Application execution profile (`buildApplicationExecutionProfile(...)`:
the app's provider factories, the scoped Agent Tools authority, the artifact
relay and the lifecycle observer) and attaches it through
`ApplicationRunAccess.attachApplicationProfile` in the platform build, before
binding recovery restores any application run; it detaches the profile when it
closes, after which an application's run cannot be activated. The runtime
exposes only the scope's frozen `agentExecution`, `teamExecution`, `streaming`,
`artifacts`, `memory`, `toolReadiness`, and `lifecycle` capabilities to
orchestration.

`ApplicationRunBindingLaunchService` remains the business-demand boundary that
creates a new agent or team run through those capabilities; startup recovery
only restores runs represented by recorded nonterminal bindings. Construction
failure detaches the profile and closes the authority. Shutdown quiesces new
work, stops the application team runs (which stop their members) before the
remaining application agent runs, closes the scoped Agent Tools authority, and
then detaches the profile; the user's runs keep running. A user's run is built
with the General profile from its record, so it cannot inherit the application
publication capability or application-local definition state.

`ApplicationAvailabilityService` owns app-scoped liveness for applications discovered by the bundle layer:

- `ACTIVE` means the application can serve backend and orchestration traffic,
- `QUARANTINED` means the bundle currently has diagnostics, or the application is persisted-only after package removal/temporary disappearance, and backend/orchestration entrypoints reject with availability detail, and
- `REENTERING` means one repaired application is being resumed without restarting unrelated applications, while backend/context-capability admission remains blocked behind retryable availability detail.

`POST /rest/applications/:applicationId/backend/reload` triggers app-scoped reload-and-reenter; a package reload reenters the package's applications the same way (a package replaced or reloaded first stops those that run, see [Applications](./applications.md#package-source-presentation)). Both reloads are refused, before anything is stopped, when the application's package folder cannot be read: the route answers `409` with `APPLICATION_PACKAGE_REFUSED` and a text that names the folder. An application the catalog does not list (the node started without the folder) is answered as before, `QUARANTINED`. Removing the package works without the folder and forgets the keys, link trust and computers of every application of the package, the stored ones too. A successful reentry (`ApplicationReentryService.recoverParticipants`), in the same order as startup:

- marks the application `REENTERING` immediately,
- stops any pre-existing application worker before the repaired bundle returns to service; a stop always leaves the worker `stopped`, including a worker that had crashed (`failed`), so a reentry also resets a crashed worker,
- reruns binding recovery for that one application,
- then takes its open conversations up again on the version in place (above),
- then restores `ACTIVE` with the worker still `stopped`,
- then resumes pending-event dispatch (dispatch runs only for an `ACTIVE` application), and opens its application tools.

Reentry never starts the worker. The next `ensure-ready`, application tool call or pending event boots a fresh worker from the repaired bundle, so the worker's own host calls on start (for example Brief Studio's) are admitted. An application with a definition error after the catalog change (a package-scope launch issue, or a failed definition check) is quarantined with readiness's reason, `Application setup is required: <diagnostics>`, the same text startup uses (`ApplicationDefinitionRuntimeReadiness.getSetupRequiredDetail`); after the cause is fixed (for example the package is corrected), a repair returns it to `ACTIVE` without a restart. A host issue is not a definition error: such an application is `ACTIVE` from startup and from every catalog change, and only the standalone host (selected-application mode, no setup page) still fails startup on one.

## Durable Binding And Lookup State

Per-application `platform.sqlite` owns the active orchestration records:

- `__autobyteus_run_bindings`
- `__autobyteus_run_binding_members`
- `__autobyteus_execution_event_journal`
- `__autobyteus_execution_event_dispatch_cursor`

Global run lookup state lives separately under:

- `<app-data-dir>/applications/_global/db/orchestration.sqlite`
- active table: `__autobyteus_application_run_lookup`

That global lookup maps observed runtime `runId` values back to `{ applicationId, bindingId }` so runtime-originated events can be routed to the correct application binding without scanning every app.

The lookup keeps every binding's runs, ended ones too (autobyteus-732, SR-008): a binding's terminal transition no
longer removes its rows, so the run history can tell which installed application owns a run (records G and H in
[Applications](./applications.md#running-stopping-and-the-runs-an-application-starts-autobyteus-732)). It is an index:
`resumeApplication` rebuilds an app's rows from all its binding records in one transaction, then observes only the
open bindings again. `applicationRunOf` answers `null` for an ended binding's runs. A binding's terminal transition also
records, once, how the binding ended (`ended_as`, record D: `FAILED` when the binding was failed at its end, else
`STOPPED` when its run was still working, else `DONE`), which Agent activity shows for an ended binding.

**Deleting a binding (autobyteus-80 UC-002).** `agentExecution.delete(bindingId)` reaches
`ApplicationOrchestrationHostService.deleteRunBinding(applicationId, bindingId)` (engine protocol operation
`agentExecution/delete`, answered `null`). The host looks the binding up in the calling app's own database only, so an
unknown ID and another app's ID are the same: nothing is found and the call resolves. For a found binding, each step is
idempotent and in this order: end it if open (`endBinding`, reason `explicit_delete`); remove its runs through the run
history's application entries (`AgentRunHistoryService.deleteApplicationRun`, `TeamRunHistoryService.deleteApplicationTeamRun`,
the user's removal without the owner refusal; a run with no history row is already deleted); remove the computers its
runs created (autobyteus-752 SR-004: `ApplicationComputerRemoval.removeBindingComputers`, orchestration's own port in
`domain/application-computer-removal.ts`, reason `run_deleted`, no
event; a computer's application is derived from the lookup rows, so they go only after its computers, and one that cannot
be removed rejects the call); delete its lookup rows
(`ApplicationRunLookupStore.deleteBindingLookups`); delete its binding, member and journal rows in one per-app
transaction (`ApplicationRunBindingStore.deleteBinding`, which asks the journal's owner to delete that launch
request's events in the same transaction: `deleteLaunchRequestJournalEvents`); tell `RunningApplicationsFeed.agentActivityChanged`. A removal
the history refuses (the run still live, a run it delegated to still working) rejects the call with its message and
leaves the binding; the binding rows go last, so a later call finishes a partial delete.

The same global database holds the application folders (record A, `__autobyteus_application_folders`) and the user's
stop marks (record C, `__autobyteus_user_stopped_applications`). While an app is marked stopped nothing starts its worker:
lifecycle events wait in the journal until Enter resumes them, and a live published-artifact relay is refused by
`ensureReady` (`APPLICATION_STOPPED`) and logged like any relay failure; the app reconciles through
`publishedArtifacts.list(...)` after Enter.

It also holds link trust (record T, `__autobyteus_application_link_trust`, autobyteus-749):
`ApplicationLinkTrustService` writes it for the owner's link settings, and `ApplicationCatalogTransitionService` forgets
it for applications that leave the catalog (see [Applications](./applications.md#outside-links-autobyteus-749)).

## Application Run Ownership Lease

One run manager runs both the user's and the applications' runs (autobyteus-80
DEC-007; an app's run carries the Application execution profile). Studio must not
infer that a persisted run is editable merely because no live run holds it. `ApplicationRunOwnershipService` exposes one read-only
`hasLiveRunOwnership(...)` port through
`ApplicationPlatformRuntime.hostManagement.runOwnership`; it exposes no
Application manager or mutation method. The port's type,
`LiveApplicationRunOwnershipReader`, lives in
`runtime-management/domain/application-owned-run.ts`, so run history reads it
without importing application orchestration.

The ownership read waits for `ApplicationOrchestrationStartupGate` readiness,
then reconciles the exact run ID with the global lookup and immutable
`applicationId`/`bindingId` provenance stored in Agent metadata or the Team V2
execution tree. It loads the referenced binding, verifies application/binding
identity, and proves that the binding contains the requested Agent, Team root,
or Team member ID. Lookup/provenance disagreement, a missing binding, an
unreadable record, or an unsupported status is an error rather than permission
to edit.

`ATTACHED`, `TERMINATING`, and `FAILED` bindings retain the Application lease,
even when the worker/runtime is temporarily not materialized. `TERMINATED` and
`ORPHANED` release it. Terminal transition persists the binding state before
removing the global lookup, and normal Application input rejects terminal
bindings. Provenance therefore preserves the lock during startup recovery or
lookup rebuild, while a durable terminal state permits later General restore.

`StudioRunModelConfigService` consumes this port for exactly four operations:
Agent/Team resume reads and Agent/Team stopped model-setting updates. It reads
canonical General state first, overlays the active/editability lock for a live
Application lease, and returns `RUN_ACTIVE` with canonical data and no General
write for direct updates. Once the lease is terminal or absent, the unchanged
General per-identity transition lane decides final eligibility. Ownership
failures remain fail-closed as a query error or mutation `INTERNAL_ERROR`.

The agent tool gateway uses a separate check on the same service:
`requireLiveApplicationToolProducer` verifies that the route's producer belongs
to a live binding, `ATTACHED` or `FAILED` (a `FAILED` run can work again, see
[Run failure and recovery](#run-failure-and-recovery)). A `TERMINATING`,
`TERMINATED` or `ORPHANED` binding and a team member that is not live are
refused. Which run may act at a member's address is the Team run's answer, not
the binding's `members`: a member removed or replaced while working keeps the
application's tools until its turn ends
([Leaving](./agent_team_execution.md#membership-follows-the-definition), autobyteus-87).
The gateway's reader type, `ApplicationAgentToolProducerReader`,
lives beside the route identity in `application-agent-tools/domain/application-agent-tool-route.ts`.

## Event Ingress, Dispatch, And Published Artifacts

Runtime-visible lifecycle events use the application-owned orchestration journal, not the removed application-session journal. Published artifacts use the shared published-artifact subsystem and only cross the application boundary through best-effort live relay plus app-owned query/reconciliation.

### Lifecycle ingress

- Runtime lifecycle owners append `RUN_STARTED`, `RUN_TERMINATED`, `RUN_FAILED`, and `RUN_ORPHANED` events through `ApplicationExecutionEventIngressService`.
- The application computer relay (`src/application-computers/application-computer-event-relay.ts`, autobyteus-752) appends `COMPUTER_READY` (`payload: { computerId, kind }`) and `COMPUTER_REMOVED` (`payload: { computerId, kind, reason }`) through `appendComputerEvent`, in the order the computer manager announces them and once the startup gate is ready. `binding` is the owning binding, `producer` the creating run (`displayName`: the team member's name, else `null`). Backend handler keys: `computerReady`, `computerRemoved`. See [computers.md](./computers.md#computers-for-applications).
- Every appended record gets a stable `eventId` plus monotonically increasing `journalSequence`.

### Run failure and recovery

The run's owner reports its lifecycle (`ObservedRunLifecycleEvent`) and `ApplicationRunObserverService` writes it to the
binding. `ObservedRunLifecycle` (`src/runtime-management/domain/observed-run-lifecycle.ts`) holds the rule both reporters
share, for a single agent (`agent-run-lifecycle-observer.ts`) and for a root team (`team-run-lifecycle-observer.ts`):

- `FAILED` is told once for each failure, and the report goes on. It ends only with `TERMINATED`.
- When an agent of a failed run works again, the run counts as `ATTACHED` again: the status is written, the last error
  cleared, and no second `RUN_STARTED` is appended. In a team, one member that works on brings the run back although
  another failed.
- A team member's failures are:
  - a `terminal` `ERROR`, or, where a failed turn has only a passing `ERROR` (the native runtime), the member's `error`
    status after `TURN_FAILED`. Each turn is told once: the reporter remembers the last turns it told
    (`REMEMBERED_TURNS`), so Codex's several errors for one failed turn are one failure;
  - an `ERROR` that names no effect (the Antigravity program ended in a turn, a message that was not sent), each one;
  - a paused compaction (`COMPACTION_BLOCKED`), once for each pause, with the text that says how to retry.

  A `diagnostic` `ERROR` is one the runtime mends and is no failure.
- A single agent's failure is its `error` status, after it worked or after it left an earlier `error` status with a
  reported error.

### Lifecycle dispatch

- `ApplicationExecutionEventIngressService` commits the journal record before it enqueues the application id on the closed `ApplicationExecutionEventDispatchQueue`.
- `ApplicationExecutionEventDispatchService` consumes that coalesced wakeup and drains one application journal in order.
- Delivery semantics are `AT_LEAST_ONCE`.
- Retry backoff doubles from `1s` up to `60s`.
- Missing app-side handlers are treated as acknowledged no-op dispatches by the worker/runtime protocol.
- App-owned event handlers must therefore be idempotent by `eventId`.

### Published-artifact relay and query

- The shared `PublishedArtifactPublicationService` snapshots the requested workspace file, updates the durable projection, and emits runtime `ARTIFACT_PERSISTED`.
- `ApplicationPublishedArtifactRelayService` maps a bound-run `ARTIFACT_PERSISTED` event to one complete command on `ApplicationPublishedArtifactDeliveryQueue`.
- `ApplicationPublishedArtifactDeliveryService` preserves FIFO per run and independent run lanes. For every accepted command it calls `ApplicationEngineLauncher.ensureReady(applicationId)` before `ApplicationEngineController.invokeApplicationArtifactHandler(...)`, so an exited worker is restarted before delivery.
- Live artifact relay is intentionally best-effort. Relay failure logs a warning but does not roll back the published artifact or synthesize retry journal state.
- Applications recover missed deliveries by calling `agentExecution.list(...)`, `publishedArtifacts.list(...)`, and `publishedArtifacts.readRevision(...)`, then applying their own idempotency keyed by `revisionId`.
- For a full overview of how artifact relay, backend notifications, and named context capabilities relate to each other, see [`application_communication_model.md`](./application_communication_model.md).

## Startup Recovery And Gating

The Studio and standalone server assembly roots run orchestration startup recovery
after their HTTP/WebSocket stack is listening:

1. `ApplicationOrchestrationStartupGate.runStartupRecovery(...)` enters the `RECOVERING` state.
2. `ApplicationOrchestrationRecoveryService.resumeBindings()` enumerates all installed applications, reloads nonterminal bindings, rebuilds global run lookups, and reattaches lifecycle observers when possible.
3. Bindings that cannot be reattached are marked `ORPHANED` and a matching lifecycle event is journaled.
4. `ApplicationExecutionEventDispatchService.resumePendingEvents()` resumes pending journal drains without eagerly starting every worker.
5. The startup gate moves to `READY` only after recovery and dispatch resumption succeed.

Live application context-capability calls await this gate before proceeding. Startup recovery also restores the binding/observer state that later published-artifact relay depends on for bound runs.

## Removed Historical Model

The old application-session subsystem is no longer authoritative for current application runtime behavior. The current architecture replaced:

- platform-owned `applicationSessionId` identity,
- GraphQL session bind/create/send-input surfaces,
- `/ws/application-session/:applicationSessionId` snapshot streaming,
- retained host-owned session projections,
- launch-time singular `runtimeTarget` ownership,
- and the old application-journal `ARTIFACT` delivery path plus `eventHandlers.artifact` callback shape.

See [`application_sessions.md`](./application_sessions.md) only for the historical redirect note.

## Related Docs

- [`applications.md`](./applications.md)
- [`application_backend_api_gateway.md`](./application_backend_api_gateway.md)
- [`application_engine.md`](./application_engine.md)
- [`application_storage.md`](./application_storage.md)
- [`application_sessions.md`](./application_sessions.md)
- [`application_communication_model.md`](./application_communication_model.md)
- [`agent_artifacts.md`](./agent_artifacts.md)
- `../../../autobyteus-web/docs/applications.md`
- `../../../autobyteus-web/docs/application-bundle-iframe-contract.md`
- `../../../autobyteus-application-sdk-contracts/README.md`
- `../../../autobyteus-application-backend-sdk/README.md`
