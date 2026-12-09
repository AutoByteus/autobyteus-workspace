# Design Spec

autobyteus-80 — an application deletes the runs it started; an application's runs show their real status; one run machinery runs the user's and the applications' runs.

## Solution And Approval Basis

- Current solution revision ID: `SR-003`
- Approved requirements baseline / revision, who approved, and approval reference: `requirements-doc.md` at SR-003 (BEH-001…007, REQ-001…011, AC-001…018, SCN-001…014, DEC-001…003, DEC-005…008). REQ-001…009: Solution Designer within the direction (SR-001, user informed 2026-12-09). REQ-010/011: the user's decision DEC-007 and his go-ahead on 2026-12-09 ("Go ahead with the merge design"); written and approved by the Solution Designer within that decision, user informed.
- Behavior-defining supplements and their approval references: none. `use-case-spines.md` is a design supplement (spines, ownership, mapping, validation), not behavior.
- User approval of the design, when the direction requires it: `Not required`. DEC-004 (release order) is still open with the user; it governs delivery only.
- Design status: `Ready`
- Canonical investigation-notes path: `tickets/in-progress/application-runs-delete-and-status-80/investigation-notes.md` (A-01…A-28; second and third passes; probes SD-01, SD-02)
- Authorities read (design reading gate; 2026-12-09, reread for SR-003): `.claude/skills/solution-designer/references/architecture-design.md`, `.claude/skills/solution-designer/references/design-principles.md`, `DESIGN.md` (repository root; rules 4, 5, 9, 11, 13 apply), Lead Radar `DESIGN.md`, `GLOSSARY.md` (application section), `docs/custom-application-development.md`, `RELEASE.md` "Application SDK packages (npm)".
- Project design-principle conflicts with the general principles, or discrepancies: one discrepancy recorded: earlier tickets wrote "General-process and application run managers/sessions remain intentionally distinct" and "Do not merge managers" into their requirements (`universal-application-framework-latest-personal-integration`, `application-execution-scope-boundary-hardening`). Those were ticket scopes, not project rules (DESIGN.md has no such rule); this ticket's DEC-007 supersedes them, and the architecture boundary test that encodes them is rewritten (Removal plan).

## Current-State Read

**One root cause for the status bug.** Since July 2026 (`247795f5f4`, the dual-host foundation) the application platform builds its own copy of the run machinery: an `AgentRunManager`, an `AgentTeamRunManager` and about 25 more owners over the same memory folder (`application-execution-scope-kernel-builder.ts:80-330`). The studio's run view, status projection, team view, run status feed and delete check ask the process managers only (A-01…A-09), so an app's run shows "Offline" and frozen (SD-01). The same blindness hits file changes, team messages, background tasks, the workspace removal guard and run events (investigation third pass, readers of live runs). The original reason for the copy (run apps without a studio) no longer requires it: the standalone host now builds the studio's General run supervisor too (`start-standalone-application-host.ts:245-290`). Later tickets hardened the split instead of revisiting it; the bugs they fixed (BEH-012, BEH-013 of the framework integration) were caused by it.

**What the copy really gives.** Two real guarantees: an app's run never gets the node's integrations and gets the app's tools (the copy's backend factories are built with `integrationRunAccess: null`, `applicationAgentTools`), and the app platform can stop all its runs at once. The rest are per-run rules: only the hand-over notice, never a collaboration root, teams keep their members, artifacts go to the app. Every app run already records who started it (`applicationExecutionContext` on its config and metadata; `applicationBinding` on a team tree), so these rules can be chosen per run from that record.

**Deletion (unchanged from SR-002).** The SDK cannot delete; the user's delete refuses an app's run; the removal behind the user's delete is complete and reusable (A-11, A-12, A-17; SD-02).

Constraints: no contract version change (DEC-003); the read-only rules of autobyteus-732 REQ-011 stay; the Runs list keeps refusing app runs (DEC-001); REQ-011 keeps app runs outside the user's collaboration.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale and supporting evidence: the run creation path of every run (manager, registry, resource manager), the team manager's following rule, the application platform's execution scope (kernel builder replaced by a profile builder), both host compositions, two exclusion rules (restart resume, run-ID messaging), the publication service, the studio's observation of app runs (stream handler, follower, team handler, run status), and SR-002's deletion across server, SDK, web, docs and Lead Radar. About 45 server files changed, 2 added, 1 removed, plus tests; Lead Radar as SR-002.
- Architectural risk: `High`
- Risk rationale and supporting evidence: an ownership change in the core run machinery shared by every run; a security boundary (integrations) moved from "which copy" to "which profile"; a published SDK capability; a destructive cross-database operation.
- Escalation trigger if implementation or validation discovers new impact: an app run activated with the General profile or a user run with the Application profile; any app run reachable by a user agent by run ID or recorded for restart resume; a reader of live runs not classified in `use-case-spines.md` section 4 that changes behavior for app runs; a need to change a contract version; a team removal that leaves member data.

## Architecture Investigation Evidence

| Source / Command / Probe | Exact Path / Reference | Observation | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- | --- | --- |
| SD-01 probe | `probes/sd01-application-run-status.e2e.test.ts` | Working app run: stream `offline`, no frames | Status fixed by the one machinery + app-run session | None |
| SD-02 prototype | `probes/sd02-application-run-deletion.e2e.test.ts`, `probes/sd02-run.log` | User's removal serves an app run; record deletion; idempotent | DS-004 | Team removal not exercised |
| A-01…A-09 | investigation notes | Every studio live-state path asks the process owners | One machinery | None |
| A-21…A-28, second/third pass | investigation notes | Profile-specific pieces are exactly factories, MCP authority, relay, notices (agent) and the membership rule (team); the run records who started it | Run execution profile, chosen from the record | UNK-003 (cross-run path), checked in implementation |
| Git history | `247795f5f4`, `54eaac53a6`, framework integration ticket | Why the copy exists; it is no longer needed for the standalone host | DEC-007 holds | None |
| Readers of live runs (25 files) | third pass | Classified: see app runs / must exclude / neutral | Two exclusion rules + planner rule | None |
| A-11, A-12, A-15…A-20 | investigation notes | Deletion facts | DS-004 | None |

