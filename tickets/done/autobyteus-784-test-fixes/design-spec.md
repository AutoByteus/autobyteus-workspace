# Design Spec: background step view, browser probes, phone probe (autobyteus-784, parts B, C, D)

## Solution And Approval Basis

- Current solution revision ID: `SR-003` (after architecture review ARCH-REV-001)
- Approved requirements baseline: `requirements-doc.md` at SR-003, approved by the Solution Designer within the direction, user informed
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Authorities read (2026-12-26): `references/design-principles.md`; the repository's `DESIGN.md`; `TESTING.md` (Rules, Browser probes)
- Conflicts or discrepancies: none

## Task Size And Architectural Risk

- Task size: `Medium`. Three server files, one web component, two new probe helpers, about 18 probe and fixture files, unit tests.
- Architectural risk: `High`. Part B changes what the owner of live runs answers while a run is being stopped: reading, claiming and the shutdown of the node depend on it, and a mistake there loses a run or starts two runtimes for one conversation. Parts C and D are Low.
- Escalation trigger: another reader of the registry needs a third answer beside "active" and "owes its release"; the model menu can't keep its hover behavior with the side menu outside the list.

## Intended Change

1. **Server (part B):** a run being stopped counts as "went offline and still owes its release". A read no longer retires it.
2. **Model menu (P-2):** the list of runtimes scrolls; the side menu is placed beside the menu instead of inside the row.
3. **Probes (part C):** one helper answers what the app shell asks on every page, one helper provides full screen, and single probes follow the table "Changed Assertions".
4. **Phone probe (part D):** the relay closes after the browsers.

## Change Scope

- In scope: UC-001, UC-004, UC-005.
- Deliberately left alone: `AgentRunManager` and the order of a stop; the crash path (UC-002); team runs; the web app's own ending of steps when a run ends; probes that pass today and carry their own answers to the shell; `fullScreenDouble.ts` and its users; every line of `mobile-accounts-902-cases.mjs` outside the teardown.
- Follow-ups: FU-001, FU-002.

## Use Cases And Production Paths

| UC ID | Status | Current Path | Target Path | Spine |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Stop → runtime ends → (a read retires the run, attachments released) → last events reach nobody | Stop → runtime ends → (a read: "not active") → last events reach the viewers → removal | DS-001, DS-002 |
| UC-002 | Passing through | Runtime dies → read → retired | Same | DS-002 |
| UC-003 | Passing through | Send → restore → retired run released first → claim | Same path; the run is found as "owes its release" without having been retired; its release joins the stop under way | DS-003 |
| UC-004 | Changed | Menu → rows in a list that can't scroll → side menu inside the row | Menu → scrolling list; side menu a child of the menu, at the row's height | DS-004 |
| UC-005 | Changed | Probe with its own copy of the shell's answers | Shell helper first, then the probe's own routes on top | DS-005 |

## Task Design Health Assessment

- Change posture: `Bug Fix`
- Current design issue found: `Yes`, small. The registry infers "died unnoticed" from "not active". The run knows better: it knows that its own stop is under way. The registry asks it.
- Root cause classification: missing state in the read (part B); a side menu that forbids its list to scroll (P-2); the shell's answers copied into every probe (part C).
- Refactor needed now: only the shell helper, for the probes repaired here.
- Deliberate deviations: none.

## Data Contract

Not Affected. No stored data and no frame changes. The registry's answers keep their types.

## Persisted Data / State Transition Decision

Not Affected.

## Part B

### Life of a published run

| State of the published run | `getActiveRun` | `getRetiredRun` | `claim` | `snapshotForStop`, `listActiveRunIds` |
| --- | --- | --- | --- | --- |
| Active | the run | none | refused: already active | listed |
| Being stopped, runtime still active | the run (as today) | none (as today) | refused: already active | listed |
| Being stopped, runtime ended | **none, and nothing is released** (today: retired) | **the run** | refused: previous release pending (as today after the retirement) | **listed** (as today, as a retired run) |
| Not active, no stop under way | none, retired (as today) | the run | refused: pending | retired, then listed on the next call (as today) |

