# Requirements Document: the App Builder page

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-010 (requirements unchanged since SR-008)
- Package identifier: `autobyteus-1083-app-builder-page`
- Request / ticket: autobyteus-1083, from autobyteus-1077
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the user
- Requirements owner: Solution Designer. Date: 2027-01-02
- Approved by and reference: the user, 2027-01-02, in the Solution Designer's conversation: "Yeah. Okay, go ahead. Then you just want to
  prove it from my side as well." It answered three questions: the page as designed (rounds 2 to 7 of the review), DEC-004 for every
  application, and a beta release first when it is done (DEC-011). Basis: the running design at `ca8d5829`, this document's use cases,
  requirements and DEC-001 to DEC-008. Solution Designer, within that direction: DEC-009, DEC-010, DEC-012 to DEC-014, and the acceptance criteria
- SR-006, approved by the user's own words on 2027-01-02, after he tried the design: REQ-018 ("The soft engineering jumps from very top ... I think
  earlier we removed this effect") and REQ-019 ("normally when you click the row it will open, not just click the arrow"). The corrected design was
  checked by the Solution Designer, as he asked ("only after you verify that your UI is finally correct"). DEC-015, DEC-016: Solution Designer
- Authorities read: `references/requirements-engineering.md`, `references/ticket-scope.md`, `references/handoff.md`

## Problem And Desired Outcome

- **Problem:** the App Builder agent exists, but only somebody who knows its name finds it. Nothing shows which apps it built or how
  far they are, and the way from "it's ready" into the app leads over another page and a settings screen.
- **Desired outcome:** a page like Agent Builder, where somebody says which app they want, sees how far it is, opens it and comes back
  with the next wish.
- **Success:** a person who doesn't program gets from the menu to a running app, and later to a change of it, without an explanation.

## Use Cases

| UC ID | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) |
| --- | --- | --- | --- | --- | --- |
| UC-001 | Person opens App Builder in the left menu | Writes which app they want, sends -> a conversation with the App Builder | No model or sign-in: as in New chat | New | Only by choosing the agent in New chat |
| UC-002 | Person wants to change an app built for them | Picks it from their apps, says what should be different, sends | The app was removed meanwhile: it is no longer offered | New | Writes its name in a chat |
| UC-003 | Person wants to know how far an app is | Sees one line for each of their apps: what is being built, ready, or stopped | Status can't be read: the app is shown without the line | New | Asks the agent, or finds the Project |
| UC-004 | Person opens an app from the page or from the App Builder's message | One click -> the app | The app can't run: its page says why, as today | New | Applications page, then Enter |
| UC-005 | Person returns to a conversation with the App Builder | Opens it below the menu item; can delete it | As for Agent Builder's conversations | New | Listed among all runs |
| UC-006 | Person on a node without the App Builder opens the page | One sentence and the links to get the package | | New | |
| UC-007 | Person looks for an app on the Applications page | Finds the way to the App Builder there | | New | |
| UC-008 | Person opens any app whose setup is complete | Goes straight into it; settings stay reachable | Something missing, or the check can't be made: the app's page with the reason, as today | Changed (DEC-004) | `/applications/:id`, then Enter |
| UC-009 | Person uses Agent Builder | Same as current | | Passing through | `autobyteus-927` |
| UC-010 | Person talks to the App Builder in New chat, or on the phone | Same as current, and the app opens from the message there too | | Changed | |
| UC-011 | Person writes about an app whose work is still open | The words go into the conversation that handed the work out, also one begun in New chat; the field then offers no folder, approval or model | That conversation is gone: a new one. Not delivered: the words and files stay in the field, with the reason | New | Nothing leads there |
| UC-012 | Person deletes a conversation whose team still works | The question names the part; then conversation and team stop, the conversation goes, apps and Project stay | A stop or the deletion is refused: a message says so, the row stays | New | The server refuses to delete it while the team works |
| UC-013 | Person follows a working team | Sees the team and its members below the conversation in the menu, opens them, reads their messages, and sees the raised hand when one waits | | New for this page | Run list (Runs, Workspaces) |
| UC-014 | An app is installed, updated or removed while the page or a message with its link is open | List, state and link follow without a reload | | New | The web app reads its list again only after its own actions |
| UC-015 | Person changes the page with the keyboard or mouse in a low window | The menu row of the open page and the first row below it come into sight | After the person scrolled the menu, it stays | New | The open row can be out of sight |

### Rejected Or Unclear Scenarios

| Scenario | Why It Is Not A Use Case |
| --- | --- |
| The page shows percent done or time left | AutoByteus knows neither |
| The page shows the App Builder's steps, lists or questions as its own parts | The agent changes without an app release; he dropped this for Agent Builder (927, DEC-019, DEC-057) |

## Scope Guardrail

