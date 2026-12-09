# Code Review Report — autobyteus-80 (application runs: one machinery, delete, status)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/requirements-doc.md`
- Investigation Notes Reviewed As Context: `.../investigation-notes.md` (the parts the design cites: records G/H, SD-01, run ownership)
- Solution Revision Record Reviewed As Context: `.../solution-revision-record.md`
- Design Spec Reviewed As Context: `.../design-spec.md` (SR-010)
- Supplemental Task Artifacts Reviewed As Context: `.../use-case-spines.md`, `.../follow-ups.md`
- Relevant Solution Revision IDs: `SR-011` (built on SR-001…SR-010)
- Design Review Report Reviewed As Context: `.../design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `.../architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-009` (Pass 9.95, AR-018 Low, implemented in IR-003)
- Implementation Handoff Reviewed As Context: `.../implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `.../implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`, `IR-002`, `IR-003`, `IR-004`
- Code Review Revision Record: `.../code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-005`
- Current Review Round: `5`
- Review Scope: `Targeted Delta Review` (round 5) of IR-004 (`db89ac26d3`: the journal store's delete, the binding store's call, one new unit test, one doc paragraph), skill unchanged at `6315efa` (checked before the review). Round 4: `Targeted Delta Review` of IR-003 (SR-011, commit `6760481505`), under the code-reviewer skill as of `6315efa` (2026-12-09 12:40 UTC; adds to `6050a4c` the rule that each dependency is one static imports show, and that a table has one owner the others reach through it, Principles 10 and 13). Round 3 (CRR-003, `a2500f05d9`) was a `Full Re-Audit` under `6050a4c`; rounds 1-2 used `fd011e6`.
- Review Scope Evidence (round >1): round 5: the diff `6760481505..db89ac26d3` is four files, all within CR-005; the one new import is inside `application-orchestration/stores` (binding store → journal store; the journal store imports neither store back), so the module graph is unchanged from CRR-004. Round 4: `6760481505` moves one file (`git mv` of the projector to `agent-execution/domain/application-execution-context.ts`, plus the context key), repoints eight importers to it or to the contracts package, and narrows two boundary tests. No runtime path, spine or data shape changes. The skill's two new rules (static-import dependencies, one owner per table) were applied to everything the change adds, not only the delta. Round 3 had no code change since round 2 (code HEAD still `e7ebf6a440`); the trigger is the skill update (eleven categories; Principle 11's base-vs-branch module graph with a parser; Case 12, a cycle from a misplaced piece). Round 2: fix commit `e7ebf6a440` changes only the files of CR-001…CR-003: `agent-run-history-service.ts` (comment), `published-artifact-projection-service.ts`, `published-artifact-projection-store.ts`, `published-artifact-snapshot-store.ts`, one unit test setup, four docs and two test comments. No spine, shared interface used in production, or data shape changes; the projection service's one production construction (`application-run-access.ts:60`) already passed all four options.
- Trigger: round 5, IR-004 for CRR-004 CR-005; round 4, IR-003 for CRR-003 CR-004 (and ARCH-REV-009 AR-018); round 3, the code-reviewer skill update `6050a4c`, at the user's request; round 2, IR-002 Local Fix for CRR-001 (commits `e7ebf6a440`, `ca10be1a79`)
- Prior Review Round Reviewed: `4` (CRR-004, Fail, CR-005)
- Latest Authoritative Round: `5`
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
| C-12 | The change makes `application-orchestration` and `run-history` depend on each other. The new forward edge (`application-orchestration` → `run-history`: the host service's `ApplicationRunRemoval` `Pick` of the two history services, and the activity service's `ApplicationRunRows` type) meets the existing back edge `run-history/store/agent-run-metadata-store.ts:15` → `application-orchestration/domain/application-execution-producer-projector.ts`. The projector only parses the shape `@autobyteus/application-sdk-contracts` owns (`ApplicationExecutionContext`, `ApplicationExecutionProducer`) and imports nothing else. It is used by `run-history`, `agent-tools` and `application-orchestration`, so it is a piece in a module that does not own the shape (design-principles 11, "first, whether it is a need at all"; design-examples Case 12). | Engineering contract: Principle 11; design Dependency Rules rows 426, 428-429 | the change's new forward edge (DS-004 deletion, UC-002 Agent activity) | Module graph base `1b9c6c9737` vs branch `e7ebf6a440`: the only new two-way pair (83 → 84). The pair is new although both modules were already in the one 87-module strongly connected set (FU-006). Consequence: the two modules are tied both ways; later code in either can grow the tie, and the boundary test has to carry a one-file exception. | `evidence/CRR-003-module-graph-diff.txt` (TypeScript AST parser, scripts beside it); `application-execution-producer-projector.ts:1-4`; importers: `run-history/store/agent-run-metadata-store.ts:15`, `agent-tools/published-artifacts/publish-artifacts-tool.ts:18`, `application-orchestration/stores/application-execution-event-journal-store.ts:12`, `application-orchestration/services/application-agent-target-authorization-service.ts:12` | Promote → CR-004 | This ticket (the change creates the two-way pair: Principle 11, "a cycle is the change's when the change creates it … whichever of its edges is the new one") | Medium, category 5. The design spec allows the back edge explicitly (rows 428-429, SR-010), so the fix is a design revision: `Design Impact` |
| C-13 | The other new module edges: `compositions` → `application-orchestration` (types, the composition root) and `services/agent-streaming` → `runtime-management` (`application-owned-run.ts`, design row 420) | Principle 11; design row 420 | — | one-way; no new pair or cycle | `evidence/CRR-003-module-graph-diff.txt` | Reject | — | Planned and one-way |
| C-14 | Two rules answer "does a live application binding own this run": `ApplicationRunOwnershipService.hasLiveRunOwnership` (`application-run-ownership-service.ts:74`; live = ATTACHED/TERMINATING…, unknown status throws) and `createApplicationRunOf` (`application-owned-run-lookup.ts:21`; live = anything but TERMINATED/ORPHANED). The change moved the first port's type beside the second in `runtime-management/domain/application-owned-run.ts` (SR-009, AR-016). | Principle 10 | — | Both rules and their callers predate the change (`application-owned-run-lookup.ts` unchanged; the ownership service changed only by the type move). No use case of this ticket reads `hasLiveRunOwnership`; it serves the unchanged model-config refusal. Studio views ask a different question, the installed owner (deviation 1). | `git diff --stat 1b9c6c9737..6760481505` of both files | Reject (as a finding of this ticket) → existing follow-up FU-006 ("merge the two ports") | Follow-up | Everything this ticket delivers works the same without the merge, and the design it delivers is no worse than the base (ticket-scope). The status-set difference is added to FU-006's evidence in `follow-ups.md`. |
| C-15 | `ApplicationRunBindingStore.deleteBinding` writes the event journal's table itself. It runs `DELETE FROM __autobyteus_execution_event_journal` and carries its own `sqlite_master` check for that table (`hasJournalTable`), a copy of the journal store's `hasInitializedJournalState`. That table is created and owned by `ApplicationExecutionEventJournalStore` (`application-execution-event-journal-store.ts:14-46`), which the binding store does not import. | Principles 10 and 13 (updated `6315efa`: "data two owners need: one owner of the table … never a second module reading or writing the table by itself"; signal "a module reading or writing a table … another owner holds") | the change's new `deleteBinding` (UC-002, DS-004) | The binding store depends on the journal's table name, its key column and its lazy creation, with nothing static imports show. A later change to the journal's schema (a renamed column, a second per-binding table such as a per-binding cursor) silently leaves rows behind or fails at delete time, not at build time. | `application-run-binding-store.ts:75-77, 271-284` | Promote → CR-005 | This ticket (the change adds it) | Medium, category 4 (a second writer of a table one owner holds; logic that repeats the owner's table check). It is scored once, there; it also hides the dependency (category 5). The design keeps "binding, members, journal in one transaction" (DS-004), so it is a `Local Fix`: the journal store owns the delete and the binding store calls it inside its transaction. |
| C-16 | The running-applications message (`/ws/applications/running`) is declared twice, in `running-applications-feed.ts:14-19` and `autobyteus-web/types/runningApplications.ts`, with no shared contract type. The change adds `agentActivityRevision` to both. | Principle 13 (a message between processes: a type both sides import) | — | The duplicate predates the change (autobyteus-732). The change keeps it and adds one field to each copy; the delivered feature works. | the two files | Reject (as this ticket's) → follow-up FU-008 | Follow-up | A kept break is a follow-up (Principle 11 scope); moving the whole message is its own small change |
| C-17 | Lead Radar's page declares the `search-changed` topic as its own string (`src/frontend/app.ts:5`) instead of importing `SEARCH_CHANGED_TOPIC` from `backend/domain/lead-radar-model.ts:181`, which the new deletion service publishes | Principle 13 (no bare-string event name outside its owner) | — | Predates the change (Lead Radar commit `09de317`); the page already imports backend modules elsewhere (`lead-radar-renderer.ts`, `view-model.ts`), so the import fits | Lead Radar `932b5ca` | Reject (as this ticket's) → follow-up FU-009 | Follow-up | Kept, not added, by this change |
| C-11 | Deviation 2: the manager does not import the memory recorder | S-04 | — | the recorder stays with `AgentRunResourceManager`, which attaches it per run; the manager's stored-but-unused option is removed | handoff Deviations 2; base `agent-run-manager.ts` stored `memoryRecorder` with no reader | Reject (as a finding) | — | Deviation recorded, reason holds |

