# Implementation Handoff — autobyteus-732 (application full-mode exit)

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/application-full-mode-exit-732`, branch
`codex/autobyteus-732-application-full-mode-exit`, base `origin/personal` @ `0ce9abfd1c`. Paths below are relative to
the worktree; the ticket folder is `tickets/in-progress/application-full-mode-exit-732/`.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Large / High; independent architecture review was selected and
  passed (ARCH-REV-003 full, ARCH-REV-004…007 narrow). Implementation goes to the Code Reviewer (Large/High rule).
- Requirements doc: `requirements-doc.md` (SR-002, approved; addendum 2026-12-05)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (SR-001…SR-009)
- Design spec (required on every route): `design-spec.md` (SR-003…SR-009)
- Supplemental task artifacts: approved UI/UX spec
  `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-full-mode-exit-732/ui-ux-spec.md`
  (VIS-001…VIS-025; reference implementation `git diff 1b061933 b8408807` in `autobyteus-web-design`);
  `evidence/repro/`, `evidence/data-contract/`, `evidence/mockup/`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md` (ARCH-REV-001…007)
- Round 4 (IR-004) trigger: API/E2E API-REV-002 (Fail, AF-002: the node does not start after the package of a
  never-opened app is removed), confirmed as a Design Impact by code review CRR-005; the Solution Designer's SR-011
  (`design-spec.md`); ARCH-REV-009 (Pass, no findings).
- Round 3 (IR-003) trigger: API/E2E `api-e2e-revision-record.md` API-REV-001 (Fail, AF-001: Agent activity's request
  empty for every app run, ARC-03), confirmed as a Design Impact by code review CRR-003 (`code-review-report.md`); the
  Solution Designer's SR-010 (`design-spec.md`, record E `request`); ARCH-REV-008 (Pass, AR-015 Low).
- Round 2 trigger: `code-review-report.md` and `code-review-revision-record.md`
  (CRR-001, Fail: CR-001 High, CR-002 Local Fix, CR-003 Low, CR-004); SR-009 in `design-spec.md` and
  `solution-revision-record.md` (the Solution Designer's decision on CR-001, CR-003, CR-004); ARCH-REV-007 (Pass, with
  four implementation checks). The three Design Impacts of round 1 (SR-006, SR-007, SR-008) are built.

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

Round 2 (IR-002): Settings now renders in the default layout with the navigation hidden (`hostNavigation: false`), so
going to Settings and back keeps an entered app's page, its typed text and its scroll (CR-001); unused helpers and texts
are gone (CR-002); the launch configuration view names the app's default folder (record L), so "Default folder" shows its
path even while a custom folder is saved (CR-003); record D is now `ended_as` (`DONE`, `STOPPED` or `FAILED`), so a failed
run that is stopped or ends by itself stays `FAILED` in Agent activity (CR-004).