"Being stopped" begins when a committed stop starts to end the runtime and is over when that attempt ended, with any result. After a failed stop the run is judged by `isActive()` again, as today. A published run owes its release only when both hold: a stop is under way **and** the runtime is not active. While it is active it is never handed out for release, because `releaseExactRun` lets go of its viewers even when the stop then fails.

```text
AgentRunTermination (existing, modified)
- Now: owns prepare, commit, finish and their retries
- After: also knows whether a finish is under way (true from the start of finishCommittedTerminationOnce until it returns or throws)

AgentRun (existing, modified)
- After: answers `isTerminating()` from its termination

AgentRunActivationRegistry (existing, modified)
- Now: owns published, pending and retired runs
- After: a published run that is terminating and no longer active is not retired by a read; it counts as a run that owes its release
- Does not own: when a stop is over
```

`AgentRunManager.releaseRetiredRun` needs no change: `releaseExactRun` ends in the same `finish`, and a finish under way is shared. Its comment "never touches a published run" becomes "a published run only when its stop is under way and its runtime has ended". The comment on `isStale` in `configured-agent-execution-handle.ts` says that such a run was already removed; during a stop it no longer is, so the comment says that too.

**DS-001 (primary):** `Task DONE or Stop -> AgentRunManager -> AgentRunTermination.finish -> backend ends -> event queue: steps ended, offline -> stream -> viewer -> registry.removeIfCurrent(explicit_termination)`

**DS-002 (a read beside it; it meets DS-001 at the registry, between "backend ends" and `removeIfCurrent`):** `getAgentRunResumeConfig -> status projection -> AgentRunManager.getActiveRun -> registry -> run.isActive, run.isTerminating`

**DS-003 (a send during the stop; it joins DS-001 at `AgentRunTermination.finish`):** `restore -> releaseRetiredRun -> getRetiredRun -> the shared finish -> removal -> claim`

A read between the end of the finish and the removal still retires the run. All events are out by then, and the removal finds it among the retired, as today.

## Part C: The Model Menu

`ChatModelMenu.vue`, browsing form only.

- The list element always scrolls (`overflow-y-auto`, `min-h-0`). The 22 rem limit stays for search and drill-in; browsing uses the menu's own limit.
- The side menu leaves the `v-for` and becomes one element after the list, inside the menu root (so focus, outside click and keys keep working through `menuRef`). It is shown for `submenuRuntime`, placed left or right of the menu root as `flyoutSide` says, with its bottom edge at the row's bottom plus the overhang, measured in `openSubmenu` where the row is measured already.
- Scrolling the list closes the side menu: its row has moved.
- Entering the side menu with the pointer ends a pending switch (`clearHoverTimer`). Today the row around it does that by accident of being its parent. Without it, the 90 ms timer of a row the pointer crossed on its way would swap the models under the pointer.
- The side menu names its runtime in `data-submenu-runtime` (not `data-runtime`, which finds the row). The probe's and the component tests' selectors that find it inside the row use that.

**DS-004 (UC-004):** `pointer or key on a runtime row -> openSubmenu (90 ms wait when another one is open) -> measure row and menu -> side menu beside the menu root -> pointer crosses other rows (each starts the wait) -> pointer enters the side menu: the wait is cancelled -> choose a model -> select`

Component tests (`ChatModelMenu.spec.ts`):

- New: A's side menu is open, the pointer enters row B and, before 90 ms, A's side menu; after the wait it still shows A. Without the new handler it shows B.
- New: scrolling the list closes the side menu.
- Changed: "bottom-aligns the runtime submenu …" expects `bottom` to be the menu's bottom minus the row's bottom minus 5 px, with a row that isn't the last. Before, −5 px. The other checks of that test stay.
- The comment "must not clip the side submenu (so the menu root has no overflow)" is rewritten to what is true then.

## Part C: The Probes

