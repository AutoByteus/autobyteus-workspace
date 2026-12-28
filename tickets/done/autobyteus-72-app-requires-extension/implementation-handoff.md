# Implementation Handoff

autobyteus-72, "An application can require an extension". Worktree
`/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-72-app-requires-extension`, branch
`codex/autobyteus-72-app-requires-extension` (local, not pushed), target `origin/personal`.
Source commits: `3351f1485b` (the feature) and `fa83edf982` (keyboard focus on "Check again").
Ticket documents and evidence are committed on top of them.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture risk High, independent architecture review selected; `Pass` (ARCH-REV-002 on SR-002, no open findings).
- Requirements doc: `requirements-doc.md`
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec (required on every route): `design-spec.md`
- Supplemental task artifacts: `handoff.md`, `ui/configuration-page-mock.png`, `probes/required-extension-state-probe.test.ts.txt`, `follow-ups.md`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: N/A

## Current Implementation Summary

- `application.json` may carry `requiredExtensions` (extension ids, each once; absent or `null` = none). One parser in the contracts package is used by the devkit and the node.
- A node answers each required extension's state (`ready`, `notInstalled`, `off`, `notReady`, `needsNewerAutoByteus`, `notAvailable`) when a page asks: three routes, two of them on the phone list. No launch, Enter gate or package change reads it.
- The configuration page, the Configure panel and the phone's Configure show one notice component. It links to the extension's card (or to updating AutoByteus) on the desktop and has no link on the phone.
- Settings → Extensions brings a linked card into view, also when it is not installed.
- The frontend SDK has `applicationClient.requiredExtensions.list()`. The sample `applications/computer-desk` requires `computer-engine` and says at Send when it is not ready.
- One addition beyond the design: "Check again" keeps the keyboard focus (on the button, or on the panel once the notice is gone), so Esc still closes the Configure panel. Found in the rendered check.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review revision IDs: `ARCH-REV-001`, `ARCH-REV-002`
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Triggering finding IDs: N/A

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: the change stayed in the mapped files (plus two `package.json` test scripts). It adds a public manifest key, a public SDK method, routes and phone permissions, which is why it is High. Nothing is stored, and no launch reads the status.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | A developer declares required extensions; a wrong list is refused with the field's name | `contracts/src/application-required-extensions.ts` → devkit `application-root-validator.ts`; node `application-manifest.ts` → bundle provider | Done (IMP-01, IMP-04, IMP-10) |
| UC-002 | The configuration page says which extension is missing and why, with a link | `useApplicationRequiredExtensions` → `GET /rest/applications/:id/required-extensions` → `ApplicationRequiredExtensionService` → `ApplicationRequiredExtensionsNotice.vue` in `ApplicationLaunchSetupPanel.vue` | Done (IMP-06, IMP-11) |
| UC-003 | Enter is never blocked | Enter's gate and launch configuration are unchanged; architecture test on direct imports | Done (IMP-04; Enter enabled with the extension missing, IMP-11 `enterEnabledWhileMissing`) |
| UC-004 | The Configure panel inside the running application shows the same notice | The same panel component | Done (IMP-11) |
| UC-005 | A paired phone shows it, without links | `MobileApplicationConfigure.vue`; `phone-permissions.ts` | Done (IMP-05, IMP-12, IMP-13) |
| UC-006 | The application's page reads names and states | SDK `requiredExtensions.list()` → `GET /rest/application-pages/:id/:token/required-extensions`, standalone `GET /_autobyteus/required-extensions` | Done (IMP-01, IMP-04, IMP-11 Send, IMP-14) |
| UC-007 | Pages of applications without the key, the readiness notice, Enter and Save are unchanged | The notice renders nothing for an empty list | Done (IMP-06, IMP-12) |
| UC-008 | Existing links with `extension=` still work; installed settings come into view | `ExtensionsManager.vue` | Done (IMP-06; IMP-11 `cardInViewInstalled`) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `autobyteus-server-ts/src/application-platform/required-extensions/application-required-extension-service.ts`: the state rule. The catalog is fetched once only when a declared id is not in the cached list.
- `autobyteus-server-ts/src/api/rest/application-required-extensions.ts`, `application-pages.ts`, `api/security/phone-permissions.ts`: routes and who may call them.
- `autobyteus-server-ts/src/application-platform/runtime/build-application-platform-runtime.ts`: new required input `extensions`; each composition root passes its own.
- `autobyteus-web/utils/application/applicationRequiredExtensionsNotice.ts`: words and links per state. `nodeName` decides the words, `linksToSettings` the links.
- `autobyteus-web/components/applications/ApplicationLaunchSetupPanel.vue`: in another node's window a missing node name falls back to "this node" words, never to `null` (`null` means this computer).
- `autobyteus-web/components/settings/ExtensionsManager.vue`: scrolls when the wanted card is first known and when it becomes installed, not at the polls between.