- **In scope:** the use cases above that are New or Changed.
- **Out of scope:** 1072 (publishing), 1074 (Windows), 1082 (no Node.js, npm, git), 1089 and 1090 (follow-ups of 1080). Showing an app
  that was not built in a Project on this page. Changes in how runs wake, stop or are deleted on the server.
- **Companion work, in the repository `autobyteus-agents`:** the App Builder writes the app link, uses the folder from the message, hands an
  open part to a new team when the earlier conversation is gone, and gets its avatar. The Agent Package Creator team does it; the Solution
  Designer gives it to them when this design has passed review. The page works without it, except for the button in the message.
- **Preserved:** UC-009; the settings of an application and its saved choices.
- **Prerequisites:** none found.

## Requirements

| ID | Requirement | UC | Source |
| --- | --- | --- | --- |
| REQ-001 | A menu item App Builder directly below Applications opens the page (DEC-008); it finds its agent by the category `app-builder` | UC-001, 006 | The Task, DEC-001 |
| REQ-002 | The page is New chat's page as in Agent Builder. Above the title it names the two ways: Create a new app, and Improve one by putting it into the field and saying what to add or change. The list of apps carries no text of its own | UC-001, 002 | DEC-001, DEC-002, DEC-007 |
| REQ-003 | The person's apps stand beside the field; each can be put into the field and opened | UC-002, 004 | DEC-002 |
| REQ-004 | Each of these apps says in one short line what is being built, that it is ready, or that the work stopped | UC-003 | DEC-003 |
| REQ-005 | The App Builder's message leads into the app with one click, on this page, in New chat and on the phone: alone in its paragraph as a button, in a sentence as a link, as plain text when the app is gone | UC-004, 010 | The Task: "a button in the chat that opens the finished app" |
| REQ-006 | Conversations with the App Builder stand below its menu item, like those of Agent Builder | UC-005 | DEC-001 |
| REQ-011 | While a team works on an open part, it stands under the conversation in the left menu, with its members and states, and opens from there, as in the run list | UC-003, 005 | The user, 2027-01-01 |
| REQ-012 | An App Builder conversation shows the rest the app shows for an agent that hands work to a team: the tab Messages, and the raised hand on the folded row when a member waits for the person | UC-003, 005 | Solution Designer, after REQ-011 |
| REQ-007 | The Applications page leads to the App Builder | UC-007 | Solution Designer |
| REQ-008 | Opening an app whose setup is complete goes straight into it; its settings stay easy to find | UC-008 | DEC-004 |
| REQ-013 | A wish for an app with open work goes into the conversation that handed the work out | UC-011 | Review round 1, approved with the design |
| REQ-014 | Deleting a conversation stops the team it gave an open part to, and the question says so | UC-012 | Review round 1, approved with the design |
| REQ-015 | The row and the heading of a conversation show working while its team works | UC-005, 013 | The approved design |
| REQ-016 | Installed apps that change reach every open window of this computer's AutoByteus by themselves | UC-014 | The user's idea, 2027-01-01 |
| REQ-017 | The menu keeps the open page's row and the first row below it in sight after a page change | UC-015 | The approved design |
| REQ-018 | In the rows below App Builder and Agent Builder nothing slides or drops in: unfolded rows stand in their place at once, folded ones are gone at once | UC-005, 009, 013 | The user, 2027-01-02; for the run list in autobyteus-390 |
| REQ-019 | A click on a conversation's row opens it and unfolds the rows below it; the arrow only folds and unfolds | UC-005, 013 | The user, 2027-01-02 |
| REQ-009 | Agent Builder behaves as before, except REQ-018 | UC-009 | |
| REQ-010 | English and Chinese, and narrow windows. The phone app does not offer the page, as with Agent Builder | all | Product rule; `mobileFeatureGates.ts` |

## Acceptance Criteria

Every criterion is checked in the built app with a real server; those marked **real app** also with an app the App Builder really made.

