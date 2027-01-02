# Investigation Notes: the App Builder page (autobyteus-1083)

- Worktree and branch: `codex/autobyteus-1083-app-builder-page`, base `origin/personal` at `6db0e7a26c` (first facts read at `11cfd092e6`); finalization target `personal`.
- Earlier evidence: `autobyteus-1077` (investigation), and the live test of the agent in `autobyteus-agents/tickets/done/app-builder`.
- Product Team: `product_team_2580114e5a9d47c7808a740106660ce0`, filed under autobyteus-1077.
- Status: complete for the design, 2027-01-02. How established: read in the code unless a line says "run".

## Facts

| Source | Finding | Meaning |
| --- | --- | --- |
| `autobyteus-web/stores/agentBuilderStore.ts` | Finds builders by category; about 1,130 lines of page parts and stores belong to Agent Builder | A second builder page should share these parts, not copy them |
| About 20 files outside them name Agent Builder (run lists, run stores, navigation, tabs, launch service, phone gates) | Agent Builder's conversations are kept apart from other runs in each of them | The main design question: one rule for "conversations of a builder page" |
| `graphql/queries/applicationQueries.ts` | An app has id, package, name, description and icon; its folder is not given to the page | New data from the server |
| `application-package-registry-snapshot.ts` (`packageRootPath`) | The server knows the folder of an app's package | Source for it |
| `graphql/queries/projectQueries.ts`, `projectTaskQueries.ts` | A Project has its folders; a Task has title, state, dependencies, and its team's state | The line per app can be built from it |
| `app-building/SKILL.md` section 1 | The Project's workspace is `<app-id>/app`, the folder the app is installed from | Link between the two |
| `composables/useApplicationEntry.ts` | One way into an app: route with `view=app` after `host.enter` | The link in the chat and "Open" use it |
| `utils/application/applicationSetupGate.ts` | Enter is allowed only when the setup is complete, otherwise with a reason | The same check decides whether the page before the app can be skipped |
| `grep` for `autobyteus://` in `autobyteus-web` | No link from a message into an app | New |

| `autobyteus-application-devkit/src/config/application-devkit-config.ts` line 99 | An app is installed from `dist/importable-package` inside its project by default | First idea: match by "lies inside the Project's folder". Replaced, see "Contract check" |
| `autobyteus-web/utils/mobileFeatureGates.ts` line 55 | The phone app does not offer Agent Builder | The App Builder page follows it: narrow desktop windows yes, phone app no |

## Unknowns

- Settled: an app is installed about a minute before its Project exists. It appears in the list with its Project; the button works before that.

## The Open button in a message (his question, 2027-01-01)

- Messages are Markdown. A click on a link without `http` is already caught by `MarkdownRenderer.vue` (lines 174 to 190) and does
  not leave the app. `useApplicationEntry.ts` enters an app by its id. The preview joins the two in `composables/useAppLinks.ts`
  (39 lines). Read in the code; only the preview was run.
- **The real id of an app is not its short id.** `buildCanonicalApplicationId` makes `bundle-app__<hex of the package id>__<hex of the
  app id>`, and the package id of a local app holds its whole folder path. The agent must not have to write that. It knows the short id
  (`vocabulary-trainer`), which it chose itself. So the link carries the short id, and AutoByteus finds the installed app to it. What
  happens when two installed apps share a short id is for the contract in the design.
- **The web app does not learn of an app installed from the terminal.** `install:app` asks the server over its local socket; no
  event reaches the web app, which reads its list again only on the Applications page and after its own actions (every caller of
  `fetchApplications`). So a link to an app that is not in the list must read the list again before it counts the app as gone, and the
  App Builder's list must do so when its conversation reports an app. Otherwise the button of a new app would be plain text.
- What triggers the button is the App Builder's message, not the install command: it reads the command's answer
  (`Installed "<name>" in AutoByteus`, or an error) and writes the link only after the first.