## Important Assumptions

- An extension whose part already reports ready while it is still starting counts as `ready`: the same rule as Voice Input (`isExtensionReady`).
- ASM-001 (coming back from Settings re-reads the status because the page is built again) held in the rendered check.

## Known Risks

- The six states are public in the SDK; adding one later changes what pages must handle.
- `list()` asks every installed extension for its status (design RISK-001). It delays only the notice; nothing waits for it.
- An AutoByteus without this feature refuses a manifest with the key, so Computer Desk built from this branch needs the new version. Developer docs name no release version yet: the version table and any minimum AutoByteus belong to release time. Release order in the design: an AutoByteus beta first, then the SDK packages.
- Module cycles (IMP-09): no new reciprocal folder pair; 3 membership findings, dispositions:
  - `autobyteus-server-ts/src`, depth 2 and depth 3 (2 findings): `application-platform/required-extensions` joins the existing large group, because `application-platform/runtime` constructs its service (as for the other platform services) and the service type-imports `application-bundles/services`. Accepted: it follows from the design's placement.
  - `autobyteus-web`, depth 3: `components/mobile/applications → components/applications/setup`, because the phone's Configure reuses the one notice component, as designed. Accepted.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: `No Design Issue Found`
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `Refactor Needed Now` (three local ones)
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): N/A
- Evidence / notes: `isExtensionReady` moved to `extension-item.ts` and is used by both; `joinApplicationNames` became `utils/joinNames.ts`; the update link moved to `utils/autobyteusUpdateLink.ts`.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` (largest touched file 490 non-empty lines with a 1-line change; no source delta over 220)
- Notes: follow-ups: FU-003 (the failing devkit test, already filed and sent as FU-006 of `app-chat-voice-input-39`), new ones FU-004 (focus lost on the readiness notice's "Check again"), FU-005 (English-only texts on the phone's Configure).

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result: N/A
- Migration implementation and focused checks: N/A
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- Node 22 is needed (`$HOME/.nvm/versions/node/v22.23.2/bin`).
- This machine's shell has umask `0002`. The secret vault refuses a group-writable database (`SECRET_VAULT_UNAVAILABLE`), so server tests and test nodes need `umask 022`, and a group-writable `autobyteus-server-ts/tests/.tmp` must be deleted first.
- A fresh worktree needs `pnpm -C applications/brief-studio build` before the Brief Studio backend integration tests.
- `pnpm check:module-cycles --ticket` refuses untracked files, including built `dist/` folders of the SDK packages.
- No provider keys and no running AutoByteus were used: test nodes on invented data, a signed stand-in extension catalog and the fake Codex CLI.

## Test Impact Plan

Picked groups.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-sdks` | Contracts type and parser, devkit validation, frontend SDK client call, the computer-desk sample | — |
| `app-catalog` | The node's manifest parser and bundle carry the new field | — |
| `app-runtime` | New platform service; `buildApplicationPlatformRuntime` gets a required input; standalone host route | required input; server composition |
| `app-pages` | Configure panel, the Applications page's update link, page routes, the security tests | — |
| `app-config` | The application's configuration page shows the notice | — |
| `phone` | The phone's Configure shows the notice | — |
| `extensions` | The ready rule moves into the domain; the Settings link now brings a card into view | behaviour replaced |
| `node-access` | Two new routes | any new route |
| `remote-access` | The phone route list grows | — |
| `web-shell` | New texts in the localization catalogs | — |
| `server-lifecycle`, `migrations`, `projects`, `remote-collaboration` | The Studio composition root hands the node's extensions to the application platform | server composition |
| `others` | Every ticket | — |

