# Implementation Handoff — autobyteus-774

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-774-applications-page`, branch
`codex/autobyteus-774-applications-page`, base `origin/personal` `f527ea0a18`. Ticket folder:
`tickets/in-progress/autobyteus-774-applications-page/` (paths below are relative to the worktree).

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected (Large / High); ARCH-REV-002 Pass on SR-006, then ARCH-REV-004 Pass on SR-009 (this round); a Pass is the design approval (founder's rule). No release without the founder's word.
- Requirements doc: `tickets/in-progress/autobyteus-774-applications-page/requirements-doc.md` (approved at SR-004; QR-003 added 2026-12-11 as a verification constraint, solution revision record addendum, FU-003 → autobyteus-783)
- Investigation notes: `tickets/in-progress/autobyteus-774-applications-page/investigation-notes.md`
- Solution revision record: `tickets/in-progress/autobyteus-774-applications-page/solution-revision-record.md`
- Design spec: `tickets/in-progress/autobyteus-774-applications-page/design-spec.md` (SR-009; file mapping rows for the credential readiness adapter and the host capability validator, UC-014 walk rows at the Antigravity/Grok entries)
- Supplemental task artifacts: Product UI/UX spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/applications-page-774/ui-ux-spec.md` with `visual-references/VIS-001..VIS-032`; `product-design-review-record.md`
- Design review report: `tickets/in-progress/autobyteus-774-applications-page/design-review-report.md`
- Architecture review revision record: `tickets/in-progress/autobyteus-774-applications-page/architecture-review-revision-record.md`
- Triggering rework report: `code-review-report.md` › Failure-Origin Review CRR-002 (CR-005, Design Impact), resolved by the design in SR-008/SR-009 and ARCH-REV-004 (`design-review-report.md`); the API/E2E failure API-06 behind it is in API-REV-001 on the API/E2E branch

## Current Implementation Summary