| ID | Criterion | REQ / UC |
| --- | --- | --- |
| AC-001 | The menu shows Agent Builder, Applications, App Builder, Projects in this order; App Builder opens its page. The phone app has no such item and no such page | REQ-001, 010 |
| AC-002 | On a node without the package the page names it and links to its import; with a package from before the App Builder it asks for the update. An existing conversation then shows the same in place of its field | UC-006 |
| AC-003 | A wish without an app starts a conversation with the App Builder; its row stands below App Builder and in no other list, also after a restart. Its title is the wish, or the app's name when an app was in the field | REQ-002, 006 |
| AC-004 | With an app in the field the App Builder receives the app's name and its exact folder. The chat shows `<Name>: <words>`, in an existing conversation only the words; neither shows the folder | DEC-006 |
| AC-005 | **real app** Two apps with the same name: the App Builder changes the one that was in the field | DEC-006 |
| AC-006 | The list holds exactly the apps installed from a folder that is a Project's folder, sorted by name; an app that lies inside the folder of another Project, a listed app and a file install are not in it. Above eight apps there is a search field | REQ-003 |
| AC-007 | Each line says Building with the part's title and the dot, Stopped with the title, Can't be opened (then no Open), Ready or New; no line when the Tasks can't be read. It changes by itself when a part starts, is done, or its team is stopped | REQ-004 |
| AC-008 | **real app** The button appears in the message when the App Builder wrote the link, and opens the app. In a sentence it is a link; after the app's removal the name is plain text; two installed apps with the same short id lead to the Applications page | REQ-005 |
| AC-009 | The same link opens the app in New chat and in the phone app | UC-010 |
| AC-010 | An app in the field whose work is open: the words and files go into the conversation that handed it out, which opens. An unsent text in that conversation stays. Offline: the words and files stay in the page's field | REQ-013 |
| AC-011 | That conversation was deleted, or is not one with the App Builder: a new conversation starts | REQ-013 |
| AC-012 | Delete with a working team: the question names the part; afterwards neither conversation nor team works, the row is gone, the app opens and its Project is unchanged, with the part still open. A refused stop leaves the row and says so | REQ-014 |
| AC-013 | A working team stands under the conversation with its members and states, folds, opens, can be stopped there; its messages are in the tab Messages; a member that waits raises the hand, on the folded row too. Row and heading show working while the team works | REQ-011, 012, 015 |
| AC-014 | `install:app` of a new app, of a new version and of a broken version, and a removal: list, Applications page and message link of an open window follow within 2 seconds, without a reload | REQ-016 |
| AC-015 | Open on a card, in the list and in a message goes straight into an app with nothing missing or one that runs; otherwise the app's page opens and says why. Nothing is started by the check | REQ-008 |
| AC-016 | Every card's menu starts with Settings, also in a window that may not install; its other entries are there as before. On a low card the menu opens upwards | REQ-008 |
| AC-017 | The words Enter and Configure no longer stand in the Applications texts, English and Chinese; the saved settings of an app are unchanged | REQ-008 |
| AC-018 | Agent Builder: its page, drafts, kept choices, earlier conversations, deletion and side panel behave as before (its existing tests pass with changes of names only) | REQ-009 |
| AC-019 | After each page change at 870x738 and 1100x640 the open row and the first row below it are in sight; after an own scroll the menu stays until the next page change | REQ-017 |
| AC-020 | The page has no cut-off or overlapping part at 1512x862, 870x738 and 1100x640, in English and Chinese, and looks like the approved design | REQ-010 |
| AC-021 | Measured in every frame after the click, App Builder and Agent Builder: unfold and fold by the arrow (first time and again, members shown too), fold and unfold the team's own arrow, a click on the row. Every row stands in its final place from the first frame it is shown, with its Task line when the answer was there before; for an Agent Builder team's first unfold 2 px are accepted. A finished part's row still fades in 200 ms. Workspaces, Projects and the Runs view are unchanged | REQ-018 |
| AC-022 | A click, and Enter, on the row of: a conversation that isn't open: it opens and is unfolded; one whose team or member is open: its own conversation opens, and it is unfolded; the one open itself: it folds or unfolds, and nothing else; without rows below: it opens, and its team stands unfolded when it comes. The arrow opens nothing. The Task line never folds | REQ-019 |
| AC-023 | An App Builder conversation: unfolded rows stay so on every page, for the next part's team, and in a narrow window after the menu was closed and opened. In a narrow window a click that opens closes the menu; one that folds or unfolds leaves it open. Without a click a conversation is folded: when begun, when a message from the main page leads into it, after a restart | REQ-019 |
| AC-024 | The row of the conversation open itself is the marked one, unfolded or not; while a member is open, the member's row is. A screen reader hears from the row whether it is unfolded | REQ-019 |

## Decisions

