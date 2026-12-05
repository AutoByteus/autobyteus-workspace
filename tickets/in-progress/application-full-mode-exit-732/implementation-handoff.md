# Implementation Handoff — autobyteus-732 (application full-mode exit)

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/application-full-mode-exit-732`, branch
`codex/autobyteus-732-application-full-mode-exit`, base `origin/personal` @ `0ce9abfd1c`. Paths below are relative to
the worktree; the ticket folder is `tickets/in-progress/application-full-mode-exit-732/`.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Large / High; independent architecture review was selected and
  passed (ARCH-REV-003 full, ARCH-REV-004…006 narrow). Implementation goes to the Code Reviewer (Large/High rule).
- Requirements doc: `requirements-doc.md` (SR-002, approved; addendum 2026-12-05)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (SR-001…SR-008)
- Design spec (required on every route): `design-spec.md` (SR-003…SR-008)
- Supplemental task artifacts: approved UI/UX spec
  `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-full-mode-exit-732/ui-ux-spec.md`
  (VIS-001…VIS-025; reference implementation `git diff 1b061933 b8408807` in `autobyteus-web-design`);
  `evidence/repro/`, `evidence/data-contract/`, `evidence/mockup/`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md` (ARCH-REV-001…006)
- Triggering rework report, revision record, or evidence: N/A (initial implementation). The three Design Impacts this
  implementation raised during the work (SR-006 devkit `config`, SR-007 single-run stop, SR-008 run lookup lifetime)
  were resolved upstream and are built.

## Current Implementation Summary