## Structural / Design Checks

| Check | Category (11-category scorecard, `6050a4c`) | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness: each confirmed use case's changed path produces the approved outcome, errors and refusals included | 1 | Pass | The use-case table traces every path from its real entry. Deletion order: end the binding, remove the runs (a live one is refused), delete the lookups, delete the binding rows in one transaction, then signal; the tests fail when the order changes (handoff mutation notes; IMP-10 34 passed). Idempotence: an unknown or another app's ID resolves with no change. Observation: SD-01 fails on the old shape and passes now (IMP-10). | — |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | Pass | `use-case-spines.md` spines match the code order; the refusal message matches UC-003's text; Lead Radar confirm and states match IMP-09 screenshots. | — |
| Task design health assessment is present, evidence-backed, and preserved | 4 | Pass | `Refactor Needed Now` preserved: the kernel builder is removed (383 lines), one manager, one supervisor, one publisher; SD-01 before/after. | — |
| Data contract followed | 2 | Pass | `executionProfileKind` is written once (manager `beginActivation`) and read only by the manager, `executionProfileKindOf`, `RunningAgents` and the shutdown coordinator (grep; boundary test "collaboration code never reads the stamp"). `agentActivityRevision` is written by `RunningApplicationsFeed` and read by the web `revisionOf` only. SDK `delete(bindingId): Promise<void>` matches the protocol `delete`. | — |
| Approved persisted-data transition decision followed | 2 | Pass | `Not Affected`; no stored shape changed. `hasJournalTable` guards a lazily created table, not a version branch. The frozen migration copy is untouched. | — |
| Data-flow spine preserved | 3 | Pass | Each spine runs through the owners the design chose: orchestration host service owns deletion, the catalogs own run removal and the live-run refusal, the binding store owns its rows, the feed owns the signal; the scope owns attach/detach of the Application profile; `RunningAgents` owns the collaboration rule. | — |
| Off-spine concern clarity | 3 | Pass | The profile builder (`application-execution-profile-builder.ts`) holds only the Application profile's parts; stream egress is one shared file used by both session kinds. | — |
| Ownership boundary preservation and clarity | 4 | Pass | One run manager (`new AgentRun(` only at `agent-run-manager.ts:152`); one publisher; the owner's Stop only from `application-platform/execution`; the user's-delete refusal in `ApplicationRunVisibility`. Round 5: CR-005 resolved. The journal store owns its rows' delete (`deleteLaunchRequestJournalEvents`, `application-execution-event-journal-store.ts:63-71`, behind its own `hasInitializedJournalState`). The binding store calls it inside its transaction (`application-run-binding-store.ts:277`). In live `src`, only the journal store names the journal table (grep; the frozen migration copy aside). The two live-ownership ports predate the change (C-14, FU-006). | — |
| Existing capability/subsystem reuse check | 4 | Pass | Deletion reuses the history services' removal (`removeRun`) and `releaseForHistory`; observation reuses `AgentStreamSequences.follow` and the existing egress. | — |
| Repeated coordination ownership check | 4 | Pass | The collaboration exclusion is one method (`isOutsideCollaboration`) asked by every path, not repeated per caller. | — |
| No unjustified duplication of code | 4 | Pass | `deleteStoredRun` and `deleteApplicationRun` share `removeRun`; the egress is extracted into `websocket-egress/agent-run-stream-egress.ts` instead of copied. | — |
| Reusable owned structures check | 2 | Pass | `ApplicationRunRemoval` is a `Pick` of the two history services; `LiveApplicationRunOwnershipReader` is one method, extended by the service's reader. | — |
| Shared-structure/data-model tightness check | 2 | Pass | `ApplicationExecutionScopeBuildInput = Omit<ProfileInput,…> & { scopeIdentity, runAccess }`; `ApplicationRunAccess` is a `Pick` of the manager. No kitchen-sink shape. | — |
| Empty indirection check | 4 | Pass | `ApplicationRunAccess` is a `Pick` type of the manager, not a forwarding class; the profile builder combines several parts; no single-implementation forwarder was added. | — |
| Dependency graph check | 5 | Pass | Round 4 (`evidence/CRR-004-module-graph-diff.txt`, same parser and grouping as round 3): against the base, no new two-way pair (83 → 82: `agent-execution` ↔ `application-orchestration` is gone); `agent-execution`, `agent-team-execution` and `run-history` no longer import `application-orchestration`; the remaining new edges are planned and one-way (C-13); no module enters or leaves the existing 87-module strongly connected set (FU-006). Against `e7ebf6a440`: no new edge, three removed. The boundary tests now forbid all three back edges outright (IMP-12: 7 pass, 2 mutations fail with file and target). Each dependency the change adds is a static import, apart from the journal table (CR-005, scored in category 4). | — |
| Authoritative Boundary Rule check | 4 | Pass | Callers reach runs through the manager or `ApplicationRunAccess`, not both the scope and the manager internals; Studio views use `ownerOfRun` (deviation 1), not the orchestration store. | — |
| Visible dependencies check | 5 | Pass | Round 4 (Principle 13 as updated): no bare-string event, lookup by name or dynamic `import()` is added (`git diff 1b9c6c9737..6760481505 -- src`); the late application host is a typed after-construction connection imported from `compositions/late-application-host.ts`. The one dependency static imports do not show, the journal table, is CR-005. `applicationRunVisibility`, `peerRunOf`/`applicationRunOf`, publisher `profiles` are required (constructor throws when missing). The late application host is an after-construction connection bound before use and released after stop. `manager()` is read only after the manager exists. No new `find…()?.… ?? fallback`. | — |
| Interface/API/query/command/service-method boundary clarity | 6 | Pass | `delete(bindingId)` has one subject; `terminateAgentRun` (routed) vs `terminateAgentRunAsOwner` (owner) name their callers; `deleteApplicationRun` vs `deleteStoredRun` name their actors. | — |
| Scope-appropriate separation of concerns and file responsibility clarity | 7 | Pass | New files each hold one owner (profile, access type, profile builder, stream sessions, egress). | — |
| File placement check | 7 | Pass | `application-run-rows.ts` moved to `run-history/services` (its owner); stream files under `services/agent-streaming`. | — |
| Flat-vs-over-split layout judgment | 7 | Pass | The new egress file (16 lines) is shared by two session kinds, so it is not over-split. | — |
| Naming quality and naming-to-responsibility alignment | 8 | Pass | Names align (`ProcessRunSupervisor` now that it supervises every run; `executionProfileKind`). CR-001's stale comment is removed (`e7ebf6a440`). | — |
| Patch-on-patch complexity control | 9 | Pass | The kernel builder is removed, not wrapped; the General stub relay and getters are removed from the publisher. | — |
| Relevant test scenarios and assertions are clear and requirement-aligned | 11 | Pass | SD-01, UC-016/017/019 before/after tests; deletion order and end-first mutation-checked; boundary rules with a parser self-test (multi-line, `export … from`, dynamic `import()`, comments skipped) and two mutation runs (IMP-03). | — |
| Test fixtures/helpers are reasonably reusable and coherent | 11 | Pass | `tests/fixtures/application-agent-run-fixtures.ts` is shared by SD-01 and UC-019 on the real machinery. | — |
| No stale, duplicated, or compatibility-only tests retained | 11 | Pass | The kernel-builder test is removed with the builder; the supervisor ownership test is renamed with the file. | — |
| API/E2E readiness | 11 | Pass | Handoff lists the real-node runs (Lead Radar each status, running-search delete, built studio view, restart AC-014, standalone host AC-017, SDK gates). | — |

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