| ID | Question | Reasoning And Recommendation | Status |
| --- | --- | --- | --- |
| DEC-001 | Own page or part of Applications? | He asked for it "like earlier we created this agent builder". A sibling in the menu is found at once and needs no new learning; Applications leads to it | Decided, told to the user 2027-01-01 |
| DEC-002 | What stands beside the field? | In Agent Builder the things he can improve stand there; here these are his apps | Decided, told to the user 2027-01-01 |
| DEC-003 | Show how far an app is? | A feature takes one to five hours. Task titles and states are known data and not the agent's method, so the page stays independent of the agent | Decided, told to the user 2027-01-01 |
| DEC-004 | Skip the page before an app when nothing is missing? | It was the one hurdle in the live test (`autobyteus-1080`), but it concerns all applications and an approved design (732, 774). Recommended: skip it | Yes, for every application: the user, 2027-01-02 |
| DEC-005 | How does the page know which Project belongs to an app? | The App Builder gives the Project the app's folder; AutoByteus runs the app from that folder. The server knows both and can answer it | Decided; the contract belongs to the design |
| DEC-006 | What does the App Builder get when an app is put into the field? | The name alone is not safe: two apps can share it, or one can be renamed. The message carries the app's name and its folder (the workspace of its Project); `list_projects` returns each Project's folders, so the App Builder finds the right one by an exact match. The chat shows the name | The user, 2027-01-02, with the design |
| DEC-007 | Which text stands on the page? | First the big words Build and Change went, with a line above the apps instead. He then found that line not clean and wants the words back with a better text: "create a new application or ... continue to develop an application. Drag and drop and tell the feature you want to implement". So Create and Continue. On 2027-01-02 he asked whether Continue is a good word: Improve is clearer, fits finished apps, and stands on Agent Builder's page too; the text covers changes as well as new features. Now: "Improve / Drag and drop one of your apps. / Say what to add or change." (改进 / 把你的应用拖进来， / 说说想加什么、改什么。) | The user, 2027-01-01; Improve: 2027-01-02, "Yes, use the improve. I like your wording." |
| DEC-008 | Where does App Builder stand in the menu? | Below Applications, as Agent Builder stands below agents, teams and orgs. Applications and App Builder move above Projects, so that the builder and its conversations stay in sight; Projects comes after them | The user, 2027-01-01: "the app builder menu item should be under applications, right?". Moving both above Projects: Solution Designer, told to the user |
| DEC-009 | Do the shared parts treat Agent Builder's conversations the same? | The rows of a handed-out run, the working state and the stop on delete follow from one rule for both pages. Agent Builder's own builder is a team, so nothing changes for it; a builder that is a single agent and hands work out gains what the run lists already show. Two rules would be more code and a gap | Solution Designer, 2027-01-02 |
| DEC-010 | Which words stand when the model is missing or its runtime is off? | The ones New chat uses. The prototype's shortened reason "its runtime can't be used" would be untrue for a missing model | Solution Designer, 2027-01-02 |
| DEC-011 | Which release? | A beta first, then he looks at it | The user, 2027-01-02. A stable release needs his word |
| DEC-012 | Which app does a link with a short id mean? | The app built in a folder before one that was installed from the list or a file, since the App Builder writes the link. Two of the same kind: the Applications page, rather than a guess | Solution Designer, 2027-01-02 |
| DEC-013 | An app that is installed but has no Project yet? | It is not in the list for the seconds until the App Builder creates the Project. Otherwise every folder install of a developer would be taken for an app to continue, without a board to show | Solution Designer, 2027-01-02 |
| DEC-014 | The app is in the field and the message could not be delivered? | In an existing conversation the page keeps words, files and app. In a new one the words with the app's name come back to that conversation's field, without the folder; the App Builder then finds the app by its name, as today | Solution Designer, 2027-01-02 |
| DEC-015 | What does a click on the conversation that is already open do? | It folds or unfolds, as a team's row in the run lists does. Nothing else is left for it to do, and in a narrow window the menu stays so that he sees it | Solution Designer, 2027-01-02, told to the user |
| DEC-016 | Do the members fade when the team's own arrow folds them, as in the run list? | No: folding hides at once everywhere in these rows. The fade belongs to a part that is finished | Solution Designer, 2027-01-02 |
| DEC-017 | The Mac is under load (21 to 50 on 10 cores) and the desktop build is heavy. Which evidence? (API-REV-001) | No criterion is dropped and no risk accepted. Now: everything the page shows against the built server, in a browser, one probe at a time. Later: one desktop build for this Mac only, limited, for what only the packaged app proves. Seen at 08:34: the load is the user's video call, Spotlight and his Docker node, not test runs; waiting alone may not end it, and a build during his call would disturb him | Solution Designer, 2027-01-02, told to the user |

## Data Continuity

No stored data is changed or migrated. One new file records which conversations were started on this page; Agent Builder's file stays as
it is. An older AutoByteus ignores the new file and lists these conversations among all runs. The apps' saved settings stay as they are.

## Supplements

| Path | Purpose | Status |
| --- | --- | --- |
| `product-design-request.md` | Brief to the Product Team | Sent 2027-01-01 |
| `design-review-1.md`, `design-review-2.md` | The Solution Designer's review of the page, rounds 1 to 7 | Passed 2027-01-01 |
| `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/app-builder-page-1083/ui-ux-spec.md` (pictures beside it; running code: `/Users/normy/autobyteus_org/autobyteus-web-design`, `personal` at `5abfcb0d`, design unchanged since `ca8d5829`) | The approved design: look, texts, behavior | Product Team; approved by the user on 2027-01-02 |
