# Implementation Handoff: autobyteus-996

Ticket folder (all relative paths below): `tickets/in-progress/autobyteus-996-phone-agent-computers/` in the worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-996-phone-agent-computers`, branch `codex/autobyteus-996-phone-agent-computers`, base `origin/personal` `aae0b37b50`, target `personal`. Commits: `aec0f19ceb` (the implementation), `3248354612` and `08f12bb57a` (two baseline fixes of test code, each its own commit), then the evidence and final documents. Nothing is pushed.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: `Medium` / `High`, so independent architecture review was selected; ARCH-REV-002 passed on SR-004 (from `/architecture_reviewer`)
- Requirements doc: `requirements-doc.md` (SR-002, approved by the user 2026-12-29)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md` (SR-004)
- Supplemental task artifacts: `solution-handoff.md`, `follow-ups.md`, `evidence/phone-computers.png` (a drawing), `evidence/design-walk/`, `evidence/architecture-review/`, `docs/design-cases.md` Case 92 (written upstream, committed with this ticket)
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: `N/A`

## Current Implementation Summary

- A paired phone's credential gets three more routes: `GET /rest/computers`, `POST /rest/computers/:computerId/start`, `/ws/computer-desktop`.
- The phone's ⋮ → Computers is a list like the desktop's tab (the run's computers, the ones that stay, the node's desktop); a row opens the phone's existing viewer. A node with only its desktop still opens it in one tap. The list rule moved out of `ComputersPanel.vue` into `useListedComputers`.
- The tool card's button reads **Open** (accessible name "Open computer") and works on the phone.
- The frontend SDK reports `removed`, not `not-available`, when a screen it had shown is refused.
- Documents say the same.

The reviewer's two points: AR-004, DSK-04 now expects a paired phone to be let in (4429 and 4404 unchanged; a live test, not run here). The double step back: `toComputersList()` and `closeApplicationComputer()` now share one walk helper, with a spec that fails without it.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-002`, `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section / evidence reference: design-spec.md, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: exactly the three routes, one new screen, one composable taken out of a panel, one SDK rule. No escalation trigger was met: no other route on the phone list, no stream protocol change, no change to how long a computer lives.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | ⋮ → Computers lists computers and the node desktop | `MobileRunTargetView` (`showComputers = !remote`) → `MobileRunMenu` → `MobilePairedShell` → `MobileComputers` → `useListedComputers` → `managedComputersStore` → `GET /rest/computers` | Done: IMP-04, IMP-09 (MSP-996-1, MSP-08) |
| UC-002 | A row opens the viewer; Control; back gives the computer up | `navigation.openComputer` → `MobileDesktopViewer` → `/ws/computer-desktop` | Done: IMP-02, IMP-09 (MSP-996-3). Stand-in computers |
| UC-003 | The card's **Open** opens that computer on the phone | `ToolCallIndicator` → `navigation.openComputer` → `MobileComputers` | Done: IMP-09 (MSP-996-2). Stopped → the list; removed → the viewer says so |
| UC-004 | Start a stopped computer that stays | row's Start → `store.startComputer` → `POST …/start` → list again | Done against stand-ins (MSP-996-4). Not on a real computer: "its earlier login is still there" is unproven |
| UC-005 | Removing the phone or Phone Access off ends the stream | the gate's existing closing of a phone's sockets | Done: IMP-02 |
| UC-006 | A removal says removed, no Try again | `createHostedComputerScreen` (`wasShown`) | Done: IMP-05, IMP-09 (MSP-996-6), IMP-10 |
| UC-007 | Every other computer route stays the owner's | `phone-permissions.ts` adds nothing else | Done: IMP-01, IMP-02 |
| UC-008 | Desktop tab and applications on the phone as before | `ComputersPanel` → `useListedComputers` | Done: `ComputersPanel.spec.ts` unchanged and passing, MSP-986 cases, IMP-11. The desktop computers-panel probe was not run |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Permission: `autobyteus-server-ts/src/api/security/phone-permissions.ts`
- Phone screen: `autobyteus-web/components/mobile/views/MobileComputers.vue`, `MobileComputerRow.vue`; `MobilePairedShell.vue`
- List rule: `autobyteus-web/composables/useListedComputers.ts`; `components/workspace/tools/ComputersPanel.vue`
- Route keys and back steps: `autobyteus-web/composables/mobile/useMobileNavigation.ts` (`computerId`, `nodeDesktop`, `toComputersList`)
- Freshness of the list: `autobyteus-web/stores/managedComputersStore.ts` (`answerAskedAt`)
- Viewer event, ⋮, card: `MobileDesktopViewer.vue` (`refused` → `stream-ended`), `MobileApplicationHost.vue`, `MobileRunTargetView.vue`, `MobileRunMenu.vue`, `ToolCallIndicator.vue`
- SDK: `autobyteus-application-frontend-sdk/src/hosted-computer-screen.ts`
- Demo node: `autobyteus-web/demo/rest/index.ts`
- Test seam for stand-in computers on a real built node: `autobyteus-server-ts/tests/fixtures/computers/probe-computers*.mjs`