Rounds 3-4 use the eleven categories (`6050a4c`; unchanged in `6315efa`). Scores come from the open findings, as the score table defines.

| # | Category | From (Checks And Principles) | Score | Open finding IDs |
| --- | --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | Use Cases And Behavior Basis, Scenario Gate, checks marked 1 | 10 | — |
| 2 | `Data Contract And Data-Model Tightness` | checks marked 2 | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | checks marked 3 | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | checks marked 4 | 10 | — (CR-005 resolved) |
| 5 | `Dependency Graph And Direction` | checks marked 5, module graph comparison (`evidence/CRR-004-module-graph-diff.txt`) | 10 | — (CR-004 resolved) |
| 6 | `API / Interface / Query / Command Clarity` | check marked 6 | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | checks marked 7, Source File Size audit | 10 | — |
| 8 | `Naming Quality And Local Readability` | check marked 8 | 10 | — (CR-001 resolved) |
| 9 | `No Backward-Compatibility / No Legacy Retention` | check marked 9, Legacy / Backward-Compatibility | 10 | — |
| 10 | `Cleanup Completeness` | dead-code row, Dead / Obsolete / Legacy Items | 10 | — (CR-002, CR-003 resolved) |
| 11 | `Tests And API/E2E Readiness` | checks marked 11 | 10 | — |