## Intended Change

Run every agent and team run on one run machinery. The run machinery keeps two **run execution profiles**: General (the user's runs, as today) and Application (attached by the application platform, built with the app's tools and no integrations). The manager picks a run's profile from the run's own record every time it activates the run. The application platform keeps its narrow port and owns its profile's lifecycle (quiesce, stop its runs, close), but no longer builds managers or run services beyond two policy instances. With all runs in one place, the studio sees app runs; app sessions stay read-only and follow their run by its stream sequence. Add `agentExecution.delete(bindingId)` to the SDK and Lead Radar's delete, as SR-002.

## Change Scope (Mandatory)

- In scope: UC-001…UC-006 (requirements Scope Guardrail). Areas: agent run manager, activation registry, resource manager, team membership planner, process run supervisor (renamed), application execution scope and its profile builder, shutdown coordinator, both host compositions, runtime status composition, restart-resume recorder, global run-ID router, publication service and relay, studio observation of app runs (stream handler, follower, team handler, run status), deletion (history services, host, stores, feed, protocol, worker, SDK, web), docs, glossary, Lead Radar delete.
- Derived consumers (Principle 11), when a shared structure changes:
  - `AgentRunManager` live-run set now holds app runs. Every reader is classified in `use-case-spines.md` §4 / investigation third pass: see app runs (status projection, team live projection, team history, team communication projection, file change projection, artifact projection, background task view, workspace removal guard, runtime count, follower, run events) — no change needed or a deliberate correction; must exclude (busy-run recorder, run-ID router) — explicit rule; team definition listener — planner rule; neutral (root port resolver, outgoing files, notice publication).
  - `AgentRunManagerOptions` changes shape: constructed in the process run supervisor only (and tests).
  - `RunningApplication.agentActivityRevision` (feed) and `ApplicationAgentExecution.delete` (SDK): as SR-002.
  - `ApplicationPlatformRuntime.hostManagement.activeAgentRuns` removed: read only by `agent-runtime-status-composition.ts:47`.
- Deliberately left alone: per-app stop (bindings), binding recovery, the app's stream source behavior, the user's own delete and its refusal (DEC-001), archive, app removal, the read-only rules, `StudioRunModelConfigService`, MCP session registry and route, Org machinery, listing `requires` (FU-001), Lead Radar's schema.
- Follow-ups: FU-001 (existing). None new.

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior ID | Kind | Approved Requirement / AC | Trigger Or Contract | Existing Behavior And Evidence | Approved Change Or Preserved Outcome | Target Path / Spine |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | REQ-003, REQ-004; AC-001…004 | Lead Radar Delete | No delete | Search, rows, run deleted | DS-003 → DS-004 |
| BEH-002 | Contract | REQ-001, 002, 009; AC-005, 006, 011 | `agentExecution.delete` | No method | Deletes the caller's binding and runs | DS-004 |
| BEH-003 | User | REQ-008; AC-010 | Runs list Delete of an app run | Refused | Refused; message points to the app | unchanged path; message |
| BEH-004 | User | REQ-005, 007; AC-007, 009 | App run view | Offline, frozen | Real status, live, read-only | DS-001 |
| BEH-005 | User | REQ-006; AC-008 | Runs list | Grey dots | Real status | DS-002 |
| BEH-006 | User | REQ-006; AC-008 | App team view | Offline | Live | DS-005 |
| BEH-007 | User | REQ-001; AC-001, 005 | Agent activity | Lists every binding | Deleted binding leaves | DS-004 → DS-006 |
| UC-006 (machinery) | Contract / Operational | REQ-010, 011; AC-012…018 | App start, tools, artifacts, input/restore, Stop, app stop, platform stop, restart, run-ID messages, definition change, standalone host | Separate copy | One machinery, same outcomes | DS-007…DS-020 |

Decision note on BEH-003 (SR-002, unchanged): message "This run belongs to {app}. Delete it in {app}, or remove the application to delete its runs." (`application-run-visibility.ts`).

## Relevant Supplemental Task Artifacts

| Artifact Path | Purpose | Related IDs | Relationship To This Design | Status |
| --- | --- | --- | --- | --- |
| `use-case-spines.md` | Every use case's spine, ownership across spines, overlap check, dependencies, owner→file mapping, validation (works / cleaner) | UC-001…006, DS-001…020 | The design's spine and ownership authority; this spec summarizes and decides | Current (SR-003) |
| `probes/sd01-application-run-status.e2e.test.ts` | Status reproduction | AC-007 | Becomes a server test | Current |
| `probes/sd02-application-run-deletion.e2e.test.ts`, `probes/sd02-run.log` | Deletion prototype | AC-001, 005 | Validates DS-004 | Current |

## Task Design Health Assessment (Mandatory)