Unaffected areas.

- No agent run, run status, tool exposure, prompt or runtime changes: all `*-runtime` groups, `runtime-management`, `runtime-switch`, `agent-runs`, `streaming`, `conversation-view`, `composer`, `run-settings`, `background-tasks`, `compaction`, `token-usage`, `agent-tools`, `mcp-and-tool-lists`, `skills`, `teams`, `orgs`, `collaboration`, `run-history`, `restart-resume`, `agent-definitions`, `agent-packages`, `ts-*`, `stream-contracts`.
- No storage, file, workspace or terminal change: `memory`, `memory-sync`, `work-journal`, `context-files`, `user-files`, `file-explorer`, `workspaces`, `file-shares`, `terminal`.
- No computer, desktop, provider, update, shell or packaging change: `computers`, `desktop-control`, `llm-providers`, `settings`, `updates`, `ios-app`, `android-app`, `desktop-shell`, `message-gateway`, `build-release`.

Search.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `buildApplicationPlatformRuntime` (new required input) | `git grep -lE` over test files | `architecture/others/{agent-provider-composition-boundaries,application-framework-boundaries}`, `unit/application-platform/application-platform-runtime-isolation`, `unit/standalone-application-host/standalone-application-host-{delegation,lifecycle}` |
| `createStudioApplicationServices`, `buildStudioServer` | same | `architecture/others/{application-framework-boundaries,e2e-node-credential-paths,studio-start-declares-mcp-startup-load}`, `unit/compositions/studio-{application-profile-order,file-watch-exit,preclose-order}`, `unit/migrations/server-runtime-app-data-migration-gate` |
| `registerApplicationPageRestRoutes`, `registerStandaloneApplicationRest`, `registerRestRoutes` | same | `integration/application-backend/{mount-route-transport,rest-ws,brief-studio-imported-package}`, `unit/api/rest/app-pages/application-page-{agent-conversations,computers,phone-pass}`, `application-pages`, `unit/api/rest/app-runtime/application-backends-prefix` |
| `PHONE_REST_ROUTES` | same | `unit/node-access/node-route-permissions`, `e2e/node-access/phone-list-surface` |
| Manifest parsing (`application-manifest`, `manifestVersion`) | same | devkit tests, `unit/application-bundles/file-application-bundle-provider`, `unit/application-packages/application-listing-*`, app-catalog e2e and probe |
| `ExtensionsManager`, the `extension=` link | same | `ExtensionsManager.spec`, `pages/__tests__/settings/settings.spec`, `web/tests/e2e/extensions/{extensions-page,computer-engine-extensions-page}-probe` (others only build the link) |
| Voice input availability (ready rule) | same | `unit/extensions/voice-input-availability` |
| `joinApplicationNames` (renamed) | same | none |
| `ApplicationLaunchSetupPanel`, `MobileApplicationConfigure` | same | three panel specs, `ApplicationShell.spec`, `ApplicationFullModeHost.spec`, `ApplicationTeamLaunchProfileEditor.spec`, both mobile specs, `applicationSetupGate.spec` |
| The update link (`section=updates`) | same | `pages/__tests__/app-pages/applications-recovery.spec` |
| `ApplicationClient` (new member) | same | `frontend-sdk/tests/application-startup.type-test.ts`; typecheck shows any other mock |