- Overall: 10 / 10 (average of the eleven, for the summary only).
- Pass bar: the template's 9.2, and the user's standing bar of 9.4, in every category. Every category is at 10.
- CRR-004 (round 4): category 4 at 8 (CR-005); every other category 10.
- CRR-003 (round 3): category 5 at 8 (CR-004); every other category 10.
- Earlier rounds, re-mapped to the eleven categories for comparison:
  - CRR-001: category 8 at 9.5 (CR-001); category 10 at 8 (CR-002 Medium, CR-003 Low); every other category 10.
  - CRR-002: every category 10.
  - Neither round compared the module graphs, so category 5's 10 in those rounds is superseded by this round.

## Findings

Round 5 status: CR-005 `Resolved` in `db89ac26d3`. No finding is open. Round 4: CR-004 `Resolved` in `6760481505` (verified by the module graph and the diff). CR-001, CR-002 and CR-003 stay `Resolved` (`e7ebf6a440`, verified in CRR-002). The older entries below are kept as the record.

### CR-005 — The binding store writes the event journal's table itself

- Severity: `Medium`; category 4 (Ownership Clarity And Boundary Encapsulation).
- Protects: Principle 10 (one owner per fact) and Principle 13 as updated in `6315efa`:
  - "data two owners need: one owner of the table or file, which the others call or read through a view that owner declares; never a second module reading or writing the table by itself";
  - signal: "a module reading or writing a table or file another owner holds".
  - Candidate C-15. UC-002 (DS-004).