```text
tests/e2e/fixtures/app-shell-stub.mjs (planned)
- Decides: what a node with nothing in it answers to the app shell
- Decides: that nobody answered a request; it is asked last, so it is the one place that knows
- Answers: `answerAppShell(contextOrPage, { navigation?, server? })` -> `{ unanswered }`, a live list of names
- Does not own: a question of a single component, whatever the reason a probe fails
- Used by: the probes repaired here

tests/e2e/fixtures/full-screen.mjs (planned)
- Decides: whether this browser allows full screen, by asking once on a blank page of its own after a real click
- Answers: `provideFullScreen(browser, context)` -> 'browser' or 'stand-in'; the stand-in is an init script for the top window
- Used by: application-header-and-links, application-full-mode
```

**Shell helper**

- Playwright asks the route registered last first. The helper is registered first, for the node's paths (`/graphql`, `/rest/`, `/ws/`). A probe's own routes come later, win, and pass on with `route.fallback()` what they don't know.
- **What nobody knows is reported here.** The helper adds the GraphQL operation's name, or method and path, or the socket's path to `unanswered`, and refuses the request. The probe's closing check requires `unanswered` to be empty and prints it. This replaces the "unexpected operation" lists in `interrupt-result-presentation`, `workspaces-sidebar-dock` and `fresh-run-auto-approval`. The check for browser errors stays beside it.
- `server: true` is for `agent-org-draft-retention`, whose own HTTP server answers behind the routes: the helper passes on, and that server's "not found" branch adds the address to `unanswered`. The small server of `agent-team-detail` only knew `/rest/health`; the helper replaces it.

What it answers, and nothing else:

| Asked by | Request | Answer of an empty node |
| --- | --- | --- |
| Every page | `GET /rest/health` | `{ "status": "ok" }` |
| Every page | `GET /rest/voice-input` | `{ "available": false }` |
| Every page | `/ws/agent-package-definitions` | `{ "type": "connected" }` |
| Every page | `/ws/update-notifications` | Accepted, silent (so the window asks no update queries) |
| `navigation: true` | `GetAgentDefinitions`, `GetAgentTeamDefinitions`, `GetAgentOrgDefinitions` | `agentDefinitions`, `agentTeamDefinitions`, `agentOrgDefinitions`: `[]` |
| `navigation: true` | `GetAllWorkspaces` | `workspaces: []` |
| `navigation: true` | `ListWorkspaceRunHistory`, `ListCollaborationRootHistory` | `listWorkspaceRunHistory`, `listCollaborationRootHistory`: `[]` |
| `navigation: true` | `/ws/applications/running` | `RUNNING_APPLICATIONS` with empty lists, as `standalone-agent-error-stop-probe.mjs` sends it |

- A probe sets `navigation: true` only when its fixture page uses the app's layout. On a page without it these lists are questions of the page's own subject.
- A request is added to this table only when the window or the navigation asks it on an empty page (`evidence/probes/app-shell-requests.mjs` measures that). Everything else a probe needs is written in the probe: `GetFileShares`, `GetExtensions`, `GetPersonProfile`, definitions' pictures, `GetRunTree` (`fixtures/run-tree.mjs`), `CollaborationParticipantMessages`, `/ws/run-status`, the run's `application`.
- Copies that a repaired probe had for the same questions are removed from it. Probes that pass today aren't touched.

**Full screen:** the stand-in sets `document.fullscreenElement` and fires `fullscreenchange` in the next animation frame, on entering and on leaving, as a browser does (D-3). The probe writes the answer into its result. In the browser case nothing is replaced.

**Single probes**