- Change posture: `Refactor` (run machinery) plus `Larger Requirement` (deletion, status).
- Current design issue found: `Yes`.
- Structural triggers that fire:
  - *Duplicated owners of one concern* (3, 11): two managers, two lifecycle services, two file-change owners, two catalogs, two stores over one folder. Response: one each; the profile holds only what differs.
  - *Behavior decided by placement* (13): today a run's rules are decided by which copy a caller used. Response: an explicit rule, `profileKindOf(config)`, in the manager, from the run's own record.
  - *Several kinds* (1): agent/team, user/app, standalone/member, new/restore, two hosts. Response: each traced in `use-case-spines.md` §3.
  - *Readers of a changed structure* (11): the live-run set now holds app runs. Response: 25 readers classified; two exclusion rules and the planner rule.
  - *Late connection* (16): the Application profile attaches after the supervisor exists. Response: conditions in Dependency Rules; a missing profile throws.
  - *Silent fallbacks* (16): the publication service's `?? createGeneralProcess…`/`getInstance` fallbacks. Response: required dependencies (touched file).
  - *Data contract* (17): SR-002's SDK method, protocol operation, feed field, Lead Radar command; the profile is in-memory and derived, recorded in `use-case-spines.md` §2.
  - *Name with a second meaning* (15): `GeneralProcessRunSupervisor` will own both profiles while "general" names one profile. Response: rename to `ProcessRunSupervisor`.