- **Better than reading again when a link is unknown (his idea, 2027-01-01):** the server tells the window that the installed apps
  changed, and the window reads its list again. The server already has such feeds on one shared base (`utils/change-feed-hub.ts`):
  `/ws/projects`, `/ws/agent-package-definitions`, `/ws/applications/running`. None tells about installed apps. An event for them keeps
  the App Builder's list, the Applications page and the button right, whoever installs, updates or removes an app. Direction for the
  design; whether a feed of its own or a message on an existing one is decided there.

Settled in the design: a field on `/ws/applications/running`, raised where the catalog changes.

## Architecture findings, 2027-01-02

| Source | Finding |
| --- | --- |
| `application-bundles/services/application-bundle-service.ts:317` | `commitPreparedCatalogSlice` is the only change of the catalog after its first read; its only caller is `application-catalog-transition-service.ts:239`. Install, new version, refused version, removal and rollback pass it |
| `application-packages/.../ApplicationPackageCommandService.announceDefinitionChanges` | Comes after the commit and is skipped when a later step throws: not a safe source |
| `application-orchestration/services/running-applications-feed.ts` | Sends its whole message to all windows and the phone when it differs from the last |
| `application-bundles/domain/*` | Runnable and refused apps both know package folder and short id |
| `projects/services/task-root-view-builder.ts`, `types/project.ts` (`TaskRootView`) | An open Task carries its worker's run, state, whether its assignment is closed, and who handed it out |
| `projects/services/task-assignment-eligibility.ts:57` | An open Task may go to a new team; only a missing or closed one is refused |
| `collaboration_model.md` CM-5, CM-7, CM-13; `DelegatedWorkGuard` | Related messages can wake a stopped run; stopping a run stops nothing it delegated; a run is not deleted while a delegated one works |
| `stores/delegatedLaunchDraftStore.ts:307` | The stop of a delegated row, usable from the deletion |
| `stores/agentRunStore.ts:216-245`, `services/runSubmission/localUserSubmission.ts` | `draft: null` leaves the conversation's own text alone and throws to the sender; attachments are dropped in that case today |
| Run history | The newest six ordinary runs per agent and folder are listed; runs of builder pages and waiting runs always |
| `useMarkdownSegments.ts`, `decorateInlineTokens` | In conversations an absolute path becomes a file action first |
| `middleware/mobileFeatureGate.global.ts:18` | The phone turns every `/applications/...` into its list of apps |
| `stores/projectTaskStore.ts:147-162` | A loaded Task list is not read again by itself; the Project feed reads it again when it connects. The feed runs only while held |
| `composables/runHistory/useRunHistorySectionLoad.ts` | Only the left menu's run section (and the phone shell) reads the run history |
| `stores/runTreeStore.ts`, `hold` | Delegated rows and their states are there only for held trees |
| `docs/agent_execution_architecture.md`, "Task closure" | A closed part's team leaves the tree; an open member hands over to the run's own agent |

## Contract check (run, 2027-01-02)

`node contract-check.mjs` in this folder; it reads this repository and writes only to a temporary folder. It tests the rules, not product code.

- Project folder: right for both built apps in `applications/`, never the repository's root; eight made-up cases, among them spaces, a deep
  output folder, a worktree beside it, an unpacked package and a broken `application.json` (none).
- Note: twelve round trips, four ordinary texts untouched, also with the server's mention note behind it.
- Short id: five cases (full id, one, several, built before unpacked, none).

Not run, only read: the event, the deletion order, sending into an existing conversation, and whether the App Builder keeps to the link's form.
The implementation and the real-app check prove them.

## Supplements

| Path | Purpose | Owner | Status |
| --- | --- | --- | --- |
| `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/app-builder-page-1083/ui-ux-spec.md` | Approved design | Product Team | Approved 2027-01-02 |
| `/Users/normy/autobyteus_org/autobyteus-web-design/public/prototype-assets/app-builder-avatar.png` | The App Builder's picture, for `autobyteus-agents` | Product Team | Approved with it |
| `contract-check.mjs` | Check of the data contract | Solution Designer | Evidence |
| `design-review-1.md`, `design-review-2.md` | Review of the design rounds | Solution Designer | History |
| `product-design-request.md` | Brief to the Product Team | Solution Designer | History |