| Probe | Change |
| --- | --- |
| `projects/projects-primary-navigation` | "Integrations" after "Nodes"; the phone's filter leaves it out |
| `composer/composer-mention-discoverability` and its page | The page's snapshot reports the queue; B03 as in the table |
| `conversation-view/system-instruction-activity` | SI-001A, SI-001B as in the table |
| `collaboration/task-agent-sibling-sidebar` | `application` in its run data |
| `workspaces/workspaces-sidebar-dock` | Shell helper with navigation; its own rows' questions |
| `codex-runtime/codex-command-failure-detail`, `teams/agent-team-detail`, `conversation-view/notice-row-presentation`, `conversation-view/interrupt-result-presentation`, `run-settings/fresh-run-auto-approval`, `orgs/agent-org-draft-retention`, `run-history/run-expand-motion`, `teams/team-group-icon` | Shell helper; each one's own missing questions in the probe (`fresh-run-auto-approval`: `GetFileShares`; `run-expand-motion`: the definitions' pictures) |
| `user-files/diagram-zoom-viewer` | After opening: wait until the close button has the focus and two animation frames have passed. After closing: wait until the opener has the focus. Both in the probe's own open and close helpers |
| `composer/chat-composer-menus-open-upward` | U01: free space above the group equals that below it, at all four sizes; the two numbers go. U03: the new selector, and the two rows of "Changed Assertions": a runtime list that scrolls is scrolled to its end with the wheel (last row inside the menu, as for the workspace menu) and walked with the arrow keys (the last available row has the focus and lies inside the menu); the side menu's place is checked by its measured edge |
| `app-pages/application-header-and-links` | Full-screen helper; the older SDK is the newest `application-sdk-v*` tag whose two source folders don't contain `ui.open-link`, `--released-sdk-ref` still wins; closing check as in the table; names and comments say "an SDK from before autobyteus-749" |
| `app-pages/application-full-mode` | Full-screen helper; FM-01 |
| `user-files/search-pdf-preview` | Creates `data` first |
| `phone/mobile-accounts-902-cases` | Teardown: contexts and browsers, then the relay, then the node |
| `extensions/extensions-page` | R3: before "Download", wait until the settings frame's place and size are the same in three looks 100 ms apart |
| `run-settings/existing-run-model-config` | Keep; AC-004 only proves it |

**DS-005:** `probe -> Nuxt page -> page asks -> probe's route -> (doesn't know) helper -> answer, or name in unanswered -> page; browser errors and unanswered -> probe's closing check`

## Existing Capability Reuse Check

| Need | Existing Holder | Decision |
| --- | --- | --- |
| "Owes its release" | `retired` and `getRetiredRun` | Extend the answer, no third state |
| Whether a finish is under way | `AgentRunTermination.finishing` stays set after an accepted stop | Own flag; `finishing` answers another question |
| Shell answers | Copies in single probes; `probe-node-access.mjs` is about credentials | Create |
| Full screen | `fullScreenDouble.ts` reports at once, for component tests | Create a small one that reports a frame later |
| Place a menu beside another | `useMenuInBoundary`, `useAnchoredPopover` place whole menus | Keep; `openSubmenu` already measures the row |

## Target File Mapping

| Path | Change |
| --- | --- |
| `autobyteus-server-ts/src/agent-execution/domain/agent-run-termination.ts` | Modify: the flag |
| `autobyteus-server-ts/src/agent-execution/domain/agent-run.ts` | Modify: `isTerminating()` |
| `autobyteus-server-ts/src/agent-execution/runtime/agent-run-activation-registry.ts` | Modify: `getActiveRun`, `getRetiredRun`, `claim`, `snapshotForStop` |
| `autobyteus-server-ts/src/agent-execution/services/agent-run-manager.ts`, `src/agent-collaboration/execution/backends/configured-agent-execution-handle.ts` | Modify: one comment each |
| `autobyteus-server-ts/tests/unit/agent-execution/…` (registry, run termination) | Modify: AC-002; doubles get `isTerminating` |
| `autobyteus-server-ts/tests/e2e/projects/projects/background-step-stop-own-view.e2e.test.ts` | Keep |
| `autobyteus-web/components/chat/ChatModelMenu.vue` and its specs in `__tests__/run-settings/` | Modify |
| `autobyteus-web/tests/e2e/fixtures/app-shell-stub.mjs`, `full-screen.mjs` | Add |
| The probes above and their pages | Modify |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | Keep: nothing here contradicts them |

