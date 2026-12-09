# Code Review Report — autobyteus-80 (application runs: one machinery, delete, status)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/requirements-doc.md`
- Investigation Notes Reviewed As Context: `.../investigation-notes.md` (the parts the design cites: records G/H, SD-01, run ownership)
- Solution Revision Record Reviewed As Context: `.../solution-revision-record.md`
- Design Spec Reviewed As Context: `.../design-spec.md` (SR-010)
- Supplemental Task Artifacts Reviewed As Context: `.../use-case-spines.md`, `.../follow-ups.md`
- Relevant Solution Revision IDs: `SR-010` (built on SR-001…SR-009)
- Design Review Report Reviewed As Context: `.../design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `.../architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-008` (Pass, score 10)
- Implementation Handoff Reviewed As Context: `.../implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `.../implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`, `IR-002`
- Code Review Revision Record: `.../code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-002`
- Current Review Round: `2`
- Review Scope: `Targeted Delta Review` (round 2); round 1 was a `Full Review` (CRR-001, report at commit `01d11fc36f`)
- Review Scope Evidence (round >1): fix commit `e7ebf6a440` changes only the files of CR-001…CR-003: `agent-run-history-service.ts` (comment), `published-artifact-projection-service.ts`, `published-artifact-projection-store.ts`, `published-artifact-snapshot-store.ts`, one unit test setup, four docs and two test comments. No spine, shared interface used in production, or data shape changes; the projection service's one production construction (`application-run-access.ts:60`) already passed all four options.
- Trigger: IR-002 Local Fix for CRR-001 (commits `e7ebf6a440`, `ca10be1a79`)
- Prior Review Round Reviewed: `1` (CRR-001, Fail)
- Latest Authoritative Round: `2`
- Coverage Investigation / Execution Coverage / API-E2E records: N/A (implementation review)
- Delivery records: N/A
- Failing Case IDs / Commands / Evidence: N/A

Code under review:
- Platform worktree `/home/autobyteus/workspace/autobyteus-80`, branch `autobyteus-80-application-run-lifecycle`, base `1b9c6c9737`.
  - Commits: `a32722eb86` (step 1), `876021724b` (steps 2–4), `d8cabc0fef` (steps 5–6 plus AR-014/016/017), `29015e6148` (test fixture type), `37b41a4894` (handoff docs).
- Lead Radar `/home/autobyteus/workspace/autobyteus-lead-radar-80`, branch `autobyteus-80-delete-searches`, commit `932b5ca`.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. The change replaces the application execution kernel with one run machinery (DEC-007), touches about 60 server source files and adds an SDK capability.

## Review Scope

- Changed implementation and behavior reviewed:
  - one `AgentRunManager` with run execution profiles (General, Application) chosen from each run's record;
  - the renamed `ProcessRunSupervisor` and its `applicationRunAccess`;
  - the Application profile builder, scope and shutdown coordinator;
  - the owner's Stop vs the routed Stop;
  - `RunningAgents.isOutsideCollaboration` and its readers;
  - Studio observation of app runs (stream sessions, follower, handlers, run status);
  - deletion (`deleteRunBinding`, binding and lookup stores, history services, protocol, worker context, SDK);
  - the running-applications feed's `agentActivityRevision` (server and web);
  - compositions (studio server, standalone host, late application host);
  - the published-artifact publisher;
  - Lead Radar `SearchDeletionService`, repository, command and Delete button;
  - the boundary tests, docs and developer guide.
- Files / areas reviewed: every non-test source file in `git diff 1b9c6c9737..HEAD` (Source File Size table below), the changed tests named in the handoff trace, `tests/architecture/application-framework-boundaries.test.ts` (autobyteus-80 rules l.2837–2945), docs and Lead Radar `932b5ca`.
- Explicit exclusions:
  - Untracked local `dist/` builds and Lead Radar's `node_modules` link: not part of the change (the implementation engineer's instruction; confirmed `git diff --name-status 1b9c6c9737..HEAD | grep -c /dist/` = 0).
  - `autobyteus-web/docker-compose.yml` is modified in the working tree but uncommitted. It is not part of the change.

## Use Cases And Behavior Basis

