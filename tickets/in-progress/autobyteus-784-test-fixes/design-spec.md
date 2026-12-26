# Design Spec: background step view, browser probes, phone probe (autobyteus-784, parts B, C, D)

## Solution And Approval Basis

- Current solution revision ID: `SR-002`
- Approved requirements baseline: `requirements-doc.md` at SR-001, approved by the Solution Designer within the direction, user informed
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
| Being stopped, runtime still active | the run (as today) | the run (new) | refused: already active | listed |
| Being stopped, runtime ended | **none, and nothing is released** (today: retired) | **the run** | refused: previous release pending (as today after the retirement) | **listed** (as today, as a retired run) |
| Not active, no stop under way | none, retired (as today) | the run | refused: pending | retired, then listed on the next call (as today) |

"Being stopped" begins when a committed stop starts to end the runtime and is over when that attempt ended, with any result. After a failed stop the run is judged by `isActive()` again, as today.

```text
AgentRunTermination (existing, modified)
- Now: owns prepare, commit, finish and their retries
- After: also knows whether a finish is under way (true from the start of finishCommittedTerminationOnce until it returns or throws)

AgentRun (existing, modified)
- After: answers `isTerminating()` from its termination

AgentRunActivationRegistry (existing, modified)
- Now: owns published, pending and retired runs
- After: a published run that is terminating is not retired by a read; it counts as a run that owes its release
- Does not own: when a stop is over
```

`AgentRunManager.releaseRetiredRun` needs no change: `releaseExactRun` ends in the same `finish`, and a finish under way is shared. Its comment "never touches a published run" becomes "a published run only while it is being stopped".

**DS-001 (primary):** `Task DONE or Stop -> AgentRunManager -> AgentRunTermination.finish -> backend ends -> event queue: steps ended, offline -> stream -> viewer -> registry.removeIfCurrent(explicit_termination)`

**DS-002 (a read beside it):** `getAgentRunResumeConfig -> status projection -> AgentRunManager.getActiveRun -> registry -> run.isActive, run.isTerminating`

**DS-003:** `restore -> releaseRetiredRun -> getRetiredRun -> the shared finish -> removal -> claim`

A read between the end of the finish and the removal still retires the run. All events are out by then, and the removal finds it among the retired, as today.

## Part C: The Model Menu

`ChatModelMenu.vue`, browsing form only.

- The list element always scrolls (`overflow-y-auto`, `min-h-0`). The 22 rem limit stays for search and drill-in; browsing uses the menu's own limit.
- The side menu leaves the `v-for` and becomes one element after the list, inside the menu root (so focus, outside click and keys keep working through `menuRef`). It is shown for `submenuRuntime`, placed left or right of the menu root as `flyoutSide` says, with its bottom edge at the row's bottom plus the overhang, measured in `openSubmenu` where the row is measured already.
- Scrolling the list closes the side menu: its row has moved.
- The side menu names its runtime in a data attribute. The probe's and the component tests' selectors that find it inside the row use that.
- The comment "must not clip the side submenu (so the menu root has no overflow)" is rewritten to what is true then.

## Part C: The Probes

```text
tests/e2e/fixtures/app-shell-stub.mjs (planned)
- Decides: what a node with nothing in it answers to the app shell
- Answers: `answerAppShell(contextOrPage)` registers: GET /rest/health, GET /rest/voice-input; the sockets /ws/agent-package-definitions,
  /ws/update-notifications, /ws/applications/running, /ws/run-status; the shell's GraphQL operations
- Leaves to others: everything it doesn't know, with `route.fallback()`
- Used by: the probes repaired here

tests/e2e/fixtures/full-screen.mjs (planned)
- Decides: whether this browser allows full screen, by asking once on a blank page of its own after a real click
- Answers: `provideFullScreen(browser, context)` -> 'browser' or 'stand-in'; the stand-in is an init script for the top window
- Used by: application-header-and-links, application-full-mode
```

**Shell helper**

- Playwright asks the route registered last first. The helper is registered first; a probe's own routes come later, win, and pass on with `route.fallback()` what they don't know.
- A request nobody knows stays an error, as today: the probe's own handler names it, or it runs into the closed port or the fixture server's 404 and the console error fails the probe. The helper never answers "empty" to an unknown operation.
- The shell's operations are the ones the notes' table lists as app-wide. Take each one's fields from the web app's own query document. An operation that belongs to the probe's subject (`GetRunTree`, `CollaborationParticipantMessages`, the run with `application`) stays in the probe; `fixtures/run-tree.mjs` exists for run trees.
- Copies that a repaired probe had for the same questions are removed from it. Probes that pass today aren't touched.

