# Code Review Report — autobyteus-732 (application full-mode exit)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-002, approved)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (as cited by the design)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-001…SR-009)
- Design Spec Reviewed As Context: `design-spec.md` (SR-003…SR-009)
- Supplemental Task Artifacts Reviewed As Context: approved `ui-ux-spec.md`; `evidence/IMP-15-render-check/run-1/`, `run-2/` and `before-sr009/`
- Relevant Solution Revision IDs: SR-002 (requirements), SR-003…SR-009 (design)
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-003…ARCH-REV-007
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-006`
- Current Review Round: `4`
- Review Scope: `Targeted Delta Review` (round 3: the AF-001 fix; round 2's delta evidence is kept below)
- Review Scope Evidence (round >1): the code delta `890ce40213..69b27699f2` (30 files) touches only the files and behavior of CR-001…CR-004: the default layout, the Settings page, the page-meta type and the removed settings layout (CR-001); the three setup components, their util and the two catalogs (CR-002); the contracts field, the launch configuration service and the setup panel and slot editor (CR-003); the binding store, the terminal transition and the Agent activity service (CR-004); with their tests and docs. It does not touch the Stop/Enter spine, the feed, visibility, run lookup or the migration. One new interface field (record L) is additive and was designed in SR-009. The base merge `890ce40213` brings in no code that meets this ticket's code (verified below).
- Trigger: implementation engineer's IR-003 handoff (SR-010, AF-001, AR-015; run `implementation_engineer_dfa476d3c852400c90affbdc93e36420`)
- Prior Review Round Reviewed: 2 (CRR-002, Pass), and the failure-origin result CRR-003 (Fail, Design Impact AF-001)
- Latest Authoritative Round: 4
- Reviewed commit (round 3): code `5e296b8dbf` (delta `18dd1415eb..5e296b8dbf`; `18dd1415eb` merges API/E2E's `455fb30172`), head `d4e9a525c8`. Round 2: code `69b27699f2`, documents `6788c7920c` and `df2572c0b9` on `codex/autobyteus-732-application-full-mode-exit`; base merged at `890ce40213` (`origin/personal` @ `b441ecbb5c`). Worktree clean apart from untracked SDK `dist/` folders.
- Failure-origin fields:
  - Trigger: API/E2E round 1 (API-REV-001), run `api_e2e_engineer_1a46fb173c1749668451f658826f81ef`, Fail
  - Tested commit: `df2572c0b9` (code `69b27699f2`); API/E2E commit `455fb30172` on `codex/autobyteus-732-api-e2e`
  - Failing scenario: AF-001, server E2E `application-run-control.e2e.test.ts` ARC-03: `expected '' to contain 'HOLD_TURN'`
  - Preliminary classification from API/E2E: Design Impact

## Round 4: Targeted Delta Review of the AF-002 fix (CRR-006)

- Trigger: implementation engineer's IR-004 (SR-011, ARCH-REV-009), code `aef781e599`, head `27b41af294`. `6ab4874af1` merges API/E2E's `cd6eb53918` (test-only).
- Scope evidence: `6ab4874af1..aef781e599` has 12 files. Its six source files are the platform state store and the four consumers of the old known-app list plus the availability rename. It also changes tests and `application_storage.md`. It stays within AF-002, and the one interface change (`listKnownApplicationIds` → `listApplicationIdsWithPlatformState`; availability `reconcileCatalogSnapshotWithPlatformState` / `applicationIdsWithPlatformState`) is the one SR-011 designed.
- Verified:
  - `listApplicationIdsWithPlatformState()` = A rows filtered by a private `hasPlatformState` (A row with layout and `db/platform.sqlite` exists). `getExistingStatePresence` uses the same test, so there is one rule. That is base's meaning ("folders with a platform DB") carried through record A.
  - All four consumers switched: lifecycle recovery and availability (`application-platform-lifecycle.ts:103-121`), `resumeBindings`, catalog reconciliation, and dispatch `resumePendingEvents`. Dispatch's event journal lives in the platform DB, so filtering by platform state loses nothing.
  - No other reader of `listApplicationIds()` remains: the only caller is the new function. The search for `KnownApplication` / `knownApplication` in src, tests and docs finds nothing.
  - The PERSISTED_ONLY + NO_PERSISTED_STATE throw is now unreachable from the supported path: PERSISTED_ONLY is assigned only to IDs with platform state. The throw is unchanged, and it still guards an inconsistency that should not happen.
  - Tests:
    - The store unit test: an A row without a DB is not listed.
    - The new integration test `application-removed-never-opened-reconciliation`: live reconciliation after removal shows no availability for the never-opened app, while the opened one stays QUARANTINED and the A row stays. It was red on the old code (IMP-36).
    - IMP-37 on the built server: API/E2E's red `application-removed-never-started-restart.e2e` passes 1/1, `remove-built-in-project-task-manager-startup.e2e` 4/4 (E-004 included) and `projects-startup-migration.e2e` 6/6 (log read).
  - Docs: `application_storage.md` states that an A row means "has a folder", and names the state list and its readers.
- Candidates: none promoted. C-16: an opened app's `platform.sqlite` deleted by hand would drop it from recovery. Rejected: that is not a supported user action, and base behaved the same.
- Size: every touched source file changes by ±18 lines or less, all far under 500.
- Checks reused: IMP-36, IMP-37. Not rerun.
- Result: AF-002 resolved; Pass.

## API/E2E Failure-Origin Review: AF-002 (CRR-005, resolved by round 4)

- Trigger: API/E2E round 2 (API-REV-002), Fail. Evidence branch `codex/autobyteus-732-api-e2e-r2` @ `cd6eb53918`, based on `d4e9a525c8`; the ticket head is `15a4ea7df3` (documents only).
- Failing scenario, a supported normal scenario:
  1. Import an application package.
  2. Never open the app.
  3. Remove the package (Settings → Applications).
  4. Restart.
- Observed: recovery throws `Startup presence 'PERSISTED_ONLY' for '<id>' cannot produce NO_PERSISTED_STATE.` (`application-availability-service.ts:169`) and the server exits with code 1. On the desktop, AutoByteus does not open.
- Evidence: base `b441ecbb5c` starts normally (`round-2/af002/base/result.json` vs `branch/result.json`). The new red E2E is `application-removed-never-started-restart.e2e.test.ts`. The same cause turns red E-004 of `remove-built-in-project-task-manager-startup.e2e.test.ts` and the two standalone cases of `projects-startup-migration.e2e.test.ts`; both pass on base.
- Verified path:
  1. Install (`ensureWorkingDirectoriesPrepared`) allocates an A row and `runtime/` + `workspace/`, but no `db/platform.sqlite` until the app first uses platform state. The standalone app host does the same.
  2. Package removal keeps the A row; record A outlives the package by design.
  3. `ApplicationPlatformStateStore.listKnownApplicationIds()` now returns every A row (`application-platform-state-store.ts:21-23`). On base it listed only folders with `db/platform.sqlite` (`listExistingPlatformDatabasePaths`).
  4. Every consumer still treats the list as "apps with persisted platform state": the variable is `persistedKnownApplicationIds` in each of them.
     - Lifecycle recovery: `application-platform-lifecycle.ts:104`.
     - Orchestration recovery: `application-orchestration-recovery-service.ts:74-81`.
     - Catalog reconciliation: `application-catalog-reconciliation-service.ts:15-18`.
     - Event dispatch: `application-execution-event-dispatch-service.ts:79`.
  5. In the availability service, an ID not in the catalog becomes `PERSISTED_ONLY` (`:113-120`). Recovery of an app without a platform DB returns `NO_PERSISTED_STATE`, and `PERSISTED_ONLY` + `NO_PERSISTED_STATE` throws.
  6. The same mismatch also reaches live catalog reconciliation after the removal, without a restart: the removed, never-opened app is marked QUARANTINED "persisted only", where base listed nothing. That follows from the code; it was not observed.
- Test check: the test enters through the real user path and asserts that the node starts, which matches base behavior. The two existing E2E files are genuine regressions of the same cause, not stale tests.
- Origin: **Design Impact**, as API/E2E proposed.
  - The design's Removal Plan replaces "folder scanning in `listKnownApplicationIds`" with "The known apps are the A rows" (`design-spec.md` Removal table; record A "Read By: known-app list"). Install allocates A rows (record A; line 395 invariant). The presence rules cover only an app without an A row (lines 393-396).
  - The design changed what "known" means, from "has persisted platform state" to "has a folder", without reconciling the four consumers whose rules depend on persisted state, or saying what an A row without a platform DB means to recovery and reconciliation.
  - The implementation follows the design. Choosing a fix is a data-lifecycle and contract decision, not a local correction.
  - My own CRR-001 review checked the visibility rule on every list path but did not check the consumers of the known-app list against the new meaning.
- Options (the Solution Designer decides):
  - (a) Keep two notions. The consumers' list is "apps with persisted platform state": A rows whose `db/platform.sqlite` exists, the base meaning through record A. Rename it, for example `listApplicationsWithPlatformState`, so the meaning shows. A rows alone stay the folder and identity record.
  - (b) Package removal also deletes the A row (and the folder) of an app that has no platform state. This touches the record-A lifecycle and the storage rules for removal.
  - (c) Recovery and reconciliation treat `PERSISTED_ONLY` without platform state as nothing to recover. This keeps the mixed meaning in four places, so it is probably weaker.
  - Whichever is chosen: the red E2E above plus the two existing files must pass, and live reconciliation after removal must not show a quarantined "persisted only" app that never had state.
- Not in this review's scope: API/E2E's test-setup fixes (`tests/setup/prisma-env.ts` storage ready, RA-04 assertion → SR-007), the removed `application-setup-header-probe.mjs`, and the new probes. They go to the post-API/E2E test-code review once API/E2E passes.

## Round 3: Targeted Delta Review of the AF-001 fix (CRR-004)

- Scope evidence: `18dd1415eb..5e296b8dbf` has 9 files. It changes one server source file (`application-execution-scope.ts`, +24), one web template line, tests, a test fixture and two server docs. It stays within record E `request` (AF-001) and AR-015. It does not touch the spine, interfaces or data shapes. `18dd1415eb` only brings in API/E2E's own test commit.
- Design basis: SR-010 (design-spec record E line 253, SCN-009 request line 313, data decision line 354), ARCH-REV-008 (AR-015).
- Verified:
  - **One path.** Every app input goes through the scope's `postAgentInput` / `postTeamInput`. The host's `postRunInputInternal` covers a launch's `initialInput` (`application-orchestration-host-service.ts:238-239`, `:433-471`) and `postAuthorizedRunInputInternal` covers `sendInput` (`:473-492`). No other caller of `postUserMessage` / `postMessage` exists under the application code.
  - **The title is written only on ACCEPTED,** through the scope's own `kernel.agentRunService` / `teamRunService` `recordRunTitle`, which is the existing writer (autobyteus-269). `recordRunSummary` compacts the text, skips empty text, keeps the first non-empty value, and does nothing for an unknown run id. So the first accepted input wins and a later `sendInput` does not replace it.
  - **A failed title write is logged** (same `logger` shape as the rest of `application-platform`) and the input stays accepted. The write is awaited rather than fire-and-forget like the Studio coordinator. That costs one catalog write per input and makes the title deterministic; proportionate.
  - **Web:** an empty `request` renders no line (AR-015, design line 354), with a red-first spec.
  - **Tests:**
    - The scope unit test covers refused input (no title), accepted input (title) and a failed title write (warned, still ACCEPTED), for agent and team.
    - The built-server E2E (`application-run-request.e2e.test.ts`, IMP-34 log: 1 passed) starts a real single-agent app run and a real team app run through the app's page queries. It checks `request` in `applicationAgentActivity` and `summary` in the run history (switch on), and that a later `sendInput` keeps the first title.
    - The fixture's `agent: true` / `sendProbeInput` are opt-in.
  - **Docs:** `applications.md` record E and `run_history.md` name the application writer.
- Candidates:
  - C-14, an untitled pre-SR-010 app run's history row keeps the shared "Untitled task" label while design line 354 says "show none". Rejected as a finding. It is visible only with the debug switch on, and only for app runs made before this build. The label is the one every untitled run has, so changing it would mean a special case in the shared run row. The implementer flagged it to the Solution Designer, who should align the design text or decide otherwise. Not scored.
  - C-15, the title write is awaited inside input admission. Rejected: it is bounded and failure-safe, and it does not change the disposition.
- Size: `application-execution-scope.ts` +24 raw, well under 500 effective lines.
- Follow-ups: FU-732-03 (devkit pty test) was recorded by implementation and is unrelated. This review adds none.
- Checks reused: IMP-31…IMP-35 (the handoff), with the IMP-34 log read. Not rerun.

## API/E2E Failure-Origin Review (CRR-003, resolved by round 3)

### AF-001: Agent activity's "what it was asked" is always empty for app runs

- Requirement: REQ-011 (Must): Agent activity lists "agent or team, status, time, and **what it was asked**". The design's example E shows `request` filled.
- Expected: `applicationAgentActivity.request` holds the run's first input, for example the job's `HOLD_TURN` turn.
- Observed: `request: ""` on every row, whether working, done or after a restart (`run3.log`; `application-run-control-receipt.json`).
- Verified path:
  1. Design record E (`design-spec.md:253`) defines `request` = "Run history row `summary`". The investigation's A-08 cited only that the Studio's history rows have a `summary`.
  2. The implementation follows the design exactly. `application-execution-run-rows.ts:23,31` returns `row.summary` from the app scope's agent and team catalogs.
  3. Nothing writes that summary for an app's run. The summary is written only by `recordRunActivity` / `recordRunTitle` (`agent-run-service.ts:359-372`, `team-run-service.ts:292-300`; the catalog keeps the first non-empty value). Its only callers are the Studio's input paths: `agent-run-command-coordinator.ts:110`, `agent-team-stream-handler.ts:213`, `agent-org-stream-handler.ts:188` and remote collaboration.
  4. An app's input bypasses all of them. `application-execution-scope.ts:148-165` (`postAgentInput` → `run.postUserMessage`; `postTeamInput` → `run.postMessage`), including `initialInput` (`application-orchestration-host-service.ts:238-239`), never records a title.
- Test check: the assertion enters through the real trigger (an app job's own input) and checks what REQ-011 requires. The test is not stale and the fixture is not wrong; the `job` worker is opt-in. No environment cause: base `b441ecbb5c` shows the same empty summary (`summary-probe-base.json`).
- Before this ticket: the summary was always empty for app runs, but no user-facing surface showed it except the run history rows of app runs, which this ticket now hides by default. This ticket's REQ-011 makes it a required, user-facing value, so it belongs to **this ticket**, not a follow-up.
- Origin: **Design Impact**. Record E took its source from a premise that does not hold on the app input path. The code realizes the design faithfully; there is no implementation defect against the approved design.
  - My own round-1 and round-2 reviews also accepted this premise without tracing the writer. See the lesson I recorded.
- Decision needed from the Solution Designer. The options I see; the choice is theirs:
  - (a) The app execution scope records the first accepted app input as the run's title, through the existing `recordRunTitle` of its own agent and team run services, for the agent input, the team input and `initialInput`. This reuses the existing first-non-empty rule. It also fills the app-run rows in the run history when "Show application runs" is on.
  - (b) Record E reads the request from the run's first user message in memory instead.
  - Either way, add a test with an app-started agent run as well as a team run. API/E2E notes that no app fixture starts a single agent, so the agent case is verified by reading the code only.
- Other API/E2E results stand: ARC-01…ARC-06, apart from the request, passed. They do not depend on the fix beyond record E's `request` field.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Confirmed in round 1, unchanged.

## Review Scope

- Changed implementation and behavior reviewed in this round: every file of `890ce40213..69b27699f2`, the server and web docs it changed, and the callers and gates the changes depend on:
  - CR-001: `layouts/default.vue`, `pages/settings.vue`, `types/pageMeta.d.ts`, removed `layouts/settings.vue`, and the new guard `layouts/__tests__/pageLayouts.spec.ts`. Also every route that leaves the default layout: `pages/index.vue`, `pages/mobile.vue`, `middleware/feature-flags.global.ts` and `error.vue`.
  - CR-002: the three components, `utils/application/applicationLaunchProfile.ts` and both catalogs. I also swept for leftover names across web and server, including tests and docs.
  - CR-003: the contracts type, `ApplicationLaunchConfigurationService` and its `resolveWorkspaceRootPath` wiring (`requireStorageLayout`), every producer and user of `ApplicationLaunchConfigurationView`, and the flow into the setup panel, the slot editor and the agent and team editors.
  - CR-004: the binding store schema and reads, the terminal transition rule, the Agent activity rule, and the two callers that pass `endedWhileWorking` (the host's `endBinding` and the observer's own end).
- Carried forward from round 1 (not touched by the delta): the spine and lifecycle evidence for BEH-001…BEH-004, BEH-006…BEH-008, BEH-011 (visibility) and BEH-012, plus the round-1 structural checks.
- Base merge: `git diff --name-only 1e17c3bb37 890ce40213` (outside `tickets/`) is `network-admission.ts`, its test, two docs and `docs/design-cases.md`. That matches the handoff's rerun plan: the only place the sides meet is a document, and both typechecks were rerun on the merged code (IMP-27, IMP-28).
- Checks reused from the handoff (not rerun; nothing changed after them):
  - IMP-21, IMP-22: server, record D, orchestration, platform, REST and GraphQL.
  - IMP-23: contracts.
  - IMP-24, IMP-25: web components, layouts, utils, pages and left panel.
  - IMP-26: localization audit and guards.
  - IMP-27, IMP-28: typechecks at baseline.
  - IMP-29: build.
  - IMP-30: render probe run-2, red first on the old layout.
- Run by this review: name sweeps, transport and caller searches, effective-line count of `default.vue` (181).

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: REQ-001…REQ-013, AC-001…AC-011, DEC-001…DEC-017 (unchanged).
- Design-spec behavior map verified against the implementation: yes, including the SR-009 changes: kept pages live with the default layout, record D `ended_as` and record L.
- Design review report and round confirmed: ARCH-REV-007 passed SR-009.
- Behavior-basis status: `Confirmed`.
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none. CR-004 was answered by SR-009 (record D, SCN-005 "Stop with a failed run").

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence (Only When Applicable) |
| --- | --- | --- | --- |
| BEH-001…BEH-004, BEH-006…BEH-008, BEH-012 | Confirmed (carried forward) | Round-1 evidence; untouched by the delta | — |
| BEH-005 | Confirmed | Every desktop page renders in `layouts/default.vue`. Settings declares `hostNavigation: false`, so `hidesNavigation` hides the aside, drawer, strip and drag handle while `<main>` keeps the host and its kept iframes. The guard spec allows only `index.vue` and `mobile.vue` with `layout: false`, and only `default.vue` in `layouts/`. IMP-30: from the left panel and from the strip, `frameStillAttached`, `sameFrame`, `sameLaunch` and `sameLoad` are all true, with the note, scroll 300 and counter 2 kept; red first on the old layout | — |
| BEH-009 | Confirmed | `ApplicationLaunchConfigurationView.defaultWorkspaceRootPath` = `requireStorageLayout(id).workspaceDir` (record A) → panel `defaultWorkspaceRootPath` → slot editor `defaultFolder` prop → agent and team editors `default-path`. The provenance derivation is gone. Spec: a saved `HOST_OVERRIDE` folder still shows the default path. IMP-30: `B_page.defaultFolder` is `…/configuration-probe/workspace` | — |
| BEH-011 | Confirmed | Record D is written once in `transition`: `current.status === 'FAILED'` → FAILED; else `endedWhileWorking` → STOPPED; else DONE. Activity: ended binding → `ended_as`. CHECK constraint; an older table gets the column with `'DONE'`; a read without the column falls back to `'DONE'`. Matches design record D, line 278 (ORPHANED after a restart → DONE unless FAILED) and SCN-005 | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor | Goal / Event | Entry Surface | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| RS-1 | BEH-005, REQ-002, REQ-004, AC-004 | User | User with an entered app | Go to Settings and come back | Left panel or strip "Settings" | Normal | Default layout stays mounted. Settings hides the navigation; the host is hidden and inert; the same iframe returns | The page as left | IMP-30 run-2, and the red run in `before-sr009/` | Supported Normal Scenario | Use: resolved |
| RS-2 | REQ-009, AC-007 | User | User configuring an app | See the default path while a custom folder is saved | Configure, Agents | Normal | Record L → props | "Default folder" with its path | Panel spec with `HOST_OVERRIDE`, IMP-30 | Supported Normal Scenario | Use: resolved |
| RS-3 | REQ-011, DEC-017 | User | User | Stop an app with a failed run | Stop dialog | Normal | FAILED binding → transition → `ended_as='FAILED'` → activity FAILED | Failed | SR-009 SCN-005; integration test | Supported Normal Scenario (decided by SR-009) | Use: resolved |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Independent Trigger | Forward Path / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01…C-04 | Round-1 candidates | RS-1…RS-3 | — | — | — | Resolved | This ticket | See Prior Findings |
| C-10 | Two routes still leave the default layout: `/`, by redirect or by the capability middleware, and `error.vue` | DS-002 | Middleware sends to `/` when the Applications capability is off or cannot resolve; a fatal Nuxt error | `/` unmounts the default layout | `middleware/feature-flags.global.ts:31,35`; `pages/index.vue` | Reject | — | With the capability off, no app runs or is kept. An unresolved capability is an error path. `error.vue` replaces the whole app on a fatal error. No supported navigation reaches either while an app is kept |
| C-11 | `defaultWorkspaceRootPath` is now resolved for every view, so `requireStorageLayout` throws for an app with no folder | Record L | An app not in the devkit's `selectedApplicationIds` has no folder | The view fails | `application-platform-lifecycle.ts:62-66`; `evaluateStoredOverride` already called it for every slot with a package baseline | Reject | — | Startup and catalog transitions prepare a folder for every selected app, and a non-selected app already failed this view through the existing call. No new supported failure |
| C-12 | A run that ends by itself while working records STOPPED | Record D | A run's own end while the observer says working | Activity says Stopped | Design record D: "A run that ends without a stop gets its working state at TERMINATED" | Reject | — | This is the designed rule. The implementer recorded it in Known Risks |
| C-13 | Design spec text: File Mapping line 829 names "its GraphQL type, and the web query" for record L, but the view travels over REST with the shared contract. Record D and SCN-009 still name `terminateRunBinding` for the stop path, whose method is `endRunBinding`. Line 352 has a stale sentence about the default 0 | Design spec accuracy | — | Documentation only | `application-execution-resources.ts` (REST); no GraphQL type exists | Reject as a finding; note for the Solution Designer | — | The code follows the right transport and the right method; the design text is the Solution Designer's |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Implementation matches approved behavior-defining artifacts | Pass | SR-009 realized as designed: Settings in the default layout with `hostNavigation: false`, `layouts/settings.vue` removed, records D and L | — |
| Ownership boundary preservation | Pass | The kept pages' lifetime is now the default layout's lifetime, and every desktop page renders there. A guard spec enforces this and the web doc states it | — |
| Shared-structure / data-model tightness | Pass | Record L is a required field with one producer and one reader chain. `ended_as` is a closed enum with a CHECK constraint; `ApplicationRunBindingEndedAs` is the single type | — |
| One rule, one owner | Pass | Record D is decided only in `transition`; the activity rule only reads it | — |
| Dead code removed in touched files (P7) | Pass | Round-1 items removed. The removed utils left four more keys without a user, and those are removed too. Sweep finds no remaining names in source, tests or docs (the only `lastUpdated*` hits are unrelated memory fields). `computed` and `summaryToResourceRef` remain used | — |
| No backward compatibility | Pass | `ended_while_working` replaced outright; it was never released (design §352). `describeResourceSummary` is now module-private | — |
| Visible dependencies (P16) | Pass | The late host is now recorded as a deviation in the handoff | — |
| Test scenarios requirement-aligned | Pass | Every transition mapping, every activity mapping, the CHECK, an older table, Stop of a failed run, a failed run that ends by itself, the layout guard, the drawer spec on a page without navigation, and the panel spec with a saved custom folder | — |
| No stale or compatibility-only tests | Pass | `layouts/__tests__/settings.spec.ts` removed with its layout; layout mocks gain `meta` | — |
| API/E2E readiness | Pass | AC-004 through Settings now holds (IMP-30) | — |
| All other round-1 checks | Pass (carried forward) | Untouched by the delta | — |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` | `>220` Delta | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-web/layouts/default.vue` | — | 181 effective | Pass | Pass (+7 raw) | — |
| `ApplicationExecutionResourceSlotEditor.vue`, `applicationLaunchProfile.ts`, `ApplicationLaunchSetupPanel.vue`, `ApplicationTeamMemberOverrideItem.vue` | — | each shrank | Pass | Pass | — |
| Server files of the delta (binding store, transition, activity, launch configuration service) | — | ±15 lines each | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | No dual read of `ended_while_working`. The `'DONE'` fallback when the column is missing is schema preparation for an older table, as designed |
| No legacy old-behavior retention | Pass | Settings layout and provenance derivation removed |
| Dead code removed (P7) | Pass | CR-002 resolved |
| Approved persisted-data decision followed | Pass | D: Directly Usable — No Migration (default `'DONE'`) |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, and done in this round:
  - `autobyteus-web/docs/applications.md` says where kept pages live.
  - The server docs describe records D and L.
  - `applications.md` now names `ensureWorkingDirectoriesPrepared`.
  - `docs/design-cases.md` names `endRunBinding`.
- Remaining design-spec text, for the Solution Designer (C-13): line 829 names GraphQL for record L, record D and SCN-009 name `terminateRunBinding`, and line 352 has the stale default-0 sentence.

## Review Scorecard (Mandatory)

- Overall score: `9.5/10` (simple average; not the decision rule)

| Priority | Category | Score | Why This Score | What Is Weak | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.4 | Unchanged spines; one owner each | — | — |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.4 | The kept pages' lifetime matches their owner's layout, which every desktop page uses, and a spec guards it | — | — |
| 3 | API / Interface / Query / Command Clarity | 9.5 | Record L is a required, documented field; `ended_as` is a closed type | — | — |
| 4 | Separation of Concerns and File Placement | 9.4 | — | — | — |
| 5 | Shared-Structure / Data-Model Tightness | 9.5 | The UI no longer derives the default path from provenance. The D enum is closed and constrained | — | — |
| 6 | Naming Quality and Local Readability | 9.4 | `hidesNavigation`, `hostNavigation`, `endedAs` read as product words | — | — |
| 7 | API/E2E Readiness | 9.3 | Settings round trip proven red then green. Electron AC-008 and the server E2E suite remain for API/E2E | — | — |
| 8 | Runtime Correctness And Behavioral Fidelity | 9.4 | REQ-004 holds through Settings; REQ-009 shows the default path; Failed stays Failed | — | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.5 | — | — | — |
| 10 | Cleanup Completeness | 9.5 | Every orphan removed, plus four keys the removal exposed | — | — |

## Findings

No open findings. CR-001…CR-004 are resolved (see the revision record, CRR-002).

## Follow-ups

- Follow-ups this review added: None.

## Classification

- N/A (Pass).

## Recommended Recipient

- `/api_e2e_engineer` (implementation review passed). Then an informational pass notice to `/implementation_engineer`.

## Residual Risks

- AC-008 / ASM-001, the hidden iframe in Electron, is unmeasured; API/E2E.
- The server E2E suite and the stale web e2e probes have not run; API/E2E.
- Migration C-08: a released folder with only `runtime/` is left as an orphan with a warning. No data is lost.
- Accepted residual (design): app runs that ended before the upgrade are listed until `recoverAfterListen` rebuilds the lookup.
- A run that ends by itself while working shows Stopped (designed rule, C-12).
- Design-spec text inaccuracies (C-13) are for the Solution Designer.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review` (round 4, Targeted Delta Review)
- Supported Product Scenario Gate: `Pass` (install → never open → remove → restart; live reconciliation after removal)
- Material-Premise Gate: `Pass` (recovery consumers read "apps with platform state", as their rules need)
- Score Summary: 9.5/10, carried from CRR-002/CRR-004; every category ≥ 9.3
- Failure Origin: AF-002 (CRR-005) resolved
- Recommended Recipient: `/api_e2e_engineer` (next round: AF-002's E2E and the two startup files first, then the unrun cases), then an informational notice to `/implementation_engineer`
- Notes: C-14 (the "Untitled task" design text) remains the Solution Designer's and does not block.
