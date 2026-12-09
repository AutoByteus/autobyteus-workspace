# Implementation Handoff: Computers for applications (autobyteus-752)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Large / High → independent architecture review (done:
  ARCH-REV-002 Pass, 9.9; SR-004/SR-005 passed ARCH-REV-004, 10/10; the founder ruled a reviewer Pass is his design
  approval) → implementation → Code Reviewer.
- Requirements doc: `tickets/in-progress/computers-for-applications-752/requirements-doc.md`
- Investigation notes: `tickets/in-progress/computers-for-applications-752/investigation-notes.md` (prototype in `prototype/`)
- Solution revision record: `tickets/in-progress/computers-for-applications-752/solution-revision-record.md` (SR-005)
- Design spec: `tickets/in-progress/computers-for-applications-752/design-spec.md`
- Supplemental task artifacts: `follow-ups.md` (FU-752-01..08), `handoff-implementation.md` (Release 2: SR-004, SR-005)
- Design review report: `tickets/in-progress/computers-for-applications-752/design-review-report.md`
- Architecture review revision record: `tickets/in-progress/computers-for-applications-752/architecture-review-revision-record.md`
- Triggering rework report: delivery's base-refresh Local Fix (`evidence/delivery/DEL-09-base-refresh-2026-12-09.txt`),
  then the Solution Designer's Release 2 (`handoff-implementation.md`)

All paths are under `/Users/normy/autobyteus_org/autobyteus-worktrees/computers-for-applications-752/`.

## Current Implementation Summary

An application's agents' computers become the application's: its page lists them and shows a screen (View/Control),
its backend lists and removes them and receives `COMPUTER_READY` / `COMPUTER_REMOVED`, Stop and package removal remove
them, and a standalone host answers "Computers need AutoByteus Studio". The computer manager gained one lifecycle rule
(AR-001) that every removal path goes through.

IR-003 merged autobyteus-80 (`45a8905c9a`). The merge exposed a collision: 80's `agentExecution.delete` deleted the
lookup rows a computer's owner is derived from (IMP-13). By SR-004 (DEC-010), the delete now removes the binding's
computers first (`run_deleted`, not reported). By SR-005 (AR-006), `create_computer` refuses `COMPUTER_RUN_ENDED` at
its record write when its run has ended, and the computer list reads through the manager's serialized tail.