Coverage decisions.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `contracts/tests/application-required-extensions.test.mjs` | app-sdks | Add | AC-001, AC-002 | Parser rules |
| `devkit/tests/application-devkit.test.mjs` | app-sdks | Needs Update | AC-001, AC-002 | `validate` accepts and refuses the field |
| `frontend-sdk/tests/application-required-extensions.test.mjs` | app-sdks | Add | AC-009 | URL per host, reading, rejection |
| `frontend-sdk/tests/application-startup.type-test.ts`, `application-connections.test.mjs` | app-sdks | Needs Update | AC-009 | Both list the client's members exactly (the second was found by the run, not by the name search) |
| `server/tests/unit/application-bundles/file-application-bundle-provider.test.ts` | app-catalog | Needs Update | AC-001, AC-002 | The node carries and refuses the field |
| `server/tests/unit/application-platform/application-required-extension-service.test.ts` | app-runtime | Add | AC-004, AC-009, QR-001 | Six states on the real extension manager |
| `server/tests/unit/api/rest/app-pages/application-required-extensions.test.ts` | app-pages | Add | AC-009, AC-010, QR-002 | The three routes and their refusals |
| `server/tests/unit/node-access/node-route-permissions.test.ts` | node-access | Needs Update | AC-008 | Two routes on the phone list |
| `server/tests/architecture/others/application-required-extensions-dependency-rules.test.ts` | others | Add | REQ-004 | No launch path reaches the status |
| `server/tests/architecture/others/application-framework-boundaries.test.ts` | others | Needs Update | — | It counts the application feature's `.vue` files (found by the run) |
| `server/tests/unit/extensions/voice-input-availability.test.ts` | extensions | Still Valid | — | Same rule through `isExtensionReady` |
| Callers of the two builders and registrars listed above | app-runtime, app-pages, server-lifecycle | Needs Update where they pass the new input, else Still Valid | — | New required input |
| `server/tests/e2e/node-access/phone-list-surface.e2e.test.ts` | node-access | Still Valid | AC-008 | Proves every listed phone route exists on a built node |
| `web/components/applications/__tests__/ApplicationRequiredExtensionsNotice.spec.ts` | app-pages | Add | AC-003, AC-004, AC-005, AC-010 | The notice |
| `web/utils/application/__tests__/applicationRequiredExtensionsNotice.spec.ts` | app-pages | Add | AC-003, AC-004 | Words and links per state |
| `web/composables/__tests__/app-config/useApplicationRequiredExtensions.spec.ts` | app-config | Add | AC-010 | Late and failed answers |
| Panel specs, `MobileApplicationConfigure.spec` | app-pages, phone | Needs Update | UC-007, AC-008 | They fake the node; the panel now also reads the status |
| `web/components/settings/__tests__/extensions/ExtensionsManager.spec.ts` | extensions | Needs Update | AC-006, UC-008 | The wanted card comes into view |
| `web/pages/__tests__/app-pages/applications-recovery.spec.ts` | app-pages | Still Valid | — | The update link keeps its targets |
| Groups `migrations`, `projects`, `remote-collaboration` | — | Still Valid; only the composition-building tests found above are selected | — | No startup order or data change; only one more value passed at composition |

- A durable browser or phone probe case is not planned here; the rendered checks are made by hand on a real node, and
  the durable cases are suggested to API/E2E.

- Selected to run: IMP-01 to IMP-15 in Checks Run.