- Implementation cycle: `Local Fix` (round 3)
- Implementation revision record: `tickets/in-progress/autobyteus-774-applications-page/implementation-revision-record.md`
- Current implementation revision ID: `IR-003`
- Related solution revision IDs: SR-009 (SR-008, SR-006; requirements SR-004, QR-003 addendum)
- Related architecture-review revision IDs: ARCH-REV-004 (ARCH-REV-003 findings AR-006 resolved upstream; ARCH-REV-002)
- Related code-review / API/E2E / delivery revision IDs: CRR-001 Pass with Low CR-001..CR-004 (all fixed in IR-002, `a8db055ba1`); CRR-002 Design Impact CR-005 (built in IR-002, `030d00ebc7`); API-REV-001 Fail API-06 (the cause of CR-005); CRR-003 Pass on IR-002 (10/10, CR-001..CR-005 resolved), routed to API/E2E; API/E2E round 2 findings F-1, F-2 (application-listing-probe P08, Low; sent directly at the founder's request), fixed in IR-003 (`2183723713`); CRR-004 Pass on IR-003 (10/10, no findings) and CRR-005 Pass on the API/E2E test code; the package went to delivery
- Triggering finding IDs: CR-005 (via SR-008/SR-009, ARCH-REV-004); CR-001..CR-004 fixed in the same round. IR-001: AR-005 fixed in passing, below

Commits (on top of `f527ea0a18`):

| Commit | What |
| --- | --- |
| `f0226e51e9` | Server, SDK contracts, devkit, in-repo apps and their docs |
| `ff42dd316c` | Web: the Applications page, always on, Settings, the Configure panel; specs, probes, localization, web docs |
| `d37a35a84a` | GLOSSARY, RELEASE wording, custom application guide, design cases 46–47 |
| `5a756b9532` | Texts and comments that still named Settings → Applications (AC-011) |
| `a820c2451d` | Web doc: the page's section is named Available |
| `1b3ef7690d` | Architecture inventory test: the application Vue files (26 → 31) |
| `2b1e2aa870` | Agent Configure card: no run wording ("before this run resumes") for an unavailable model; found in the rendered check (IMP-10) |
| `19d767ec23` | Two browser probes lose the removed `setApplicationsEnabled` call in their setup (TESTING.md › Choosing the path, removed behavior) |
| `0ea17e3b9c`, `01d0276b97`, `1c103abba1` | IR-001 ticket documents and evidence; QR-003; the CRR-001 Pass recorded |
| `030d00ebc7` | IR-002: launch readiness reads Antigravity and Grok sign-in (SR-008: adapter `runtime_sign_in`; SR-009: validator reports a signed-out availability as a sign-in); runtime docs |
| `a8db055ba1` | IR-002: CR-001 dead parameter; CR-002 localized failure and readiness lines; CR-003 `narrowFullWidth` prop; CR-004 server doc |
| `bfa2dfe0d6`, `11080024f2` | IR-002 ticket documents and evidence; the CRR-003 Pass recorded |
| `2183723713` | IR-003: F-1 Replace marks the replaced package (by the install answer's `packageId`, not by name); F-2 focus returns to the install dialog when its file part swaps content, so Esc closes it |
| last commit on the branch | IR-003 ticket documents and evidence (`docs(ticket): autobyteus-774 …`) |

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section: `design-spec.md` › Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: five packages changed as planned (server, web, SDK contracts, devkit, three apps); the published SDK contract, the REST surface (two routes removed, PUT body `{ launchOverride }`) and a persisted-data read rule changed as designed. None of the three escalation triggers fired: every in-repo package and the listing fixture read under the tolerant entry reader; the run-settings components needed exactly the two designed additions (in `RunMemberRow.vue`: the approval-less member summary, driven by the row's fields, and, since IR-002 (CR-003), no avatar indent below 640 px only with the `narrowFullWidth` prop, which `RunMembersSection.vue` passes on and only the application team editor sets; no `emptyModelLabel`); no app backend in the repository reads `selectedResourceBaseline`, `savedOverride.executionResourceRef` or a removed issue code (R-004 grep, previous session; rerun in IMP-12).
- Selected route: `Code Review`
- Lightweight self-review for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | One page: Installed (all windows) and Available (owner) | `pages/applications/index.vue` → `stores/applicationsPageStore.ts` `open()` → catalog at once; owner: `applicationListingStore.open()` + `applicationPackagesStore.fetchApplicationPackages()` | Implemented; banners, loading, empty and "all installed" lines in the Available section |
| UC-002 | Install from the list | `ApplicationAvailableCard.vue` → `applicationsPageStore.install` → `listing.install` → catalog + packages refresh → `mark(…,'installed')`; card shows ✓ Installed + filled Open | Implemented |
| UC-003 | Update | `ApplicationCard.vue` Update → `applicationsPageStore.update` → `listing.update` → refresh; failed update keeps "Version x is still installed." | Implemented |
| UC-004 | Remove (asks; data kept) | `ApplicationCardMenu.vue` → `applicationsPageStore.askRemove` (listing / file / folder / folderMany) → `ApplicationRemoveDialog.vue` → `confirmRemove` → `listing.remove` or `packages.removeApplicationPackage` + `listing.read(false)` | Implemented; built-in has no ⋯ |
| UC-005, UC-006 | File (warning, Replace) and folder; Reload | `ApplicationInstallDialog.vue` → `packages.installFile` / `importApplicationPackage` → `page.markNewInstalls`; Reload: ⋯ → `applicationsPageStore.reload` (Reloading… → ✓ Reloaded 4 s) | Implemented; Browse… only where the folder picker is offered |
| UC-007 | Non-owner window | `applicationsPageStore.isOwner` (node access `needs_connecting`, or `notOwner` of listing/packages) → no toolbar install, ⋯, Update, Available; owner note naming the node with the Nodes link; `open()` sends no owner-only request | Implemented |
| UC-008 | Phone gate unchanged | `useShellPrimaryNavigation.ts` keeps `isFeatureAvailableInRuntime('applicationIframe')` | Preserved |
| UC-009 | `ENABLE_APPLICATIONS` retired | Server `config/app-config-setting-policy.ts` `retiredSettingNames`; capability service, GraphQL type and docs removed | Implemented |
| UC-010 | No Settings section; Basics keeps Show application runs | `pages/settings.vue` (no `applications` / `application-packages` section; old query opens the first section); `components/settings/ApplicationRunsCard.vue` in `ServerSettingsBasicsPanel.vue` | Implemented |
| UC-011 | Host, full mode, strip, rows without a gate | `ApplicationFullModeHost.vue`, `LeftSidebarStrip.vue`, `AppLeftPanel.vue`, `applicationHostStore.ts` lose the capability reads | Preserved behavior, gate removed |
| UC-012 | Nothing extra at start | the list is read only by `applicationsPageStore.open()` / install / update | Preserved |
| UC-013 | Rebinding | page watch on `windowNode.bindingRevision` → `applicationsPageStore.open()` | Implemented |
| UC-014 | Configure on the run settings card | `ApplicationLaunchSetupPanel.vue` (one GET; PUT `{ launchOverride }`; DELETE reset) → `ApplicationExecutionResourceSlotEditor.vue` (initials + `resourceName`) → `ApplicationAgentLaunchProfileEditor.vue` (`RunSettingsCard` + `ApplicationFolderRow.vue`) / `ApplicationTeamLaunchProfileEditor.vue` (`RunSettingsCard`, folder row, `RunMembersSection`); rules `utils/application/applicationRunSettings.ts` (W1–W6); draft/profile `utils/application/applicationLaunchProfile.ts`. Server: `application-launch-configuration-service.ts` (own resource only, VALID view realigned), `application-launch-override-normalizer.ts` (`realignSavedMembers`), `application-launch-resource-baseline-builder.ts`, `application-launch-stored-override-reader.ts` (`resource_ref_json` ignored), `api/rest/application-execution-resources.ts` (GET / PUT / DELETE only), manifest parser `application-bundles/utils/application-manifest.ts` (entry keys other than `slotKey` / `defaultExecutionResourceRef` ignored) | Implemented; Design Walk (a)–(c) are spec cases |
| UC-014 / REQ-013 (IR-002) | An app agent or team on Antigravity or Grok is runnable when that runtime is signed in; signed out asks for the sign-in | Server: `application-provider-credential-readiness-adapter.ts` `resolveAuthority` → `runtime_sign_in { runtimeKind }` for Claude, Antigravity, Grok → `getReadiness` → `AgentRuntimeSignInReader.read(runtimeKind, { cwd: process.cwd() })` (relayed node: the reader's relayed reading) → `toReadiness` (signed out → `SIGN_IN` missing; unknown → no cause); cache key `[kind, runtimeKind]`. `application-launch-host-capability-validator.ts`: availability `{ enabled: false, signedOut: true }` → `RUNTIME_AUTHENTICATION_UNAVAILABLE` + `SIGN_IN_REQUIRED` with the runtime's reason, then the next leaf; other disabled → `RUNTIME_UNAVAILABLE` + `RUNTIME_NOT_AVAILABLE` as before. Web unchanged: the notice already shows `agy` / `grok login --oauth` for `SIGN_IN_REQUIRED` | Implemented (design walk rows "UC-014 / REQ-013 … Antigravity or Grok" and "Every check newly reached") |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

AR-005 (minor, fixed in passing): `application-standalone-package-validator.ts` resolves the slot's resource with its own `ApplicationExecutionResourceResolver`; a resolver failure is `PACKAGE_RESOURCE_UNAVAILABLE` with `resourceName` = the ref's `localId`.

## Key Files Or Areas

- Server: `src/application-platform/launch-configuration/*` (service, normalizer, baseline builder, stored-override reader, standalone validator, diagnostics; `application-execution-resource-ref.ts` removed), `src/application-platform/runtime/*` (transport contract and binding lose the two routes), `src/api/rest/application-execution-resources.ts`, `src/application-bundles/utils/application-manifest.ts`, `src/application-orchestration/*` (host service, override store), `src/config/app-config-setting-policy.ts`, `src/services/server-settings-service.ts`, `src/application-capability/*` and `src/api/graphql/types/application-capability.ts` removed.
- SDK contracts: `src/execution-resources.ts`, `src/manifests.ts`.
- Apps / devkit: `applications/{brief-studio,computer-desk,socratic-math-teacher}/application.json`, devkit tests, READMEs and the basic template README.
- Web page: `pages/applications/index.vue`, `stores/applicationsPageStore.ts`, `components/applications/{ApplicationCard,ApplicationAvailableCard,ApplicationCardMenu,ApplicationInfoDialog,ApplicationInstallDialog,ApplicationRemoveDialog}.vue`, `utils/application/applicationNameList.ts`, `localization/messages/{en,zh-CN}/applicationsPage.ts`.
- Web always on / Settings: `composables/useShellPrimaryNavigation.ts`, `components/AppLeftPanel.vue`, `components/layout/LeftSidebarStrip.vue`, `stores/{applicationStore,applicationHostStore,serverSettings}.ts`, `pages/settings.vue`, `components/settings/{ApplicationRunsCard,ServerSettingsBasicsPanel}.vue`; removed: `stores/applicationsCapabilityStore.ts`, `middleware/feature-flags.global.ts`, `components/settings/{ApplicationsFeatureToggleCard,FeatureCapabilityToggleCard,ApplicationsManager}.vue`, `components/settings/applications/*`, the capability GraphQL documents, `applicationsSettings.ts` messages.
- Web Configure: `components/applications/ApplicationLaunchSetupPanel.vue`, `components/applications/setup/{ApplicationExecutionResourceSlotEditor,ApplicationAgentLaunchProfileEditor,ApplicationTeamLaunchProfileEditor,ApplicationFolderRow}.vue`, `components/run-settings/RunMemberRow.vue` (the two additions), `utils/application/{applicationRunSettings,applicationLaunchProfile,applicationLaunchReadinessNotice}.ts`; removed: `composables/useApplicationLaunchSelectionPreviews.ts`, `setup/ApplicationTeamMemberOverrideItem.vue`.
- IR-002: server `src/application-platform/launch-configuration/{application-provider-credential-readiness-adapter,application-launch-host-capability-validator}.ts`, `src/application-bundles/providers/file-application-bundle-provider.ts`, `docs/modules/{agent_runtimes,grok_build_runtime,applications}.md`; web `components/run-settings/{RunMemberRow,RunMembersSection}.vue`, `stores/applicationsPageStore.ts`, `components/applications/setup/ApplicationTeamLaunchProfileEditor.vue`, `localization/messages/{en,zh-CN}/{applications,applicationsPage}.ts`.
- Test support: `test-support/applicationSetupFixtures.ts` (new view shape), `test-support/applicationsPageTexts.ts` (the page's English texts for specs; specs may not import message catalogs directly).

## Important Assumptions

- The member parent used by W5 is `profileValues(team draft defaults, the member's leaf baseline)`; the team parent is the root team scope's baseline (design W1–W6, Design Walk (a)–(c)).
- The server realigns the VALID view's `savedOverride`, so an opened panel with a saved team is not dirty (`hasUnsavedDraftChanges` compares the built profiles with sorted keys).
- `/settings?section=applications` and `application-packages` open Settings' first section (API Keys) with no extra notice (AC-009 alternative path).

## Known Risks

- R-003 (accepted in the design): old llmConfig-only saved rows read with the overlay's rule.
- The header-and-links and links-desktop probes called the removed `setApplicationsEnabled` in their setup; that line is gone (`19d767ec23`, syntax-checked with `node --check`, not run). Two browser probes still drive the old surfaces: `autobyteus-web/tests/e2e/application-listing-probe.mjs` (`/settings?section=applications`, old test IDs, `setApplicationsEnabled`) and `autobyteus-web/tests/e2e/application-setup-without-default-runtime-probe.mjs` (old manifest keys and view fields). Rewriting them on the new page is the AC verification column's probe work, left to API/E2E.
- R-006 (accepted in the design): an Antigravity readiness check runs `agy models` up to three times (availability, catalog, sign-in).
- R-007 (accepted in the design): on a relayed node Antigravity reads as signed out and maps to `SIGN_IN_REQUIRED` (pinned by a unit case).
- API/E2E (from ARCH-REV-004): the scripted Antigravity of the E2E fixtures must answer `agy models` as signed in under QR-003's clean HOME; the standalone host's "Not signed in on this node. Run `agy` to sign in." refusal in API-06 shows it does not today.
- RELEASE.md (a delivery-owned project document) got only the wording change "Settings → Applications" → "the Applications page" in two sentences; delivery may want to confirm it.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Larger Requirement (feature, behavior change, cleanup)
- Reviewed root-cause classification: Legacy Or Compatibility Pressure, plus Duplicated Policy Or Coordination
- Reviewed refactor decision: `Refactor Needed Now`
- Implementation matched the reviewed assessment: `Yes`
- Routed as `Design Impact`: `N/A`
- Evidence: the two files over 500 shrank by removal: `ApplicationTeamLaunchProfileEditor.vue` 489 → 212 effective lines (515 raw before), `application-launch-configuration-service.ts` 499 → 334 effective lines (519 raw before). The chooser-era machinery (preview composable, member override item, selection routes, stale-topology refusal) is gone.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`. The tolerant reader inside slot entries is the designed version-agnostic reader (design deviation, Principle 16), not a dual path: retired keys have no meaning anywhere.
- Legacy old-behavior retained in scope: `No`
- Dead code in touched files and modules removed: `Yes` (also: 42 unused message keys in en and zh-CN `applications.ts` plus the duplicate `applicationsPage.card.open`; an unused `computed` import in `ApplicationRunsCard.vue`; an unused `mono` row flag in `ApplicationInfoDialog.vue`; dead `applicationsCapability` mocks in specs and probe stubs)
- Dead code found elsewhere, added to `follow-ups.md`: None new (FU-001, FU-002 are the designer's)
- Shared structures remain tight: `Yes` (`ApplicationSlotDraft` is an Agent | Team union; the run-settings components got only the two designed additions)
- Canonical shared design guidance reapplied: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source files within size guardrails: `Yes`. Largest effective counts: `pages/settings.vue` 413 (was 427), `ApplicationLaunchSetupPanel.vue` 384 (465), `application-launch-configuration-service.ts` 334 (499), `ApplicationCard.vue` 273 (121), `application-launch-resource-baseline-builder.ts` 257 (313), `ApplicationInstallDialog.vue` 235 (new), `ApplicationTeamLaunchProfileEditor.vue` 212 (489), `applicationLaunchProfile.ts` 206 (383), `pages/applications/index.vue` 199 (69), `applicationsPageStore.ts` 148 (new), `applicationRunSettings.ts` 125 (new). `ApplicationCard.vue` (+152) and `pages/applications/index.vue` (+130) grew under the 220 changed-line signal; they compose what `ApplicationsManager.vue` and the listing card held.
- Notes: none.

## Persisted Data Transition Check

- Approved decision: `Directly Usable — No Migration` (design-spec › Persisted Data / State Transition Decision 1–3)
- Implementation follows it: `Yes`
  1. `ENABLE_APPLICATIONS` in a node's `.env`: retired setting, dropped at start, writes refused (`retiredSettingNames`).
  2. Saved-settings rows: `resource_ref_json` is ignored by the stored-override reader; saved member settings are realigned to the current team when read (`realignSavedMembers`); nothing is rewritten.
  3. Installed package manifests: read as they are; unknown keys inside an entry are ignored.
- Deviation: `None`

## Environment Or Dependency Notes

- macOS (Darwin 25.5.0, arm64), Node v22.23.1. Web checks with `--maxWorkers=2`; heavy runs one at a time, started only at a 1-minute load ≤ 20 or narrowed (TESTING.md › Machine load).
- `pnpm -C autobyteus-web icons:build` regenerated `assets/icons/phone-icon-bundle.json` for the new icons (`heroicons:arrow-up-tray`, `signal-slash`, `exclamation-circle`, …); `icons:check` then reports it current.

## Checks Run

Evidence folder: `tickets/in-progress/autobyteus-774-applications-page/evidence/`. Each log names its command and commit in its first lines. Server runs from IMP-09 on removed the user's AutoByteus variables (`AUTOBYTEUS_*`, `DB_NAME`, `DATABASE_URL`, `ENABLE_*`, `APP_ENV`, provider keys) from the environment first.

| ID | Check | Commit (code) | Code exercised | Result | Evidence | Look for |
| --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | Web typecheck `node ./scripts/typecheck.mjs` | `ff42dd316c` | Whole web app, Electron, cross-package tests | Pass: production 0; tests 85 in 35 files = baseline | `IMP-01-web-typecheck.log` | `[typecheck] PASS` |
| IMP-02 | Web specs nearest the change (34 files) | `ff42dd316c` | `components/applications`, `utils/application`, page / host stores, composables | Pass 273/273 | `IMP-02-web-specs-application.log` | `Tests 273 passed` |
| IMP-03 | Whole web suite `test:nuxt --maxWorkers=2` | `d37a35a84a` (code `ff42dd316c`) | Everything under `autobyteus-web` vitest | 865 files pass, 1 skipped, 1 failed: `server-setting-descriptions-catalog` read the Show-application-runs text while commit `5a756b9532` was being edited on both sides; that file rerun after the commit: 2/2 | `IMP-03-web-full-suite.log` (summary and the failing file's rerun; the 2.9 MB raw log is not kept) | the two summaries at the end |
| IMP-04 | Web guards, literal audit, icons, codegen | `d37a35a84a` + AC-011 texts | `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`, `icons:check`, `codegen:check` | Pass (5 × exit 0) | `IMP-04-web-guards.log` | `exit=0` per command |
| IMP-05 | Whole server unit suite `test:unit` | `a820c2451d`; fix rerun on `1b3ef7690d` | All server unit tests | 1209 files pass, 5 skipped, 1 failed: the architecture inventory counted 31 application Vue files against 26; updated (`1b3ef7690d`) and that file rerun 26/26 | `IMP-05-server-unit.log` | the two summaries |
| IMP-06 | Server typecheck | `1b3ef7690d` | Server `src` and tests | Pass: production 0; tests 869 in 283 files = baseline | `IMP-06-server-typecheck.log` | `[typecheck] PASS` |
| IMP-07 | `pnpm check:contract-dist`; `pnpm -C autobyteus-application-sdk-contracts test` | `1b3ef7690d` | Published contract dist; SDK contracts | Pass; 15/15 | `IMP-07-contracts.log` | `exit=0`, `# pass 15` |
| IMP-08 | Server integration nearest the change (11 files) | `1b3ef7690d` | application-configuration, -platform, -orchestration, -backend config/launch files | Pass 57/57 | `IMP-08-server-integration-narrow.log` | `Tests 57 passed` |
| IMP-09 | Whole `test:integration` (after `test:integration:prepare`) | `19d767ec23` | All 119 server integration files, one at a time | Pass: 102 files pass, 21 skipped (gated); 599 tests pass, 72 skipped; 220 s. Database: the worktree's `autobyteus-server-ts/tests/.tmp/server-data/db/test.db` | `IMP-09-server-integration.log` | the summary at the end |
| IMP-10 | Rendered self-check (below) | `1b3ef7690d` | Real server + Nuxt dev on a probe-owned data dir, headless Chrome | Pass (P01, P01b, P02, C01, C01b); one finding fixed in `2b1e2aa870` | `IMP-10-rendered/` (`facts.json`, screenshots, both logs) | `facts.json` `checks`, `browserErrors: []`, `cleanup` |
| IMP-11 | Devkit `pnpm -C autobyteus-application-devkit test` | `19d767ec23` | Devkit build, validator (entries with retired keys), templates, engine wrappers | Pass 102/102 | `IMP-11-devkit.log` | `# pass 102`, `# fail 0` |
| IMP-12 | R-004: app backends, SDKs, templates read no removed view field or issue code | `d37a35a84a` | `applications/`, backend/frontend SDK `src`, devkit templates | No match | `IMP-12-r004-removed-fields.log` | the empty result |
| IMP-14 | IR-002 server unit folders `tests/unit/application-platform`, `tests/unit/application-bundles`, `tests/unit/agent-execution/backends/grok`, one worker | `b710b3f65c` + IR-002 tree (code = `030d00ebc7` + `a8db055ba1`) | Adapter, validator, Grok registration, bundle provider | Pass 193/193 (19 files), plus `application-team-start-admission.test.ts` 2/2 (it builds the bundle provider). Guard: with the two source files set back, 13 of the 56 cases in the three changed files fail | `IMP-14-ir002-server-unit-folders.log` | `Tests 193 passed` |
| IMP-15 | IR-002 server integration nearest the change (IMP-08's set + `tests/integration/application-backend`) and `tests/architecture` | same | Application launch, configuration, backend and orchestration through the full composition; architecture rules | Pass 182/182 (43 files) | `IMP-15-ir002-server-integration-and-architecture.log` | `Tests 182 passed` |
| IMP-16 | IR-002 server typecheck | same | Server `src` and tests | Pass: production 0; tests 869 in 283 files = baseline | `IMP-16-ir002-server-typecheck.log` | `[typecheck] PASS` |
| IMP-17 | IR-002 web specs `components/run-settings`, `components/applications`, the page store spec, `localization` | same | CR-002 and CR-003 code, every run settings and application component, catalog checks | Pass 279/279 (48 files), plus `ExistingRunConfigEditor.savedSnapshot.spec.ts` 13/13 (it renders the member rows); a first run failed 1 new case (an untyped stub prop), fixed in the spec | `IMP-17-ir002-web-specs.log` | `Tests 279 passed` |
| IMP-18 | IR-002 web typecheck, `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | same | Web app; the three new message keys | Pass (production 0, tests 85 in 35 = baseline; guards and audit exit 0) | `IMP-18-ir002-web-typecheck-and-guards.log` | `[typecheck] PASS`, `exit=0` |
| IMP-19 | IR-003 specs of the two changed files: `ApplicationInstallDialog.spec.ts`, `applicationsPageStore.spec.ts` | `11080024f2` + IR-003 tree (code = `2183723713`) | Install dialog (file warning, Replace question, refusal, folder), page store marks | Pass 19/19. Guard: with the two source files set back, the 4 new or changed cases fail | `IMP-19-ir003-install-dialog-specs.log` | `Tests 19 passed`, then `4 failed` |
| IMP-13 | Setup specs after `2b1e2aa870` | `19d767ec23` (code `2b1e2aa870`) | `components/applications/setup` | Pass 48/48 | `IMP-13-agent-editor-rerun.log` | `Tests 48 passed` |

IR-003 reuse (as API/E2E asked): only the two changed files' specs (IMP-19). No type, text or import changed (`markNewInstalls` keeps its signature; its third argument is now a package id), so the typechecks, guards and literal audit are not reached. API/E2E reruns its Applications page probe (API-02) on `2183723713`.

IR-002 reuse: the change reaches server launch readiness (adapter, validator), the bundle provider's validation step, two run settings components, the page store, the team editor and message catalogs. IMP-14..IMP-18 rerun exactly those, at a 1-minute load of 78–99 (narrow runs, one worker for server tests); the whole server unit and integration suites (IMP-05, IMP-09) and the whole web suite (IMP-03) were not rerun: every test file that names the changed modules ran in IMP-14/IMP-15/IMP-17 (search over the server `tests/`, `test-support/` and the web specs; the two files outside the folders were added to IMP-14 and IMP-17). The rendered check (IMP-10) was not rerun: the application team Configure renders the same classes as in IMP-10 (`narrowFullWidth` set), other run settings return to the base classes (IMP-17 case), and the readiness change is server-side with an unchanged web notice. Devkit, contracts and R-004 (IMP-07, IMP-11, IMP-12) are not reached.

IR-001 reuse after its last runs: `2b1e2aa870` removes one prop binding in a template (the binding's value is still used for readiness) and changes its spec; IMP-13 reruns what it reaches. The web typecheck, guards and literal audit were not rerun for it: it adds no text, no import and no type. `19d767ec23` changes only two probe scripts, which no suite runs.

Not run (owned downstream or not reached): server E2E `pnpm test:e2e` (API/E2E, TESTING.md › Whole suites); browser probes and `test:e2e:mobile-shell` (API/E2E); `test:electron` (no `autobyteus-web/electron/` change); `pnpm test:conversation-order` (no conversation, streaming or run-history code changed); `test:engine-config` and `application-sdk:verify-packed` (the devkit's config engine and packing unchanged; only the validator's entry reading and texts changed, covered by IMP-11).

### How each run's environment was built (QR-003)

All runs were started from the agent shell, which carries the user's AutoByteus environment (`DB_NAME`, `AUTOBYTEUS_*` package and skill roots, `AUTOBYTEUS_API_KEY`, `ENABLE_APPLICATIONS`, ...). No run used the user's data folder or reached one of the founder's live nodes.

| Runs | Node started? | Environment |
| --- | --- | --- |
| IMP-10 rendered self-check: probe server | Yes, the only node of this ticket | `preview.mjs` `cleanEnv()`: the inherited `AUTOBYTEUS_*`, `DB_NAME`, `DATABASE_URL`, `ENABLE_*`, `APP_ENV` and provider-key variables (`CLAUDE_`, `CODEX_`, `OPENAI_`, `ANTHROPIC_`, `GEMINI_`, `GOOGLE_`) removed; then only the probe's own values set (`facts.json` `backendEnvKeys`); `HOME` = a folder inside the probe-owned root; `--data-dir` = the probe-owned root's `server-data`; loopback ports; the root removed at the end (`facts.json` `cleanup`). The first attempt, before `cleanEnv()`, inherited the variables (above, and FU-003); its output was deleted. |
| IMP-10: Nuxt dev server and headless Chrome | No (a renderer pointed at the probe server) | Nuxt: `cleanEnv()` with the user's `HOME` (it serves files and reads the pnpm store, no AutoByteus data). Chrome: Playwright's own temporary profile. |
| IMP-09 `test:integration` (and its prepare), IMP-11 devkit, IMP-15 (IR-002 integration and architecture) | No | Started with `env -u` for every inherited `AUTOBYTEUS_*`, `DB_NAME`, `DATABASE_URL`, `ENABLE_*`, `APP_ENV` and provider-key variable; `HOME` kept (pnpm store). Integration files run in process; the suite's database was `autobyteus-server-ts/tests/.tmp/server-data/db/test.db` (log). Devkit engine tests use fakes and temporary folders. |
| IMP-05 server unit, IMP-08 narrow integration, IMP-14 (IR-002 unit folders) | No | Inherited shell; the server test setup (`tests/setup/test-environment-isolation.ts`) removes every variable outside its allowlist before a unit or integration file loads (so `DB_NAME`, `AUTOBYTEUS_*`, `ENABLE_*` and `*_API_KEY` are gone) and points Prisma at the test database (`prisma-env.ts`). |
| IMP-01..04, IMP-06, IMP-07, IMP-12, IMP-13, IMP-16..18 (typechecks, web specs in jsdom, guards, contract checks, a text search) | No | Inherited shell; none starts a node or opens a database. |

Noticed, for autobyteus-783: outside `tests/unit`, `tests/integration` and `tests/app-data-migrations`, the server test setup removes only `DATABASE_URL`, `DB_TYPE`, `APP_ENV`, `ENABLE_*` and `AUTOBYTEUS_*`, not `DB_NAME`. The server's `src` never reads `DB_NAME` (it uses its data folder's own database), so this exposes nothing today.

## Frontend Rendered-Result Check

- Surface: the real stack on a probe-owned root (TESTING.md › Browser probes surface): the worktree's server with its own data dir and database, the Nuxt dev server, headless Chrome at 1280 × 900 and 600 × 900. Test data: the configuration fixture installed as a package and again from a folder (its team `Probe Team` and agent `Probe Solo`, runtime Antigravity CLI, absent on this machine), and a signed loopback listing with `Brief Desk` and `Future App` (needs a newer AutoByteus). Script: `evidence/IMP-10-rendered/preview.mjs` (after `pnpm -C autobyteus-server-ts build`, from `autobyteus-web`: `node <script> --output-dir=<new folder>`).
- Inspected and interacted with: first run with nothing installed (P01, P01b: Available only, VIS-008); install from the list → the card moves to Installed with ✓ Installed and a filled Open (P02, VIS-004); Install from file or folder dialog (P03, VIS-012/013); a folder install with its "From a folder" line (P04); the ⋯ menu with Reload and Remove… (P05, VIS-015); the Remove confirmation saying what is removed and kept (P06, VIS-024); the page at 600 px, one column, toolbar wrapped (P07, VIS-030); Configure for a team and an agent: readiness notice, Model / Thinking / Folder rows, Members list (C01, C02, VIS-028, VIS-019); Configure at 600 px (C03, VIS-026); `/settings?section=applications` opens Settings' first section and the nav has no Applications entry (S01, AC-009). No browser console errors.
- Defect found and fixed: the agent entry showed the run settings card's run wording "No longer offered by Antigravity CLI. Choose another model before this run resumes." under Model; the team entry did not, and neither the design nor VIS-028 has the line (the readiness notice and the line under Enter already say it). Removed in `2b1e2aa870`; `RunSettingsCard` shows that line only when `modelUnavailable` is passed, and the spec now asserts it is not (IMP-13). C01 and `facts.json` `configureText` were taken before the fix and still show it.
- Isolation finding: the first attempt started the probe server from the agent shell, which carries the user's AutoByteus environment; `AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS` made the probe node list the user's own installed applications (read only: the database and memory dir are always the data dir's own, so nothing of the user's was written). That output was deleted; the script then started every process with those variables removed and a probe-owned HOME (`facts.json` `backendEnvKeys`). The same leak sits in 48 existing probes that start their node with `...process.env`: `follow-ups.md` FU-003 (urgent).
- Not covered by the rendered check: the non-owner window (AC-007; spec cases in `applicationsPageStore.spec.ts`, `ApplicationCard.spec.ts`), an Update with a newer listed version, zh-CN texts on screen, and the lower part of Configure (Settings fields, Save / Reset) in a screenshot: the page scrolls inside its own container, so screenshots capture the viewport only; those states were read from the DOM text (`configureText`) and are covered by specs.

## Downstream Coverage Hints / Suggested Scenarios

- Rewrite `application-listing-probe.mjs` for the page: owner journey on a probe node with a signed loopback listing (AC-001..AC-006), the non-owner window (AC-007, a phone credential), `/settings?section=applications` (AC-009), zh-CN texts.
- Rewrite `application-setup-without-default-runtime-probe.mjs` for the new view (`resourceName`, `packageBaseline`; no `required`/`name` keys) and the run settings card.
- AC-008: node started with `ENABLE_APPLICATIONS=false`/`true`/absent: Applications shows, `/applications` opens, the `.env` line is gone, a write is refused.
- AC-010: a node with no applications starts no application process and fetches no listing until an owner opens the page (one fetch).
- AC-013/AC-015/AC-017: on a node with a real runtime offering a Thinking model, save team Model and a member's Thinking, then check the next app run's effective launch; realignment with a changed team (A kept, B removed, C added).
- AC-013 / REQ-013 (IR-002): an app agent and an app team set to Antigravity and to Grok: signed in → the slot is runnable and the app starts; signed out → `RUNTIME_AUTHENTICATION_UNAVAILABLE` with `SIGN_IN_REQUIRED` and the notice's `agy` / `grok login --oauth`; any other `agy` failure → not available. This unblocks API-06 once the scripted Antigravity answers `agy models` as signed in under the clean HOME.
- AC-016: a package whose entries still carry `required`, `allowedExecutionResourceSources`, `allowedExecutionResourceKinds`, `supportedLaunchConfig` installs and runs; a saved row with another (shared) `resource_ref_json` is ignored.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- All AC rows whose verification column names a probe or a server check (AC-001..AC-010, AC-013, AC-015..AC-018), including the two probe rewrites above.
- The mobile shell (`test:e2e:mobile-shell`) for AC-012 (phone: no Applications entry) if API/E2E judges the navigation change reaches it.
