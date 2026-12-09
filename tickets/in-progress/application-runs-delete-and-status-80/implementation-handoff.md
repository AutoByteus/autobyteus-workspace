# Implementation Handoff — autobyteus-80

An application deletes the runs it started (Lead Radar's Delete); an application's run shows its real status, live and read-only, in the studio. Built as one run machinery with two execution profiles (DEC-007).

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Large / High, so independent architecture review was selected. Latest: `ARCH-REV-009` Pass for `SR-011` (9.95; AR-018 Low, fixed here; review commit `7e7ebd0f28`). Before it, `ARCH-REV-008` passed `SR-010`, superseding the ARCH-REV-005…007 Fails.
- Requirements doc: `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/requirements-doc.md`
- Investigation notes: `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/investigation-notes.md`
- Solution revision record: `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/solution-revision-record.md` (current `SR-010`)
- Design spec: `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/design-spec.md` (SR-011, file mapping completed in `987c4b57d4`)
- Supplemental task artifacts: `use-case-spines.md` (spines, readers of live runs, §12 graph), `probes/` (SD-01), `follow-ups.md`
- Design review report: `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/design-review-report.md` (ARCH-REV-009, review commit `7e7ebd0f28`)
- Architecture review revision record: `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/architecture-review-revision-record.md`
- Triggering rework report: Code Reviewer, `code-review-report.md` and `code-review-revision-record.md`: CRR-004 (Fail, CR-005 Local Fix; reviewed `6760481505`). Earlier: CRR-003 (Fail, CR-004 Design Impact), answered by SR-011, ARCH-REV-009 and IR-003; CRR-001 (Local Fix, IR-002), then CRR-002 Pass, which CRR-003 superseded.

## Current Implementation Summary

- Implementation cycle: `Local Fix` (IR-004, CRR-004 CR-005)
- Implementation revision record: `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/implementation-revision-record.md`
- Current implementation revision ID: `IR-004`
- Related solution revision IDs: `SR-001`…`SR-011`
- Related architecture-review revision IDs: `ARCH-REV-001`…`ARCH-REV-009`
- Related code-review revision IDs: `CRR-001`…`CRR-004`
- Related API/E2E and delivery revision IDs: `N/A`
- Triggering finding IDs: CR-005 (CRR-004). IR-003 answered CR-004 (CRR-003) and AR-018 (ARCH-REV-009). IR-002 answered CR-001, CR-002 and CR-003 (CRR-001). IR-001 implemented the ARCH-REV-008 build items AR-014, AR-016 and AR-017.

Commits:

| Repository / branch | Commit | Content |
| --- | --- | --- |
| Platform `autobyteus-80-application-run-lifecycle` (target `personal`) | `a32722eb86` | Step 1: one `AgentRunManager`; the run's record picks its execution profile (General / Application) |
| Platform | `876021724b` | Steps 2–4: one run machinery for apps (`ProcessRunSupervisor`, `ApplicationRunAccess`, profile builder replaces the kernel builder); app runs outside the node's collaboration (`RunningAgents`) |
| Platform | `d8cabc0fef`, `29015e6148` (fixture type), `e7ebf6a440` (CRR-001 fixes), `6760481505` (SR-011 move), `db89ac26d3` (CRR-004: the journal's owner deletes its rows) | Steps 5–6: studio observes app runs (SD-01); `agentExecution.delete(bindingId)`; feed revision; web store; docs. ARCH-REV-008 type moves and boundary tests; UC-019 test |
| Lead Radar `autobyteus-80-delete-searches` (target `main`) | `932b5ca` | Step 7: `deleteSearch` command, `SearchDeletionService`, Delete button |

Not committed, on purpose: `autobyteus-application-*/dist/` and `autobyteus-application-devkit/dist/` (local builds for the checks), `applications/brief-studio/dist/`, server `dist/`, and Lead Radar's `node_modules` link.

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section: `design-spec.md` "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: the change spans the core run machinery shared by every run, both host compositions, a published SDK capability and a cross-database delete, as the design states. No escalation trigger fired:
  - App runs activate only with the Application profile, and a missing profile throws (step 1 tests).
  - No app run is reachable by a user agent by run ID, or recorded for restart (UC-016/UC-017 before/after tests).
  - No contract version changed.
- Selected route: `Code Review`
- Lightweight self-review for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. Two planned dependency rows were built differently; see Deviations. Code review should judge them.

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Lead Radar Delete: search, leads, drafts and agent run gone; error shown when refused | Lead Radar `src/backend/services/search-deletion-service.ts` (binding → `agentExecution.delete` → `unwatchSearchRun` → rows in one write transaction → `SEARCH_CHANGED_TOPIC`), `search-repository.ts` `deleteSearch`, `index.ts` command, `app.ts` / `lead-radar-renderer.ts` Delete button with confirm, selection moves on | Done. `tests/search-deletion-service.test.ts` (AC-001…AC-004, mutation-checked); IMP-09 render check |
| UC-002 | App `delete(bindingId)`: binding and runs gone, Agent activity told; unknown or other app's ID resolves; refused while live | `application-orchestration-host-service.ts` `deleteRunBinding`: `endBinding("explicit_delete")` → `runRemoval` (`AgentRunHistoryService.deleteApplicationRun` / `TeamRunHistoryService.deleteApplicationTeamRun`, catalogs refuse a live run) → `ApplicationRunLookupStore.deleteBindingLookups` → `ApplicationRunBindingStore.deleteBinding` (binding, members, journal rows in one transaction) → `RunningApplicationsFeed.agentActivityChanged`. Protocol `delete`, capability handler, worker context, SDK contract type | Done. `application-run-binding-deletion.integration.test.ts` (5 tests, mutation-checked for order and end-first), `application-context-capabilities.integration.test.ts` (real worker: delete, get, delete again) |
| UC-003 | User's delete of an installed app's run refused, message names the app | `run-history/services/application-run-visibility.ts` message: "This run belongs to {app}. Delete it in {app}, or remove the application to delete its runs." | Done. `application-run-visibility.integration.test.ts`, `team-run-history-service.test.ts` |
| UC-004 | User opens an app run: real status, live, read-only; commands refused | `agent-stream-handler.ts` app branch at connect → `application-run-stream-sessions.ts` → `agent-run-follower.ts` `followApplicationRun` (no input state) → `websocket-egress/agent-run-stream-egress.ts`; commands answer `RUN_OWNED_BY_APPLICATION` | Done. `application-run-status-sd01.test.ts` (SD-01 before/after, real manager, mutation-checked) |
| UC-005 | Developer documentation | `docs/custom-application-development.md` "Delete the runs your application started"; `applications.md`, `application_orchestration.md`, `GLOSSARY.md` | Done |
| UC-006…UC-014 | App start, team start, tools, artifacts, restore, Stop, app stop, platform stop, user run: same outcomes on one machinery | Steps 1–3 (`a32722eb86`, `876021724b`): `AgentRunManager` profile rule, `ProcessRunSupervisor`, `ApplicationRunAccess`, profile builder, owner's vs routed Stop | Done. `agent-run-manager.test.ts`, `application-execution-scope.test.ts`, `owner-and-routed-stop.test.ts`, `application-run-single-stop.integration.test.ts`, `application-execution-shutdown-coordinator.test.ts`, `studio-application-profile-order.test.ts`, `application-team-start-admission.test.ts` (real Brief Studio package: valid team admitted, invalid refused with `DEFINITION_REFERENCE_UNRESOLVED`) |
| UC-015 | Definition change: user teams follow, app teams keep members | `TeamMembershipPlanner` rule (`applicationBinding === null` follows) | Done. `team-membership-planner.test.ts:82`, `team-membership-change.test.ts:169` |
| UC-016, UC-017 | Restart records and run-ID messages leave app runs out | `RunningAgents.isOutsideCollaboration`, asked by the router, cross-run delivery, peer receiver, listing and busy-run recorder | Done. Before/after tests in `running-agents.test.ts`, `global-agent-run-message-router.test.ts`, `running-agents-messaging.test.ts`, `busy-run-recorder.test.ts`; boundary test "no path reads the stamp itself" |
| UC-018 | Runtime update waits for app agents | one active-run count (`agent-runtime-status-composition.ts`) | Done. `agent-runtimes-resolver.test.ts` |
| UC-019 | Workspace removal blocked by an app run | `WorkspaceRemovalGuard` reads the one manager (no code change needed) | Done. New tests in `workspace-removal-guard.test.ts`: an app run on the node's manager blocks removal; before, an app run in another manager did not |
| UC-020, UC-021 | Runs list status and the app team view are real; commands refused | `run-status-service.ts` `followApplicationAgentRun`, `agent-team-stream-handler.ts` owner check | Done. `run-status-service.test.ts`, `agent-team-stream-handler.test.ts` |
| UC-022 | Standalone host runs an app, refuses the user's delete of app runs | `start-standalone-application-host.ts`: late host created, passed, bound after the platform build, released on close | Done. `standalone-application-host-delegation.test.ts` |
| UC-023 | User deletes or archives his own run; refused while live | Unchanged (passing through); `deleteStoredRun` shares the private removal with `deleteApplicationRun` | Done. Existing history tests pass |
| UC-024 | Continue a removed app's run: restored with the Application profile | Profile rule from the run's record | Done. `agent-run-manager.test.ts` |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. FU-003 (an app's agent messaging user agents) was left untouched, as directed.

## Key Files Or Areas

- Run machinery (steps 1–3): `agent-execution/services/agent-run-manager.ts`, `agent-run-resource-manager.ts`, `agent-execution/runtime/process-run-supervisor.ts` (+ `-input.ts`, `application-run-access.ts`), `application-platform/execution/*`.
- Collaboration rule (step 4): `agent-collaboration/running/running-agents.ts`.
- Studio observation (step 5): `services/agent-streaming/application-run-stream-sessions.ts` (new), `websocket-egress/agent-run-stream-egress.ts` (new), `agent-run-follower.ts`, `agent-stream-handler.ts`, `agent-team-stream-handler.ts`, `agent-collaboration/execution/run-status-service.ts`.
- Deletion (step 6): `application-orchestration-host-service.ts` (`ApplicationRunRemoval`, `deleteRunBinding`), `application-run-binding-store.ts`, `application-run-lookup-store.ts`, `running-applications-feed.ts`, `run-history/services/agent-run-history-service.ts`, `team-run-history-service.ts`, `application-engine/runtime/protocol.ts`, the capability handler and worker context, `autobyteus-application-sdk-contracts/src/index.ts`.
- ARCH-REV-008:
  - `runtime-management/domain/application-owned-run.ts` (gains `LiveApplicationRunOwnershipReader`, `ApplicationRunOwnershipInput`, `ApplicationRunBindingProvenance`);
  - `application-run-ownership-service.ts` (its reader extends the port);
  - `studio-run-model-config-service.ts`;
  - `run-history/store/agent-run-metadata-types.ts` and `agent-run-metadata-store.ts` (context type from the contracts package);
  - `process-run-supervisor-input.ts` and `collaboration-composition.ts` (input types);
  - `tests/architecture/application-framework-boundaries.test.ts`.
- Web: `stores/runningApplicationsStore.ts`, `services/runningApplications/runningApplicationsFeed.ts`, `types/runningApplications.ts`.
- IR-004 (CRR-004 CR-005):
  - `application-orchestration/stores/application-execution-event-journal-store.ts`: `deleteLaunchRequestJournalEvents(db, launchRequestId)` deletes one launch request's events inside the caller's open transaction, and returns at once when the journal does not exist yet (the journal is created on the application's first event).
  - `application-orchestration/stores/application-run-binding-store.ts`: `deleteBinding` calls it inside its existing transaction, after reading the binding's `launch_request_id` and before deleting members and the binding. `hasJournalTable` and the journal SQL are removed; the binding store imports the journal store's function statically.
  - `tests/unit/application-orchestration/application-execution-event-journal-store.test.ts` (new): no journal yet; one launch request's events deleted, another's kept, a rolled-back transaction keeps all rows. The binding-deletion tests are kept unchanged.
  - `docs/modules/application_orchestration.md`: the deletion paragraph names the journal's delete.
- IR-003 (SR-011, CR-004, AR-018):
  - `ApplicationExecutionProducerProjector` and `APPLICATION_EXECUTION_CONTEXT_KEY` now live in `agent-execution/domain/application-execution-context.ts`, which imports only the contracts package; the old file and the key in `models.ts` are removed, with no re-export.
  - Importers repointed: the metadata store, `publish-artifacts-tool.ts` (the key and the projector) and its test, the journal store, the target authorization service, the AutoByteus backend factory.
  - `agent-run-config.ts`, `agent-run-execution-profile.ts`, `agent-run-provisioning-service.ts` and `flat-team-execution-callbacks.ts` (AR-018) read `ApplicationExecutionContext` from the contracts package.
  - Boundary tests: `run-history/**`, `agent-execution/**` and `agent-team-execution/**` import nothing from `application-orchestration/**`; the new file reads only the contracts.
- IR-002 (CRR-001):
  - `run-history/services/published-artifact-projection-service.ts`, `services/published-artifacts/published-artifact-projection-store.ts` and `published-artifact-snapshot-store.ts` (CR-002);
  - `run-history/services/agent-run-history-service.ts` (CR-001);
  - `docs/modules/application_orchestration.md`, `application_engine.md`, `standalone_agent_run_root.md`, `DESIGN.md` and two test comments (CR-003).
- Test fixture: `tests/fixtures/application-agent-run-fixtures.ts` (Lead Radar's working run on the real machinery; shared by SD-01 and UC-019).

## Important Assumptions

- An application handles events for a binding it no longer knows: the design accepts that `endBinding` appends `RUN_TERMINATED` before the rows go. Lead Radar already ignores unknown bindings, and the developer guide says so.
- Lead Radar's `package.json` SDK range (`^0.1.3`) and its version bump (1.1.0) wait for the SDK publish (DEC-004 release order: platform merge → AutoByteus beta → SDK 0.1.3 → Lead Radar). The SDK packages stay at 0.1.2 in this branch; the version bump belongs to the release.

## Known Risks

- **Web parser vs an older remote node:** the web feed parser now requires `agentActivityRevision`. A running-applications entry from a node without this change is dropped from the list (feed spec: "an entry without the revision is dropped"). This matters only if the web connects to an older node.
- **Lead Radar against an older AutoByteus:** its backend calls `agentExecution.delete`, which an older node lacks; the call fails and the error shows in the app. FU-001 covers gating installs by AutoByteus version.
- **Coordinator ID revealed:** a message to an app team's *team* run ID still gets `TARGET_IS_TEAM_RUN` naming the coordinator (kept by design, "Key Tradeoffs").

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Refactor` (run machinery) plus `Larger Requirement` (deletion, status)
- Reviewed root-cause classification: `Boundary Or Ownership Issue` and a missing capability
- Reviewed refactor decision: `Refactor Needed Now`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence: SD-01 fails on the old shape (two managers) and passes on the new one; the before/after tests for UC-016, UC-017 and UC-019 do the same.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`. Removed: the kernel builder, `APPLICATION_HOST_STANDALONE_RUNS`, the runtime count add-on, and the stub relay.
- Dead code in the touched files and modules removed: `Yes`.
  - The test-only `memoryRecorder` manager option was removed (step 1).
  - CRR-001 CR-002 (IR-002): `getPublishedArtifactProjectionService()`, `getPublishedArtifactProjectionStore()` and `getPublishedArtifactSnapshotStore()` are removed with their caches. This change had removed the publisher's defaults, their last live callers. `PublishedArtifactProjectionService` now takes its four collaborators as required options, with type imports only.
  - CR-001: the orphaned `NO_APPLICATION_RUNS` comment is removed.
- Dead code found elsewhere, added to `follow-ups.md`: none open. FU-007 was moved into this ticket by CRR-001 and is done in IR-002.
- Shared structures remain tight: `Yes`. `ApplicationRunRemoval` is a `Pick` of the two history services; `LiveApplicationRunOwnershipReader` holds one method, and the service's own reader extends it.
- Canonical shared design guidance reapplied: `Yes`
- Deviations from the planned design, each with its reason:
  1. **Studio views read the installed owner, not `applicationRunOf`.** Planned row "Studio views → `application-owned-run.ts` (`applicationRunOf`)". Built: the stream handlers and `application-run-stream-sessions.ts` take `Pick<ApplicationRunVisibility, "ownerOfRun">` (`run-history/services/application-run-visibility.ts`).
     - Reason: REQ-007 keeps the view read-only "as today", and today's rule is "an installed application owns the run" (records G/H). `applicationRunOf` answers null once the binding has ended, so a stopped Lead Radar run would turn editable and accept the user's messages.
     - `ownerOfRun` also gives the app's name for the read-only notice.
     - Module edge: `services/agent-streaming` → `run-history` existed already (`agent-stream-handler.ts:45` at base `1b9c6c9737`), so this adds no new direction.
     - The Runs list status feed uses the same reader: `RunStatusService.followApplicationAgentRun` is wired to `applicationHost.runVisibility.ownerOfRun` in `collaboration-composition.ts:342`.
  2. **Memory recorder.** Planned row "`AgentRunManager` → `agent-memory/.../agent-run-memory-recorder.ts`". Built: the manager does not import it. The recorder stays with `AgentRunResourceManager`, which already attached it per run, and the manager's unused option was removed (Principle 17).
- Changed source files within the size guardrails: `Yes`.
  - `agent-run.ts` is 500 effective lines (was 498).
  - `process-run-supervisor.ts` is 500 (renamed from `general-process-run-supervisor.ts`).
  - `agent-stream-handler.ts` is 492; `application-orchestration-host-service.ts` is 476.
  - The only file over 220 changed lines is the removed kernel builder.
- Notes: the boundary tests now read imports from the TypeScript syntax tree (`moduleImportsOf`). A self-test proves it sees multi-line imports, `export … from` and dynamic `import()`, and skips comments. I mutation-checked the two new rules: a multi-line `compositions` import in the supervisor input, and the old orchestration import in `run-history`, each fail with the importer and the target named.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`. No stored shape changed. The deletion removes existing rows; the journal table is deleted only if present (`hasJournalTable`), because the table is created lazily, not because of a version branch. The frozen migration copy (`app-data-migrations/frozen/`) is untouched.
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- No `pnpm` on PATH. I ran the scripts with `node`: the typecheck gate is `node ./scripts/typecheck.mjs`, and builds are `tsc -p tsconfig.build.json` per package. Running as root.
- The server `dist` and the SDK `dist` folders were built locally for the worker-based tests (`application-context-capabilities`, `application-backend`). The devkit was built and Brief Studio packed (`node ../../autobyteus-application-devkit/dist/cli.js pack`) for the Brief Studio integration tests.
- Web specs need `npx nuxt prepare` first.
- Lead Radar's `node_modules` is a link to a shared install holding the published SDK 0.1.2. Its backend therefore typechecks against the local SDK build (IMP-08b), not the published one.

## Checks Run

Evidence folder: `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/evidence/`.

Environment for every row: Linux 6.12 (linuxkit), Node v22.23.5, running as root, no `pnpm` on PATH. Paths are relative to `autobyteus-server-ts` unless named.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `NODE_OPTIONS=--max-old-space-size=4096 node ./scripts/typecheck.mjs` (production and test typecheck against `typecheck-baseline.json`; baseline shrunk 872 → 871 with `--update-baseline` first) | `29015e6148` | as above | all server `src` and `tests` | — | Pass | `evidence/IMP-01-server-typecheck-gate.txt` | `[typecheck] production errors: 0; test-file errors: 871 in 284 files (baseline 871 in 284 files)` and `[typecheck] PASS` |
| IMP-02 | `autobyteus-web`: `npx nuxt prepare`, `node ./scripts/guard-web-boundary.mjs`, `node ./scripts/guard-localization-boundary.mjs`, `node ./scripts/typecheck.mjs`, `npx vitest run components/applications services/runningApplications stores/__tests__/runningApplicationsStore.spec.ts components/layout/__tests__/LeftSidebarStrip.spec.ts composables/applications` | `29015e6148` | as above | web store, feed parser, types; the cross-package test that builds an `AgentRun` | UC-002 (Agent activity reload), DS-006 | Pass | `evidence/IMP-02-web-guards-typecheck-specs.txt` | `[typecheck] PASS`; `Tests  162 passed (162)`; both guards `Passed.` |
| IMP-03 | `npx vitest run tests/architecture/application-framework-boundaries.test.ts -t "autobyteus-80"`, then the same with two temporary import mutations (a multi-line `compositions` import in the supervisor input; the old orchestration import in `run-history`), then restored | `d8cabc0fef` tree | as above | boundary rules AR-014, AR-016, AR-017; the syntax-tree import reader | AC-018; Dependency Rules | Pass | `evidence/IMP-03-boundary-tests-mutation-check.txt` | `Tests  7 passed` on the code; `2 failed` under the mutations, naming `process-run-supervisor-input.ts -> compositions/late-application-host.js` and `agent-run-metadata-types.ts -> application-orchestration/domain/models.js` |
| IMP-05 | `npx vitest run tests/unit tests/app-data-migrations tests/architecture tests/agent-work-journal --exclude "**/*.integration.test.ts"` | tree of `d8cabc0fef` before the ARCH-REV-008 type moves (steps 1–6 code) | as above | whole server unit and architecture suites | UC-002…UC-024 unit coverage | Pass, apart from 8 environment failures (none in changed code) | `evidence/IMP-05-server-unit-suite-excerpt.txt`, `evidence/IMP-05-server-unit-suite-full.log` | `Tests  8 failed \| 10146 passed \| 15 skipped (10169)`. The 8 failures: <br>- `tracked-imports`: the new files were untracked at run time; it passes in IMP-07 after the commit. <br>- `web-generated-graphql-current`: `spawnSync pnpm ENOENT`. <br>- `user-file-routes`: an ETag timing flake. <br>- `app-config`, `unreadable-package-root`: running as root. <br>- `private-network-resolver`: this machine's VPN. <br>- Two Socratic files collect 0 tests. |
| IMP-06 | `npx vitest run tests/integration/application-orchestration tests/integration/application-backend tests/integration/run-history tests/integration/agent tests/integration/agent-team-execution` | tree of `d8cabc0fef` before ARCH-REV-008 | as above, Brief Studio package not built | orchestration, run history, agent and team integration | UC-002, UC-003, UC-006…UC-014 | Pass, apart from 21 tests that need the Brief Studio package (rerun in IMP-06b) | `evidence/IMP-06-server-integration-excerpt.txt`, `evidence/IMP-06-server-integration-full.log` | `Tests  21 failed \| 222 passed \| 39 skipped (282)`; every failure is `ENOENT … applications/brief-studio/dist/importable-package` |
| IMP-06b | Build the four `autobyteus-application-*` packages and the devkit with `tsc -p tsconfig.build.json`, `node ../../autobyteus-application-devkit/dist/cli.js pack` in `applications/brief-studio`, then `npx vitest run tests/integration/application-backend` | `d8cabc0fef` (server `dist` built from the steps 1–6 tree) | as above | the worker's `delete` capability (`application-context-capabilities`), the Brief Studio imported package, the standalone server and package | UC-002, UC-007, UC-022, AC-017 | Pass | `evidence/IMP-06b-application-backend-integration-with-brief-package.txt` | `Test Files  15 passed (15)`, `Tests  39 passed (39)` |
| IMP-07 | `npx vitest run tests/architecture tests/unit/workspaces tests/unit/services/agent-streaming tests/unit/run-history tests/unit/application-orchestration tests/unit/agent-team-execution tests/unit/compositions tests/unit/application-agent-tools tests/unit/application-platform` | `d8cabc0fef` | as above | what the ARCH-REV-008 type moves and the new tests reach | UC-004, UC-019, UC-020, UC-021, AC-018 | Pass, apart from 1 environment failure | `evidence/IMP-07-arch-rev-008-rerun.txt` | `Tests  1 failed \| 1253 passed \| 1 skipped (1255)`; the failure is `web-generated-graphql-current` (`spawnSync pnpm ENOENT`); `tracked-imports` passes |
| IMP-08 | Lead Radar: `node_modules/.bin/tsc -p tsconfig.frontend.json --noEmit`; `node_modules/.bin/vitest run --no-watch` | Lead Radar `932b5ca` | as above | `SearchDeletionService`, repository delete, command, renderer, app | UC-001 (AC-001…AC-004) | Pass | `evidence/IMP-08-lead-radar-tests.txt` | `frontend typecheck exit 0`; `Tests  189 passed \| 20 skipped (209)` |
| IMP-08b | Lead Radar backend: `tsc -p /tmp/ar80/lr-tc/tsconfig.json` (its `tsconfig.json` with the SDK packages mapped to the local builds), then `tsc -p tsconfig.json` with the published 0.1.2 | Lead Radar `932b5ca`; SDK from `d8cabc0fef` | as above | Lead Radar backend against the new SDK type | UC-001, AC-011 | Pass (local SDK); fails with the published 0.1.2 only on `delete`, as expected until 0.1.3 | `evidence/IMP-08b-lead-radar-backend-typecheck.txt` | `backend typecheck (local SDK) exit 0`; with 0.1.2: `Property 'delete' does not exist on type 'ApplicationAgentExecution'` |
| IMP-09 | Real `renderDetail` and `styles.css` bundled with esbuild into a static page, opened in a browser tab, screenshotted, buttons clicked by script | Lead Radar `932b5ca` | as above, Chromium tab | the Delete button and the detail header | UC-001 | Pass, after one fix | `evidence/IMP-09-lead-radar-detail-header-before-fix.png`, `evidence/IMP-09-lead-radar-detail-header-after-fix.png`, `evidence/IMP-09-lead-radar-render-setup.txt` | before: "Deleting…" row dropped below the title; after: actions stay top right in all four states; `{"afterDisabled":"none","afterEnabled":"clicked",…}` |
| IMP-10 | `npx vitest run tests/integration/application-orchestration tests/integration/run-history tests/unit/services/agent-streaming/application-run-status-sd01.test.ts tests/unit/workspaces/workspace-removal-guard.test.ts --reporter=verbose` | `29015e6148` | as above | deletion order and idempotence, refusal message, SD-01, UC-019 | UC-002, UC-003, UC-004, UC-019; AC-005, AC-006, AC-010 | Pass | `evidence/IMP-10-deletion-and-observation-tests.txt` | `Tests  34 passed (34)`, including `after: one run manager; the view gets the run's real status…` and `autobyteus-80 UC-019: blocks removal while an application's run uses the workspace` |
| IMP-11 | IR-002 checks. Greps for the removed getters and the stale names (`git grep … -- . ":!tickets"`); `NODE_OPTIONS=--max-old-space-size=4096 node ./scripts/typecheck.mjs`; `npx vitest run tests/unit/run-history/services/published-artifact-projection-service.test.ts tests/unit/services/published-artifacts tests/unit/run-history tests/unit/standalone-application-host/host-session-renewal-wiring.test.ts tests/architecture/application-framework-boundaries.test.ts tests/integration/application-backend/brief-studio-imported-package.integration.test.ts tests/unit/agent-execution --reporter=verbose` | `e7ebf6a440` | as above | the projection service and stores, the publication service, run history, agent execution, the boundary tests, the Brief Studio imported package | CR-001, CR-002, CR-003 | Pass | `evidence/IMP-11-crr-001-fixes.txt` | both greps `(git grep exit 1 — 1 means no match…)`; `[typecheck] PASS`; `Tests  2504 passed \| 9 skipped (2513)`; the two changed tests' `✓` lines |
| IMP-12 | IR-003 checks:<br>- module graph of base `1b9c6c9737`, the previous head `a2500f05d9` and this change (TypeScript import parser);<br>- greps for the old path;<br>- boundary tests on the code and with two mutations;<br>- `node ./scripts/typecheck.mjs`;<br>- server `dist` rebuilt;<br>- `npx vitest run tests/architecture tests/unit/agent-tools tests/unit/run-history tests/unit/application-orchestration tests/unit/agent-execution tests/unit/agent-team-execution tests/unit/application-platform tests/unit/application-engine tests/integration/application-orchestration tests/integration/run-history tests/integration/application-backend tests/integration/agent-team-execution tests/integration/agent`;<br>- `python3 scripts/check_repository_artifact_hygiene.py --only tracked-imports` | `6760481505` (the suites ran on the identical tree just before the commit) | as above | the moved file and its importers; the boundary tests; run history, orchestration, agent and team execution, the application backend | CR-004, AR-018; Dependency Rules | Pass, apart from 2 environment failures | `evidence/IMP-12-sr-011-move.txt` | graph: `new two-way pairs against base: []` and `two-way pairs: base 84 \| previous head 85 \| now 83`; boundary tests `Tests  7 passed` on the code, `2 failed` under the mutations; `[typecheck] PASS`; suites `Tests  2 failed \| 3736 passed \| 48 skipped (3786)`. The 2 failures:<br>- `web-generated-graphql-current`: `spawnSync pnpm ENOENT`;<br>- `tracked-imports`: `Test timed out in 5000ms`; run directly, the check prints `Tracked-import check passed. Tracked files scanned: 115638` in 5.4 s. |
| IMP-13 | IR-004 checks:<br>- `git grep` for the journal table name and `hasJournalTable` in `src` (frozen migration copies excluded);<br>- `npx vitest run tests/unit/application-orchestration/application-execution-event-journal-store.test.ts tests/unit/application-orchestration/application-run-binding-store.test.ts tests/unit/application-orchestration/application-execution-event-journal-recovery.test.ts tests/integration/application-orchestration/application-run-binding-deletion.integration.test.ts --reporter=verbose`, then the two store tests with the journal guard removed;<br>- `node ./scripts/typecheck.mjs`;<br>- server `dist` rebuilt;<br>- `npx vitest run tests/unit/application-orchestration tests/integration/application-orchestration tests/integration/application-backend tests/architecture/application-framework-boundaries.test.ts` | `db89ac26d3` (ran on the identical tree just before the commit) | as above | the journal store's delete, `deleteBinding`, the binding deletion through the host service, journal recovery, the application backend, the boundary tests | CR-005; UC-002, DS-004, AC-006 | Pass | `evidence/IMP-13-crr-004-journal-owner.txt` | grep: only `application-execution-event-journal-store.ts` names the table; `Tests  19 passed (19)`; mutation `Tests  2 failed \| 6 passed (8)` with `no such table: __autobyteus_execution_event_journal`; `[typecheck] PASS`; suites `Test Files  42 passed (42)`, `Tests  222 passed (222)` |

Mutation checks done during implementation without a saved log, for code review's information:
- SD-01 fails when the app branch in `agent-stream-handler.ts` is removed.
- The binding-deletion tests fail when the order is changed or the end step is skipped.
- The Lead Radar deletion tests fail when the order in `SearchDeletionService` changes.

Reuse note: IMP-05 and IMP-06 ran before the ARCH-REV-008 commit content. That content changes type imports only (no runtime path, per the review) and tests. IMP-07 and IMP-10 rerun every test file those changes touched, so IMP-05 and IMP-06 still stand for the runtime code.

- Base merged this round: `No` (the branch is on `1b9c6c9737`; no merge of `personal` since).
- Not run, and why:
  - Lead Radar e2e against a real node (done, failed, stopped, running and no-run searches) and the built UI check with Brief Studio (AC-008) are left to API/E2E: they need a real node, a Codex login and a browser suite.
  - Real-node restart e2e (AC-014) and per-runtime live factory runs are left to API/E2E.
  - `pnpm application-sdk:verify` (needs pnpm and the release workflow) is left to API/E2E or delivery.
  - Live-provider tests are gated (test vault) and were not run.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces:
  - Lead Radar's search detail header: the Delete button with its confirm and "Deleting…" states.
  - The studio's running-applications list: Agent activity reload. This is a data change only, with no visual change, covered by the store and feed specs.
  - The studio's app-run view: it already had the read-only notice; it now gets live frames and a real status.
- Approved references: requirements UC-001 (Delete in every status, confirmation text), design "Lead Radar" file table.
- Existing design system reviewed: Lead Radar's `styles.css` (`.btn`, `.btn-danger`, `.pill`, `.section-head`), the existing Stop button in the progress card, and the detail header layout.
- Surface used: the real `renderDetail` and `styles.css`, bundled with esbuild into a static page and opened in a browser tab. A full Lead Radar run needs a real node and a Codex login, so it is left to the API/E2E browser suite.
- Inspected:
  - Done, deleting, running and failed searches, plus a long target on a 420 px frame.
  - A click on the enabled button reaches the action; a click on the disabled "Deleting…" button does nothing.
  - The button keeps its focus outline; the disabled state has opacity 0.6.
- Issue found and corrected: with a long settings line, the wider "Deleting…" label pushed the status and button below the title, so the header jumped while the delete ran. The heading now shrinks (`.detail-heading { flex: 1 1 320px; min-width: 0 }`) and the actions keep their width (`flex: none`). The header still wraps below on a narrow frame.
- Evidence: IMP-09 (before and after screenshots, setup and interaction result).
- Remaining unverified:
  - the `confirm()` dialog and the post-delete selection move in the real app (covered by code reading and the service tests, not rendered);
  - dark mode (Lead Radar has none);
  - the studio's app-run view in a real browser.

## Downstream Coverage Hints / Suggested Scenarios

- UC-001 on a real node with Lead Radar for each search status:
  - a done, failed or stopped search is deleted: its rows are gone, the run folder is gone (QR-002), and the run has left the Runs list and memory search;
  - a running search: the run stops first, then the rows go;
  - a search with no binding: only its rows go;
  - a refusal (a delegated run of the agent still working): the error shows and the search stays.
- UC-002 from a second app: deleting Lead Radar's binding ID resolves and changes nothing (AC-006).
- UC-004 and UC-020 in the built studio: open a working Lead Radar run. It shows "running" and live text; the composer is the app's notice; Stop works. When the search ends, the run shows offline.
- UC-021 with Brief Studio's team: the team view shows the real statuses.
- The running-applications list re-reads Agent activity after an app deletes a run (`agentActivityRevision`).
- Restart with an ATTACHED Lead Radar binding (AC-014): it stays ATTACHED and is restored with the Application profile; the user's agent gets no restart reminder for it.
- The standalone host with Brief Studio (AC-017).

## API / E2E / Executable Coverage Investigation And Execution Still Required

- The real-node e2e listed under "Not run".
- The AC-011 SDK gates once the SDK version is bumped for release (`application-sdk:verify`, an app built with 0.1.2 still loads).
- Lead Radar `^0.1.3` and its version 1.1.0 after the SDK publish (DEC-004).