- Deliberate deviations: two instances of `AgentRunService` and of `TeamRunService` (studio policy, application policy) over the one machinery. Reason: the studio instance routes an installed app's run to the app's host (`agent-run-service.ts:161-164`); the app is the owner and must not be routed to itself (it would loop), and it is never a root (`APPLICATION_HOST_STANDALONE_RUNS`). The instances hold no state of their own (investigation third pass), so no fact is owned twice; splitting the class into an entry and a core would add a layer for one routing branch.
- Root cause classification: `Boundary Or Ownership Issue` (duplicated run machinery; the studio's views own "what is live" but know one copy) and a missing capability (deletion).
- Refactor needed now: `Yes` (DEC-007).
- Evidence: A-01…A-28; third pass; `use-case-spines.md` §7.
- Design response: profiles in one machinery; spines DS-001…DS-020.
- Refactor rationale: DESIGN.md rule 4 (preserve guarantees, not machinery): the guarantees (no integrations for apps, stop of app runs) are kept by the profile and the scope; the copy is removed.
- Intentional deferrals and residual risk: UNK-003 is confirmed by tests in implementation; the rule holds either way.

## Terminology

- **Run execution profile** (new, internal): the rules a run runs with: its runtime backend factories (with or without integrations, with or without app tools), its Agent Tools MCP session authority, its artifact relay, its platform notices. Two profiles: **General** (the user's runs) and **Application** (runs an application started). Chosen from the run's own record (`applicationExecutionContext`), never by the caller.
- **Process run supervisor** (renamed from General process run supervisor): owns the process's one run machinery and the General profile.
- **Application's run** (existing): a run an installed application started, or a member of its team (`applicationRunOf`, ownership now). Distinct from "started by an application" (the run's record, forever).
- SR-002's terms stay: **Delete a binding**, **Agent activity revision**. `NodeLiveRuns` (SR-002) is dropped.
- Glossary (`GLOSSARY.md`, application section): adds **Deleting an application's run** and the Agent activity note (SR-002). "Run execution profile" is internal, not a product word: not added. `GLOSSARY.md` has no entry that describes a separate execution scope (checked), so no rewording there.

## Legacy Removal Policy (Mandatory)

- Obsolete paths removed: the application scope's copy of the run machinery (kernel builder), `NO_TEAM_DEFINITION_FOLLOWING`, the General stub relay, the app runtime-count add-on, the publication service's silent fallbacks, SR-002's `NodeLiveRuns` (never built).
- Compatibility wrappers, dual paths, or legacy fallbacks this design keeps: `None`.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section (deletion, as SR-002); `use-case-spines.md` §2 (the facts the merge reads and the in-memory profile).
- Shown to the user: the next message to the user leads with the profile (what decides it, its fields) and the deletion contract that stays.

Deletion (unchanged from SR-002):

| Record / Message | Stored Where, Or Boundary It Crosses | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- | --- |
| `ApplicationAgentExecution.delete(bindingId)` | SDK: app backend → node | `bindingId: string` | The calling app's binding to delete | App backend | Orchestration host |
| its result | node → app backend | `Promise<void>` | Resolves when the app has no binding with that ID; rejects with an `Error` saying why | Orchestration host | App backend |
| Engine protocol request | worker → engine host | `{ capability: "agentExecution", operation: "delete", input: { bindingId } }` | As above | Worker context factory | Capability handler |
| Engine protocol response | engine host → worker | `null` | Completion | Capability handler | Worker context factory |
| `RunningApplication.agentActivityRevision` | node → web (`/ws/applications/running`) | `number` | Changes when Agent activity loses a row other than by a working change | `RunningApplicationsFeed` | web `revisionOf` |
| Lead Radar `deleteSearch` | page → Lead Radar backend | `{ searchId }` → `null` | Delete one search and its run | Lead Radar page | `SearchDeletionService` |
| Lead Radar `search-changed` (existing) | backend → page | `{ searchId }` | Re-read | `SearchDeletionService` | page |

Merge (no stored change; read facts and the in-memory profile):

| Record | Field | Meaning | Written By | Read By (new readers in bold) |
| --- | --- | --- | --- | --- |
| agent run config / metadata | `applicationExecutionContext` | started for an app's binding; fixed for the run's life | provisioning; team callbacks for members | **manager (profile)**, **busy-run recorder**, **run-ID router**, relay, tools catalog, eligibility, publication |
| team execution tree | `applicationBinding` | team belongs to an app's binding | team launch | **membership planner**, **app stop listing**, team callbacks |
| `AgentRunExecutionProfile` (memory) | `kind`, `backendFactories`, `runSessions`, `artifactRelay`, `inputPreface`, `lifecycleObserver` | see `use-case-spines.md` §2 | composition (General), app scope (Application) | manager, resource manager |

- Identities and relationships: deletion as SR-002 (binding → agent or team run; lookup row per run ID; journal by `launch_request_id`; the app's own rows). Profile: one per kind per process; a live run refers to its profile through the resource record; nothing stored refers to a profile.
- Invariants and lifecycle: a run's profile kind is a function of its record and never changes; the Application profile exists from the app platform's attach to its close; while it is absent, an Application-kind activation throws. Deletion invariants as SR-002.
- Examples: `use-case-spines.md` §2 (Lead Radar run → application; user run → general); deletion examples as SR-002 (finished, running, repeat/unknown, refusal, feed).

### Data Contract Validation

| Use Case / Scenario ID | Flow Step (Refusals Included) | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| SCN-007 agent | Provisioning writes context; manager reads it at activation | config | — | Yes (`agent-run-provisioning-service.ts:304`, `agent-run-manager.ts:141-160`) |
| SCN-007 team | Members' context from the tree's binding | tree | — | Yes (`team-flat-execution-callbacks.ts:91-99`) |
| SCN-010 restore | Metadata carries the context | metadata | — | Yes (`agent-run-provisioning-service.ts:127`, metadata store) |
| SCN-010 refusal | Restore of an app run before the platform attached | config | — | Throws (rule) |
| SCN-011 | Router reads the target's config | config | — | Yes |
| SCN-012 | Planner reads the tree | tree | — | Yes (`team-membership-planner.ts:47`) |
| SCN-014 | Removed app's run continued: record still says application | metadata | — | Yes (DEC-008) |
| SCN-001…006 | Deletion and status | as SR-002 | as SR-002 | Yes (SD-02) |

- Checks run against real dependencies: SD-01, SD-02 on a built node; the merge's facts by reading (all writers and readers cited).
- Contract changes the validation caused: SR-002's result became `void`, revision added. SR-003: the profile choice moved from "the caller passes it" (second pass idea) to "the manager reads the run's record" after the walk showed every activation already carries the record and a caller argument would be a second source of the same fact.

## Persisted Data / State Transition Decision (Mandatory When Persisted Data May Be Affected)

- Stored subject: run metadata, team trees (read only); binding, member, journal, lookup rows, run history, Lead Radar rows (deleted on request).
- Relevant change: none to any stored shape.
- Decision: `Not Affected`.
- Rationale: the merge reads existing fields; existing app runs have `applicationExecutionContext` since the field exists (it gates the relay and eligibility today). A run without it is a user run, as today. Rule 7: a run whose metadata cannot be read is contained as today.

## Data-Flow Spine Inventory

Full chains, owners and validation: `use-case-spines.md` §3. Inventory:

| Spine ID | Scope | Behavior / Use Case | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | BEH-004 (U14) | Run view opens an app run | Live frames until it ends | `AgentStreamHandler` | Status bug |
| DS-002 | Primary | BEH-005 (U15) | Runs list holds a run | Real status frames | `RunStatusService` | Runs list dots |
| DS-003 | Primary | BEH-001 (U17) | Lead Radar Delete | Search and run gone | `SearchDeletionService` | User request |
| DS-004 | Primary | BEH-002, 007 (U18) | `agentExecution.delete` | Binding and runs gone | `ApplicationOrchestrationHostService` | Capability |
| DS-005 | Primary | BEH-006 (U16) | Team view / rows | Live team | `TeamViewSession` / `TeamRunHistoryService` | Team apps |
| DS-006 | Return-Event | BEH-007 | Delete done | Agent activity re-reads | `RunningApplicationsFeed` | Stale row |
| DS-007 | Primary | U1 | App `startAgent` | Run live with app rules | `AgentRunManager` (profile rule) | Every app run |
| DS-008 | Primary | U2 | App `startAgentTeam` | Team live, members with app rules | `AgentTeamRunManager` | Team apps |
| DS-009 | Bounded local | U2 | Member `send_message_to` teammate | Teammate input | `RootTeamRun` | Preserved |
| DS-010 | Secondary | U3 | Tool call | App tool / no integration | factory of the run's profile | Security |
| DS-011 | Return-Event | U4 | Artifact published | App receives it | Application profile relay | Preserved |
| DS-012 | Primary | U5 | App input | Run restored with app rules | `AgentRunManager` | Restart |
| DS-013 | Primary | U6 | Stop of an app run | Run ended, binding terminated | host / `AgentRunService` (app) | Preserved |
| DS-014 | Primary | U7 | Stop one app | Its runs end | `ApplicationRunControlService` | Preserved |
| DS-015 | Primary | U8 | Platform stop | All app runs end; user runs untouched | `ApplicationExecutionScope` | Stop-all guarantee |
| DS-016 | Primary | U9 | User run | General rules | `AgentRunManager` | Regression guard |
| DS-017 | Primary | U10 | Definition change | User teams follow, app teams keep | `TeamMembershipPlanner` | Preserved |
| DS-018 | Primary | U11 | Shutdown/restart | Only user runs reminded/resumed | `BusyRunRecorder` | REQ-011 |
| DS-019 | Primary | U12 | Run-ID message | App run not reachable | `GlobalAgentRunMessageRouter` | REQ-011 |
| DS-020 | Primary | U13 | Runtime update / workspace removal | Guards count app runs | runtime status / removal guard | Preserved / corrected |

## Primary Execution Spine(s)

- DS-007: `App backend → capability handler → ApplicationOrchestrationHostService.startAgent → ApplicationRunBindingLaunchService.startAgentRunBinding → ApplicationExecutionScope.createAgentRun → AgentRunService (application) → AgentRunProvisioningService (writes applicationExecutionContext) → StandaloneAgentRunLifecycleService.activateRunAgent → AgentRunManager.beginActivation (profile = Application) → Application backend factory → AgentRunActivationRegistry publish → AgentRunResourceManager.attach(run, profile) → binding ATTACHED`
- DS-015: `ApplicationPlatformLifecycle.stop → ApplicationExecutionScope.quiesce (authority blocks; Application admission closed) → … → ApplicationExecutionScope.close → ApplicationExecutionShutdownCoordinator.stopApplicationRuns (app teams, then Application-profile agents) → authority close → detachApplicationProfile`
- DS-001: `Run view → AgentStreamHandler.connect → applicationRunOf → AgentRunService (studio).getAgentRun (the one manager) → AgentStreamSequences.follow → session bound to the sequence (no input state) → … → stopped`
- DS-004: `App backend → worker agentExecution.delete → protocol → capability handler → host.deleteRunBinding → endBinding if open → scope.isLive (one managers) → history application removal → lookup rows → binding rows → feed`
- Others: `use-case-spines.md` §3.

## Spine Narratives (Mandatory)

| Spine ID | Short Narrative | Main Domain Subject Nodes | Governing Owner | Key Off-Spine Concerns |
| --- | --- | --- | --- | --- |
| DS-007/008/012/016 | Every activation passes the one manager; it reads who started the run from the run's own config and builds it with that profile's factory and attachments. New, restored, standalone or member: same rule, same place. | run, profile | `AgentRunManager` | profile builder (app), composition (General) |
| DS-015 | The app platform closes its profile's admission and sessions, stops its runs (teams first) from the shared managers by an explicit filter, then detaches its profile. | app runs, profile | `ApplicationExecutionScope` | shutdown coordinator |
| DS-017/018/019 | Readers that served only the user's runs because the copy hid app runs now say so: the planner keeps an app team's members; the busy-run recorder skips app runs; the router answers "not running" for an app run outside the sender's root. | run record | planner / recorder / router | — |
| DS-001/002/005 | The studio finds app runs in the one managers. An app's agent run has no root, so its view and status follow its stream sequence; app sessions refuse commands. | session, sequence | stream handler / status entry / team session | `applicationRunOf`, follower |
| DS-003/004/006 | As SR-002; the liveness check reads the one managers through the app port. | binding, runs | host / Lead Radar service | history removal, stores, feed |

## Spine Actors / Main-Line Nodes

`AgentRunManager`, `AgentRunActivationRegistry`, `AgentRunResourceManager`, `AgentTeamRunManager`, `TeamMembershipPlanner`, `StandaloneAgentRunLifecycleService`, `AgentRunService`/`TeamRunService` (studio and application instances), `ApplicationExecutionScope`, `ApplicationExecutionShutdownCoordinator`, `ApplicationOrchestrationHostService`, `ApplicationRunControlService`, `BusyRunRecorder`, `GlobalAgentRunMessageRouter`, `AgentStreamHandler`, `RunStatusService`, `TeamViewSession`, history services, stores, `RunningApplicationsFeed`, Lead Radar `SearchDeletionService`.

## Ownership Map

Full table with spines: `use-case-spines.md` §4.1. Decisions:

- `AgentRunManager` owns the profile rule and per-profile admission; it holds the General profile from construction and the Application profile between attach and detach.
- `AgentRunExecutionProfile` is data (no behavior); built by the process run supervisor (General) and by the application profile builder (Application).
- `ApplicationExecutionScope` owns the Application profile's lifecycle and the app platform's run port; it owns no live-run state.
- `TeamMembershipPlanner` owns "an application's team keeps its members".
- `BusyRunRecorder` owns "restart resume covers the user's runs"; `GlobalAgentRunMessageRouter` owns "a run-ID message does not reach an application's run from outside its root".
- Deletion owners as SR-002.

## Thin Entry Facades / Public Wrappers (If Applicable)

| Facade / Entry Wrapper | Governing Owner Behind It | Why It Exists | Must Not Secretly Own |
| --- | --- | --- | --- |
| `ApplicationExecutionScope` run port methods | run services (application instances), managers | the app platform's one entry into runs; admission while quiescing | live-run state, profile choice |
| Worker `agentExecution.delete`, capability `case "delete"`, Lead Radar `deleteSearch` entry | host / `SearchDeletionService` | SDK, protocol, backend exposure | any rule |

## Removal / Decommission Plan (Mandatory)

| Item To Remove / Decommission | Why It Becomes Unnecessary | Replaced By | Notes |
| --- | --- | --- | --- |
| `application-execution-scope-kernel-builder.ts` (383 lines) and its test | The copy of the run machinery | `application-execution-profile-builder.ts` + the one machinery | The scope's kernel type shrinks to profile + two policy instances |
| `NO_TEAM_DEFINITION_FOLLOWING` | Planner states the rule | `TeamMembershipPlanner.viewFor` returns null for an application-bound tree | — |
| `createGeneralProcessPublishedArtifactRelayService` (stub relay) | General profile has no relay | `artifactRelay: null` | — |
| Publication service fallbacks (`?? createGeneralProcessActiveRunReader()`, `?? getWorkspaceManager()`, `?? createGeneralProcess…Relay()`, `?? get…Store()`) and `getGeneralProcessPublishedArtifactPublisher` | Two explicit instances | required constructor deps | DESIGN.md rule 11: tests build it with fakes |
| `ApplicationExecutionScope.countActiveAgentRuns`, `hostManagement.activeAgentRuns`, the add-on in `agent-runtime-status-composition.ts:47` | One manager counts all | `countProcessAgentRuns` | — |
| `ApplicationExecutionScopeKernel.activeAgentRuns`, scope `streamSource` built over its own managers | One machinery | `ApplicationAgentStreamRuntimeSource` over the one managers | — |
| `GeneralProcessRunSupervisor` name | Second meaning of "general" | `ProcessRunSupervisor` | 15 files |
| SR-002 `NodeLiveRuns`, scope live-runs facet, `LateApplicationHost.liveRuns` | One machinery | — | Never built |
| Architecture test rules encoding the split (`application-framework-boundaries.test.ts` run-family constructor rules; `application-platform-runtime-isolation.test.ts`) | The rule changed (DEC-007) | Rule: application platform code constructs no run manager, registry, resource manager or run-service owner except the two policy instances; one manager per process | Rewritten, not deleted |
| `agent-run-follower.ts` sentence "A run without a standalone root (an application's run) is never told" | App runs follow their sequence | `followApplicationRun` | SR-002 |
| `restart-resume-composition.ts:31` comment "application scopes have their own" | One manager | recorder's rule | — |

## Return Or Event Spine(s) (If Applicable)

DS-006 (feed), DS-011 (artifact to the app). DS-001's end: `sequence → null → unbind → stopped status`.

## Bounded Local / Internal Spines (If Applicable)

- Manager activation (parent `AgentRunManager`): `request → config → profileKindOf → profile (General, or Application or throw) → admission open for that kind? → profile.backendFactories[runtimeKind].beginPreparation → registry claim → construct AgentRun (profile.inputPreface) → publish → profile.lifecycleObserver.runPublished`.
- Resource attach/release (parent `AgentRunResourceManager`): `attach(run, profile) → file changes → profile.artifactRelay? → memory recorder → stream sequence → work journal`; `release → profile.runSessions.deactivateForRun → run pass → MCP servers → detach in order → profile.lifecycleObserver.runReleased`.
- `followApplicationRun` (parent `AgentStreamHandler`) and the app status source (parent `RunStatusEntry`): as SR-002.

## Off-Spine Concerns Around The Spine

| Off-Spine Concern | Spine | Serves | Responsibility | Why | Risk If On Main Line |
| --- | --- | --- | --- | --- | --- |
| Application profile builder | DS-007, 015 | scope | builds factories (no integrations, app tools), authority, relay, publisher, notices, two policy instances | one place that knows the app's rules | rules spread over the scope |
| `applicationRunOf` (existing) | DS-001, 002, 005, 013 | studio | installed app owns a run | read-only rule, Stop routing | — |
| Run-history removal | DS-004 | host | removal | as SR-002 | — |
| Feed revision | DS-006 | host | Agent activity | as SR-002 | — |

## Ownership Boundaries

- The application platform reaches runs only through `ApplicationExecutionScope`; the scope reaches the machinery through the application service instances, the managers' narrow reads and attach/detach.
- The run machinery never imports application-platform or orchestration services; it reads `ApplicationExecutionContext` (a domain type) from a run's config.
- The studio never commands an application's run (read-only rule); Stop goes through the host (SR-007 of 732).
- Deletion boundaries as SR-002.

## Boundary Encapsulation Map

| Authoritative Boundary | Internal Owned Mechanism(s) | Upstream Callers | Forbidden Bypass Shape | If Too Thin, Fix By |
| --- | --- | --- | --- | --- |
| `AgentRunManager.beginActivation` | profiles, registry, resource manager | lifecycle service, provisioning (prepare), team factory | a caller picking a profile or calling a profile's factory | extend the manager |
| `ApplicationExecutionScope` | profile, application service instances, coordinator | app platform (gateway, host, streaming) | app platform code calling managers or run services directly | add a port method |
| `ApplicationOrchestrationHostService.deleteRunBinding` | stores, history removal, scope | capability handler | handler calling stores | extend the host |

## Dependency Rules

- Allowed and forbidden: `use-case-spines.md` §5.
- Late connection: `processRunSupervisor.attachApplicationProfile(profile)` returns `detach`. Conditions (Principle 16): (1) nothing activates an Application-kind run before attach: only the app platform creates or restores app runs; the node's restart resume skips them (DS-018); the studio's Stop routes to the host; (2) a missing profile throws `ApplicationExecutionUnavailableError` at `beginActivation`, never falls back to General; a second attach throws; (3) no cycle: the manager never calls the platform.
- Composition order (studio and standalone host, same): host definitions → agent-tools MCP host → credential proxy (studio only) → process run supervisor (General profile) → collaboration → application platform runtime (builds the Application profile with its authority from the MCP host, the app tools capability, binding reader and delivery sink; attaches it; builds its two policy instances over `processRunSupervisor`'s shared owners).
- `processRunSupervisor` exposes the shared owners the application instances need (manager, team manager, provisioning, lifecycle, metadata, catalogs, identity allocators, memory location, workspace manager) as one narrowed `ApplicationRunMachinery` object passed in the platform's build input (not module lookups).

## Interface Boundary Mapping

| Interface / Method | Subject Owned | Responsibility | Identity Shape | Notes |
| --- | --- | --- | --- | --- |
| `profileKindOf(config): "general" \| "application"` | rule | which profile | run config | pure function beside the type |
| `AgentRunManager.attachApplicationProfile(profile): () => void` | profile lifetime | attach/detach | — | throws on second attach |
| `AgentRunManager.closeActivationAdmission(kind)` | admission | per kind | kind | process close closes both |
| `AgentRunManager.listActiveRuns(kind?)` | live runs | listing | kind | app stop, counting |
| `AgentRunResourceManager.attach(run, profile)` | attachments | per-run profile | run + profile | registry passes it |
| `TeamMembershipPlanner.viewFor(tree)` | following | null for app-bound | tree | replaces the constant |
| `ApplicationExecutionScope.isLive(binding runs)` | liveness | delete check | agent/team run IDs | SR-002 used `NodeLiveRuns` |
| Deletion interfaces | as SR-002 | | | |

## Interface Boundary Check

| Interface | Singular? | Identity Explicit? | Ambiguous Selector Risk | Corrective Action |
| --- | --- | --- | --- | --- |
| `profileKindOf` | Yes | Yes | Low | — |
| `listActiveRuns(kind?)` | Yes | Yes | Low (no kind = all, as today) | — |
| deletion | as SR-002 | | | |

## Main Domain Subject Naming Check

| Node / Subject | Name | Natural? | Same Meaning Everywhere? | Drift Risk | Action |
| --- | --- | --- | --- | --- | --- |
| profile | `AgentRunExecutionProfile`, kinds `general`/`application` | Yes | Yes ("general" already names the user's scope: `scopeIdentity: "general-process"`) | Low | rename the supervisor to free "general" |
| supervisor | `ProcessRunSupervisor` | Yes | Yes | Low | rename |
| app builder | `buildApplicationExecutionProfile` | Yes | Yes | Low | — |
| deletion names | as SR-002 | | | | |

## Existing Capability / Subsystem Reuse Check

| Need | Existing Area | Decision | Why |
| --- | --- | --- | --- |
| Who started a run | `applicationExecutionContext`, `applicationBinding` | Reuse | already written and persisted |
| Stop one app | run control via bindings | Reuse | independent of managers |
| Follow an app run | stream sequences | Reuse | SR-002 |
| Remove a stored run | history services | Extend | SR-002 |

## Subsystem / Capability-Area Allocation

| Subsystem | Owns | Spines | Decision |
| --- | --- | --- | --- |
| `agent-execution` (runtime, services) | profile type and rule, manager, registry, resource manager, process run supervisor | DS-007, 012, 013, 015, 016 | Extend |
| `agent-team-execution/membership` | following rule | DS-017 | Extend |
| `application-platform/execution` | scope, profile builder, coordinator | DS-007, 008, 011, 015 | Restructure |
| `restart-resume`, `agent-communication` | exclusion rules | DS-018, 019 | Extend |
| `services/agent-streaming`, `agent-collaboration/execution` | app-run observation | DS-001, 002, 005 | Extend |
| deletion areas | as SR-002 | DS-003, 004, 006 | Extend |

## Draft File Responsibility Mapping

See Final mapping and `use-case-spines.md` §6.

## Reusable Owned Structures Check

| Repeated Structure / Logic | Candidate Shared File | Owning Subsystem | Why Shared | Redundant Removed? | Overlap Removed? | Must Not Become |
| --- | --- | --- | --- | --- | --- | --- |
| Per-copy run dependencies | `agent-run-execution-profile.ts` | agent-execution | the only differences between the copies | Yes (copy removed) | Yes | a bag of optional fields: every field required except `artifactRelay` (null for General) |
| User/app removal steps | history services | run-history | SR-002 | Yes | Yes | a second removal |

## Shared Structure Tightness Check

| Shared Structure | One Meaning Per Field? | Redundant Removed? | Overlap Risk | Action |
| --- | --- | --- | --- | --- |
| `AgentRunExecutionProfile` | Yes | Yes (no copy of shared deps) | Low | shared deps (registry, memory recorder, normalizer, run passes) stay on the manager, not in the profile |

## Final File Responsibility Mapping

Server (`autobyteus-server-ts/src`), merge:

| File | Owner / Boundary | Concrete Concern |
| --- | --- | --- |
| `agent-execution/runtime/agent-run-execution-profile.ts` (new) | profile | type, `profileKindOf(config)`, `ApplicationExecutionUnavailableError` |
| `agent-execution/services/agent-run-manager.ts` | manager | options `{ general, activationRegistry, memoryRecorder, providerInputNormalizer, runPasses }`; attach/detach; per-kind admission and listing; activation uses the run's profile |
| `agent-execution/runtime/agent-run-activation-registry.ts`, `agent-execution/services/agent-run-activation-operation.ts` | registry | carry the profile to `resourceManager.attach` |
| `agent-execution/services/agent-run-resource-manager.ts` | resources | per-run sessions, relay, observer from the profile |
| `agent-execution/runtime/general-process-run-supervisor.ts` → `process-run-supervisor.ts`; `-input.ts` | supervisor | General profile; `attachApplicationProfile`; `applicationRunMachinery` |
| `agent-team-execution/membership/team-membership-planner.ts` | planner | app-bound rule; constant removed |
| `application-platform/execution/application-execution-profile-builder.ts` (new) | profile builder | Application profile + two policy instances + publisher |
| `application-platform/execution/application-execution-scope.ts`, `-contracts.ts`, `application-execution-shutdown-coordinator.ts`, `application-execution-run-rows.ts` | scope | port over the one machinery; attach/quiesce/close/detach; stop app runs; liveness; run rows over the process catalogs |
| `application-platform/execution/application-execution-scope-kernel-builder.ts` | — | Remove |
| `application-platform/runtime/build-application-platform-runtime.ts`, `application-platform-runtime-contracts.ts` | platform | input `applicationRunMachinery`; drop `activeAgentRuns` |
| `compositions/build-studio-server.ts`, `standalone-application-host/start-standalone-application-host.ts` | composition roots | order above |
| `compositions/agent-runtime-status-composition.ts` | runtime status | one count |
| `compositions/restart-resume-composition.ts`, `restart-resume/busy-run-recorder.ts` | restart | exclusion rule |
| `agent-communication/services/global-agent-run-message-router.ts` | router | exclusion rule |
| `services/published-artifacts/published-artifact-publication-service.ts`, `application-orchestration/services/application-published-artifact-relay-service.ts` | publication | required deps; stub removed |
| `application-agent-streaming/services/application-agent-stream-runtime-source.ts` | app stream | built over the one managers |
| Everything else in the 25-reader list | — | no change (see classification) |

Server, studio observation (SR-002 without `NodeLiveRuns`):

| File | Concern |
| --- | --- |
| `services/agent-streaming/agent-stream-handler.ts` | app-run session: owner check, status at connect from the one manager, sequence binding, command refusal |
| `services/agent-streaming/agent-run-follower.ts` | `followApplicationRun(sequences, runId, …)` |
| `services/agent-streaming/agent-team-stream-handler.ts` | refuse commands on an app team session (live root already found) |
| `agent-collaboration/execution/run-status-service.ts` | app agent-run source by sequence |

Server, deletion (as SR-002): `run-history/services/agent-run-history-service.ts`, `team-run-history-service.ts`, `application-run-visibility.ts`; `application-orchestration/services/application-orchestration-host-service.ts`, `stores/application-run-binding-store.ts`, `application-run-lookup-store.ts`, `services/running-applications-feed.ts`; `application-platform/runtime/create-application-orchestration-services.ts`; `application-engine/runtime/protocol.ts`, `services/application-engine-context-capability-handler.ts`, `worker/application-handler-context-factory.ts`.

SDK, web, docs, Lead Radar: as SR-002 (`autobyteus-application-sdk-contracts/src/index.ts`; `autobyteus-web/stores/runningApplicationsStore.ts`; `docs/custom-application-development.md`; `autobyteus-server-ts/docs/modules/applications.md`, `application_orchestration.md`, `agent_execution.md` (one machinery, profiles), and every module or design doc that describes the application execution scope's own managers (today `run_history.md`, `agent_tools_mcp_server.md`, `mcp_gateway.md`, `skill_update_notices.md`, the runtime docs, `docs/design/data_migration_guideline.md`, `docs/features/artifact_file_serving_design.md`: found with `grep -ril "execution scope" autobyteus-server-ts/docs`); `GLOSSARY.md`; Lead Radar `search-deletion-service.ts`, `search-repository.ts`, `index.ts`, frontend, `package.json`, `DESIGN.md`, `README.md`, tests).

Tests: boundary tests rewritten (Removal plan); new unit tests: profile rule, attach/detach/throw, per-kind admission and listing, resource release with the run's profile, planner rule, busy-run exclusion, router exclusion (UNK-003 before/after), app stop leaves user runs; per-runtime factory test for no integration variables; SD-01 as a server test; SR-002's deletion tests.

## Applied Patterns (If Any)

Strategy-like profile (data selected by a rule, not a class hierarchy); observer (sequence follow) as SR-002.

## Target Subsystem / Folder / File Mapping

As above; two new server files, one removed; no folder changes.

## Folder Boundary Check

| Path | Depth | Clear? | Risk | Justification |
| --- | --- | --- | --- | --- |
| `agent-execution/runtime/agent-run-execution-profile.ts` | run machinery domain | Yes | Low | beside the registry and supervisor |
| `application-platform/execution/application-execution-profile-builder.ts` | app platform | Yes | Low | replaces the kernel builder in place |

## Concrete Examples / Shape Guidance (Mandatory When Needed)

| Topic | Good Example | Bad / Avoided Shape | Why |
| --- | --- | --- | --- |
| Profile choice | `const profile = this.profileFor(profileKindOf(config));` inside `beginActivation` | `beginActivation({ …, profile: "application" })` from the caller | The run's record is the one fact; a caller argument is a second source and can disagree on restore |
| Missing profile | `throw new ApplicationExecutionUnavailableError(runId)` | `this.application ?? this.general` | Integrations would reach an app's run |
| App stop | `for (const id of manager.listActiveRuns("application")) …` after teams | stopping "all runs" | The user's runs must not stop |
| Exclusion | `if (run.config.applicationExecutionContext) return []` in the recorder | relying on the run not being found | Behavior by absence (Principle 13) |
| Session binding, deletion order, Lead Radar order | as SR-002 | as SR-002 | as SR-002 |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Why Considered | Decision | Clean-Cut Replacement |
| --- | --- | --- | --- |
| Keep the copy and add `NodeLiveRuns` (SR-002) | smaller change | Rejected by the user (DEC-007) | one machinery |
| Keep the kernel builder as a thin wrapper | fewer edits | Rejected | profile builder |
| Contract version 7 → 8 | new capability | Rejected (DEC-003) | additive SDK method |
| Feature detection in Lead Radar | older AutoByteus | Rejected | named minimum |
| `getGeneralProcessPublishedArtifactPublisher()` for tests | tests | Rejected (rule 11) | fakes |

## Derived Layering (If Useful)

N/A.

## Change / Refactor Sequence

1. Profile type and rule; manager options, attach/detach, per-kind admission and listing; registry and resource manager per-run profile. Unit tests.
2. Process run supervisor (rename) builds the General profile; exposes `applicationRunMachinery`; studio and standalone compositions updated. Existing suites green.
3. Application profile builder; scope over the one machinery; coordinator by profile; kernel builder removed; platform build input; runtime count add-on removed. App platform suites, standalone host suite, boundary tests rewritten.
4. Planner rule; busy-run recorder and router rules (UNK-003 test first). Publication service deps; stub relay removed.
5. Studio observation of app runs (SR-002 DS-001/002/005 without `NodeLiveRuns`); SD-01 as a server test.
6. Deletion (SR-002 steps 4–6); web, docs, glossary.
7. Lead Radar against the local SDK build; `^0.1.3` once published (DEC-004).

## Key Tradeoffs

- Two policy instances of the run services instead of an entry/core split (Deviation above).
- The profile is derived on every activation instead of stored on the run: one fact, no drift; the cost is one field read.
- Three readers now state an exclusion the copy gave for free; in exchange about eight studio readers see app runs without change.
- SR-002's tradeoffs on app-run sessions (no input state) and late `RUN_TERMINATED` after delete stay.

## Risks

- A reader of live runs missed by the classification: mitigated by the escalation trigger and by the boundary test asserting one manager; API/E2E runs the app suites and the studio views on a real node.
- Restore before attach on the standalone host: same order as the studio; covered by a test.
- Team removal not prototyped (SR-002 risk, unchanged).

## Guidance For Implementation

- Start from `use-case-spines.md` §3 and §7; each "open check" there is a test to write.
- Write the UNK-003 test before changing the router, to know whether today's behavior already leaks.
- The SD-01 reproduction becomes a server test that fails before step 5 and passes after.
- Keep `StudioRunModelConfigService` as is. Keep per-app stop through bindings.