- Implementation cycle: `Rework` (IR-003: base refresh, then SR-004/SR-005; IR-002 fixed CR-001; IR-001 initial)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-006`
- Related solution revision IDs: `SR-004`, `SR-005`, `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-004`, `ARCH-REV-005`
- Related code-review revision IDs: `CRR-006`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `DEL-09`
- Triggering finding IDs: CR-002, CR-003 (CRR-004); before them the base refresh, IMP-13 (DEC-010) and AR-006
- Branch `codex/computers-for-applications-752`, base `origin/personal` `7d7e6b621d`. Commits:
  - `c92cc8895d` feat(computers): computers for applications, server side;
  - `aca4dc3851` feat(computers): computers for applications, SDK, demo and docs;
  - `3457dcf130` fix(computers): read a screen's close code before noVNC's disconnect (found in the rendered check);
  - `889178f709` docs: the IR-001 handoff, revision record and evidence;
  - the IR-002 commit `623b7706bb`: CR-001's three unused type imports removed (`application-backend-host.ts`,
    `application-orchestration/domain/models.ts`), with this handoff and IMP-12.
  - `45a8905c9a`: the merge of `origin/personal` `098398976e` (autobyteus-80, v1.5.16-beta.2);
  - `d760ca44be`: the base-refresh rerun evidence and the IMP-13 probe;
  - `ef8bee5dbf`: SR-004 (run deletion removes its computers) and SR-005 (the record-write check), with the tests and docs;
  - `269868385a` (IR-006, SR-006): the `ApplicationComputerRemoval` port in
    `application-orchestration/domain/application-computer-removal.ts`. `ApplicationComputerService` extends it, and
    run control, catalog transition and the host service import only the port, so the module cycle is removed. A new
    architecture test guards the design's forbidden edges, and an `AgentRunManager` test covers the `isRunActive`
    premise;
  - `947ce5d1b7` (IR-005): DEC-009, the demo `applications/computer-desk` is AGPL-3.0-only (`package.json` `license`,
    its Apache-2.0 `LICENSE` deleted); `scripts/check_licensing.py` passes;
  - `0fe9f0888c` (IR-004): CR-002 (the host service's unread `ingressService` dependency removed with its production
    argument and its typed test arguments; FU-752-08 resolved) and CR-003 (the relay's reason comment).

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section / evidence reference: design spec, "Task Size And Architectural Risk".
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: the change spans the shared contracts, both SDKs, the server (computer manager, a new
  application-computers area, page routes, engine capability, run control, catalog transition, compositions) and a new
  demo, and adds public contracts and a concurrency rule, as the design said.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: IMP-13 was sent as a Design Impact, decided as SR-004 / SR-005, and is
  implemented here. Nothing is open.

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 | Preserved: agent tools, Studio's Computers tab and `/ws/computer-desktop` | `computers/computer-manager.ts` (`create`, `destroy`, idle, start sweep now go through the claim), `api/websocket/computer-desktop.ts` (imports the shared closes, values unchanged) | 739's manager tests pass unchanged beside the new ones; `create_computer` gains only `COMPUTER_REMOVED_WHILE_STARTING` (AR-005) |
| BEH-002 | Page list and screen | `api/rest/application-page-computers.ts`, `api/websocket/application-page-computer-desktop.ts`, registered in `api/rest/application-pages.ts` / `api/websocket/application-pages.ts`; `StudioApplicationComputerService.list/desktopOf`; SDK `application-page-base-urls.ts`, `application-computers-client.ts`, `computer-screen.ts`, `computer-screen-session.ts` | Owner-only (NAS-70, NAS-71); another application's or the user's computer is 4404 / absent; Control input notes use |
| BEH-003 | Two event families; backend list/remove | `application-computers/application-computer-event-relay.ts` → `ApplicationExecutionEventIngressService.appendComputerEvent`; worker maps `computerReady`/`computerRemoved`; capability `computers` (`application-engine-context-capability-handler.ts`, `application-handler-context-factory.ts`, engine client and worker bridge map `ApplicationComputersError`) | Relay keeps announcement order, waits for the startup gate, drops unowned computers and unreported reasons; a failed append logs and the next event still goes |
| BEH-004 | Every removal announced with its reason, once, only if it was ready | `ComputerManager.claimRemoval` / `removeClaimed` / `updateStarting` (AR-001) | Required lifecycle tests all present (see IMP-03) |
| BEH-005 | Stop and package removal remove the computers | `ApplicationRunControlService.stop` (after the bindings, `removeAll(app, "application_stopped")`, failures in `lastFailure`); `ApplicationCatalogTransitionService.forgetGoneApplications` (`application_removed`, logged) | Stop's Try again retries a computer whose removal failed (see Important Assumptions) |
| BEH-005 / AC-012 (SR-004, DS-011) | The backend's delete of a binding removes its computers | 80's `ApplicationOrchestrationHostService.deleteRunBinding`: after the run removal, `computers.removeBindingComputers(app, binding)` (`StudioApplicationComputerService.removeOwned` filtered by `ownerOf(...).bindingId`, reason `run_deleted`); a failure rejects ("The run's computers could not be removed: …") before `deleteBindingLookups`; standalone `[]`; wired in `create-application-orchestration-services.ts` | IMP-27: ready, team member and starting computers removed; no `COMPUTER_REMOVED`; lookup row present at removal; a failure keeps rows and binding and a repeat finishes; an ended (not deleted) binding still owns its computer |
| BEH-004 / BEH-005 (SR-005, AR-006) | No computer is written for an ended run; a list sees every queued write | `ComputerManager.create`'s serialized record write checks `deps.isRunActive(caller.runId)` → `COMPUTER_RUN_ENDED`; `listComputers` runs in `serialized`; `computer-composition.ts` injects `AgentRunManager.getInstance().hasActiveRun` | Team members: confirmed by reading the code and an existing test. A member activates through `AgentRunManager.beginActivation` with its own run ID (`configured-agent-activation-planner.ts`). The team's termination prepares and commits each member's termination through the manager (`flat-team-execution-manager.ts` `prepareTerminationOnce`), and a failure keeps the team active. `team-agent-tools-mcp-lifecycle.integration.test.ts:244-252` asserts `getActiveRun(member)` is null after an accepted team stop and is kept after a rejected one (rerun in IMP-24). No Design Impact. |
| BEH-006 | Standalone: "Computers need AutoByteus Studio" | `StandaloneApplicationComputerService`; `GET /_autobyteus/computers` → 409 in `register-standalone-application-rest.ts`; SDK maps it to `COMPUTERS_NEED_STUDIO` | `removeAll` answers nothing to remove |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

Server (`autobyteus-server-ts/src/`):
- `computers/computer-manager.ts` (499 effective lines after SR-005), `computer-lifecycle.ts` (new; `run_deleted`), `computer-inputs.ts` (new: the
  package and shared-folder resolution moved out to keep the manager under 500), `computer-refusal.ts`.
- `application-computers/` (new): `application-computer-service.ts`, `studio-application-computer-service.ts`
  (`ownerOf`), `standalone-application-computer-service.ts`, `application-computer-refusal.ts`,
  `application-computer-event-relay.ts`.
- `api/rest/application-page-computers.ts` (new), `api/websocket/application-page-computer-desktop.ts` (new),
  `api/websocket/computer-desktop-closes.ts` (new), `api/security/node-route-permissions.ts`.
- `application-engine/**` (capability, protocol, client, worker bridge, context factory, handler maps, launcher),
  `application-orchestration/**` (models, ingress, run control, catalog transition),
  `application-platform/runtime/**`, `application-standalone/**`.
- `compositions/studio-application-services.ts` (new: `createStudioApplicationServices` moved out of
  `build-studio-server.ts`, which was exactly 500 effective lines at the base and is now 436),
  `compositions/build-studio-server.ts` (calls `computers.manager.start()` once the runtime is bound),
  `compositions/computer-composition.ts` (no longer starts the sweeps; injects `isRunActive`, SR-005).
- IR-003: `application-orchestration/services/application-orchestration-host-service.ts` (80's `deleteRunBinding` gains
  the computers step; 470 lines), `application-platform/runtime/create-application-orchestration-services.ts`,
  `application-computers/*` (`removeBindingComputers`). Merge resolution in `compositions/build-studio-server.ts` (412)
  and `studio-application-services.ts` (63).

Shared and SDKs:
- `autobyteus-application-sdk-contracts/src/application-computers.ts` (new), `src/index.ts`.
- `autobyteus-application-frontend-sdk/src/`: `application-page-base-urls.ts`, `application-computers-client.ts`,
  `computer-screen-session.ts`, `computer-screen.ts`, `novnc.d.ts` (new); `application-client.ts`,
  `application-client-transport.ts`, `create-application-backend-mount-transport.ts`, `index.ts`; `package.json`
  (export `./computer-screen`, dependency `@novnc/novnc` `1.7.0-g7c36fab`, the version the web app uses).
- `autobyteus-application-backend-sdk/src/index.ts`: re-exports `ApplicationComputersError` and the computer types.

Demo and docs:
- `applications/computer-desk/` (new).
- `docs/custom-application-development.md` ("Computers"), `autobyteus-web/docs/application-bundle-iframe-contract.md`
  ("One page base"), `autobyteus-server-ts/docs/modules/computers.md` (refusal code, lifecycle rule, "Computers for
  applications"), `application_orchestration.md`, `application_backend_api_gateway.md`,
  `docs/design/node_access_model.md` (NAS-70, NAS-71), both SDK READMEs, `GLOSSARY.md`.

## Important Assumptions

- **Put-back on a failed removal of a ready computer (implementation decision).** When `docker rm` or the peer removal
  fails for a claimed `ready` computer, `removeClaimed` writes the record back to `ready` and rethrows. Without it the
  record would stay `removing`, invisible to every list, and neither 739's retry (destroy again, the idle sweep) nor
  Stop's **Try again** could remove it before the next node start. With it a retry claims again, and `removed` is still
  announced exactly once (when the removal finally succeeds). Tested ("a removal whose container cannot be removed
  puts the ready record back; the next removal repeats it and announces once"). A failed removal of a `starting` computer is not put back (it never was visible as ready); it stays
  `removing` until the next start sweep.
- **Backend SDK re-exports.** The design names the contracts' `ApplicationComputersError` and types; the backend SDK
  re-exports them (as it does `ApplicationConfigurationError`) so a backend can catch `COMPUTER_NOT_FOUND` and type its
  handlers without importing the contracts package.
- **Sweep start.** `computers.manager.start()` (the start sweep, then the idle sweep) runs in the background as before
  (739 also did not await it), now right after the application runtime is bound, so the relay listens before the sweep
  announces `node_restarted`.
- **noVNC** has no top-level await (checked in `core/util/browser.js`), so the devkit's esbuild bundles it; the demo
  page bundle is 466 KB unminified.

## Known Risks

- A crash between the `ready` write and the relay's journal append: the backend can get `COMPUTER_REMOVED`
  (`node_restarted`) for a computer it never saw ready (by design; documented in the developer docs and computers.md).
- A computer with AutoByteus removed while it pairs can leave a `computer`-marked peer until the next start sweep (739
  behavior; documented).
- FU-752-03: the start sweep removes every container labelled with this node, also one created while it runs
  (pre-existing; this ticket only moves when the sweep starts).
- Failed-start folders: 739's behavior is kept: only `start_failed` deletes the new, empty folders; every other removal
  keeps them.
- A starting computer whose removal fails stays `removing` (and counts toward the limit of 4) until the next start sweep.
- Shared limits: one application can use all 4 computers and all 4 streams (DEC-007, documented).
- A journal append that fails for a relay event loses that event (logged); accepted in the design (no retry machinery).
- SR-005 reads run activity only at the record write; a run that ends after it is covered by the removers' claim
  (design "Risks"). FU-752-07: a run whose termination fails in 80's `endBinding` stays active and could still create a
  computer after its binding is deleted (80's existing behavior).
- A future path that deletes lookup rows besides `deleteRunBinding` would again leave computers ownerless. The rule is
  written at both ends, and IMP-27 guards today's path.
- FU IDs: `follow-ups.md` now has two rows numbered FU-752-08. Mine (the unread `ingressService`) was resolved in
  IR-004; the Solution Designer's (the module cycles through a third module, ARCH-REV-005 AR-007) is open. The designer
  owns the file, so I left the numbering alone.
- `docs/custom-application-development.md`: delivery asked me to leave this file alone because of its "Versions"
  wording. Step 7 of the design required one sentence in "Delete the runs your application started" (the computers go
  too, with no event), so I added only that sentence and did not touch "Versions".

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: `No Design Issue Found`
- Reviewed refactor decision: `No Refactor Needed` (only the close codes move to a shared file)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: two size-driven moves that change no behavior: `computer-inputs.ts` (out of the manager) and
  `studio-application-services.ts` (out of `build-studio-server.ts`); the architecture test that pins the assembly
  (`tests/architecture/application-framework-boundaries.test.ts`) now reads both composition files.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (old pages keep working because the bootstrap is unchanged; no
  second path).
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (the manager's `update` and `removeRecord` are gone; the
  route-local close codes moved; unused imports in `build-studio-server.ts` removed).
- Dead code found elsewhere, added to `follow-ups.md`: none open. IR-003 removed the host service's unused private
  getter and `requireBinding`, which were already dead before 752 and in 80. IR-004 (CR-002) also removed its unread
  `ingressService` dependency, which resolves FU-752-08. CR-001 (IR-002) removed three unused type imports that the base already had in two touched files.
- Shared structures remain tight: `Yes` (`ApplicationComputer` is one type for the page list and backend list; the
  event payloads carry only `computerId`, `kind`, `reason`).
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes`
  (`computer-manager.ts` 495, 218 changed lines; `build-studio-server.ts` 500 → 436; mount transport 388).
- Notes: —

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` (computer records) / `Directly Usable — No Migration` (journal families).
- Design-spec decision reference: "Persisted Data / State Transition Decision".
- Implementation follows the approved decision: `Yes` (the record shape is unchanged; the journal gains two family
  values in its text column).
- Direct-use evidence: the start sweep reads 739's records (including ones left `removing`) with no change.
- Migration implementation: N/A.
- Deviation: `None`

## Environment Or Dependency Notes

- macOS (Darwin 25.5), Node 22, pnpm 10.28.2. `pnpm install` adds `@novnc/novnc` to the frontend SDK and the
  `applications/computer-desk` importer to `pnpm-lock.yaml`.
- After building the devkit in a fresh worktree, run `pnpm install` again so `applications/*` get the `autobyteus-app`
  bin link.

## Checks Run

Evidence folder: `tickets/in-progress/computers-for-applications-752/evidence/implementation/`. "Working tree" = the
source later committed as `aca4dc3851` on `c92cc8895d`; after those runs only the architecture test fix (IMP-04), the
contracts test (IMP-08) and `3457dcf130` (the screen's close listener and the demo's layout; IMP-07, IMP-10 and IMP-11
were rerun on it) changed. The server and web checks do not read the files `3457dcf130` changed.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts typecheck` | working tree | macOS 25.5, Node 22 | server `src` and tests, shared packages | all | Pass | `IMP-01-server-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 924 in 291 files (baseline 924 in 291 files)` |
| IMP-02 | `pnpm -C autobyteus-web typecheck` | working tree | same | web app and cross-package tests (compile server `src`) | all | Pass | `IMP-02-web-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` |
| IMP-03 | `pnpm -C autobyteus-server-ts test:unit` | working tree | same | whole server unit + architecture suite, incl. the 752 tests (manager lifecycle 27/27, Studio service, relay, page routes, engine, run control, catalog transition, permissions) | BEH-001–006 | Pass after IMP-04 (one architecture test pinned the moved call) | `IMP-03-server-unit.log`, `IMP-03-server-unit-excerpt.txt` | `Test Files  1 failed \| 1204 passed \| 5 skipped (1210)`; the one failure is `agent-provider-composition-boundaries.test.ts:391` |
| IMP-04 | `vitest run` of both architecture tests that pin the Studio composition | `aca4dc3851` | same | `tests/architecture/agent-provider-composition-boundaries.test.ts` (now reads `studio-application-services.ts` with `build-studio-server.ts`), `application-framework-boundaries.test.ts` | — | Pass | `IMP-04-architecture-rerun.log` | `Tests  33 passed (33)` |
| IMP-05 | `test:integration:prepare`, then `pnpm -C autobyteus-server-ts test:integration` | working tree | same; load 67 at start, `fseventsd` 77% CPU | whole server integration suite (fakes updated for the new inputs) | BEH-002, BEH-003, BEH-005 | Pass after IMP-06 (one FSEvents timing failure outside this change) | `IMP-05-server-integration.log`, `IMP-05-server-integration-excerpt.txt`, `IMP-05-integration-prepare.log` | `Test Files  1 failed \| 98 passed \| 21 skipped (120)`; the failure is `file-system-watcher.integration.test.ts` |
| IMP-06 | `vitest run tests/integration/file-explorer/file-system-watcher.integration.test.ts` | working tree | same | the watcher file alone (TESTING.md "File watching on a busy Mac") | — | Pass | `IMP-06-watcher-rerun.log` | `Tests  14 passed (14)` |
| IMP-07 | `pnpm -C autobyteus-application-frontend-sdk test` | `3457dcf130` | same | SDK build; `application-computers.test.mjs` (URL derivation Studio/standalone, list, 409 → `COMPUTERS_NEED_STUDIO`, network failure / 404 / 500 / 403 / bad body → `COMPUTERS_UNAVAILABLE` (AR-002)), `computer-screen-session.test.mjs` (end reasons 4502/4404/4429/other with noVNC's close handler in browser order, null URL, own close, mode switch and its wait), type test | BEH-002, BEH-006 | Pass | `IMP-07-frontend-sdk-test.log` | `# pass 34`, `# fail 0`, `exit=0` |
| IMP-08 | contracts `pnpm test`; backend SDK `pnpm test` | `aca4dc3851` + contracts test | same | `ApplicationComputersError` (codes, `instanceof` across copies); backend SDK | BEH-003 | Pass | `IMP-08-contracts-backend-sdk-test.log` | `# pass 15`; `Tests  10 passed (10)` |
| IMP-09 | demo on the real standalone host: `pnpm dev --no-open` in `applications/computer-desk`, page opened, list and backend calls | `aca4dc3851` | same; this worktree's server build | standalone route, standalone service through the engine capability, SDK error mapping, demo page | BEH-006, AC-009 (page and backend side) | Pass | `IMP-09-standalone-calls.txt`, `IMP-09-standalone-page.png`, `IMP-09-standalone-dev.log` | `409 {"code":"COMPUTERS_NEED_STUDIO",…}`; `removeComputer -> 500 {"detail":"Computers need AutoByteus Studio."}`; page text "Computers need AutoByteus Studio." |
| IMP-10 | demo `pnpm typecheck && pnpm build && autobyteus-app validate --target package` | `3457dcf130` | same | the demo's TypeScript, the devkit pack (noVNC bundled), package validation | AC-011 | Pass | `IMP-10-demo-pack-validate.log` | `Package is valid:` |
| IMP-11 | Rendered check of the packed demo page: `evidence/implementation/render-harness/harness-server.mjs` (a standalone-shaped fake host: bootstrap, list, backend calls) whose desktop stream relays to one container `impl752-render-cmp` (`autobyteus/chrome-vnc:1.5.0`, removed by exact name afterwards); page driven in a browser tab | `3457dcf130` (run 1 on `aca4dc3851` found the defect) | same; one container, one tab | the page, `computers.list()`, `showComputerScreen` over real noVNC and a real RFB server, View → Control switch, end on removal, the demo's Remove and events list | BEH-002 (page side), AC-002/003/004 shapes | Pass after the fix | `IMP-11-harness-server.log`, `IMP-11-control-screen.png`, `IMP-11-removed-by-application.png`, `IMP-11-run1-view-screen.png`, `IMP-11-run1-list-before-row-fix.png`, `IMP-11-harness-server-run1-before-fix.log` | `stream ended cmp_render01 mode=view …` then `upgrade …/cmp_render01/desktop mode=control` 1 ms later; page notice "The computer was removed." after the 4502 close; canvas 1920×1080 |
| IMP-12 | `pnpm -C autobyteus-server-ts typecheck`; `tsc -p tsconfig.build.json --noEmit --noUnusedLocals --noUnusedParameters` filtered to the two files | the IR-002 commit | same | `application-backend-host.ts`, `application-orchestration/domain/models.ts` (CR-001) | — | Pass | `IMP-12-server-typecheck-cr001.log` | `[typecheck] production errors: 0; test-file errors: 924 in 291 files (baseline 924 in 291 files)`; no unused-locals errors in the two files |

- IR-002 changed only type-only imports, so no runtime check reads them differently; IMP-01 to IMP-11 stand.

**Base refresh (IR-003, delivery's Local Fix).** The merge commit is `45a8905c9a`. It merged `origin/personal`
`098398976e` (autobyteus-80, v1.5.16-beta.2, SDK 0.1.3) into the branch tip `38643717ad`, which was validated as
`623b7706bb` (IMP-01 to IMP-12). The rerun plan follows delivery's four groups and is recorded once here.
- Group 1, whole-tree gates: IMP-14, IMP-17 and IMP-18.
- Group 2, the hand-resolved files: IMP-15 and IMP-19.
- Group 3, 752's tests that read code 80 changed: IMP-20 and IMP-21.
- Group 4, 80's tests that exercise code 752 changed: IMP-22.
- IMP-13 is the collision probe and IMP-16 checks the versions.

All of these checks run on `45a8905c9a`, on macOS 25.5 with Node 22, using `--maxWorkers=2` and one run at a time.
The other IR-001 checks stand: their code did not change in the merge beyond what these groups read.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-13 | `vitest run` of the probe (kept in evidence, not in the suite) | `45a8905c9a` | same | 80's `deleteRunBinding` with the real binding, lookup and journal stores, observer and terminal transition; 752's `StudioApplicationComputerService` and `ApplicationComputerEventRelay`; the computer manager is a fake | BEH-001, BEH-003, BEH-005 (collision) | Collision confirmed; sent as a Design Impact and decided as DEC-010 | `IMP-13-binding-deletion-computer-collision.probe.test.ts`, `IMP-13-collision-probe.log` | `Tests 2 passed`. After the delete, the computer is still on the node but is not listed: `desktopOf` returns null (4404), `remove` gives COMPUTER_NOT_FOUND, `removeAll` removes nothing, and the relay journals nothing. The control case (an ended binding) still owns its computer. |
| IMP-14 | `pnpm -C autobyteus-server-ts typecheck`, plus `tsc --noUnusedLocals` filtered to the resolved files | `45a8905c9a` | same | whole server | all | Pass | `IMP-14-server-typecheck.log` | `production errors: 0; test-file errors: 871 in 284 files (baseline 871 in 284 files)`; no unused locals in the resolved files |
| IMP-15 | `vitest run tests/architecture` | `45a8905c9a` | same | both architecture tests that pin `build-studio-server.ts` and `studio-application-services.ts` | — | Pass | `IMP-15-architecture.full.log` | `Test Files 16 passed`, `Tests 83 passed` |
| IMP-16 | the four SDK `package.json` versions; `pnpm application-sdk:verify` | `45a8905c9a` | same | SDK version consistency (no bump) | — | Pass | `IMP-16-sdk-verify.log` | all four packages at 0.1.3; `Application SDK versions are consistent.` |
| IMP-17 | `pnpm -C autobyteus-web typecheck` | `45a8905c9a` | same | web app and cross-package tests | all | Pass | `IMP-17-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` |
| IMP-18 | `pnpm check:contract-dist` | `45a8905c9a` | same | the tracked contract `dist/` | — | Pass | `IMP-18-contract-dist.log` | `PASS: the tracked dist/ of 3 contract packages matches their source.` |
| IMP-19 | `pnpm -C autobyteus-server-ts build` | `45a8905c9a` | same | the server build and its smoke checks | — | Pass | `IMP-19-server-build.log` | `Sanitized built-module/bootstrap smoke passed without DATABASE_URL.` |
| IMP-20 | `vitest run` of 16 files: the unit tests for the capability handler, handler-context-factory, engine client, backend-definition-loader, platform-runtime-isolation, run-control-service and catalog-transition-service; `app-owned-launch-request-correlation`; `brief-artifact-startup-catchup`; the tests for the computer manager, Studio computer service, event relay and page routes (`application-page-computers`, `application-page-computer-desktop`, `application-pages`); and the Brief Studio imported-package integration test | `45a8905c9a` | same | 752's code paths over 80's protocol, handler, context, runtime and run-control changes | BEH-001–006 | Pass | `IMP-20-group3-server.full.log` | `Test Files 16 passed`, `Tests 149 passed` |
| IMP-21 | `pnpm test` in contracts, frontend SDK, backend SDK and devkit | `45a8905c9a` | same | the four SDK packages | BEH-002, BEH-003, AC-011 | Pass | `IMP-21-sdk-packages.log` | `# pass 15`; `# pass 34`; `Tests 10 passed`; `# pass 102` |
| IMP-22 | `vitest run` of `application-run-control.e2e`, `application-run-deletion.e2e`, `application-runs-outside-collaboration.e2e`, `application-run-binding-deletion.integration`, `application-run-single-stop.integration`, `owner-and-routed-stop` and `application-run-binding-store` | `45a8905c9a` | same | 80's Stop, delete and run paths through the composition and run control that 752 changed | — | Pass | `IMP-22-group4-incoming.full.log` | `Test Files 7 passed`, `Tests 37 passed` |
| IMP-23 | `pnpm -C autobyteus-server-ts typecheck`; `tsc --noUnusedLocals --noUnusedParameters` filtered to the changed sources | `ef8bee5dbf` | same | whole server | all | Pass | `IMP-23-server-typecheck.log` | `production errors: 0; test-file errors: 871 in 284 files (baseline 871 in 284 files)`; no unused locals in the changed sources |
| IMP-24 | `vitest run` of the changed area (81 files): `tests/unit/computers`, `tests/unit/application-computers`, `tests/unit/application-orchestration`, `tests/unit/application-engine`, `tests/unit/application-platform`, the page and computer route tests, `tests/architecture`, `tests/integration/application-computers`, `tests/integration/application-orchestration`, the context-capabilities and Brief Studio integration tests, `team-agent-tools-mcp-lifecycle.integration`, `application-run-deletion.e2e`, `application-run-control.e2e` | `ef8bee5dbf` | same | SR-004 and SR-005 and everything that builds the host service, the manager or the computer service | BEH-001–006, AC-012 | Pass | `IMP-24-changed-area.full.log` | `Test Files 81 passed`, `Tests 515 passed` |
| IMP-25 | `pnpm -C autobyteus-web typecheck` | `ef8bee5dbf` | same | cross-package tests compiling server `src` | — | Pass | `IMP-25-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` |
| IMP-26 | `pnpm -C autobyteus-server-ts build` | `ef8bee5dbf` | same | server build and smoke | — | Pass | `IMP-26-server-build.log` | `Sanitized built-module/bootstrap smoke passed without DATABASE_URL.` |
| IMP-27 | `vitest run tests/integration/application-computers` (verbose), the IMP-13 probe promoted as the regression test; also run once with the fix taken out and once without the record-write check (not kept) | `ef8bee5dbf` | same | real host service, stores, observer, terminal transition, run control, computer service, relay and `ComputerManager` (Docker and readiness scripted) | AC-012, SR-004, SR-005 | Pass; fails without the fixes | `IMP-27-regression-test.log` | `Tests 7 passed`. Without `removeBindingComputers` in the delete: 4 failed (the ready, team, starting and failure cases). Without the record-write check: both held-`create` cases and two manager unit cases failed. |
| IMP-28 | `pnpm -C autobyteus-server-ts typecheck`; `tsc --noUnusedLocals --noUnusedParameters` filtered to the IR-004 files | the IR-004 commit | same | whole server | — | Pass | `IMP-28-server-typecheck.log` | `production errors: 0; test-file errors: 871 in 284 files (baseline 871 in 284 files)`; nothing unused in the three changed sources |
| IMP-29 | `vitest run` of every test that builds `ApplicationOrchestrationHostService` (9 files), plus the relay test, `tests/unit/application-platform`, `tests/architecture`, `application-run-deletion.e2e` and `application-run-control.e2e` | the IR-004 commit | same | CR-002's constructor change and its production wiring; CR-003 is a comment | — | Pass | `IMP-29-cr002-host-builders.full.log` | `Test Files 41 passed`, `Tests 258 passed` |
| IMP-30 | demo `pnpm typecheck && pnpm build && autobyteus-app validate --target package` | the IR-005 commit | same | the demo after its licence change (no `LICENSE` file in the package) | AC-011 | Pass | `IMP-30-demo-pack-validate-agpl.log` | `Package is valid:` |
| IMP-31 | `python3 scripts/check_licensing.py` | the IR-005 commit | same | the repository's licence claims (DEC-009) | — | Pass | `IMP-31-check-licensing.log` | `Licensing is consistent.` |
| IMP-32 | `pnpm -C autobyteus-server-ts typecheck`; `tsc --noUnusedLocals --noUnusedParameters` filtered to the SR-006 files | `269868385a` | same | whole server | — | Pass | `IMP-32-server-typecheck.log` | `production errors: 0; test-file errors: 871 in 284 files (baseline 871 in 284 files)`; nothing unused in the changed sources |
| IMP-33 | `vitest run` of `tests/architecture` (with the new `application-computers-dependency-rules.test.ts`), `agent-run-manager.test.ts`, `tests/unit/{application-computers,application-orchestration,application-engine,application-platform,computers}`, the page computer routes, `tests/integration/{application-computers,application-orchestration,application-backend}`, `team-agent-tools-mcp-lifecycle.integration`, `application-owned-studio-run-model-config.integration`, `application-run-deletion.e2e`, `application-run-control.e2e` | working tree of `269868385a` (the new files not yet staged) | same | the port and its three askers, both services, the guard, the termination premise, the team-member test | DS-006, DS-007, DS-011 | Pass after IMP-34 | `IMP-33-sr006-changed-area.full.log` | `Test Files 1 failed \| 95 passed (96)`, `Tests 1 failed \| 599 passed`. The one failure is `tracked-imports.test.ts`, because the new port file was not yet tracked |
| IMP-34 | the new files staged, then `vitest run tests/architecture/tracked-imports.test.ts` | `269868385a` | same | the repository's tracked-import check | — | Pass | `IMP-34-tracked-imports-rerun.log` | `Tests 2 passed (2)` |

- Stop's order on the merged tree, read and covered by `application-run-control-service.test.ts` in IMP-20: the bindings
  end, then `computers.removeAll(app, "application_stopped")` runs, then the worker stops.
- `application-sdk:verify-packed` runs on CI. `codegen:check` was not run, as delivery's plan says.

- Second pass for SR-004/SR-005 (IMP-23 to IMP-27, on `ef8bee5dbf`): this pass reran only the area the change
  touched, on top of IMP-14 to IMP-22. Not rerun: the SDK package suites, contract dist and `application-sdk:verify`
  (IMP-16, IMP-18, IMP-21), because no SDK, contracts or devkit file changed; the frontend checks IMP-07, IMP-10 and
  IMP-11, because no page or SDK code changed.

- Base merged this round: `Yes` (`45a8905c9a`)
- Not run, and why: the E2E acceptance criteria with a real computer in real Studio (AC-001–AC-008), AC-009's agent
  tool refusal (needs a model run), AC-010 (Brief Studio built with SDK 0.1.2) and the phone refusal over a real pairing
  are API/E2E's. Server E2E (`pnpm test:e2e`) not run: no E2E file changed and the route-level behavior is covered by
  unit route tests; left to API/E2E with the real server.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: the demo page `applications/computer-desk` (the SDK's screen view inside it): list,
  show a screen, View/Control, removal while shown, the demo's Remove, the events list; the standalone notice.
- Approved references: requirements DEC-005 (a very small demo: prompt box, list, screen with View/Control, backend
  events); design C4 (end reasons and their messages).
- Design system reviewed: the devkit starter's page and the web app's screen view (`useVncSession.ts`: scaling, mode
  switch wait); the demo keeps a plain light layout, being a sample.
- Surface used: the packed page on the real standalone host (IMP-09) and on the render harness with a real RFB server
  (IMP-11). Studio itself was not used: the iframe, page token and owner gate are covered by the route unit tests and
  are API/E2E's with a real computer.
- States inspected: standalone notice; list with a ready and a starting computer (Show disabled for starting); empty
  list; screen in View, switched to Control (one reconnect after the old stream closed), with pointer input sent;
  removal while shown ("The computer was removed."); Remove from the page (`removed_by_application` in the events);
  the next computer shown after a removal.
- Issues found and corrected: (1) **a removed computer ended as "connection-failed"**: the close listener was
  registered after noVNC's own `onclose` (fixed in `3457dcf130`, test fake now models the order); (2) a starting
  computer's row wrapped its buttons onto two lines; (3) the card headers' titles sat lower than their buttons; (4) the
  screen title upper-cased the computer ID.
- Remaining unverified: `not-available` (4404) and `too-many-screens` (4429) were not produced in the browser (the same
  close-code path as 4502, unit-tested in IMP-07); narrow widths (the demo is a two-column desk for Studio's
  application panel); keyboard input in Control against the real input filter (API/E2E).

## Downstream Coverage Hints / Suggested Scenarios

- AC-001–AC-007 with the demo in Studio and a real computer: list `starting` → `ready`; View (keys do nothing,
  `lastUsedAt` unchanged) and Control (input acts, counts as use); remove while shown → page "removed"; 5th stream →
  "too many screens"; each removal reason reaching `computerRemoved` (destroy, idle, the demo's Remove, Stop then Enter,
  node restart); a team member's computer (`producer.displayName`).
- AC-008: two applications and a user run; B never sees A's or the user's computer (list, stream 4404, backend
  `COMPUTER_NOT_FOUND`).
- Stop while `create_computer` is starting: the tool ends `COMPUTER_REMOVED_WHILE_STARTING`, no events.
- AC-009 on the real standalone host (`pnpm dev` in `applications/computer-desk`), AC-010 with Brief Studio built with
  SDK 0.1.2.
- A phone: both page routes refused `NODE_ROUTE_NOT_PERMITTED`.
- AC-012 live, from the code reviewer: the backend deletes its run while it has a computer, the page list empties, the
  node's count drops, and no `COMPUTER_REMOVED` arrives. The demo has no delete command yet, so the probe package needs
  one.
- The CFA suite predates the autobyteus-80 merge and needs a rerun on the merged tree.
- `create_computer` while its run is being stopped or deleted ends `COMPUTER_RUN_ENDED` (SR-005), with no computer left.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- All E2E acceptance criteria with a real computer (AC-001–AC-008), AC-009 on a real standalone host with an agent run,
  AC-010 regression, run on the real Studio server. Docker: one named container at a time.
- DEC-006 (npm publication of the SDK version) stays with the founder at delivery; the docs' version line names "the SDK
  release after 0.1.2", and the version table gets its row at release.