**Full screen:** the stand-in sets `document.fullscreenElement` and fires `fullscreenchange` in the next animation frame, on entering and on leaving, as a browser does (D-3). The probe writes the answer into its result. In the browser case nothing is replaced.

**Single probes**

| Probe | Change |
| --- | --- |
| `projects/projects-primary-navigation` | "Integrations" after "Nodes"; the phone's filter leaves it out |
| `composer/composer-mention-discoverability` and its page | The page's snapshot reports the queue; B03 as in the table |
| `conversation-view/system-instruction-activity` | SI-001A, SI-001B as in the table |
| `collaboration/task-agent-sibling-sidebar` | `application` in its run data |
| `workspaces/workspaces-sidebar-dock` | Shell helper; its two own operations |
| `codex-runtime/codex-command-failure-detail`, `teams/agent-team-detail`, `conversation-view/notice-row-presentation`, `conversation-view/interrupt-result-presentation`, `run-settings/fresh-run-auto-approval`, `orgs/agent-org-draft-retention`, `run-history/run-expand-motion`, `teams/team-group-icon` | Shell helper |
| `user-files/diagram-zoom-viewer` | After opening: wait until the close button has the focus and two animation frames have passed. After closing: wait until the opener has the focus. Both in the probe's own open and close helpers |
| `composer/chat-composer-menus-open-upward` | U01: free space above the group equals that below it, at all four sizes; the two numbers go. U03: new selector |
| `app-pages/application-header-and-links` | Full-screen helper; the older SDK is the newest `application-sdk-v*` tag whose two source folders don't contain `ui.open-link`, `--released-sdk-ref` still wins; closing check as in the table; names and comments say "an SDK from before autobyteus-749" |
| `app-pages/application-full-mode` | Full-screen helper; FM-01 |
| `user-files/search-pdf-preview` | Creates `data` first |
| `phone/mobile-accounts-902-cases` | Teardown: contexts and browsers, then the relay, then the node |
| `extensions/extensions-page` | R3: before "Download", wait until the settings frame's place and size are the same in three looks 100 ms apart |
| `run-settings/existing-run-model-config` | Keep; AC-004 only proves it |

**DS-005:** `probe -> Nuxt page -> shell asks -> probe's route or helper -> page; browser errors and unknown requests -> probe's closing check`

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
| `autobyteus-server-ts/src/agent-execution/services/agent-run-manager.ts` | Modify: one comment |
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
| Unknown request in a probe | Fails, with its name | `{ data: {} }` for anything | It would hide the next real gap |
| Side menu | Child of the menu, placed at the row's height | `Teleport` to the page | Outside clicks and focus go through `menuRef` |

## Change Sequence

1. Part B with its unit tests, then BSV.
2. The model menu with its component tests, then U03.
3. The two helpers, then the probes one by one, each with its planted fault (AC-005).
4. Part D.

## Key Tradeoffs

- With the stand-in, the browser's own full screen isn't tested in Chrome without a window. AC-006 also runs a browser that allows it.
- The shell helper doesn't notice a new question of the shell in advance. The probes fail then, in one place to repair.

## Design Walk

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001: read before, during and after the runtime ends | Pass | — |
| UC-001: stop fails (not accepted, or throws) | Pass | The flag ends with the attempt; a run whose runtime died meanwhile is retired by the next read, as today |
| UC-001: the node shuts down during the stop | Fixed | Without `snapshotForStop` the run would be missing from the shutdown; it is listed, and its finish is shared |
| UC-002 | Pass | No stop under way |
| UC-003: send during the stop | Pass | `releaseRetiredRun` waits for the shared finish; the claim comes after the removal |
| UC-003: claim without a release first | Pass | Refused as pending, as today |
| UC-004: keyboard to the last row, then its models | Pass | Focus scrolls the row in; then the side menu is placed from the row's place |
| UC-004: search, drill-in, locked, phone | Pass | Their elements don't change |
| UC-005: a probe's own answer for a shell operation | Pass | Registered later, asked first |

## Guidance For Implementation

- `evidence/background-step/prototype.patch` works; write it cleaner than that (one flag set and cleared around the finish).
- BSV: `RUN_AGY_FAILURE_E2E=1` with the scripted Antigravity.
- Running a probe: `evidence/probes/probe.sh` shows a cleared environment. Probes that start applications need `autobyteus-application-frontend-sdk` built.
- `extensions-page`: `--extensions-repo=<checkout>` with two versions of the package (2.0.2 is `9fc4543`, 2.0.1 is `0a3b2d6` in autobyteus-extensions). About 2 GB of downloads per run.
- U06 needs a Claude sign-in for tests, never the user's.
- One heavy run at a time on this Mac. Part A is being worked on in its own worktree; the two share no file.
- Report any later failure in a repaired probe (notes, R-1): cause first, then the table "Changed Assertions" if an assertion must change.