## Legacy Removal And Decommission

| Item | Replaced By |
| --- | --- |
| The repaired probes' own copies of shell answers | `app-shell-stub.mjs` |
| `HEADING_TOP` | The centering check |
| The side menu inside each runtime row | One side menu beside the list |

Backward compatibility: none kept.

## Concrete Examples

| Topic | Good | Avoided | Why |
| --- | --- | --- | --- |
| A read during a stop | "Not active" now, last events a moment later | Keep the attachments of a retired run a while longer | A timer where the run knows the answer |
| Unknown request in a probe | Fails: "unanswered: GetFileShares" | `{ data: {} }` for anything; a bare `ERR_CONNECTION_REFUSED` | The first hides the next real gap, the second doesn't name it |
| Side menu | Child of the menu, placed at the row's height | `Teleport` to the page | Outside clicks and focus go through `menuRef` |

## Change Sequence

1. Part B with its unit tests, then BSV.
2. The model menu with its component tests, then U03.
3. The two helpers, then the probes one by one, each with its planted fault (AC-005).
4. Part D.

## Key Tradeoffs

- With the stand-in, the browser's own full screen isn't tested in Chrome without a window. AC-006 also runs a browser that allows it.
- The shell helper doesn't notice a new question of the shell in advance. The probes fail then, with its name and one place to repair.
- The side menu's place is measured when it opens. If a runtime's availability arrives while it is open, it can sit a few pixels off its row until it is opened again.

## Design Walk

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001: read before, during and after the runtime ends | Pass | — |
| UC-001: stop fails (not accepted, or throws) | Pass | The flag ends with the attempt; a run whose runtime died meanwhile is retired by the next read, as today |
| UC-001: the node shuts down during the stop | Fixed | Without `snapshotForStop` the run would be missing from the shutdown; it is listed, and its finish is shared |
| UC-002 | Pass | No stop under way |
| UC-001: a stop fails while someone sends | Fixed (AR-005) | The run was handed out for release while still active; now only when its runtime has ended |
| UC-003: send during the stop | Pass | `releaseRetiredRun` waits for the shared finish; the claim comes after the removal |
| UC-003: claim without a release first | Pass | Refused as pending, as today |
| UC-004: keyboard to the last row, then its models | Pass | Focus scrolls the row in; then the side menu is placed from the row's place |
| UC-004: point at a runtime, cross other rows, enter its models | Fixed (AR-001) | The wait of a crossed row ended inside the side menu and swapped it; entering the side menu cancels it. Crossing an unavailable row closes the side menu at once, as today |
| UC-004: search, drill-in, locked, phone | Pass | Their elements don't change |
| UC-005: a probe's own answer for a shell operation | Pass | Registered later, asked first |
| UC-005: a new question of the window or of a component | Fixed (AR-003) | Everyone passed it on; now the helper, asked last, names it |
| UC-005: U03 on a list that scrolls | Fixed (AR-002) | Two assertions wanted what the target no longer has |

## Guidance For Implementation

- `evidence/background-step/prototype.patch` shows the idea and made BSV pass. Two things differ in the design: one flag set and cleared around the finish, and a run counts as owing its release only when it is no longer active.
- BSV: `RUN_AGY_FAILURE_E2E=1` with the scripted Antigravity.
- Running a probe: `evidence/probes/probe.sh` shows a cleared environment. Probes that start applications need `autobyteus-application-frontend-sdk` built.
- `extensions-page`: `--extensions-repo=<checkout>` with two versions of the package (2.0.2 is `9fc4543`, 2.0.1 is `0a3b2d6` in autobyteus-extensions). About 2 GB of downloads per run.
- U06 needs a Claude sign-in for tests, never the user's.
- One heavy run at a time on this Mac. Part A is being worked on in its own worktree; the two share no file.
- Report any later failure in a repaired probe (notes, R-1): cause first, then the table "Changed Assertions" if an assertion must change.