Round 3 (IR-003, SR-010): Agent activity now shows what each app run was asked. The application execution scope
records the first input an app sends a run (a launch's initial input included) as the run's history title, as the
Studio does for the user's own runs; a later input keeps the first. A run from before this has no request and shows
none (no empty line).

Round 4 (IR-004, SR-011): the node starts again after the user removes the package of an app that was never opened.
Startup recovery, catalog reconciliation and event resume now read the apps that have platform state (a folder record
whose `db/platform.sqlite` exists), as the released folder scan did, instead of every folder record.

- Implementation cycle: `Rework` (round 4)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-004` (after `IR-001`…`IR-003`)
- Related solution revision IDs: `SR-002` (requirements), `SR-003`…`SR-011` (design)
- Related architecture-review revision IDs: `ARCH-REV-003`…`ARCH-REV-009`
- Related code-review revision IDs: `CRR-001`, `CRR-002` (Pass), `CRR-003`, `CRR-004` (Pass), `CRR-005`
- Related API/E2E revision IDs: `API-REV-001`, `API-REV-002`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `AF-002` (round 4); round 3: `AF-001`, AR-015; round 2: `CR-001`…`CR-004`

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
| `c25c997d15`, `30b21a9307`, `8b842703bd` | — | Ticket folder, evidence, this handoff, `docs/design-cases.md` (the Solution Designer's edit) |
| `1e17c3bb37` | — | CRR-001 report and record, SR-009 documents, the designer's `docs/design-cases.md` fix |
| `890ce40213` | — | Merge of `origin/personal` @ `b441ecbb5c` (see the rerun plan under Checks Run) |
| `69b27699f2` | IR-002 | CR-001 Settings in the default layout and the layout guard test; CR-002 dead code; CR-003 record L; CR-004 record D `ended_as`; docs |
| `6788c7920c`, `df2572c0b9`, `933d47a942` | IR-002 | ARCH-REV-007 documents, render evidence, this handoff and IR-002; CRR-002 pass recorded |
| `18dd1415eb` | — | Merge of API/E2E's branch `codex/autobyteus-732-api-e2e` @ `455fb30172` (its ARC E2E, the fixture's `job` option, round-1 evidence) |
| `5e296b8dbf` | IR-003 | SR-010: the scope records an app run's title; Agent activity without an empty request line; fixture `agent` option and `sendProbeInput`; built-server test `application-run-request.e2e.test.ts`; docs |
| `ac146029c3` | — | `docs/design-cases.md` (the Solution Designer's SR-010 extension of Case 2) |
| `d4e9a525c8`, `15a4ea7df3` | IR-003 | This handoff, IR-003, evidence; CRR-004 pass recorded |
| `6ab4874af1` | — | Merge of API/E2E's `codex/autobyteus-732-api-e2e-r2` @ `cd6eb53918` (round 2: the red E2E `application-removed-never-started-restart.e2e.test.ts`, evidence) |
| `aef781e599` | IR-004 | SR-011: `listApplicationIdsWithPlatformState()`; its four consumers; `listKnownApplicationIds` removed; tests; `application_storage.md` |
| `6b0d1b9b69` | — | `docs/design-cases.md` (the Solution Designer's SR-011 case in Case 3) |
| last commit | IR-004 | This handoff, IR-004, evidence |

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
  SR-007, SR-008). The round-1 default-folder gap is closed by record L (SR-009, CR-003).

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 | Enter shows the app beside the navigation under the bar; Full screen per visit with one floating control | `autobyteus-web/composables/useApplicationEntry.ts` → `stores/applicationHostStore.ts` (kept pages, shown app, `hostShellPresentation 'application_full_screen'`) → `components/applications/fullMode/ApplicationFullModeHost.vue` (in `layouts/default.vue`), `ApplicationFullModeBar.vue`, `ApplicationFullScreenControl.vue`, `ApplicationKeptPage.vue` | Done. Spec `ApplicationFullModeHost.spec.ts`, `applicationHostStore.spec.ts`; render C, F |
| BEH-002 | Ordinary navigation leaves; "Back to AutoByteus" returns to the screen used before entering | `applicationHostStore` return route; host hides the kept page (`invisible` + `inert`), never unmounts it; a route alone never enters. IR-002 (CR-001, SR-009): every desktop page renders in `layouts/default.vue`; Settings declares `definePageMeta({ hostNavigation: false })` (`types/pageMeta.d.ts`) and the layout hides its left panel, drawer and strip for it (`hidesNavigation`); `layouts/settings.vue` removed | Done. Render D, F (`exitedNavigation: true`); IR-002: render S (Settings round trip from the left panel and from the strip: same frame, same launch, no reload, typed text and scroll kept), S0 (Settings unchanged at 1440 and 390); guard spec `layouts/__tests__/pageLayouts.spec.ts` |
| BEH-003 | Leaving sends nothing to the node; the backend keeps running | Nothing on leave; kept page stays attached | Done. Render D (`frameStillAttached`), E (counter 2) |
| BEH-004 | Running rows, strip dot, chips from the node | Server `application-orchestration/services/running-applications-feed.ts`, `api/websocket/running-applications.ts` (`/ws/applications/running`); web `services/runningApplications/runningApplicationsFeed.ts`, `stores/runningApplicationsStore.ts`, `RunningApplicationRows.vue`, `LeftSidebarStrip.vue`, `ApplicationRunningChip.vue` | Done. Render C/D (`runningRow: true`); strip dot only on the collapsed strip (spec) |
| BEH-005 | Running row / Enter shows the same page at once | `useApplicationEntry.enterApplication` attaches to the kept page without a new launch | Done. Render E (`sameFrame: true`, counter 2) |
| BEH-006 | "Reload page" (label) opens a new page for the same backend | `applicationHostStore` new page launch ID; bar menu | Done. Spec "Reload page opens a new page for the same backend" |
| BEH-007 | Stop ends runs and backend; held stopped | Server `application-orchestration/services/application-run-control-service.ts` (`stop`), `stores/application-stop-marks-store.ts` (record C), REST `POST /rest/applications/:id/backend/stop`; web `ApplicationStopDialog.vue`, `applicationHostStore.stop` | Done. Unit `application-run-control-service.test.ts`; render H (`state: stopped`, `lastFailure: null`) |
| BEH-008 | Event / tool call / page traffic after Stop refused until Enter | `application-engine/services/application-engine-launcher.ts` (`ensureReady` gate), `application-execution-event-dispatch-service.ts` (holds without counting an attempt), tool lane `closeAsStopped`, `api/rest/application-route-error.ts` (409 `APPLICATION_STOPPED`); Enter = `…/backend/ensure-ready` → `runControl.enter` | Done. Unit tests (IMP-02) |
| BEH-009 | Simplified application page and Configure; live reads unchanged (DEC-015) | `ApplicationShell.vue`, `ApplicationLaunchSetupPanel.vue`, `setup/ApplicationExecutionResourceSlotEditor.vue` (Default/Custom folder), `ApplicationConfigurationSection.vue` (password-field secrets); removed `ApplicationImmersiveControlPanel.vue`, `utils/application/applicationSetupHeader.ts`, unused texts. IR-002 (CR-003, record L): `ApplicationLaunchConfigurationView.defaultWorkspaceRootPath` (contracts `execution-resources.ts`), set by `ApplicationLaunchConfigurationService` from `resolveWorkspaceRootPath` (`requireStorageLayout(id).workspaceDir`); the panel passes it to the slot editor (`defaultFolder` prop), which hands it to the agent and team editors; the provenance derivation is gone | Done. Specs; render B, G, K; IR-002: server unit "names the app's default folder in every view…", panel spec (custom folder saved, Default folder still the app's) |
| BEH-011 | App runs hidden by default; Agent activity (IR-002, CR-004: record D `ended_as`, written once by `ApplicationRunBindingTerminalTransitionService` — `FAILED` if the binding was `FAILED` at its end, else `STOPPED` if the caller read working, else `DONE`; `ApplicationAgentActivityService` shows it for an ended binding); read-only run view; no delete | Server `run-history/services/application-run-visibility.ts`, `application-orchestration/services/application-run-owners.ts`, `config/show-application-runs-setting.ts`, `application-agent-activity-service.ts`, GraphQL `applicationAgentActivity`, `application` field on runs and workspace groups; web `ApplicationAgentActivityList.vue`, `ApplicationOwnedRunNotice.vue`, `composables/applications/useApplicationRunOwner.ts`, `stores/applicationRunOwnersStore.ts`, `ExistingRunConfigEditor.vue` (read-only), `AgentEventMonitor.vue` (notice replaces composer), `ApplicationsFeatureToggleCard.vue` (switch). IR-003 (SR-010, record E `request`): `application-platform/execution/application-execution-scope.ts` `postAgentInput` / `postTeamInput` call `agentRunService.recordRunTitle` / `teamRunService.recordRunTitle` with `message.content` after an `ACCEPTED` disposition (a failed write is logged); web `ApplicationAgentActivityList.vue` renders no request line when it is empty (AR-015) | Done. Integration `application-run-visibility.integration.test.ts`; render G, J; IR-003: scope unit test (accepted only, text, failed write), built-server `application-run-request.e2e.test.ts` (agent and team request, history summaries, later input keeps the first), web spec for an empty request |
| BEH-012 | Short folder (record A); new runs in `workspace/`; one-time rename | `application-storage/stores/application-folder-store.ts`, `utils/application-storage-paths.ts`, `app-data-migrations/migrations/application-short-folders/*`, `create-application-orchestration-services.ts` (`resolveWorkspaceRootPath` → `workspace/`). IR-004 (SR-011): an A row means "has a folder"; `ApplicationPlatformStateStore.listApplicationIdsWithPlatformState()` (A rows whose `db/platform.sqlite` exists, one `hasPlatformState` test shared with `getExistingStatePresence`) feeds lifecycle recovery (`application-platform-lifecycle.ts:103-121`), orchestration recovery (`resumeBindings`), catalog reconciliation and dispatch resume; `listKnownApplicationIds` removed; availability's `reconcileCatalogSnapshotWithPlatformState` / `applicationIdsWithPlatformState` | Done. Migration fixtures (IMP-01); render B (`…/applications/configuration-probe/workspace`); IR-004: store unit test (A row without a database is not listed), integration `application-removed-never-opened-reconciliation` (red on the old code), API/E2E's red E2E and the two startup files (IMP-37) |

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
- IR-002: `autobyteus-web/layouts/default.vue`, `pages/settings.vue`, `types/pageMeta.d.ts` (new),
  `layouts/settings.vue` and its spec (removed), `layouts/__tests__/pageLayouts.spec.ts` (new); the setup panel, slot
  editor, team member item and `utils/application/applicationLaunchProfile.ts` (CR-002, CR-003);
  `autobyteus-application-sdk-contracts/src/execution-resources.ts` and `application-launch-configuration-service.ts`
  (record L); `application-run-binding-store.ts`, `application-run-binding-terminal-transition-service.ts`,
  `application-agent-activity-service.ts` (record D).
- Docs: `GLOSSARY.md`, `autobyteus-web/docs/applications.md`, `workspace_layout.md`,
  `autobyteus-server-ts/docs/modules/applications.md` (records A–I, K, L), `application_storage.md`,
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
- Round-1 default-folder gap: resolved by record L (CR-003). SR-009 names record L as a GraphQL field; the launch
  configuration view reaches the web over REST (`GET /rest/applications/:id/execution-resource-configurations`) with the
  shared contract type `ApplicationLaunchConfigurationView`, so record L is a field of that contract type, not a GraphQL
  field: no codegen change. The contracts package `dist/` is untracked build output (not committed).
- Migration residual (code review C-08): an app folder that holds only `runtime/` (an app the released startup prepared
  but nobody entered) has no `db/platform.sqlite`, so the migration cannot name its app; it is skipped with a warning
  and left in place, and the app gets a new short folder. Nothing is lost (the orphan holds only engine files).
- IR-004: the design's File Mapping names the binding and journal stores for SR-011. Their cross-app folder scans were
  already removed in round 1 and nothing calls a cross-app list there, so they are unchanged (ARCH-REV-009 check 3).
- AR-015 (IR-003): an app run from before SR-010 has no title, and nothing writes one later. Its Agent activity row
  shows no request line. Its run-history row (switch on) keeps the label every untitled run already has ("Untitled
  task" / "Untitled team run", `workspaceHistoryRunLabels.ts`). The design's text says the history row "shows none (no
  placeholder)"; I left that shared label alone because it applies to every untitled run, the user's own too. For the
  Solution Designer to confirm, or to decide otherwise.
- Record E `request` is the run's catalog title: compacted to one line of at most 100 characters, so a long app input
  shows its start.
- Visible dependencies (Principle 16, code review C-05): the studio's application host is bound after construction
  (`bind` in `buildStudioServer`, before `app.listen`). Until it is bound, "which app owns this run" answers no app;
  nothing can ask before `listen`. Recorded as a deliberate deviation.
- `design-spec.md:352` still says "A default 0 is truthful…" about record D's round-1 column; with `ended_as` the
  default is `'DONE'`. The Solution Designer's file; left for them (ARCH-REV-007 note).
- Record D for a run that ends by itself while still working: the observer passes its own "working" reading, so such a
  run is recorded `STOPPED`, as the design's rule says ("else STOPPED when the caller read working"). A failed run is
  `FAILED` whichever way it ends. `ORPHANED` follows the same rule (DONE unless it was FAILED).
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
  (en and zh-CN, 166 keys each in round 1). IR-002 (CR-002): `describeCurrentSelectionForView`,
  `formatUpdatedAtForView`, `describeResourceSummaryForView`, `formatProvenance`, `formatOptionalProvenance`,
  `formatStaleMemberReason`, `runtimeLabel`, `choosableResources`, `hasOverride`; the utils `describeCurrentSelection`
  and `formatUpdatedAt` (they had no tests); `describeResourceSummary` is no longer exported (its one user is
  `describeResourceRef` in the same file); the texts `staleMemberAgentChanged`, `staleMemberMissing` and, orphaned by the
  removed utils, `usingManifestDefault`, `notConfigured`, `notSavedYet`, `lastUpdated` (en and zh-CN, 160 keys each
  now); `layouts/settings.vue` and its spec.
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
  (run lookup); `Directly Usable — No Migration` (record D column `ended_as`, default `'DONE'`; the round-1
  `ended_while_working` was never released, so it needs no migration); `Not Affected` (records C, I, new tables,
  `workspace/`).
- Design-spec decision reference: "Persisted Data / State Transition Decision" and "Migration Plan"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback:
  `Yes`
- Direct-use evidence or discard/rebuild result: the binding store adds `ended_as` (with its CHECK) when it opens an
  older table, and reads `'DONE'` from a table without it, writing nothing (store unit test); `resumeApplication` rebuilds an app's lookup rows from all its binding records in one transaction (unit tests,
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
- IR-002: the two typechecks (IMP-27, IMP-28) ran while the machine load was 150-180 (macOS media analysis and a VM).
  They are single processes and not on TESTING.md's list of heavy runs; the build (IMP-29) and the probe (IMP-30) waited
  until the load was below 20.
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
| IMP-21 | Server `vitest run` the binding store, terminal transition, Agent activity unit tests and `application-run-single-stop.integration.test.ts` | `69b27699f2` (run on its working tree before the commit) | same | record D `ended_as`: the four mappings in the transition and in Agent activity; the CHECK; an older table; Stop of a failed run; a failed run ending by itself | BEH-011; CR-004 | Pass (not run red first; the round-1 rule read a stopped failed run as `STOPPED`, which these tests refuse) | — | `Test Files  4 passed (4)`, `Tests  22 passed (22)` |
| IMP-22 | Server `vitest run tests/unit/application-orchestration tests/unit/application-platform tests/integration/application-orchestration`, then `tests/unit/api/rest tests/unit/api/graphql` | `69b27699f2` | same | orchestration, launch configuration (record L), REST execution-resource routes, GraphQL | BEH-009, BEH-011; CR-003, CR-004 | Pass | — | `36 passed (36)` / `242 passed (242)`; `49 passed (49)` / `284 passed (284)` |
| IMP-23 | `pnpm -C autobyteus-application-sdk-contracts test` | `69b27699f2` | same | contracts package (record L field) | CR-003 | Pass | — | `# pass 11`, `# fail 0` |
| IMP-24 | Web `vitest run --maxWorkers=2 components/applications layouts utils/application` | `69b27699f2` | same | setup panel and editors (record L, CR-002 removals), default layout with `hostNavigation`, layout guard `pageLayouts.spec.ts`, drawer spec for a page without navigation | BEH-002, BEH-009; CR-001, CR-002, CR-003 | Pass (the layout specs first failed on mocks without `route.meta`; mocks fixed) | — | `Test Files  19 passed (19)`, `Tests  91 passed (91)` |
| IMP-25 | Web `vitest run --maxWorkers=2 pages/__tests__ components/layout components/AppLeftPanel` | `69b27699f2` | same | Settings page, left panel, strip | BEH-002; CR-001 | Pass | — | `Test Files  17 passed (17)`, `Tests  166 passed (166)` |
| IMP-26 | `audit:localization-literals`, `guard:web-boundary`, `guard:localization-boundary` (web) | `69b27699f2` | same | web texts after six keys removed | CR-002 | Pass | — | exit 0; `Passed.` |
| IMP-27 | `node ./scripts/typecheck.mjs` (server) | `69b27699f2` | same | all server source and tests | all server | Pass | — | `production errors: 0; test-file errors: 924 in 291 files (baseline 924 in 291 files)` |
| IMP-28 | `env -i PATH HOME TMPDIR pnpm -C autobyteus-web typecheck` | `69b27699f2` | same | web app (`PageMeta` augmentation, contract field), Electron main, cross-package tests | all web | Pass | `evidence/IR-002/web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `[typecheck] PASS` |
| IMP-29 | `env -i PATH HOME TMPDIR pnpm -C autobyteus-server-ts build` | `6788c7920c` (code as `69b27699f2`) | same | server build used by IMP-30 | — | Pass (started at load 17) | `evidence/IR-002/server-build.log` | `Sanitized built-module/bootstrap smoke passed` |
| IMP-30 | `node evidence/IMP-15-render-check/render-check-probe.mjs --output-dir=…/run-2 --commit=6788c7920c` (as IMP-15, plus warm-up of every visited route, step S0: Settings at 1440 and 390, and step S: enter, type a note, scroll to 300, go to Settings from the left panel and then from the strip, back with Settings' Back and the running row) | `6788c7920c` (code as `69b27699f2`) | macOS, Chromium | whole entered-app journey and the Settings round trip | BEH-001…BEH-009, BEH-011, BEH-012; CR-001, CR-003; AC-002, AC-003 | Pass with the same 3 browser errors as IMP-15 (not from this change). Red first: the same probe on the old layout (`890ce40213`, web changes stashed) failed at S (`frameStillAttached: false`, host gone on Settings) | `evidence/IMP-15-render-check/run-2/render-check.json`, `S0-settings-1440.png`, `S0-settings-390.png`, `S1-settings-with-app-kept.png`, `S2-back-in-the-app.png`; red run and the "before" Settings screenshots in `evidence/IMP-15-render-check/before-sr009/`; console `run-2.console.log` | `S_settingsRoundTrip.leftPanel` and `.strip`: `onSettings {navigationShown:false, hostPresent:true, hostHidden:true, hostInert:true, frameStillAttached:true}`, `back {sameFrame:true, sameLaunch:true, sameLoad:true, note:"kept across Settings", scrollTop:300, counter:2}`; S0 screenshots raw-pixel identical to `before-sr009/` at both sizes; `B_page.defaultFolder` `…/applications/configuration-probe/workspace` |
| IMP-31 | Server `vitest run tests/unit/application-platform/application-execution-scope.test.ts` | `5e296b8dbf` | macOS, Node 22 | the scope records the title only for accepted input, with the message text, Agent and Team; a failed write is logged and the input stays accepted | BEH-011; AF-001 | Pass | — | `Tests  10 passed (10)` |
| IMP-32 | Web `vitest run components/applications/__tests__/applicationRunOwnership.spec.ts` | `5e296b8dbf` | same | Agent activity row without a request (AR-015) | BEH-011; AR-015 | Pass; red first: the new case fails on the old template (`1 failed \| 7 passed`) | — | `Tests  8 passed (8)` |
| IMP-33 | `node ./scripts/typecheck.mjs` (server); `pnpm -C autobyteus-web typecheck` | `5e296b8dbf` | same | server source and tests (the new E2E and fixture types); web | all | Pass | `evidence/IR-003/web-typecheck.log` | server `924 in 291 files (baseline 924 in 291 files)`; web `85 in 35 files (baseline 85 in 35 files)`, `[typecheck] PASS` |
| IMP-34 | `pnpm -C autobyteus-server-ts build`, then `env -i PATH HOME=<temp> TMPDIR pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/application-run-request.e2e.test.ts --no-watch` | `ac146029c3` (code as `5e296b8dbf`) | same; built `dist/app.js`, scripted AGY CLI, test runtime root | the whole path: the app's `startAgent` / `startAgentTeam` with `initialInput` → host → scope → catalog → `applicationAgentActivity` and `listWorkspaceRunHistory`; a later `sendInput` | BEH-011; AF-001; REQ-011, AC-011 | Pass. Not run red here: the team half is AF-001's own failure (ARC-03 on `455fb30172`, `expected '' to contain 'HOLD_TURN'`); the single-agent fixture is new | `evidence/IR-003/server-build.log`, `evidence/IR-003/application-run-request-e2e.log` | `Tests  1 passed (1)`: request `Find three leads in Berlin` (AGENT) and `Draft a brief about the leads` (AGENT_TEAM), the same history summaries, unchanged after `Now add their websites` |
| IMP-35 | Server `vitest run --maxWorkers=2 tests/unit/application-platform tests/unit/application-orchestration tests/unit/standalone-application-host tests/integration/application-orchestration tests/integration/application-backend`; devkit `node --test` of the four `application-config-*` files (the fixture's other users) | `ac146029c3` | same | scope, host, orchestration, the fixture builder's other users | BEH-011 | Pass; devkit 32 of 33: `application-config-terminal.test.mjs` "a bare Escape key before Enter" fails with a pty `OSError: [Errno 5]` in its driver, also with the fixture as at `18dd1415eb`: not from this change, recorded as FU-732-03 | — | `Test Files  54 passed (54)`, `Tests  302 passed (302)`; devkit `# pass 32`, `# fail 1` |
| IMP-36 | Server `vitest run` the platform state store, availability, dispatch, lifecycle unit tests and `tests/integration/application-platform/application-removed-never-opened-reconciliation.integration.test.ts`; then `--maxWorkers=2 tests/unit/application-{orchestration,platform,storage} tests/unit/standalone-application-host tests/integration/application-{orchestration,platform,backend}`; `node ./scripts/typecheck.mjs`; search for `listKnownApplicationIds` / `KnownApplication` | `aef781e599` (run on its working tree before the commit) | macOS, Node 22 | the new list and its four consumers; live reconciliation after removing a never-opened app | BEH-012; AF-002; REQ-013 | Pass. Red first: the reconciliation test fails on the old code (`expected { …(4) } to be null`: the never-opened app was quarantined) | — | `29 passed (29)`; `Test Files  59 passed (59)`, `Tests  319 passed (319)`; typecheck `924 in 291 files (baseline 924 in 291 files)`; search 0 hits |
| IMP-37 | `pnpm -C autobyteus-server-ts build`, then one at a time `env -i PATH HOME=<temp> TMPDIR pnpm -C autobyteus-server-ts exec vitest run <file> --no-watch` for `tests/e2e/applications/application-removed-never-started-restart.e2e.test.ts` (API/E2E's red test), `tests/e2e/app-data-migrations/remove-built-in-project-task-manager-startup.e2e.test.ts` (whole file, E-004 included), `tests/e2e/projects/projects-startup-migration.e2e.test.ts` (whole file, both standalone cases included) | `6b0d1b9b69` (code as `aef781e599`) | same; built `dist/app.js` and `dist/index.js`, test runtime roots | Studio and standalone-host startup after a never-opened app's removal; startup migrations on both entry points | BEH-012; AF-002; preserved startup | Pass (each started at load 9-14) | `evidence/IR-004/server-build.log`, `application-removed-never-started-restart-e2e.log`, `remove-built-in-ptm-startup-e2e.log`, `projects-startup-migration-e2e.log` | `1 passed (1)`; `4 passed (4)` (E-001…E-004); `6 passed (6)` |

- Round 4 merge: `6ab4874af1` merges API/E2E's `cd6eb53918` (the red E2E and round-2 evidence; test code and documents
  only). It meets this round only in the red E2E, which IMP-37 runs.
- Round 3 merge: `18dd1415eb` merges API/E2E's branch (`455fb30172`: its ARC E2E file, the fixture's `job` option,
  round-1 evidence). Where it meets this round: the fixture builder (`build-package.mjs`), to which this round adds the
  `agent` option and two queries; the default package changes only by those two queries. Reran its users that are not
  API/E2E's E2E files (IMP-35, the devkit tests); ARC-01…06 are API/E2E's to rerun, starting with ARC-03.
- Round 2: base merged `Yes` — `890ce40213` merges `origin/personal` @ `b441ecbb5c` into the branch after
  `8b842703bd` (the commit IMP-01…IMP-20 ran on, apart from their own listed commits). Rerun plan:
  - What came in: the Lead Radar ticket's documents; `autobyteus-server-ts/src/node-access/services/network-admission.ts`
    and its test; `docs/modules/node_access_model.md`, `remote_access.md`; `docs/design-cases.md`.
  - Where the two sides meet: only `docs/design-cases.md` (documents; merged by hand, no code). The incoming network
    admission change touches no file of this ticket and none of this ticket's code calls it.
  - Reran: both typechecks (IMP-27, IMP-28, on `69b27699f2`, which contains the merge). Nothing else is reached; IMP-01…
    IMP-20 keep their results for the code they exercise, except where IR-002 changed that code (IMP-21…IMP-30).
- Not run, and why:
  - IR-003: API/E2E's ARC-01…06 (`application-run-control.e2e.test.ts`): theirs to rerun, starting with ARC-03, whose
    request check is still `expect.soft`. No rendered check of the activity panel: the only visual change is a line
    that no longer renders when empty (IMP-32).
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
- IR-002 (IMP-30): Settings rendered in the default layout looks exactly as before (raw pixels identical to the old
  layout at 1440×900 and 390×844); going to Settings from the left panel and from the strip, with an app entered, keeps
  its page hidden and inert under Settings, and coming back shows the same page (same frame, launch and load) with the
  typed note, the scroll position and the counter. The Default folder row shows the app's `workspace/` folder from
  record L. No visual issue found.
- Check IDs with the supporting evidence, and remaining unverified states or limitations: IMP-15, IMP-30. Not rendered:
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