## Important Assumptions

- vue-router's `history.state.back` says whether the list is the entry below (the design's rule).
- "The host's viewer closed" counts as "shown" (the design's rule, with its one named wrong case).
- The node does not check whose run a computer belongs to (design, Permission Decision).

## Known Risks

- R-001 and R-002 of the design stand. R-003 (the routes were only read) is closed by IMP-02.
- No real computer, real phone or Android emulator was used. The stand-ins enter at `ComputerManager`'s `list`, `startKept`, `desktopTarget` and `noteControlInput`, so the gate, the routes, the stream service and the phone bundle are real and the Computer Engine and container side are not.
- FU-002 stands: a Start that fails after the node accepted it goes back to Stopped without a word.
- An application gets the new removal word only after it is built with the new SDK. No SDK version note or table row was added: the release step adds them (`RELEASE.md`).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: no design issue; a second reader would have copied the list rule
- Reviewed refactor decision: `Refactor Needed Now` (two small ones: `useListedComputers`, one `stream-ended` event)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: beyond the file mapping, `MobileComputerRow.vue` (the design allowed a row file), `autobyteus-web/docs/terminal.md` and `docs/android_mobile_access.md` (they described today's rule). The navigation's open target is typed `NodeDesktopTarget` (a computer or the node desktop), narrower than `DesktopTarget`.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (the `refused` event, the run screen's question to the node, the card's phone exclusion, the old inline walk, the list rule left in the panel)
- Dead code found elsewhere, added to `follow-ups.md`: `None`
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle: `None`
- Changed source implementation files stayed within size guardrails: `Yes`
- Notes: the largest changed source file has 291 non-empty lines (`MobileDesktopViewer.vue`, +1); the largest addition is `MobileComputers.vue`, new, 121 non-empty lines.

## Persisted Data Transition Check

- Approved decision: `Not Affected`
- Design-spec decision reference: design-spec.md, "Data Contract"
- Implementation follows the approved decision: `Yes`
- Migration: `N/A`
- Deviation: `None`

## Environment Or Dependency Notes

- No dependency changed. Workspace dependencies were installed in the worktree.
- The phone probe's Computer Desk build needs `autobyteus-application-devkit` built and then `pnpm install --frozen-lockfile`, so that `autobyteus-app` is linked (`TESTING.md`, "In-repository applications").
- The new server E2E and the probe's computers node point `AUTOBYTEUS_EXTENSIONS_CATALOG_URL` at a closed local port: the computers routes read the extensions catalog, and tests may not reach outside hosts.
- Docker is not running on this Mac, and the user's Docker Desktop was not started.

## Test Impact Plan

Written 2026-12-29 against base `aae0b37b50`, from `TESTING.md` and `TEST-CATALOG.md`, before the first source change; the rows marked "added" came as the change grew.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `node-access` | three routes join the phone's list | 3 (a refusal is removed) |
| `computers` | the list rule leaves `ComputersPanel`; the store gains a fact; computer routes change who may call | 3 |
| `phone` | the Computers screen, navigation, viewer event, ⋮ menu | 3 |
| `conversation-view` | the tool card's button | 3 |
| `app-sdks` | the hosted screen's removal words | — |
| `app-pages` | what an application page says after a removal; `tests/unit/api/security/` is its folder | — |
| `web-shell` | English and Chinese texts; the demo node's answers | — |
| `remote-access` | the search found its sweep over every phone WebSocket route | — |
| `others` | every ticket | — |

Added: the two checks `TESTING.md` requires for a change to `autobyteus-web/demo/**` (its coverage spec, which sits in `build-release`, and the demo build).

Unaffected areas:

- No runtime, run lifecycle, conversation data, definitions, projects, files or memory code changes: every `*-runtime` group, `runtime-*`, `agent-runtimes-page`, `agent-runs`, `streaming`, `composer`, `run-settings`, `background-tasks`, `compaction`, `token-usage`, `agent-tools`, `mcp-and-tool-lists`, `running-agent-updates`, `skills`, `memory`, `memory-sync`, `work-journal`, `agent-definitions`, `agent-packages`, `team-org-definitions`, `teams`, `orgs`, `collaboration`, `run-history`, `run-list`, `restart-resume`, `context-files`, `user-files`, `media-tools`, `file-explorer`, `workspaces`, `file-shares`, `terminal`, `projects`, `secrets`, `llm-providers`, `model-routing`, `embeddings`, `person-profile`, `ts-*`, `message-gateway`, `github-connection`, `integrations`.
- No application engine, packaging, configuration or catalog change: `app-catalog`, `app-runtime`, `app-config`.
- No startup, migration, extension, node-list, update or desktop-shell change: `server-lifecycle`, `migrations`, `extensions`, `nodes`, `remote-collaboration`, `settings`, `updates`, `desktop-shell`.
- No UI or device test of the native apps drives the Computers screen (searched `autobyteus-ios` UI tests and `autobyteus-android` tests): `ios-app`, `android-app`.

Search:

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| viewer event `refused` (removed) | `grep -rn "refused" …/MobileDesktopViewer.spec.ts …/MobileApplicationHost.spec.ts` | those two specs |
| `showDesktop` / `show-desktop` (renamed) | `grep -rl "showDesktop\|show-desktop"` over tests | `MobileRunMenu.spec.ts` |
| "Open computer", `打开电脑`, `open_computer`, `tool-card-open-computer` | `grep -rl` over tests | `ToolCallIndicator.spec.ts`, `computers-panel-probe.mjs`; `ComputersPanel.spec.ts`, `DesktopTile.spec.ts`, `toolCardPresentation.spec.ts` (case names only) |
| `PHONE_REST_ROUTES`, `PHONE_WEBSOCKET_ROUTES`, `phone-permissions` | `grep -rl` over tests | `node-route-permissions.test.ts`, `phone-list-surface.e2e.test.ts`, `request-origin-and-phone-routes.e2e.test.ts`, `node-access-boundaries.test.ts`, `phone-permissions-match-phone-page.test.ts` |
| `/rest/computers`, `/ws/computer-desktop` | `grep -rl` over tests | `computer-desktop-live.e2e.test.ts` (phone: DSK-04); `node-access-model.e2e.test.ts` (a Key Vault client, not a phone); owner-only suites |
| list rule of `ComputersPanel` (moved) | `grep -rl "ComputersPanel"` | `ComputersPanel.spec.ts`, `RightSideTabs*.spec.ts`, `WorkspaceToolShell.spec.ts` |
| `useManagedComputersStore` (gains a fact) | `grep -rl` | its spec and the settings specs |
| `useMobileNavigation` (gains keys) | `grep -rl` | its spec, `useMobileRunOpening`, `useMobileSubjectRestore`, `useMobileRouteRunSync` specs and others that mount it |
| `createHostedComputerScreen` | `grep -rl` | `hosted-computer-screen.test.mjs` |
| `MobilePairedShell` at `screen=desktop` (now a list) | `grep -rl "screen=desktop\|screen: 'desktop'"` | `MobileRemoteAccessShell.spec.ts`, `mobile-applications-986-cases.mjs`, navigation and restore specs |
| the phone's ⋮ menu entries | `grep -n "mobile-run-menu" tests/e2e/phone/*.mjs` | `mobile-shell-probe.mjs` MSP-08; settings cases read presence of Settings only |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `server/tests/unit/node-access/node-route-permissions.test.ts` | `node-access` | Needs Update | REQ-007, AC-005 | says the three routes are the owner's |
| `server/tests/e2e/node-access/phone-computers-access.e2e.test.ts` | `node-access` | Add | AC-005, AC-006, R-003 | a real phone credential on a real node: list, start, stream, and the stream ending at revocation |
| `server/tests/e2e/node-access/phone-list-surface.e2e.test.ts`, `…/remote-access/request-origin-and-phone-routes.e2e.test.ts` | `node-access`, `remote-access` | Still Valid | AC-005 | they read the list itself |
| `server/tests/architecture/others/{node-access-boundaries,phone-permissions-match-phone-page}.test.ts` | `others` | Still Valid | — | read the list |
| `server/tests/e2e/computers/computer-desktop-live.e2e.test.ts` DSK-04 | `computers` | Needs Update | REQ-007 (AR-004) | a paired phone is no longer refused |
| `web/components/workspace/tools/__tests__/computers/ComputersPanel.spec.ts` | `computers` | Still Valid | AC-008 | the rule moves unchanged |
| `web/stores/__tests__/computers/managedComputersStore.spec.ts` | `computers` | Add | UC-003 | `answerAskedAt` |
| `web/tests/e2e/computers/computers-panel-probe.mjs` | `computers` | Needs Update | AC-003 | card texts |
| `web/composables/mobile/__tests__/useMobileNavigation.spec.ts` | `phone` | Add | UC-001, UC-003 | new keys, back steps, one shared walk back |
| `web/components/mobile/views/__tests__/MobileComputers.spec.ts` | `phone` | Add | AC-001, AC-002, AC-004 | the decision tables |
| `…/views/__tests__/MobileDesktopViewer.spec.ts`, `…/applications/__tests__/MobileApplicationHost.spec.ts` | `phone` | Needs Update | UC-005 | the event `refused` is gone |
| `…/runScreen/__tests__/MobileRunScreen.spec.ts`, `MobileRunMenu.spec.ts` | `phone` | Needs Update | REQ-003 | Computers for every run on this node |
| `web/components/mobile/__tests__/MobileRemoteAccessShell.spec.ts`, restore and route-sync specs | `phone` | Still Valid | — | route keys they read are unchanged |
| `web/tests/e2e/phone/mobile-shell-probe.mjs` MSP-08 | `phone` | Needs Update | REQ-003 | the ⋮ items in order |
| `web/tests/e2e/phone/mobile-computers-996-cases.mjs` (added: `tests/e2e/helpers/rfb-screen.mjs`, the screen stand-in moved out of the 986 module; server fixtures `computers/probe-computers*.mjs` and a branch of `agy-failure-cli.mjs` for a `create_computer` card) | `phone` | Add | AC-001…AC-004 | the phone bundle, per `TESTING.md` |
| `web/tests/e2e/phone/mobile-applications-986-cases.mjs` | `phone` | Add (MSP-996-6); the others Still Valid | AC-007, AC-008 | its node has only a node desktop, so ⋮ → Computers still arrives at the viewer |
| `web/components/conversation/__tests__/conversation-view/ToolCallIndicator.spec.ts` | `conversation-view` | Needs Update | REQ-005, AC-003 | no button on the phone |
| `frontend-sdk/tests/hosted-computer-screen.test.mjs` | `app-sdks` | Add | REQ-006, AC-007 | the removal rule, every way in |
| `frontend-sdk/tests/computer-screen-session.test.mjs` | `app-sdks` | Still Valid | — | the picture's own reasons are unchanged |
| `web/tests/e2e/app-pages/application-computer-viewer-probe.mjs` | `app-pages` | Still Valid | AC-008 | rerun: it drives the hosted screen |
| `web/demo/__tests__/web-shell/demoInventory.spec.ts` | `web-shell` | Add | AC-008 | the demo answers the computers list |
| `web/tests/e2e/phone/mobile-demo-{crawl,sheets,upload,final}-probe.mjs` (added late: the first plan missed them) | `phone` | Still Valid | AC-008 | the crawl opens every ⋮ view of every demo run, Computers among them |
| `test-support/conversation-order/history-frames-writers.integration.test.ts` (added) | `others` | Needs Update | — | baseline fix, 8 cases red on the base |
| `server/tests/unit/e2e-helpers/team-stream-clients-wait-for-connected.test.ts` (added) | `others` | Needs Update | — | baseline fix, a false positive on the base |

- Selected to run: IMP-01 to IMP-14

### Group Evaluation

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `node-access` | 28 → 29 | Still one feature | the new file is who may reach the node with which credential |
| `computers` | 60 → 60 | Still one feature | changed files only, all about computers |
| `phone` | 108 → 110 | Still one feature | the new spec and case module are a phone screen's |
| `conversation-view` | 53 → 53 | Still one feature | one changed spec of the tool card |
| `app-sdks` | 46 → 46 | Still one feature | one changed spec of the frontend SDK |
| `web-shell` | 62 → 62 | Still one feature | one case added to the demo's spec |
| `others` | 59 → 59 | Still one feature | two baseline fixes; its tests read the whole code base |

`pnpm check:test-catalog` passes (IMP-07).

## Checks Run

Environment: macOS 26 (arm64), Node 22, pnpm 10, 2026-12-29. "`aec0f19ceb` tree" means run just before that commit with the same sources. The two later commits change only two test files of `others`; the typechecks and that group ran again after them (IMP-06, IMP-12), and the other results stand.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | server unit folders `node-access`, `computers`, `api/security` | `aec0f19ceb` | as above | routes list, computers, the gate | AC-005, UC-007 | `Pass` | `evidence/IMP-01-server-unit.log` | `Tests  285 passed (285)` |
| IMP-02 | server E2E: the new phone access file, `phone-list-surface`, `request-origin-and-phone-routes`, `phone-owner-boundary`, `node-access-model` | `aec0f19ceb` | as above, `env -i` | a phone's credential on a real node | AC-005, AC-006, UC-005, UC-007, R-003 | `Pass` | `evidence/IMP-02-server-e2e.log` | `Tests  19 passed (19)` and `36 passed (36)` |
| IMP-03 | IMP-02's new file with `phone-permissions.ts` as at the base | mutation of `aec0f19ceb` tree | as above | the three routes | AC-005, R-003 | `Fail`, as intended | `evidence/IMP-03-server-e2e-without-routes.log` | 3 × failed; `status: 403` where 200 is expected |
| IMP-04 | web specs of the affected folders (command in the file) | `aec0f19ceb` tree | as above | phone screens, navigation, card, store, panel, demo, localization | AC-001…AC-004, AC-008 | `Pass` | `evidence/IMP-04-web-specs.log` | `Tests  1025 passed (1025)` |
| IMP-05 | `pnpm -C autobyteus-application-frontend-sdk run test` | `aec0f19ceb` | as above | the frontend SDK | REQ-006, AC-007 | `Pass` | `evidence/IMP-05-frontend-sdk.log` | `# pass 116`; cases 108 to 116 |
| IMP-06 | `pnpm -C autobyteus-server-ts typecheck`; `pnpm -C autobyteus-web typecheck` | `08f12bb57a` | as above | all TypeScript | — | `Pass` | `evidence/IMP-06-typechecks.log` | `production errors: 0` in both; test-file errors at baseline |
| IMP-07 | `check:module-cycles --ticket`, `check:test-catalog`, licensing, artifact hygiene, web boundary and localization guards, `icons:check` | `aec0f19ceb` | as above | whole tree | — | `Pass` | `evidence/IMP-07-repository-checks.log` | `new reciprocal folder pairs: 0`; `zero unresolved findings`; every `exit 0` |
| IMP-08 | server build; `build:mobile-web` | `aec0f19ceb` tree | as above | what IMP-09 runs | — | `Pass` | `evidence/IMP-08-builds.log` | `server build exit 0`; `mobile build 0` |
| IMP-09 | full phone probe | `aec0f19ceb` tree | as above, headless Chrome | the phone bundle against a real node | AC-001 to AC-004, AC-007, AC-008 | `Pass` | `evidence/IMP-09-phone-probe-full.log`, `IMP-09-MSP-996-*.png` | `cases: 196 passed: 196`; 3 skipped (need a real model) |
| IMP-10 | MSP-996-6 with the SDK rule removed | mutation of `aec0f19ceb` tree | as above | `hosted-computer-screen.ts` through the phone bundle | AC-007 | `Fail`, as intended | `evidence/IMP-10-probe-without-sdk-rule.log` | `"says": "This computer can't be shown"`, `"tryAgain": true` |
| IMP-11 | `test:e2e:application-computer-viewer` | `08f12bb57a` | as above | the SDK's viewer in a browser | AC-008 | `Pass` | `evidence/IMP-11-application-viewer-probe.log` | `Pass (chromium, 16/16 cases)` |
| IMP-12 | the `others` folders, `test:conversation-order`, `test:native-input-history` | `08f12bb57a` | as above | whole-code-base checks | — | `Pass` except `native-input-history` (base failure, below) | `evidence/IMP-12-others-group.log` | `186 passed`, `85 passed`; `Failed to resolve import … agentRunCollaborationChildHydration` |
| IMP-13 | demo coverage spec; `autobyteus-ios/scripts/prepare-demo-web.sh --build` | `08f12bb57a` | as above | the iOS app's demo node and demo build | AC-008 | `Pass` | `evidence/IMP-13-demo-build.log` | `The demo answers all 285 compiled operations` |
| IMP-14 | the four iOS demo probes | `08f12bb57a` | as above, headless Chrome | the demo build's phone screens, Computers in every run's ⋮ | AC-008 | sheets, upload, final `Pass`; crawl `Fail` (base, below) | `evidence/IMP-14-demo-probes.log`, `IMP-14-demo-computers.png` | crawl `0 errors`, no finding on a Computers view; Computers shows `Connected · View only` |

Failures of `others` that no change of this ticket caused (they also fail on the base; `TESTING.md` rule 9). All three are autobyteus-987 FU-006, with the Project Task Manager since 2026-12-28.

| Test | Cause | Here |
| --- | --- | --- |
| `tests/unit/e2e-helpers/team-stream-clients-wait-for-connected.test.ts` | a false positive: it knew `startRuntimeAccountsNode`, not `builtRuntimeAccountsNode`, which hands out the same waiting client | Fixed: `08f12bb57a` (baseline fix) |
| `test:conversation-order`, 8 cases | since autobyteus-687 the message mapper takes only a stored token usage event; the writer gate passed it an unstored one | Fixed: `3248354612` (baseline fix) |
| `test:native-input-history` | imports `agentRunCollaborationChildHydration`, removed on purpose by autobyteus-461, and hydrates a delegated copy in its delegator's view | Not fixed: needs a rewrite in the delegated runs' feature (`follow-ups.md` FU-003) |

The demo crawl (IMP-14) is red for a reason that predates this ticket: its rules flag demo content (the word "can't" in a quoted task message since 2026-11-30, empty Messages views, a one-row Activity). No finding is on a Computers view or in a component this ticket changes, so no base run was made. Not fixed: `follow-ups.md` FU-004.

- Base merged this round: `No` (`origin/personal` is 10 commits ahead, at `1b88350f44`: autobyteus-998)

- Not run, and why:
  - `computer-desktop-live.e2e.test.ts` (DSK-04 changed) and `computers-panel-probe.mjs` (CP-02, CP-05 changed): both need a Docker image, and Docker is not running here.
  - A real computer (AC-002, AC-004, the design asks for it once), the Android emulator (AC-001) and a real phone.

## Frontend Rendered-Result Check

- Affected surfaces / journeys: the phone's Computers list, viewer, ⋮ menu and tool card; an application's page after a removal
- References: the drawing `evidence/phone-computers.png` (it shows "Open computer" on the card; the approved word is **Open**), design-spec.md
- Reused: `MobileScreenBar`, `MobileDesktopViewer`, the desktop tab's words (`computers.state.*`, `start`, `temporary`, `note.*`, `download.*`)
- Surface used: the built phone bundle against a real node in headless Chrome, phone size (the phone probe)
- Inspected: rows Running / Stopped / Temporary, Starting with its download line, the four-running note, View only and Control, full screen, back to the list and to the run, a removed computer in the viewer, the application page after a removal
- Issues found and corrected: none visual
- Evidence: IMP-09 screenshots (`evidence/IMP-09-MSP-996-*.png`: list, card, the four-running note, removed computer, the page after a removal). Not seen on a real phone: safe areas, the keyboard over a computer's screen (unchanged viewer, 986)

## Downstream Coverage Hints / Suggested Scenarios

- With a real computer: a run whose agent makes one; open it from the card on the phone, take control, type into a sign-in page, go back (AC-002). Stop it, Start from the phone, and see the login still there (AC-004). These are the request itself.
- Android emulator: the same list, and Android's own back button from a computer's viewer and from full screen (Android restores a page without the entries below; the design covers it).
- A temporary computer left 30 minutes, then opened from its card (R-002): the viewer should say it is gone.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes. Independent group pick and validation of AC-001 to AC-008, above all on a real computer, which nothing here used.