- Approved requirements basis understood: `Yes`. REQ-001…REQ-0xx and AC-001…AC-018: an application deletes the runs it started; the user's delete of an installed application's run is refused and names the application; the studio shows application runs live and read-only with real status; application runs run on the node's one run machinery, outside the node's collaboration.
- Design spec's use cases and production paths verified against the implementation: `Yes`, each traced from its real entry (table below).
- Design review report and round confirmed: `ARCH-REV-008` Pass for SR-010.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting / Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | Lead Radar `search-deletion-service.ts`: `findByLaunchRequestId` → `agentExecution.delete` → `unwatchSearchRun` → `deleteSearch` in one `BEGIN IMMEDIATE` transaction (drafts via leads, leads, companies, tavily_results, tavily_queries, searches) → `SEARCH_CHANGED_TOPIC`. A refused delete throws before any row goes; the renderer shows the message. | — |
| UC-002 | Confirmed | capability `case "delete"` → `ApplicationOrchestrationHostService.deleteRunBinding`: own-app lookup (another app's or unknown ID resolves, changes nothing) → `endBinding("explicit_delete")` → `runRemoval.deleteApplicationRun` / `deleteApplicationTeamRun` (`releaseForHistory` refuses a live run; an absent team row counts as deleted) → `deleteBindingLookups` → `bindingStore.deleteBinding` (journal only when its table exists, members, binding; one transaction) → `agentActivityChanged` (feed `agentActivityRevision`; web `revisionOf` = `state:count:agentActivityRevision`). | — |
| UC-003 | Confirmed | `AgentRunHistoryService.deleteStoredRun` / team equivalent → `requireDeletable` (message names the app) before `removeRun`. `applicationRunVisibility` is now required, so no composition can skip the refusal. | — |
| UC-004 | Confirmed | `agent-stream-handler.ts` connect: `owner = root ? null : await applicationSessions.ownerOf(id)` → `ApplicationRunStreamSessions` → `followApplicationRun` (no input state; `AgentStreamSequences.follow` calls back with the current sequence first) → shared `agent-run-stream-egress.ts`. Commands answer `RUN_OWNED_BY_APPLICATION`. | — |
| UC-005 | Confirmed | `docs/custom-application-development.md` "Delete the runs your application started" (order, idempotence, refusals, late events, older AutoByteus), `GLOSSARY.md`. | — |
| UC-006…UC-014 | Confirmed | `ApplicationExecutionScope.create` → `access.attachApplicationProfile` before binding recovery → app start, team start, tools, artifacts and restore on the one manager (`beginActivation` takes `profile.backendFactories[config.runtimeKind]` and stamps `executionProfileKind`). Stop: the owner's `terminateAgentRunAsOwner` is called only from `application-platform/execution` (boundary test). App stop: `stopApplicationRuns` (teams with `applicationBinding`, then agents stamped `application`) → close the authority → detach. A missing profile throws `ApplicationExecutionUnavailableError`. | — |
| UC-015 | Confirmed | `TeamMembershipPlanner`: `applicationBinding === null` follows the definition; app teams keep their members. | — |
| UC-016, UC-017 | Confirmed | `RunningAgents.isOutsideCollaboration` read by `statusesOf`/`rootOf`, the router's direct post and the busy-run recorder; no other reader of the stamp (boundary test). | — |
| UC-018 | Confirmed | `agent-runtime-status-composition.ts`: one active-run count over the one manager. | — |
| UC-019 | Confirmed | `WorkspaceRemovalGuard` reads the one manager; app runs are on it now. | — |
| UC-020, UC-021 | Confirmed | `RunStatusService.followApplicationAgentRun` wired to `applicationHost.runVisibility.ownerOfRun` (`collaboration-composition.ts`); `agent-team-stream-handler.ts` owner check at connect, refusal in `handleMessage`. | — |
| UC-022 | Confirmed | `start-standalone-application-host.ts`: late host created, passed to the supervisor, bound to `hostManagement` after the platform build, released after the platform stops. | — |
| UC-023 | Confirmed | `deleteStoredRun` = `requireDeletable` + the private `removeRun` shared with `deleteApplicationRun`; archive unchanged. | — |
| UC-024 | Confirmed | `profileKindOf(config)` from the stored `applicationExecutionContext` picks the Application profile on restore. | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-01 | UC-001, UC-002 | User | Lead Radar user | Remove a search and everything it produced | Lead Radar Delete button (done, failed, stopped or running search) | Normal | UC-001/UC-002 paths above | Search rows, binding, run, its folder and memory gone; Agent activity re-reads | requirements UC-001, AC-001…AC-006 | Supported Normal Scenario | Use |
| S-02 | UC-003 | User | Studio user | Delete an old run in the run history | Run history Delete on an installed app's run (Settings "Show application runs" on) | Explicit Edge | `deleteStoredRun` → `requireDeletable` | Refused; the message names the app | requirements UC-003 | Supported Explicit Edge Scenario | Use |
| S-03 | UC-004, UC-020, UC-021 | User | Studio user | Watch an app's agent work | Agent activity → open run / team | Normal | stream sessions, follower, run status | Live frames, real status, commands refused | requirements UC-004, SD-01 | Supported Normal Scenario | Use |
| S-04 | UC-006…UC-014, UC-024 | System | Application backend | Start, stop, restore its runs | SDK `agentExecution` / `teamExecution`, app stop, node restart | Normal | one manager, Application profile | Same outcomes as before on one machinery | design DEC-007, AC-007…AC-014 | Supported Normal Scenario | Use |
| S-05 | UC-016, UC-017 | User | Studio user's agent | Message a run by ID / receive a restart reminder | `send_message_to` by run ID; node restart | Explicit Edge | `RunningAgents.isOutsideCollaboration` | App runs are not reachable and get no reminder | requirements REQ-011 | Supported Explicit Edge Scenario | Use |
| S-06 | Engineering contract | Contract | — | DESIGN.md rule 11 and Core Principle 17: no dead code or test-only parameters in touched files and modules | the change itself | — | `services/published-artifacts`, `run-history/services` | Dead getters removed with the change | DESIGN.md:153; design-principles 17 | Supported Normal Scenario (contract) | Use |
| S-07 | Engineering contract | Contract | — | Docs and comments describe the current design (DEC-007 replaces the kernel and the separate supervisor) | the change itself | — | touched module docs | Readers are not misled | design spec Removal Plan | Supported Normal Scenario (contract) | Use |
| S-08 | — | User | Studio user | Run a new web against an older node | — | — | web parser drops entries without `agentActivityRevision` | — | DESIGN.md rule 9: no cross-version compatibility | Technically Possible but Unsupported/Contrived | Reject |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | An orphaned doc comment is left behind after the change removed `NO_APPLICATION_RUNS`. It now sits above `DeleteStoredRunResult` and describes something that no longer exists. | S-07 | the change removed the constant (diff hunk at l.30–33) | A reader takes it as the meaning of `DeleteStoredRunResult` | `src/run-history/services/agent-run-history-service.ts:32` | Promote → CR-001 | This ticket | Low: a stale comment in a touched file; delete the line |
| C-02 | The change removed the last live callers of the two store singleton getters. Its own module also keeps a getter that nothing calls (FU-007), and the projection service keeps constructor defaults that only tests and that dead getter reach. | S-06 | the publisher's `?? getPublished…Store()` defaults were removed (publication service diff) | `getPublishedArtifactProjectionStore` / `getPublishedArtifactSnapshotStore` are reached only through `PublishedArtifactProjectionService`'s optional defaults. The only no-argument construction is the dead `getPublishedArtifactProjectionService()`. A second "process store" path stays next to the one publication the design creates in `createProcessArtifactPublication`. | grep at HEAD vs base (Findings CR-002) | Promote → CR-002 | This ticket (Principle 17: touched files and modules; the change created part of it) | Medium (category 5: dead code left in touched modules) |
| C-03 | Module docs and comments still describe the removed kernel builder and a "separate" General supervisor | S-07 | DEC-007 removal of `application-execution-scope-kernel-builder.ts` and the rename | Readers of the module docs learn a design that no longer exists | `docs/modules/application_orchestration.md:172-187` (touched by this change), `application_engine.md:151`, `standalone_agent_run_root.md:47`, `DESIGN.md:410`, test comments `host-session-renewal-wiring.test.ts:31`, `tests/fixtures/standalone-run-roots-fixture.ts:12` | Promote → CR-003 | This ticket | Low: stale docs in the change's area; rewrite to the one machinery |
| C-04 | The shutdown coordinator stops application runs one after another | S-04 | app stop | Slower stop with many runs | no evidence of a stop budget being exceeded; the design orders teams before agents | Reject | — | No supported scenario shows a problem; the order is the design's |
| C-05 | An extra `ownerOfRun` lookup per held run in run status | S-03 | Runs list | one indexed lookup per run | `run-status-service.ts` | Reject | — | Proportionate; no measured cost |
| C-06 | `manager: () => agentRunManager!` in `createProcessArtifactPublication` | S-04 | artifact of a run no longer live | read only after the manager exists; fails loudly otherwise | `application-run-access.ts:40-56`, supervisor build order | Reject | — | Meets Principle 13 (after-construction connection, loud when missing) |
| C-07 | Web running-application types repeat the server shape | — | — | pre-existing duplication, unchanged in kind | `autobyteus-web/types/runningApplications.ts` (+5 lines for the new field) | Reject | — | Pre-existing; the change adds one field in the existing place |
| C-08 | A late `RUN_TERMINATED` reaches the app after `delete` resolves | S-01 | delete of a running binding | the app receives an event for a binding it no longer knows | design "Key Tradeoffs"; developer guide "Late events"; Lead Radar ignores unknown bindings | Reject | — | Accepted, documented tradeoff |
| C-09 | The web parser drops a feed entry without `agentActivityRevision` | S-08 | — | — | DESIGN.md rule 9 | Reject | — | Not supported (no cross-version compatibility) |
| C-10 | Deviation 1: Studio views read the installed owner (`ApplicationRunVisibility.ownerOfRun`) instead of `applicationRunOf` | S-03 | a stopped Lead Radar run opened in the studio | `applicationRunOf` answers null after the binding ends, so the view would turn editable; `ownerOfRun` keeps it read-only and gives the app name | handoff Deviations 1; `services/agent-streaming` → `run-history` edge exists at base (`agent-stream-handler.ts:45` at `1b9c6c9737`) | Reject (as a finding) | — | Deviation recorded, reason holds |
| C-11 | Deviation 2: the manager does not import the memory recorder | S-04 | — | the recorder stays with `AgentRunResourceManager`, which attaches it per run; the manager's stored-but-unused option is removed | handoff Deviations 2; base `agent-run-manager.ts` stored `memoryRecorder` with no reader | Reject (as a finding) | — | Deviation recorded, reason holds |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness: each confirmed use case's changed path produces the approved outcome, errors and refusals included | 1 | Pass | The use-case table traces every path from its real entry. Deletion order: end the binding, remove the runs (a live one is refused), delete the lookups, delete the binding rows in one transaction, then signal; the tests fail when the order changes (handoff mutation notes; IMP-10 34 passed). Idempotence: an unknown or another app's ID resolves with no change. Observation: SD-01 fails on the old shape and passes now (IMP-10). | — |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | Pass | `use-case-spines.md` spines match the code order; the refusal message matches UC-003's text; Lead Radar confirm and states match IMP-09 screenshots. | — |
| Task design health assessment is present, evidence-backed, and preserved | 2 | Pass | `Refactor Needed Now` preserved: the kernel builder is removed (383 lines), one manager, one supervisor, one publisher; SD-01 before/after. | — |
| Data contract followed | 2 | Pass | `executionProfileKind` is written once (manager `beginActivation`) and read only by the manager, `executionProfileKindOf`, `RunningAgents` and the shutdown coordinator (grep; boundary test "collaboration code never reads the stamp"). `agentActivityRevision` is written by `RunningApplicationsFeed` and read by the web `revisionOf` only. SDK `delete(bindingId): Promise<void>` matches the protocol `delete`. | — |
| Approved persisted-data transition decision followed | 2 | Pass | `Not Affected`; no stored shape changed. `hasJournalTable` guards a lazily created table, not a version branch. The frozen migration copy is untouched. | — |
| Data-flow spine preserved | 2 | Pass | Each spine runs through the owners the design chose: orchestration host service owns deletion, the catalogs own run removal and the live-run refusal, the binding store owns its rows, the feed owns the signal; the scope owns attach/detach of the Application profile; `RunningAgents` owns the collaboration rule. | — |
| Off-spine concern clarity | 2 | Pass | The profile builder (`application-execution-profile-builder.ts`) holds only the Application profile's parts; stream egress is one shared file used by both session kinds. | — |
| Ownership boundary preservation and clarity | 2 | Pass | One run manager (`new AgentRun(` only at `agent-run-manager.ts:152`); one publisher (`createProcessArtifactPublication`); owner's Stop only from `application-platform/execution` (boundary test); the user's-delete refusal stays in `ApplicationRunVisibility`. No second owner found. | — |
| Existing capability/subsystem reuse check | 2 | Pass | Deletion reuses the history services' removal (`removeRun`) and `releaseForHistory`; observation reuses `AgentStreamSequences.follow` and the existing egress. | — |
| Repeated coordination ownership check | 2 | Pass | The collaboration exclusion is one method (`isOutsideCollaboration`) asked by every path, not repeated per caller. | — |
| No unjustified duplication of code | 2 | Pass | `deleteStoredRun` and `deleteApplicationRun` share `removeRun`; the egress is extracted into `websocket-egress/agent-run-stream-egress.ts` instead of copied. | — |
| Reusable owned structures check | 2 | Pass | `ApplicationRunRemoval` is a `Pick` of the two history services; `LiveApplicationRunOwnershipReader` is one method, extended by the service's reader. | — |
| Shared-structure/data-model tightness check | 2 | Pass | `ApplicationExecutionScopeBuildInput = Omit<ProfileInput,…> & { scopeIdentity, runAccess }`; `ApplicationRunAccess` is a `Pick` of the manager. No kitchen-sink shape. | — |
| Empty indirection check | 2 | Pass | `ApplicationRunAccess` is a `Pick` type of the manager, not a forwarding class; the profile builder combines several parts; no single-implementation forwarder was added. | — |
| Dependency graph check | 3 | Pass | The project's checker is the boundary test suite. IMP-03 shows 7 autobyteus-80 rules passing and 2 failing under import mutations. IMP-07 shows `tests/architecture` passing, apart from the environment-only `web-generated-graphql-current`. Both ran at `d8cabc0fef`; the later commits change a test fixture type and docs only (`git show --stat 29015e6148`), so they still stand. I traced the imports of the new files: machinery imports nothing from `compositions`, the platform or orchestration except domain types; `run-history` imports only the producer projector from orchestration; the platform imports no catalog. These are the planned edges, with no new cycle. | — |
| Authoritative Boundary Rule check | 3 | Pass | Callers reach runs through the manager or `ApplicationRunAccess`, not both the scope and the manager internals; Studio views use `ownerOfRun` (deviation 1), not the orchestration store. | — |
| Visible dependencies check | 3 | Pass | `applicationRunVisibility`, `peerRunOf`/`applicationRunOf`, publisher `profiles` are required (constructor throws when missing). The late application host is an after-construction connection bound before use and released after stop. `manager()` is read only after the manager exists. No new `find…()?.… ?? fallback`. | — |
| Interface/API/query/command/service-method boundary clarity | 4 | Pass | `delete(bindingId)` has one subject; `terminateAgentRun` (routed) vs `terminateAgentRunAsOwner` (owner) name their callers; `deleteApplicationRun` vs `deleteStoredRun` name their actors. | — |
| Scope-appropriate separation of concerns and file responsibility clarity | 4 | Pass | New files each hold one owner (profile, access type, profile builder, stream sessions, egress). | — |
| File placement check | 4 | Pass | `application-run-rows.ts` moved to `run-history/services` (its owner); stream files under `services/agent-streaming`. | — |
| Flat-vs-over-split layout judgment | 4 | Pass | The new egress file (16 lines) is shared by two session kinds, so it is not over-split. | — |
| Naming quality and naming-to-responsibility alignment | 4 | Pass | Names align (`ProcessRunSupervisor` now that it supervises every run; `executionProfileKind`). CR-001's stale comment is removed (`e7ebf6a440`). | — |
| Patch-on-patch complexity control | 4 | Pass | The kernel builder is removed, not wrapped; the General stub relay and getters are removed from the publisher. | — |
| Relevant test scenarios and assertions are clear and requirement-aligned | 6 | Pass | SD-01, UC-016/017/019 before/after tests; deletion order and end-first mutation-checked; boundary rules with a parser self-test (multi-line, `export … from`, dynamic `import()`, comments skipped) and two mutation runs (IMP-03). | — |
| Test fixtures/helpers are reasonably reusable and coherent | 6 | Pass | `tests/fixtures/application-agent-run-fixtures.ts` is shared by SD-01 and UC-019 on the real machinery. | — |
| No stale, duplicated, or compatibility-only tests retained | 6 | Pass | The kernel-builder test is removed with the builder; the supervisor ownership test is renamed with the file. | — |
| API/E2E readiness | 6 | Pass | Handoff lists the real-node runs (Lead Radar each status, running-search delete, built studio view, restart AC-014, standalone host AC-017, SDK gates). | — |

## Source File Size And Structure Audit

Effective non-empty lines (`grep -cv '^\s*$'`), base `1b9c6c9737` → HEAD. Renames use the base file.

| Source File | Before | After | `>500` Hard-Limit Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `agent-execution/domain/agent-run.ts` | 498 | 500 | Pass (at the limit, not over) | Pass | Pass | Pass | — | — |
| `agent-execution/runtime/process-run-supervisor.ts` (from `general-process-run-supervisor.ts`) | 480 | 500 | Pass (at the limit) | Pass | Pass | Pass | — | — |
| `agent-execution/runtime/process-run-supervisor-input.ts` (renamed) | 133 | 141 | Pass | Pass | Pass | Pass | — | — |
| `agent-execution/runtime/agent-run-execution-profile.ts` (new) | 0 | 77 | Pass | Pass | Pass | Pass | — | — |
| `agent-execution/runtime/application-run-access.ts` (new) | 0 | 65 | Pass | Pass | Pass | Pass | — | — |
| `agent-execution/services/agent-run-manager.ts` | 389 | 364 | Pass | Pass | Pass | Pass | — | — |
| `agent-execution/services/agent-run-service.ts` | 404 | 413 | Pass | Pass | Pass | Pass | — | — |
| `services/agent-streaming/agent-stream-handler.ts` | 484 | 492 | Pass | Pass | Pass | Pass | — | — |
| `services/agent-streaming/application-run-stream-sessions.ts` (new) | 0 | 108 | Pass | Pass | Pass | Pass | — | — |
| `services/agent-streaming/agent-run-follower.ts` | 136 | 179 | Pass | Pass | Pass | Pass | — | — |
| `application-orchestration/services/application-orchestration-host-service.ts` | 447 | 476 | Pass | Pass | Pass | Pass | — | — |
| `application-orchestration/stores/application-run-binding-store.ts` | 262 | 282 | Pass | Pass | Pass | Pass | — | — |
| `application-platform/execution/application-execution-profile-builder.ts` (new) | 0 | 86 | Pass | Pass | Pass | Pass | — | — |
| `application-platform/execution/application-execution-scope.ts` | 219 | 234 | Pass | Pass | Pass | Pass | — | — |
| `application-platform/execution/application-execution-scope-contracts.ts` | 167 | 115 | Pass | Pass | Pass | Pass | — | — |
| `application-platform/runtime/build-application-platform-runtime.ts` | 383 | 358 | Pass | Pass | Pass | Pass | — | — |
| `compositions/build-studio-server.ts` | 500 | 463 | Pass | Pass | Pass | Pass | — | — |
| `compositions/collaboration-composition.ts` | 378 | 394 | Pass | Pass | Pass | Pass | — | — |
| `standalone-application-host/start-standalone-application-host.ts` | 404 | 388 | Pass | Pass | Pass | Pass | — | — |
| `run-history/services/agent-run-history-service.ts` | 270 | 281 | Pass | Pass | Pass | Pass | CR-001 (comment) | see CR-001 |
| `run-history/services/team-run-history-service.ts` | 205 | 219 | Pass | Pass | Pass | Pass | — | — |
| `run-history/services/application-run-rows.ts` (moved) | 0 (moved) | 47 | Pass | Pass | Pass | Pass | — | — |
| `services/published-artifacts/published-artifact-publication-service.ts` | 261 | 238 | Pass | Pass | Pass | Pass | CR-002 (module) | see CR-002 |
| `application-execution-scope-kernel-builder.ts` (removed) | 378 | 0 | Pass | Removed | — | — | — | — |
| Remaining changed sources (about 40 files, each changed by -52…+43 lines; largest `standalone-agent-run-root-manager.ts` 387, `run-status-service.ts` 398, `team-run-service.ts` 384) | — | — | Pass | Pass | Pass | Pass | — | — |

`test-support/live-e2e/live-e2e-harness.ts` (1305, unchanged size) is test support, outside the limit.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | The web parser requires `agentActivityRevision` (no old-shape fallback); the SDK adds `delete` with no shim. |
| No legacy old-behavior retention in changed scope | Pass | The kernel builder, `APPLICATION_HOST_STANDALONE_RUNS`, the runtime count add-on and the General stub relay are removed. |
| Dead code removed in the touched files and modules (Core Principle 17) | Pass | CR-002 resolved in `e7ebf6a440`: the three getters and their caches are removed, and the projection service's options are required with type-only imports. `git grep` of the removed names outside `tickets` finds nothing. `getAgentRunMetadataService` keeps three other production callers, so it is not dead. |

## Dead / Obsolete / Legacy Items Requiring Removal

Round 2: all four items below are removed or fixed in `e7ebf6a440` (verified in the diff and by `git grep`). The table is kept as the record of CR-002.

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `getPublishedArtifactProjectionStore()` and its cache, `src/services/published-artifacts/published-artifact-projection-store.ts:73-80` | UnusedHelper | At base its live caller was the publisher's `?? getPublishedArtifactProjectionStore()` (`published-artifact-publication-service.ts:88` at `1b9c6c9737`); this change removed that. At HEAD its only caller is the projection service's optional default (`published-artifact-projection-service.ts:43`), which only tests and the dead getter below reach. | Made dead by this change; it also offers a second process-store path next to the one publication `createProcessArtifactPublication` builds | Remove |
| `getPublishedArtifactSnapshotStore()` and its cache, `src/services/published-artifacts/published-artifact-snapshot-store.ts:61-68` | UnusedHelper | Same as above (base caller `published-artifact-publication-service.ts:92`; HEAD only `published-artifact-projection-service.ts:44`) | Same | Remove |
| `getPublishedArtifactProjectionService()` and its two cache variables, `src/run-history/services/published-artifact-projection-service.ts:149-162` (FU-007) | UnusedHelper | `grep -rn getPublishedArtifactProjectionService src tests` finds only the definition | Already dead before the change, in the touched `run-history/services` module (Principle 17 scope: touched files and modules) | Remove; FU-007 moves into this ticket |
| `PublishedArtifactProjectionService` constructor defaults `?? AgentRunManager.getInstance()`, `?? getAgentRunMetadataService()`, `?? getPublished…Store()` (`published-artifact-projection-service.ts:35-45`) | DormantPath | The production construction (`application-run-access.ts:60`) passes all four; after the getter above is removed only tests omit options (`published-artifact-projection-service.test.ts:70`, `published-artifact-publication-service.test.ts:419`) | DESIGN.md rule 11: no parameter or value only tests read | Make the four options required; the tests pass their own stores |

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: the run machinery, deletion and observation changed. The developer guide, glossary, `applications.md` and `application_orchestration.md` were updated. Round 2: CR-003 is resolved. The `application_orchestration.md` scope and shutdown paragraphs now match `application-execution-scope.ts` (profile attached in `create` before binding recovery; on construction failure detach then authority close, l.136-139; close stops app runs, closes the authority, then detaches, l.214-225). The old names are gone outside `tickets` and the history record `docs/design-cases.md`.
- Files or areas likely affected: `autobyteus-server-ts/docs/modules/application_orchestration.md:172-187`, `application_engine.md:151`, `standalone_agent_run_root.md:47`, `DESIGN.md:410`, and the two test comments in CR-003.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| ARCH-REV-008 premises (as recorded) | Confirmed | Implementation follows them; no reclassification. |

None new.

## Review Scorecard (Mandatory)

| # | Category | From (Principles) | Score | Open finding IDs |
| --- | --- | --- | --- | --- |
| 1 | `Runtime Correctness` | Use Cases And Behavior Basis, Scenario Gate, checks marked 1 | 10 | — |
| 2 | `Follows The Design` | checks marked 2 | 10 | — |
| 3 | `Real Dependencies` | checks marked 3, boundary-test output (IMP-03, IMP-07) | 10 | — |
| 4 | `Code Quality` | checks marked 4, Source File Size audit | 10 | — (CR-001 resolved) |
| 5 | `Cleanup` | Legacy / Backward-Compatibility, Dead Items | 10 | — (CR-002, CR-003 resolved) |
| 6 | `Tests And API/E2E Readiness` | checks marked 6 | 10 | — |

- Overall: 10 / 10 (average, for the summary only).
- Categories 1, 2, 3 and 6: carried from CRR-001, since the fix touched none of their code paths. Categories 4 and 5: re-scored after verifying the fixes in `e7ebf6a440`.
- Pass bar: the template's 9.2, and the user's standing bar of 9.4, in every category. Every category is at 10.
- CRR-001 (round 1) scored Code Quality 9.5 and Cleanup 8 (overall 9.6).

## Findings

Round 2 status: CR-001, CR-002 and CR-003 are all `Resolved` in `e7ebf6a440` (see `code-review-revision-record.md`, CRR-002). No new finding. The entries below are kept as the round-1 record.

### CR-001 — Orphaned doc comment for a removed default

- Severity: `Low`; category 4 (Code Quality).
- Protects: S-07 (docs and comments describe the current design); candidate C-01.
- Problem: `src/run-history/services/agent-run-history-service.ts:32` reads "Where no application platform is composed: every run is listed, and none is an application's." The `NO_APPLICATION_RUNS` constant it described was removed by this change. The comment now sits directly above `DeleteStoredRunResult`, where it reads as that interface's meaning, and contradicts the new required `applicationRunVisibility`.
- Required action: delete the line.
- Classification / owner: `Local Fix`, implementation.

### CR-002 — Dead store and projection getters left in the touched published-artifact and run-history modules

- Severity: `Medium`; category 5 (Cleanup).
- Protects: Core Principle 17 (dead code in touched files and modules) and DESIGN.md rule 11 (no parameter or value only tests read); candidate C-02.
- Problem:
  - This change removed the publisher's `?? getPublishedArtifactProjectionStore()` / `?? getPublishedArtifactSnapshotStore()` defaults (`published-artifact-publication-service.ts:88,92` at base). Those were the getters' last live callers.
  - At HEAD the getters (`published-artifact-projection-store.ts:75`, `published-artifact-snapshot-store.ts:63`) are reached only through `PublishedArtifactProjectionService`'s optional defaults (`published-artifact-projection-service.ts:43-44`).
  - The only construction without options is `getPublishedArtifactProjectionService()` (`:152-162`), which nothing calls (FU-007).
  - The one production construction (`application-run-access.ts:60`) passes all four options. So the defaults (`?? AgentRunManager.getInstance()`, `?? getAgentRunMetadataService()`, the two store getters) are reached only by tests.
  - Beyond the dead lines, the leftover getters keep a second "process store" path next to the one publication the design builds in `createProcessArtifactPublication` (`application-run-access.ts:50-51`). Later code that reaches for `getPublishedArtifactProjectionStore()` would get a different instance from the publisher's.
- Evidence: `grep -rn` at HEAD and `git grep` at `1b9c6c9737` for `getPublishedArtifactProjectionStore`, `getPublishedArtifactSnapshotStore`, `getPublishedArtifactProjectionService` and `new PublishedArtifactProjectionService` (recorded in the Dead Items table).
- Required action:
  1. Remove `getPublishedArtifactProjectionService()` and its cache variables.
  2. Make `PublishedArtifactProjectionService`'s four constructor options required and drop the defaults (and the value import of `AgentRunManager` if only the type remains).
  3. Remove `getPublishedArtifactProjectionStore()` / `getPublishedArtifactSnapshotStore()` and their caches.
  4. Update the two unit tests that omit options to pass their own.
  5. In `follow-ups.md`, mark FU-007 as moved into this ticket.
- Why proportionate: about 40 lines removed across three files plus two test setups; no behavior changes, because nothing in the product reaches them.
- Scope: this ticket. Part of it was made dead by this change. The rest is in `run-history/services` and `services/published-artifacts`, modules this change touches (Principle 17 scope). FU-007's "the change does not touch that file" holds for the file, but not for its module.
- Classification / owner: `Local Fix`, implementation.

### CR-003 — Module docs still describe the removed kernel builder and a separate General supervisor

- Severity: `Low`; category 5 (Cleanup).
- Protects: S-07; candidate C-03.
- Problem:
  - `autobyteus-server-ts/docs/modules/application_orchestration.md:172-187` was edited by this change. It still says `buildApplicationExecutionScopeKernel(...)` constructs the scope's Agent/Team managers, and that "General-process runs use a separate supervisor and session authority". DEC-007 removed both: one manager, Application profile attached by the scope.
  - The same removed design is named in:
    - `docs/modules/application_engine.md:151` ("separate General Process run supervisor");
    - `docs/modules/standalone_agent_run_root.md:47` ("the general process run supervisor");
    - `DESIGN.md:410` (`GeneralProcessRunSupervisor`);
    - the test comments `tests/unit/standalone-application-host/host-session-renewal-wiring.test.ts:31` and `tests/fixtures/standalone-run-roots-fixture.ts:12`.
- Evidence: `git grep -n -i "GeneralProcessRunSupervisor\|buildApplicationExecutionScopeKernel\|general process run supervisor"`.
- Required action: rewrite the `application_orchestration.md` paragraph to the one machinery: the scope attaches the Application profile to the process manager through `ApplicationRunAccess` and detaches it on close; shutdown stops teams, then agents. Rename the other mentions to `ProcessRunSupervisor`, and drop "separate" in `application_engine.md`.
- Classification / owner: `Local Fix`, implementation.

## Follow-ups

- Follow-ups this review added: None (rounds 1 and 2).
- FU-007 is challenged and moved into this ticket as part of CR-002. The delivered design is worse without it, because dead getters stay in the modules this change touched.

## Classification

- Round 2: none (Pass). Round 1 was `Local Fix` for CR-001…CR-003, now resolved.

## Recommended Recipient

- API/E2E engineer (implementation review passed), then the implementation engineer with an informational pass note.

## Residual Risks

These are for API/E2E, not findings:
- Real-node team removal through `deleteApplicationTeamRun` (members' folders and memory).
- Deleting a running Lead Radar search: the stop-then-delete timing (AC-002).
- The built studio's live read-only view and status (UC-004, UC-020, UC-021).
- Restart with an ATTACHED binding (AC-014), and the standalone host with Brief Studio (AC-017).
- The SDK gates at release (`application-sdk:verify`; an app built with 0.1.2 still loads).

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review` (round 2, `Targeted Delta Review`)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10, with every category at 10. No open finding, so the pass has no `Low` to name.
- Failure Origin: N/A
- Recommended Recipient: API/E2E engineer; informational note to the implementation engineer.
- Notes:
  - Both recorded deviations: `Pass — deviation recorded, reason holds` (carried from CRR-001).
  - The fix checks are reused from IMP-11 on `e7ebf6a440`, which is the code under review:
    - typecheck gate PASS (0 production errors);
    - 2,504 tests passed, 9 skipped, across the changed tests, run-history, published-artifacts, agent-execution, the boundary tests, `host-session-renewal-wiring` and the Brief Studio imported-package integration.
  - IMP-01…IMP-10 stand for the rest.
  - FU-007 is done in this ticket.
