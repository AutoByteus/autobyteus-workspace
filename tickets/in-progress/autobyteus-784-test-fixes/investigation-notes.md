# Investigation Notes: background step view, browser probes, phone probe (autobyteus-784, parts B, C, D)

## Investigation Meta

- Package identifier: `autobyteus-784-test-fixes` (second slice of Task autobyteus-784)
- Request / ticket: Task autobyteus-784 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, parts B, C and D. Part A is its own package, `autobyteus-784-ios-release-tests`, in its own worktree.
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-784-test-fixes`
- Repository mode: Git
- Task branch: `codex/autobyteus-784-test-fixes`
- Base: `origin/personal` at `86f6cdb73d` (with autobyteus-959). The runs below were done at `402992cdf6`; between the two, only `mobile-accounts-902-cases.mjs` and `account-failure-cases.mjs` changed among the files named here.
- Finalization target: `origin/personal`
- Bootstrap result: done, no blocker
- Current solution revision: `SR-003`
- Authorities read: `references/requirements-engineering.md`, `finding-the-cause.md`, `ticket-scope.md`, `reality-check.md` (2026-12-26); `TESTING.md` (Rules, Browser probes); `DESIGN.md`

## Initial Request And Clarifications

- The user, 2026-12-26: "merge the three test tickets into one and work on that one ticket".
- Task: fix the test, not the product, unless the product is shown to be at fault. Do not weaken a test; say what a changed assertion checked before and checks now. A real product defect is reported, not hidden.
- 2026-12-26, added by the Project Task Manager: part D (the phone probe's teardown), only the teardown of that file.

## Result In One Look

| Verdict | Items |
| --- | --- |
| Product at fault, fixed here | Part B (P-1); the model menu, `chat-composer-menus-open-upward` U03 (P-2) |
| Product at fault, not what a named test checks | A stuck "menu open" flag in applications (P-3, FU-001); Voice Input's provider choice goes back by itself (P-4, FU-002, another repository) |
| Test out of date or racing | Everything else |
| Already passes at the base | `existing-run-model-config` A to F; `chat-composer-menus-open-upward` U01 on this Mac |

## Part B: The Stopped Delegated Run's Own View

### P-1. A read during a stop cuts the run off from its viewers

Established by running and tracing (`evidence/background-step/`).

1. A Task is set DONE. The run's stop begins: the runtime ends first, then the run sends its last events (the background step ended, status offline). In between, `AgentRun.isActive()` is already false.
2. In that gap someone reads the run. In the case it is `getAgentRunResumeConfig`, which the web app asks when a run's state changes. The read ends in `AgentRunActivationRegistry.getActiveRun`.
3. `getActiveRun` finds a published run that is not active, takes it for one that died unnoticed, retires it (`inactive_discovery`) and releases its attachments. The stream to the viewers is one of them.
4. The stop goes on and sends the last events. Nobody is attached any more.

`evidence/background-step/prune.txt` has both retirements of the delegated run with their call stacks: first `inactive_discovery` from the read, then `explicit_termination` from the stop. For the run the user stopped, no read falls into the gap, so its view gets everything.

- BSV failed in 2 of 2 runs at the base and passed in 3 of 3 with a prototype (`evidence/background-step/prototype.patch`): a stopping run is neither retired nor handed out by a read.
- With the prototype the server's agent-execution unit tests passed except 4 in `agent-run-activation-registry.test.ts`, whose doubles lack the new method.
- What the user sees: little. The web app ends a run's running steps itself when the run ends. Other readers of the stream lose the last events.
- The missing "running" frame is not a fault. The view is opened after the step began, and it gets the running state with the snapshot. BSV passes with only the last events repaired, without a change to the test.

Same area, not changed: a runtime that dies by itself is still found by the first read and retired, as before.

## Part C: Browser Probes

Each named probe was run alone, on a clean checkout, with a temporary home and a cleared environment (`evidence/probes/probe.sh`, results in `runs.txt`). "Proven" below means that a temporary copy with only that change passed the step.

| Probe (`autobyteus-web/tests/e2e/`) | Fails at | Cause | Established |
| --- | --- | --- | --- |
| `projects/projects-primary-navigation` | B-001 | The list of labels lacks "Integrations". B-005's phone list must leave it out, as it leaves out "Nodes" | Read from the failure and `useShellPrimaryNavigation.ts` |
| `composer/composer-mention-discoverability` | B03 | An accepted send waits in `state.pendingMessages` until the run takes it (autobyteus-688). The fixture reports only `conversation.messages` | Read in code; proven by the autobyteus-100 team (B01 to B04 pass) |
| `conversation-view/system-instruction-activity` | SI-001A, then SI-001B | Since autobyteus-435 REQ-014 the text is shown whole, with no scrolling inside. The `pre` is therefore no longer a tab stop; its unit test says so too | Read in code, test and requirement |
| `collaboration/task-agent-sibling-sidebar` | closing check | Its own run data lacks `application` | Failure text |
| `workspaces/workspaces-sidebar-dock` | BR-001 | Unanswered `GetRunTree`, `CollaborationParticipantMessages`, the pictures of definitions and the person's profile (its own rows), and what the shell asks | Failure text |
| `codex-runtime/codex-command-failure-detail` | closing check | The shell's three sockets and three of its lists unanswered (its page shows the navigation) | Failure text |
| `teams/agent-team-detail` | B01 | 404 for `/ws/update-notifications` and `/rest/voice-input` | Failure text; proven by the autobyteus-965 team |
| `conversation-view/notice-row-presentation` | closing check | `/rest/voice-input` unanswered (2 requests) | Request log |
| `conversation-view/interrupt-result-presentation` | closing check | `/rest/voice-input` unanswered (10 requests) | Request log |
| `run-settings/fresh-run-auto-approval` | closing check | `GetFileShares` unanswered: a question of the composer's workspace menu, so the probe's own | Failure text |
| `run-settings/existing-run-model-config` | — | Passes. Repaired on personal by `cc554df6cd` and `06cf2e1d45`; 863 FU-002 (a stopped run may change its runtime) is settled there too | Run |
| `user-files/diagram-zoom-viewer` | BR-008; BR-002 when warm | Two races in the probe, D-1 | Proven for BR-008; traced for BR-002 |
| `composer/chat-composer-menus-open-upward` | U03; U01 on another machine | P-2 for U03, D-2 for U01 | Measured |
| `app-pages/application-header-and-links` | HL-03, then HL-13, then the closing check | D-3, D-4 | Proven |
| `app-pages/application-full-mode` | FM-01, then FM-05 | The "comes with the app" tag was removed on purpose (autobyteus-774 REQ-011); then D-3 | Proven: all cases pass in a browser that allows full screen, and in Chrome with a stand-in |
| `extensions/extensions-page` | R3 | A race in the probe, D-5. 870 FU-002 (fixed versions) is already repaired: later versions are derived from the starting package | Failed in 2 of 2 runs at the base; proven: all cases pass with the wait |

### The same gap elsewhere

The autobyteus-965 team asked to look for the same gap in other fixture probes. Three more fail from it or from an unanswered question of their own rows: `orgs/agent-org-draft-retention` (404s), `run-history/run-expand-motion` REM-08 (`agentDefinitions`, `agentTeamDefinitions` missing) and `teams/team-group-icon` (a refused request). Ten others pass (`runs.txt`, labels `o-*`).

`user-files/search-pdf-preview` fails for a one-line reason of its own: it writes `data/.env` before it creates `data`. With the folder created, both cases pass.

`computers-panel` and `runtime-error-transport` need arguments that only a server suite provides. They are not broken.

Why it keeps coming back: the window asks its node for things on every page, and every probe answers them in its own copy. Each new question of the window breaks a different set of probes.

### What the shell asks

Measured on an empty page (`evidence/probes/app-shell-requests.mjs`, `.txt`), in a browser window:

- **Every page, also one without the app's layout:** `GET /rest/health`, `GET /rest/voice-input`, the sockets `/ws/agent-package-definitions` and `/ws/update-notifications`. No query. Only when the updates socket says "connected" does the window ask for `GetUpdateNotifications` and `GetUpdateAutomationSettings`; a socket that is accepted and stays silent leads to neither.
- **Pages with the navigation, in addition:** `GetAgentDefinitions`, `GetAgentTeamDefinitions`, `GetAgentOrgDefinitions`, `GetAllWorkspaces`, `ListWorkspaceRunHistory`, `ListCollaborationRootHistory`, and the socket `/ws/applications/running`.

`GetExtensions`, `GetFileShares`, `GetPersonProfile`, the queries for definitions' pictures and `/ws/run-status` are asked by single components (composer, workspace menu, message list, run rows). An earlier version of these notes called some of them app-wide; that was wrong.

### P-2. The model menu's last rows hang over the message box

`components/chat/ChatModelMenu.vue`. The menu's height is limited, but its list of runtimes never scrolls, because each runtime's side menu is placed inside its row and scrolling would cut it off. A runtime that isn't available shows a reason of up to two lines. With most runtimes unavailable, as on a new computer, the rows need more height than the menu has, and the last ones lie over the composer. U03 "rows overflow the menu" at all four window sizes. U02, U04 and U05 pass.

### P-3. An application's links and microphone can stay blocked

`components/applications/fullMode/ApplicationControlsMenu.vue`. The menu tells the application store "open" and "closed" from a watcher that runs a moment later. If choosing an item removes the menu itself in that moment, "closed" is never sent. That happens in a narrow window: open the navigation, the ⋯ of the app, "Agent activity"; the navigation closes and takes the menu with it. From then on the app's outside links do nothing and its microphone is refused, until a ⋯ menu is opened and closed again.

Seen in the browser at 390 px: `controlsMenuOpen` stays true after the panel is closed, and a click on a link is refused with no question asked. No named probe checks this, so it is FU-001 and not part of this ticket.

### P-4. Voice Input forgets the chosen provider within 4 seconds

Repository `autobyteus-extensions`, `voice-input/ui/settings.js`, `take()`, package 2.0.2. The settings page reads its settings again every 4 s. With no provider saved yet it compares `undefined` with `null`, takes that for a change and puts the choice back to "Choose…". Whoever picks "Built-in" on a new computer and doesn't press "Download" within 4 s sees the choice and the button disappear. Measured: `built-in` for 3 s, then empty and the button hidden. The probe is quick enough, so it does not fail from this: FU-002.

### D-1. The diagram probe's two races

- BR-008: closing the viewer returns the focus to the button that opened it one frame later. The probe moves the focus away before that, the button gets it back and stays visible. Waiting for the button's focus first: BR-008 passes (5 of 5).
- BR-002: the viewer fits the diagram once more in the first frame after it opened (the first call of its `ResizeObserver`). The probe's first wheel step comes before that and is undone 2 ms later (traced: width 1246, 1433, 1246). It passes on a cold start and failed in 5 of 5 warm runs. A person can't turn the wheel within that frame.

### D-2. The heading's fixed position (U01)

U01 compares the heading with 355 and 223 px. This Mac gives 355.1 and 222.9; the autobyteus-100 team's Linux machine gave 345. The group is centered, so 20 px more height of its content moves the heading by 10 px. What made it 20 px taller there wasn't measured. The number depends on the machine; the rule (padding, centered, moved by 10vh − 40 px) doesn't.

### D-3. Headless Chrome refuses full screen

Google Chrome 158 and 159 without a window refuse `requestFullscreen` on every page ("not granted"), whatever flags or permission are given (`evidence/full-screen/check.mjs`). Playwright's Chromium 145, 147 and 151 allow it. So it is the browser, not the app.

A stand-in has to report the change a frame later, as a browser does. `utils/application/__tests__/fullScreenDouble.ts` reports it at once; used in the probe, that made HL-04 fail through P-3.

### D-4. "The released SDK" now sends link requests

HL-13 proves that an application built before autobyteus-749 still works and that its links stay blocked. It takes the newest released SDK, which was such a version then. Since `application-sdk-v0.1.2` the released SDK sends link requests; `v0.1.1` is the newest that doesn't. With that one HL-13 passes.

The closing check then expects the browser to report the blocked link exactly once. Chrome 159 and Chromium 145 report the one click a second time when the page is left. The page's own log shows one click and one attempt.

### D-5. The extensions probe clicks while the settings frame moves

Choosing "Built-in" makes the extension's page taller, and the app resizes its frame a moment later. The probe clicks "Download" by position in that moment. The click reaches nothing, no request is sent, and the probe waits 30 minutes for "Ready". With a wait for the frame to stand still, the click arrives and the download starts. The probe already avoids the same thing for "Stop Test" by pressing a key.

## Part D: The Phone Probe's Teardown

`phone/mobile-accounts-902-cases.mjs`: the network relay is closed while a phone's browser is still open. Its reconnects are refused and count as browser errors, so the probe ends in "Fail" with all 15 cases passed. The autobyteus-959 team closed the relay after the browsers and got a pass with no errors. The order is the same in the merged file.

## Runs Still Open

- `extensions-page` passed all its cases with starting version 2.0.2 and the wait of D-5. A second starting version is left to API/E2E.
- `chat-composer-menus-open-upward` U06 needs a signed-in Claude. It timed out in the cleared environment for that reason only.

## Persisted Data

Not affected.

## Supplemental Artifact Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/background-step/prune.txt` | Call stacks of both retirements (P-1) | Evidence |
| `evidence/background-step/bsv-trace.txt` | Frames of both views at the base (P-1) | Evidence |
| `evidence/background-step/prototype.patch` | Prototype of the fix | Evidence, not the design |
| `evidence/probes/probe.sh`, `runs.txt` | How the probes were run, and each result | Evidence |
| `evidence/probes/app-shell-requests.mjs`, `.txt` | What the shell asks on an empty page | Evidence |
| `evidence/full-screen/check.mjs` | Full screen by browser (D-3) | Evidence |
| `evidence/architecture-review/side-menu-hover.mjs` | The reviewer's check of the side menu's hover (AR-001) | Evidence |

## Unknowns And Risks

| ID | Type | Description | Resolution |
| --- | --- | --- | --- |
| U-1 | Unknown | What makes the composer 20 px taller on the other machine (D-2) | The check no longer depends on it |
| R-1 | Risk | A repaired probe shows a later failure that the first one hid | Every named probe was run to its end with its causes removed, except `composer-mention` B04, `workspaces-sidebar-dock` after BR-001, `projects-primary-navigation` after B-001, `system-instruction-activity` after SI-001A and `agent-team-detail` after B01. The implementation reports what it finds there |