An entered application now stays open beside the AutoByteus navigation. Leaving it (any navigation item, Back, "Back to
AutoByteus") keeps its page and backend running; the running app shows as a row under Applications, a dot on the
collapsed strip and a chip on its card and page; entering again shows the same page at once. Full screen is per visit.
Stop (with a confirmation that names the working agents) is the only way an app ends; a stopped app stays stopped (also
after a restart) until the user enters it again. The application page is simplified (no technical details; agents by
name, a Default/Custom folder, settings, secrets as password fields). Runs an application started are out of the user's
run list and Workspaces unless "Show application runs" is on; they show in the app's Agent activity, open read-only, and
cannot be deleted while the app is installed. Each app's folder now has a short name (`applications/lead-radar/`) kept in
record A, moved once by a startup migration; new app runs work in its `workspace/` folder.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-002` (requirements), `SR-003`…`SR-008` (design)
- Related architecture-review revision IDs: `ARCH-REV-003`, `ARCH-REV-004`, `ARCH-REV-005`, `ARCH-REV-006`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

Commits on the branch (oldest first):

| Commit | Slice | What |
| --- | --- | --- |
| `ae8af85f3c` | 1–2 | Record A, short folders, migration `20261204_application_short_folders`, capability `application_storage`, devkit `config` (SR-006) |
| `27a2013972` | 3 | Stop marks (record C), launcher/dispatch/tool gates, run control Enter/Stop, REST `…/backend/stop`, 409 `APPLICATION_STOPPED` |
| `f44b06e85c` | 4 | Working phases, record D, Agent activity (E), running feed (F), single-run stop through the host (SR-007) |
| `4cf84baa46` | 4 | Test: app database path under the short folder |
| `c7f30ccb42` | SR-008 | Run lookup keeps ended bindings' runs; rebuilt from binding records at resume |
| `4915b271a8` | 5 | Run owners (G, H), visibility rule, setting I, delete refusal |
| `11198ea321` | 6 | All web work, plus Stop answering `stopped` with `lastFailure: null` |
| `7ba57b7c4d` | 7 | Docs, GLOSSARY, application page header at 768px |
| `b6319e7281` | — | Icon tile markup passes `audit:localization-literals` |
| `2d31c6e49b` | — | Whole web suite findings: setting I in the settings catalogs, rem text on the folder tile, an Org spec mock |
| `fdf22583b6` | — | Framework boundary test counts the new application components |
| `1db16093f6` | — | Two new specs type-check |
| `c25c997d15`, `30b21a9307`, last commit | — | Ticket folder, evidence, this handoff, `docs/design-cases.md` (the Solution Designer's edit) |

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Large`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: `design-spec.md` → "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: 252 files changed (server 157, web 93) across new REST, WebSocket
  and GraphQL contracts, a migration that renames data folders, two new tables, one new column, a setting, and Stop
  against concurrent starts. None of the three escalation triggers fired in what this round could check: no list path
  bypasses `ApplicationRunVisibility`; no released migration writes `workspaceRootPath` outside the predecessors file;
  the hidden-iframe premise (ASM-001) holds in Chromium (IMP-15) and is not yet measured in Electron (see Not run).
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None` open. Three were raised and resolved during implementation (SR-006,
  SR-007, SR-008). One design gap is noted under Known Risks (default folder while a custom folder is saved).

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 | Enter shows the app beside the navigation under the bar; Full screen per visit with one floating control | `autobyteus-web/composables/useApplicationEntry.ts` → `stores/applicationHostStore.ts` (kept pages, shown app, `hostShellPresentation 'application_full_screen'`) → `components/applications/fullMode/ApplicationFullModeHost.vue` (in `layouts/default.vue`), `ApplicationFullModeBar.vue`, `ApplicationFullScreenControl.vue`, `ApplicationKeptPage.vue` | Done. Spec `ApplicationFullModeHost.spec.ts`, `applicationHostStore.spec.ts`; render C, F |
| BEH-002 | Ordinary navigation leaves; "Back to AutoByteus" returns to the screen used before entering | `applicationHostStore` return route; host hides the kept page (`invisible` + `inert`), never unmounts it; a route alone never enters | Done. Render D, F (`exitedNavigation: true`) |
| BEH-003 | Leaving sends nothing to the node; the backend keeps running | Nothing on leave; kept page stays attached | Done. Render D (`frameStillAttached`), E (counter 2) |
| BEH-004 | Running rows, strip dot, chips from the node | Server `application-orchestration/services/running-applications-feed.ts`, `api/websocket/running-applications.ts` (`/ws/applications/running`); web `services/runningApplications/runningApplicationsFeed.ts`, `stores/runningApplicationsStore.ts`, `RunningApplicationRows.vue`, `LeftSidebarStrip.vue`, `ApplicationRunningChip.vue` | Done. Render C/D (`runningRow: true`); strip dot only on the collapsed strip (spec) |
| BEH-005 | Running row / Enter shows the same page at once | `useApplicationEntry.enterApplication` attaches to the kept page without a new launch | Done. Render E (`sameFrame: true`, counter 2) |
| BEH-006 | "Reload page" (label) opens a new page for the same backend | `applicationHostStore` new page launch ID; bar menu | Done. Spec "Reload page opens a new page for the same backend" |
| BEH-007 | Stop ends runs and backend; held stopped | Server `application-orchestration/services/application-run-control-service.ts` (`stop`), `stores/application-stop-marks-store.ts` (record C), REST `POST /rest/applications/:id/backend/stop`; web `ApplicationStopDialog.vue`, `applicationHostStore.stop` | Done. Unit `application-run-control-service.test.ts`; render H (`state: stopped`, `lastFailure: null`) |
| BEH-008 | Event / tool call / page traffic after Stop refused until Enter | `application-engine/services/application-engine-launcher.ts` (`ensureReady` gate), `application-execution-event-dispatch-service.ts` (holds without counting an attempt), tool lane `closeAsStopped`, `api/rest/application-route-error.ts` (409 `APPLICATION_STOPPED`); Enter = `…/backend/ensure-ready` → `runControl.enter` | Done. Unit tests (IMP-02) |
| BEH-009 | Simplified application page and Configure; live reads unchanged (DEC-015) | `ApplicationShell.vue`, `ApplicationLaunchSetupPanel.vue`, `setup/ApplicationExecutionResourceSlotEditor.vue` (Default/Custom folder), `ApplicationConfigurationSection.vue` (password-field secrets); removed `ApplicationImmersiveControlPanel.vue`, `utils/application/applicationSetupHeader.ts`, unused texts | Done. Specs; render B, G, K |
| BEH-011 | App runs hidden by default; Agent activity; read-only run view; no delete | Server `run-history/services/application-run-visibility.ts`, `application-orchestration/services/application-run-owners.ts`, `config/show-application-runs-setting.ts`, `application-agent-activity-service.ts`, GraphQL `applicationAgentActivity`, `application` field on runs and workspace groups; web `ApplicationAgentActivityList.vue`, `ApplicationOwnedRunNotice.vue`, `composables/applications/useApplicationRunOwner.ts`, `stores/applicationRunOwnersStore.ts`, `ExistingRunConfigEditor.vue` (read-only), `AgentEventMonitor.vue` (notice replaces composer), `ApplicationsFeatureToggleCard.vue` (switch) | Done. Integration `application-run-visibility.integration.test.ts`; render G, J |
| BEH-012 | Short folder (record A); new runs in `workspace/`; one-time rename | `application-storage/stores/application-folder-store.ts`, `utils/application-storage-paths.ts`, `app-data-migrations/migrations/application-short-folders/*`, `create-application-orchestration-services.ts` (`resolveWorkspaceRootPath` → `workspace/`) | Done. Migration fixtures (IMP-01); render B (`…/applications/configuration-probe/workspace`) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. Lead Radar and Proofline are not edited; no
  release; DESIGN.md, TESTING.md and RELEASE.md are unchanged.

## Key Files Or Areas

- Server, new owners: `application-run-control-service.ts`, `application-stop-marks-store.ts`,
  `running-applications-feed.ts`, `application-agent-activity-service.ts`, `application-run-owners.ts`,
  `run-history/services/application-run-visibility.ts`, `application-storage/stores/application-folder-store.ts`,
  `app-data-migrations/migrations/application-short-folders/`, `config/show-application-runs-setting.ts`.
- Server, changed: launcher gate, event dispatch, tool-call lifecycle, run binding store (record D), run lookup store
  (SR-008), recovery service, run observer (working phases), agent and team run history services, GraphQL types, studio
  composition (late-bound owners).
- Web, new: `components/applications/fullMode/*`, `RunningApplicationRows.vue`, `ApplicationRunningChip.vue`,
  `ApplicationAgentActivityList.vue`, `ApplicationOwnedRunNotice.vue`, `ApplicationIconTile.vue`,
  `stores/runningApplicationsStore.ts`, `stores/applicationRunOwnersStore.ts`, `composables/useApplicationEntry.ts`,
  `composables/applications/*`, `services/runningApplications/runningApplicationsFeed.ts`.
- Web, changed: `stores/applicationHostStore.ts`, `ApplicationShell.vue`, `ApplicationLaunchSetupPanel.vue`, setup
  editors, run history store and workspace history components, settings card, en and zh-CN texts.
- Docs: `GLOSSARY.md`, `autobyteus-web/docs/applications.md`, `workspace_layout.md`,
  `autobyteus-server-ts/docs/modules/applications.md` (records A–I, K), `application_storage.md`,
  `application_backend_api_gateway.md`, `application_orchestration.md`.

## Important Assumptions

- `$t` in this project's component tests is the global humanizer (the key's last word, humanized), so template texts are
  asserted as e.g. `Stopping`, `Title`.
- Components that read the route import `useRoute`/`useRouter` from `vue-router` (Nuxt re-exports the same), so their
  specs can mock `vue-router`; `mockNuxtImport` did not reach components in this test setup.
- The in-repo apps store no absolute path into their own folder: Brief Studio and Socratic Math Teacher store
  workspace-relative artifact paths (`brief-studio/research.md`, `socratic-math/lesson-response.md`) and read
  `context.storage.appDatabasePath` from the host on each call, so the folder rename breaks nothing (design Risks item).

## Known Risks

- Accepted residual (design): after an upgrade, app runs that ended before it are listed in the user's run list until
  startup recovery (`recoverAfterListen`) has rebuilt the run lookup.
- Design gap, default folder: the slot editor derives the app's default folder from the effective configuration's
  `APPLICATION_RUNTIME` provenance. While a custom folder is saved, the effective configuration carries the custom path,
  so the default path is unknown and "Default folder" shows no path until the custom value is cleared. The design names
  no field that carries the default path separately. Not blocking; a small contract addition if the reviewer wants it.
- Member runs: the server refuses terminate of a member run of an app's team (`RUN_OWNED_BY_APPLICATION`, SR-007). The
  web has no member-level terminate (only the team's), so no web path meets that refusal.
- Browser errors seen in the render check, both not from this change: a `localStorage` page error raised inside the
  sandboxed app iframe (the fixture page; the sandbox has no `allow-same-origin`, as before), and two "Failed to fetch
  runtime availabilities" from the dev harness at start.
- Older web e2e probes assert the removed UI and are stale: `autobyteus-web/tests/e2e/application-setup-header-probe.mjs`,
  `application-configuration-probe.mjs`, `application-page-isolation-probe.mjs`, `application-listing-probe.mjs`, and
  the application part of `workspace-responsive-probe.mjs`. They are API/E2E's to update or delete.
- Kept pages cost memory (one hidden page per entered running app per window), as the design accepts.
- `docs/design-cases.md` (the Solution Designer's autobyteus-732 case, committed as asked) names the host method
  `terminateRunBinding`; the code's method is `ApplicationOrchestrationHostService.endRunBinding`. Left for the Solution
  Designer, whose text it is.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Larger Requirement`
- Reviewed root-cause classification: `Boundary Or Ownership Issue` + `Missing Invariant` + `Shared Structure Looseness`
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `Refactor Needed Now`
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `Yes` — SR-006, SR-007, SR-008, each resolved and reviewed
- Evidence / notes: page ownership moved to the layout host (`applicationHostStore` + `ApplicationFullModeHost`); the
  route only chooses what is shown. Folder resolution reads record A only; the storage-key rule and its decode are gone.
  One gate for starts (`ensureReady`) plus dispatch's own hold reading the same mark. One owner of "working" (run
  observer) for E, F and D. The immersive panel and phase are removed.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`. Historical folder-name knowledge lives only in the migration's
  `frozen/` files.
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 7): `Yes` — `ApplicationImmersiveControlPanel.vue`,
  `applicationSetupHeader.ts` and its spec, the setup header emit and computed, `inheritedTeamFolder`, the run lookup's
  `removeBindingLookups`/`clearApplication`/`deleteRunId`, the storage-key decode, and the application texts nothing uses any more
  (en and zh-CN, 166 keys each now).
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: None
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes`. Largest:
  `stores/runHistoryStore.ts` 500 (base 498), `compositions/build-studio-server.ts` 499 (497),
  `ApplicationTeamLaunchProfileEditor.vue` 488 (479). Deltas above 220 changed lines are new files
  (`application-folder-references.ts` 234, `ApplicationFullModeHost.vue` 226) or net reductions
  (`ApplicationShell.vue` −362, `ApplicationImmersiveControlPanel.vue` removed, the localization files).
- Notes: none.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Migration Required` (existing app folders and run references into them); `Discard or Rebuild`
  (run lookup); `Directly Usable — No Migration` (record D column, default 0); `Not Affected` (records C, I, new tables,
  `workspace/`).
- Design-spec decision reference: "Persisted Data / State Transition Decision" and "Migration Plan"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback:
  `Yes`
- Direct-use evidence or discard/rebuild result: the binding store adds `ended_while_working` when it opens an older
  table; `resumeApplication` rebuilds an app's lookup rows from all its binding records in one transaction (unit tests,
  IMP-05).
- Migration implementation and focused checks: `20261204_application_short_folders` with synthesized fixtures only
  (IMP-01): rename to the local ID with `-2`/`-3` on a clash, references rewritten (run records, history indexes,
  `workspaces.json`, saved launch overrides), interrupted-attempt and failed-rename cases, a folder already in record A
  is current, predecessors classified (registry test). Never run on real data or a copy of it.
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- macOS (Darwin 25.5), Node v22.23.1, pnpm workspace. Vitest under `env -i` with an allowlist, `--maxWorkers=2`, one
  heavy run at a time under the machine-load rule.
- Probes use temporary test data roots only; the founder's data, nodes and Lead Radar searches were not touched.
- No provider keys were needed; the test vault was not used.
- The SDK `dist/` folders in the worktree are untracked build output and are not committed.

## Checks Run

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `npx vitest run tests/app-data-migrations/application-short-folders tests/unit/application-storage` (server) | `ae8af85f3c` | macOS, Node 22 | record A store, storage paths, short-folders migration | BEH-012, AC-009, AC-010 | Pass | — (run before the evidence rule was applied; rerun by IMP-18/19) | `Tests 23 passed (23)` |
| IMP-02 | `vitest run tests/unit/application-orchestration/application-run-control-service.test.ts tests/unit/application-agent-tools tests/unit/application-backend-api-gateway` | `27a2013972` | same | run control, tool lane, gateway, stopped error | BEH-007, BEH-008 | Pass | — | `42 passed (42)` |
| IMP-03 | `vitest run tests/integration/application-orchestration/application-run-single-stop.integration.test.ts` | `f44b06e85c` | same | single-run stop through the host (SR-007) | BEH-007 | Pass | — | `4 passed (4)` |
| IMP-04 | Focused server run of every folder slice 4 reached (376 files); failures fixed and the failing files rerun | `f44b06e85c` | same | observer, activity, feed, framework boundaries, codegen | BEH-004, BEH-011 | Pass after fixes (rerun 6 files / 35 tests); the 6 Brief Studio / standalone files needed package builds and pass in IMP-19 | `evidence/IMP-04-server-focused-slice4.log` (full, before fixes) | rerun: `35 passed (35)` |
| IMP-05 | `vitest run` run-lookup, recovery and orchestration tests (24 files) | `c7f30ccb42` | same | run lookup lifetime (SR-008) | BEH-011 | Pass | — | `129 passed (129)` |
| IMP-06 | `vitest run` visibility, owners, run history, GraphQL types (73 files); then a broad run of the reached folders (248 files) | `4915b271a8` | same | run owners, visibility, setting I, delete refusal | BEH-011 | Pass (73 files: `414 passed`); broad run 1652 passed, 1 failed: `tracked-imports` (new files were not committed yet; passes once committed) | `evidence/IMP-06-server-focused-slice5.log` | `1 failed \| 1652 passed` |
| IMP-07 | `vitest run tests/unit/application-orchestration/application-run-control-service.test.ts` | `11198ea321` | same | Stop answers `stopped`, `lastFailure: null` | BEH-007 | Pass | — | `11 passed` |
| IMP-08 | `node ./scripts/typecheck.mjs` (server) | `11198ea321` (no server source change after; `fdf22583b6` changes one number and a comment in an architecture test) | same | all server source | all | Pass | — | 0 production errors; test errors at baseline |
| IMP-09 | `env -i PATH HOME TMPDIR pnpm -C autobyteus-web typecheck` | `11198ea321` (Pass), rerun on `1db16093f6` | same | web app, Electron main, build scripts, cross-package tests | all web | Pass. The rerun at `30b21a9307` found 2 new test-file errors in this ticket's specs (`applicationRunOwnership.spec.ts` enum fixture, `ApplicationLaunchSetupPanel.spec.ts` `get(...).exists()`), fixed in `1db16093f6` (both specs rerun: 10 passed) | `evidence/IMP-09-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `[typecheck] PASS` |
| IMP-10 | `pnpm -C autobyteus-web codegen:check` | `11198ea321` | same | generated GraphQL types | BEH-011 | Pass | — | current |
| IMP-11 | `guard:web-boundary`, `guard:localization-boundary` (web) | `11198ea321` | same | web | all web | Pass | — | passed |
| IMP-12 | `pnpm -C autobyteus-web audit:localization-literals` | `b6319e7281` | same | web texts | BEH-009 | Pass (failed once on `ApplicationIconTile.vue` `alt=""`; fixed in `b6319e7281`) | — | `Passed with zero unresolved findings.` |
| IMP-13 | `icons:build` + `icons:check`; `NUXT_TEST=true vitest run scripts/__tests__/mobileBuildChecks.spec.ts` + demo tests | `11198ea321` | same | icon bundle, demo operation coverage | BEH-004, BEH-011 | Pass | — | `21 passed` |
| IMP-14 | `pnpm -C autobyteus-server-ts build` | `11198ea321` | same | server build used by IMP-15 | — | Pass | — | build exit 0 |
| IMP-15 | `node evidence/IMP-15-render-check/render-check-probe.mjs --output-dir=…/run-1 --commit=7ba57b7c4d` (built node + Nuxt dev + headless Chromium 1440×900 and 768, temp data root, fixture app with a counter page) | `7ba57b7c4d` (`b6319e7281` only re-wraps the icon tile's attributes) | macOS, Chromium | whole entered-app journey | BEH-001…BEH-009, BEH-011, BEH-012; AC-001…AC-005, AC-007, AC-009 (folder), AC-011 (switch) | Pass with 3 browser errors not from this change | `evidence/IMP-15-render-check/run-1/render-check.json`, screenshots A–K, `backend.log`, `frontend.log` | `"result": "Pass with browser errors (see browserErrors)"`; `H_stop.backendStatus.state: "stopped"`, `"lastFailure": null`; `E_returned.sameFrame: true`, `counter: 2` |
| IMP-16 | `env -i PATH HOME NUXT_TEST=true vitest run --maxWorkers=2` (whole web unit suite) | `b6319e7281`; failing files rerun on `2d31c6e49b` | same | all web | all web | Pass after fixes: 851 files, 7 failed / 6579 passed; 6 failures were this change (settings catalog missing setting I, fixed-px text on the folder tile, an Org spec mock without `workspaceGroups`), fixed in `2d31c6e49b` and rerun (27 files / 261 passed; Org spec 24 passed); 1 `voice-input-extension` temp-folder race (`ENOTEMPTY`), passes alone | `evidence/IMP-16-web-unit-suite-excerpt.log` | `Tests  7 failed \| 6579 passed \| 3 skipped (6589)`; reruns `261 passed (261)`, `24 passed (24)` |
| IMP-17 | `env -i PATH HOME TMPDIR pnpm test:conversation-order --maxWorkers=2` | `fdf22583b6` | same | run history and hydration (the run owner lookup reads the run history) | BEH-011 | Pass | `evidence/IMP-17-conversation-order.log` | `Test Files  2 passed (2)`, `Tests  52 passed (52)` |
| IMP-18 | `env -i PATH HOME TMPDIR pnpm test:unit --maxWorkers=2` (whole server unit suite: unit, app-data-migrations, architecture, agent-work-journal) | `2d31c6e49b`; the failing file rerun on `fdf22583b6` | same | all server | all server | Pass after fix: 1186 files, 1 failed / 9936 passed; the failure was this change (`application-framework-boundaries` pinned 13 governed Vue files, now 22, no violation), updated in `fdf22583b6` and rerun (pass) | `evidence/IMP-18-server-unit-suite-excerpt.log` | `Tests  1 failed \| 9936 passed \| 9 skipped (9946)`; rerun `Test Files  1 passed (1)` |
| IMP-19 | `pnpm test:integration:prepare` then `env -i PATH HOME TMPDIR pnpm test:integration --maxWorkers=2` (whole server integration suite) | `2d31c6e49b` | same | integration incl. Brief Studio imported package, standalone server, single-run stop, run visibility | all server | Pass | `evidence/IMP-19-server-integration.log` | `Test Files  98 passed \| 21 skipped (119)`, `Tests  558 passed \| 72 skipped (630)` (skipped: gated live suites) |
| IMP-20 | `vitest run components/applications/__tests__/ApplicationShell.spec.ts` | `7ba57b7c4d` | same | application page after the 768 header change | BEH-009 | Pass | — | `7 passed (7)` |

- Base merged this round: `No`
- Not run, and why:
  - AC-008 and ASM-001, the isolated Electron instance of this build (enter → use AutoByteus → enter again with a job →
    Stop; hidden-iframe timers in Electron): left to API/E2E; it needs the desktop build and an isolated instance. If
    the hidden page loses its state in Electron, that is the design's escalation trigger (Design Impact).
  - Whole server E2E suite and the stale web e2e probes listed under Known Risks (API/E2E).
  - AC-006 "job continued" after Reload page, with a real job, and AC-005 with a working agent (needs an app that
    starts agents; the render fixture starts none).

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: Applications list, application page (Enter, Agents, Settings, Stop, chip), entered app
  beside the navigation, the bar and its menu, Full screen and its floating control, Agent activity and Configure side
  panels, the Stop dialog, the running row and strip dot, the read-only run view, Workspaces folder tiles, Settings →
  Applications card with "Show application runs".
- Approved UI/UX, interaction, requirement, or design references: `ui-ux-spec.md` VIS-001…VIS-025; reference diff
  `1b061933..b8408807` in `autobyteus-web-design`; REQ-001…REQ-011.
- Existing design system, shared components, and adjacent product surfaces reviewed: left panel and strip, run list
  rows, existing settings cards, the setup editors, `RunConfigFolderPicker` with `default-path`.
- Testing guideline or development / preview instructions and rendered surface used: TESTING.md browser probe; built
  server node plus Nuxt dev with the dev owner credential, headless Chromium.
- States, layouts, viewports, and interactions inspected: list; page before entry (Enter disabled while the setup
  loads, enabled when ready); entered; left to Agents (hidden, inert, still attached); returned (same frame, counter
  kept); Full screen and its menu; Agent activity (empty state) and Configure panels; Stop dialog; after Stop (back to
  the earlier screen, frame gone, backend stopped); the stopped app's page (no Stop, no chip); settings switch; 768px
  page.
- Visual or interaction issues found and corrected: the 768px header cut the app name (now stacks below 1024px); the
  Stop dialog screenshot was taken mid-transition (probe waits); the page screenshot caught Enter during a model reload
  (probe waits for Enter to be enabled).
- Check IDs with the supporting evidence, and remaining unverified states or limitations: IMP-15. Not rendered:
  "couldn't start" with Try again, the Stop failure state, the dialog with working agents, the read-only run view of a
  real app run and the app-folder tile (each covered by specs); the Electron shell (AC-008).

## Downstream Coverage Hints / Suggested Scenarios

- AC-008 in an isolated Electron instance: enter, use AutoByteus for a while, enter again while a job runs (page as
  left, timers kept), Stop with a working agent, restart AutoByteus and see the app still stopped until Enter.
- Stop against concurrent starts: a tool call or an app event arriving during Stop; two windows of one node (Stop in
  one closes the kept page in the other).
- AC-010 at startup: a test data root in the released layout (long folder, app database, settings, a past app run with
  the old workspace path) → short folder, references rewritten, the app works. Test data only.
- AC-011 across every list path: agent list, team list, Workspaces, project lists, with the setting off and on; delete
  refused; a removed app's runs become ordinary.
- Stale probes listed under Known Risks.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- The whole server E2E suite (`pnpm test:e2e`), in particular `tests/e2e/applications/`, `tests/e2e/app-data-migrations/`,
  `tests/e2e/run-history/`, `tests/e2e/runtime/application-*`, `tests/e2e/workspaces/`.
- The isolated Electron instance (AC-008, ASM-001), and the phone probe `test:e2e:mobile-shell` if API/E2E finds the
  changed renderer code in the phone bundle.