## Checks Run

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C <contracts, frontend SDK, devkit, backend SDK> test`; `pnpm application-sdk:verify`; `pnpm application-sdk:verify-packed` | `3351f1485b` | Linux, Node 22 | the four SDK packages | UC-001, UC-006; AC-001, AC-002, AC-009 | Pass | `evidence/IMP-01-sdk-packages.txt` | `# pass 23`, `# pass 83`, `# pass 127`, `Tests  14 passed (14)` |
| IMP-02 | `pnpm -C autobyteus-application-devkit test:engine-config` | `3351f1485b` | Linux, Node 22, built server | devkit config commands | — | Fail (1 of 33, not from this change) | `evidence/IMP-02-devkit-engine-config.txt` | `# pass 32`, `# fail 1`, `Cannot find module` `test-vault-cli.js`; fails on the base too, already filed (FU-003) |
| IMP-03 | `pnpm -C autobyteus-server-ts typecheck` | `3351f1485b` (one test count edited after the run) | Linux, Node 22 | server source and tests | — | Pass | `evidence/IMP-03-server-typecheck.txt` | `production errors: 0; test-file errors: 760 in 261 files (baseline 760 in 261 files)` |
| IMP-04 | `vitest run` of the application, extensions, node-access, api, architecture and application-backend groups (full command in the file) | `3351f1485b` | Linux, Node 22, umask 022 | server | UC-001, UC-003, UC-006; AC-004, AC-008 to AC-010, QR-001, QR-002 | Pass (after the listed causes) | `evidence/IMP-04-server-tests.txt` | first run `8 failed \| 160 passed (168)`, causes fixed; rerun `Test Files  37 passed (37)`, `Tests  136 passed (136)` |
| IMP-05 | `vitest run tests/e2e/node-access/phone-list-surface.e2e.test.ts` | `3351f1485b` | Linux, Node 22, built node | phone route list | AC-008 | Pass | `evidence/IMP-05-phone-list-surface.txt` | `Tests  5 passed (5)` |
| IMP-06 | `pnpm -C autobyteus-web test:nuxt <application, mobile, settings, utils, composable and page folders>` | `fa83edf982` | Linux, Node 22 | web | UC-002, UC-004, UC-005, UC-007, UC-008 | Pass | `evidence/IMP-06-web-tests.txt` | `Test Files  191 passed (191)`, `Tests  1467 passed (1467)` |
| IMP-07 | `pnpm -C autobyteus-web typecheck` | `fa83edf982` | Linux, Node 22 | web | — | Pass | `evidence/IMP-07-web-typecheck.txt` | `production errors: 0; test-file errors: 84 in 34 files (baseline 84 in 34 files)` |
| IMP-08 | hygiene, licensing, `check:test-catalog`, `check:contract-dist`; web boundary and localization guards | `fa83edf982` | Linux, Node 22 | repository | — | Pass | `evidence/IMP-08-gates.txt` | `Licensing is consistent.`, `check:test-catalog: 3763 test files in 67 groups, 723 folder lines; OK`, every `exit 0` |
| IMP-09 | `pnpm check:module-cycles --ticket` | `3351f1485b` (`fa83edf982` adds no import edge) | Linux, Node 22 | import graph | — | Pass | `evidence/IMP-09-module-cycles.txt` | `result: no new reciprocal folder pair (exit 0)`; 3 review findings, see Known Risks |
| IMP-10 | Computer Desk: install, `typecheck`, `test`, `build`, `validate` | `3351f1485b` | Linux, Node 22 | the sample | AC-001 | Pass | `evidence/IMP-10-sample.txt` | `Package is valid`; packed manifest keeps `"requiredExtensions": ["computer-engine"]` |
| IMP-11 | Rendered desktop check: two test nodes, nuxt dev, Chrome with a stand-in for the Electron window API | `fa83edf982` | Linux, Chrome 151 | page, panel, sample, Settings, other node window, narrow window | UC-002 to UC-004, UC-006, UC-008; AC-003 to AC-007 | Pass | `evidence/IMP-11-rendered-check.mjs`, `IMP-11-observations.json`, `IMP-11-*.png` | `"result": "completed"`, `"browserErrors": []`, `"escClosesPanelAfterNoticeRemoved": true` |
| IMP-12 | `build:mobile-web`, then `test:e2e:mobile-shell` cases MSP-781-1 to 781-8, 789-1, 789-2, 39-1 | `fa83edf982` | Linux, Chrome, phone bundle, two nodes | phone applications | UC-005, UC-007 | Pass | `evidence/IMP-12-phone-cases.txt` | 11 `Pass`; `mobile-shell probe: Pass` |
| IMP-13 | MSP-781-3 temporarily patched to require an extension, then restored | `3351f1485b` (notice layout unchanged since) | Linux, Chrome, phone bundle, 390 px | phone notice | UC-005; AC-008 | Pass | `evidence/IMP-13-phone-notice.txt`, `.patch.py`, `-en.png`, `-zh.png` | `"links": 0`, `"firstInScroll": true`, `"checkAgainHeight": 44` |
| IMP-14 | `autobyteus-app start` of Computer Desk, then Send | `3351f1485b` | Linux, standalone host | standalone route and sample | UC-006; AC-009 | Pass | `evidence/IMP-14-standalone.txt`, `-check.mjs`, `-send.png` | `send says "computer-engine is not available here."` |
| IMP-15 | `scripts/check_secrets.sh` after committing the evidence | `1424866386` | Linux | commits `origin/personal..HEAD` | — | Pass | the command output | `secret gate: PASS (no secrets found)` |

