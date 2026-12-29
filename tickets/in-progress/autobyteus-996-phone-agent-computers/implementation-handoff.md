# Implementation Handoff

_Draft: the Test Impact Plan below was written before the first source change. The other sections are filled at handoff._

## Test Impact Plan

Written 2026-12-29 against base `aae0b37b50`, from `TESTING.md` and `TEST-CATALOG.md`.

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
| `web/tests/e2e/phone/mobile-computers-996-cases.mjs` | `phone` | Add | AC-001…AC-004, AC-007 | the phone bundle, per `TESTING.md` |
| `web/tests/e2e/phone/mobile-applications-986-cases.mjs` | `phone` | Still Valid | AC-008 | its node has only a node desktop, so ⋮ → Computers still arrives at the viewer |
| `web/components/conversation/__tests__/conversation-view/ToolCallIndicator.spec.ts` | `conversation-view` | Needs Update | REQ-005, AC-003 | no button on the phone |
| `frontend-sdk/tests/hosted-computer-screen.test.mjs` | `app-sdks` | Add | REQ-006, AC-007 | the removal rule, every way in |
| `frontend-sdk/tests/computer-screen-session.test.mjs` | `app-sdks` | Still Valid | — | the picture's own reasons are unchanged |
| `web/tests/e2e/app-pages/application-computer-viewer-probe.mjs` | `app-pages` | Still Valid | AC-008 | rerun: it drives the hosted screen |
| `web/demo/__tests__/web-shell/demoInventory.spec.ts` | `web-shell` | Add | AC-008 | the demo answers the computers list |

- Selected to run: filled in Checks Run.