- Problem:
  - `ApplicationExecutionEventJournalStore` creates and owns `__autobyteus_execution_event_journal`: schema, lazy creation and the dispatch cursor (`application-execution-event-journal-store.ts:14-46`), plus its own table check `hasInitializedJournalState` (`:48-60`).
  - The change's new `ApplicationRunBindingStore.deleteBinding` (`application-run-binding-store.ts:271-284`) deletes that table's rows with its own SQL (`DELETE FROM __autobyteus_execution_event_journal WHERE launch_request_id = ?`).
  - It also carries a second copy of the existence check (`hasJournalTable`, `:75-77`), and it does not import the journal store.
  - So the binding store depends on the journal's table name, key column and lazy creation, with nothing a parser or the compiler sees. A later change to how the journal stores a binding's events would leave rows behind, or fail at delete time instead of at build time.
- Required action:
  - Give the journal store the delete it owns: a function or method that takes the open transaction's `db` and a `launchRequestId`, handles the not-yet-created table itself, and deletes that launch request's journal rows.
  - Have `deleteBinding` call it inside its existing transaction, through a static import or a collaborator passed in.
  - Remove `hasJournalTable` and the inline journal SQL from the binding store.
  - The binding test that checks "binding, members, journal in one transaction" stays; add a journal-store test for its delete, including the not-yet-created table.
- Why proportionate: one small function moves to its owner. The design's order and its single transaction (DS-004) stay as they are.
- Scope: this ticket (the change adds `deleteBinding`).
- Classification / owner: `Local Fix`, implementation. The design names the steps, not which store writes the journal's SQL.
 Under the eleven categories, CR-001 belongs to category 8 and CR-002 and CR-003 to category 10.

### CR-004 — The change makes `application-orchestration` and `run-history` depend on each other; the back edge comes from a misplaced projector