- A row with `3351f1485b` ran on the uncommitted tree that became that commit; no file it exercises changed afterwards, except as the row says.
- Base merged this round: `No`. `origin/personal` moved from `1ef51a4a18` by two commits (`6953d031a4`, `6a569d8bd7`) that change only other tickets' documents; no overlap.
- Not run, and why (left to API/E2E, gated, needs a live system): no real Computer Engine was installed (a stand-in package and catalog); no live provider tests; no packaged desktop app, real phone or iPad; `scripts/tests/test_application_sdk_release_workflow.py` (release workflow unchanged); the full server and web suites outside the picked groups.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: application configuration page before Enter, the Configure panel, the phone's Configure, Settings → Extensions reached by the link, the way back, another node's desktop window, the Computer Desk sample page.
- Approved UI/UX, interaction, requirement, or design references: `ui/configuration-page-mock.png`; design texts and Data Contract; AC-003 to AC-010.
- Existing design system, shared components, and adjacent product surfaces reviewed: the readiness notice ("can't run yet"), its "Check again" and amber style; the phone's Configure; the extension card.
- Testing guideline or development / preview instructions and rendered surface used: `TESTING.md`; nuxt dev against two built test nodes in Chrome (IMP-11), the built phone bundle (IMP-12, IMP-13), a standalone host (IMP-14).
- States, layouts, viewports, and interactions inspected: not installed, installing (`notReady`), off, ready, needs newer AutoByteus, not available, several at once; English and Chinese; 1280 px, a 390 px desktop window, the 390 px phone; link with the card below the first screen; polls do not scroll; back from Settings; Check again with keyboard; unsaved setting kept.
- Visual or interaction issues found and corrected: "Check again" dropped the keyboard focus, so Esc no longer closed the panel (fixed, `fa83edf982`); the sample README quoted a display name for standalone, where only the id is known (fixed).
- Check IDs with the supporting evidence, and remaining unverified states or limitations: IMP-11, IMP-13, IMP-14. The Electron window API is a stand-in, so red update toasts appear in screenshots; the extension's own settings block is a stand-in page. The failed-read line of "Check again" was proven in unit tests only.

## Downstream Coverage Hints / Suggested Scenarios

- A durable phone case (for example `MSP-72-1`): a paired phone's Configure of an application with a missing required extension shows the notice without links. `TESTING.md` wants phone behaviour proven on the phone bundle, and IMP-13 was a temporary patch.
- A durable desktop probe: notice → link → card in view → Install → back → Check again. This is the user's path; `IMP-11-rendered-check.mjs` is a working base.
- The real Computer Engine on a supported platform: not installed → installing → ready → off. Users meet the real package; only a stand-in was used here.
- A node that cannot reach the extension catalog: a declared extension shows as not installed, not as "not available". Offline use is normal; today it is covered by the service test only.

## API / E2E / Executable Coverage Investigation And Execution Still Required

All API/E2E coverage investigation, durable executable cases and execution sign-off. Nothing above is an API/E2E result.