- Severity: `Medium`; category 5 (Dependency Graph And Direction).
- Protects: Principle 11 (the change adds no cycle). The updated principles' "first, whether it is a need at all" and design-examples Case 12 also apply. Candidate C-12.
- Problem:
  - In the base, only `run-history` → `application-orchestration` existed.
  - The change adds the forward edge `application-orchestration` → `run-history`:
    - `application-orchestration-host-service.ts` (`ApplicationRunRemoval`, a `Pick` of the two history services);
    - `application-agent-activity-service.ts` (`ApplicationRunRows`).
    - The design plans this edge as the one direction between the two modules (row 426).
  - The back edge is kept, narrowed to one value import: `run-history/store/agent-run-metadata-store.ts:15` imports `ApplicationExecutionProducerProjector` from `application-orchestration/domain/`.
  - So the two modules now depend on each other. It is the only two-way pair the change adds (83 → 84 pairs in the graph comparison).
  - The back edge is not a real need. The projector only validates the shape `@autobyteus/application-sdk-contracts` owns, and imports nothing but that package (`application-execution-producer-projector.ts:1-4`). Three modules read it: `run-history`, `agent-tools` (`publish-artifacts-tool.ts:18`) and `application-orchestration`. It sits in a module that does not own the shape, which is Case 12's misplaced piece.
  - The cost: every later change in either module can grow the tie. The boundary test must keep a one-file exception (rows 428-429), instead of forbidding `run-history` → `application-orchestration` outright.
- Evidence: `evidence/CRR-003-module-graph-diff.txt` (TypeScript AST parser over all of `src` at both commits; scripts `CRR-003-module-graph.cjs` and `CRR-003-module-graph-compare.cjs` beside it).
- Required action, for the Solution Designer to decide and record in the design:
  - Move the projector to an owner every reader may depend on, the owner of the shape it parses. Two candidates:
    - the contracts package, next to `ApplicationExecutionContext`;
    - a server-side domain module the readers already share, such as `runtime-management/domain`, where SR-009 put the application-run ports.
  - Point the four importers at it.
  - Make the boundary rule plain: `run-history/**` imports nothing from `application-orchestration/**`.
  - The frozen migration copy (`app-data-migrations/frozen/`) has its own projector copy and stays untouched.
  - This removes the back edge and leaves the planned forward edge.
- Why proportionate: one file moves and four imports change, with no runtime behavior change. It ends the only two-way pair the change creates.
- Scope: this ticket. The change creates the pair; the back edge alone was a follow-up-sized issue (FU-006) until the forward edge closed the loop. The `agent-tools` → `application-orchestration` edge through the same projector is pre-existing; the same move removes it.
- Classification / owner: `Design Impact`, Solution Designer. Design rows 428-429 (SR-010, accepted by ARCH-REV-008) allow the back edge explicitly, so the design must change before implementation does. The earlier design artifacts are context, not immunity (skill, Implementation Review Rules).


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

- Follow-ups this review added: FU-008 (running-applications message declared twice, server and web; C-16) and FU-009 (Lead Radar page redeclares its `search-changed` topic; C-17), in round 4. FU-006 gains the two live-ownership rules' status-set difference as evidence (C-14).
- FU-007 is challenged and moved into this ticket as part of CR-002. The delivered design is worse without it, because dead getters stay in the modules this change touched.

## Classification

- Round 5: none (Pass). Round 4: `Local Fix` (CR-005, resolved). Round 3: `Design Impact` (CR-004, resolved by SR-011 / IR-003). Round 2 passed; round 1 was `Local Fix` for CR-001…CR-003, now resolved.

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
- Review Entry Point: `Implementation Review` (round 5, `Targeted Delta Review` of IR-004 under skill `6315efa`)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10, with all eleven categories at 10. No open finding, so the pass has no `Low` to name.
- Failure Origin: N/A
- Recommended Recipient: API/E2E engineer; informational note to the implementation engineer.
- Notes:
  - CR-001…CR-005 are all resolved.
  - IMP-13 is reused on `db89ac26d3`:
    - the new journal-store test: before the first event nothing is created; only that launch request's rows go; a rolled-back caller keeps every row; a repeat changes nothing; it cleans its temp folder;
    - a mutation (guard removed) fails 2 tests with `no such table`;
    - typecheck gate PASS; 222 tests in 42 files pass.
  - IMP-01…IMP-12 stand for the unchanged code.
  - Follow-ups FU-008 and FU-009 were added in round 4; FU-006 has the ownership-rules evidence.
