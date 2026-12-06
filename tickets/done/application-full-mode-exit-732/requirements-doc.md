# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-002`
- Package identifier: `application-full-mode-exit-732`
- Request / ticket: autobyteus-732 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder; the founder also spoke directly in this conversation
- Requirements owner: Solution Designer
- Date: 2026-12-04
- Approved by and reference:
  - The founder decided every decision marked as his (DEC-002, DEC-003, DEC-004, DEC-012, DEC-013) by approving the Product Team's UI/UX design after its round 3 (2026-12-04: "okayyy. Yeah, you will send it to Solution Designer, ask Solution Designer to review", recorded in the approved `ui-ux-spec.md`). He settled DEC-014's scope in this conversation.
  - The Solution Designer approved the resulting requirements within that direction on 2026-12-04 (SR-002) and told the founder in this conversation. That includes DEC-015…DEC-017, the rules from the design reviews.
- Exact approved requirements baseline / solution revision: this document at SR-002
- Behavior-defining supplements and their approved versions: the Product Team's approved UI/UX package (spec and VIS-001…VIS-025) at design repository `autobyteus-web-design`, branch `personal` @ `b8408807` (design commits `bb21239b`, `d401f85a`; round 4 `7d78e078`, `baf0f62b`). `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-full-mode-exit-732/ui-ux-spec.md`

## Problem And Desired Outcome

- Problem: After "Enter application" the app fills the window and AutoByteus disappears. The only way back is an unlabeled round icon over the app's own header, then "Exit application" in a side panel (two clicks; the founder did not find it). Nothing shows that the app keeps running after he leaves, there is no direct way back in (he must pass the setup page and press Enter again, and the page restarts, losing unsaved text), and there is no way to stop an app at all. The setup page in front of the app is full of developer terms and technical data users do not understand. The agent runs an app starts are mixed into his own run list. The app's folder path is about 150 characters long and its agents work among the engine's own files.
- Affected actors: the AutoByteus user on desktop (and the same web shell in a desktop browser through remote access).
- Desired outcome (founder): use an application beside AutoByteus or in full screen, leave it at any time, and have it keep running (its jobs continue) until he explicitly stops it. Enter it again and find it as it was left. The application page shows only what is meaningful to users. The app's own agent runs stay out of his run list, and the app's folder is short.
- Observable definition of success: the probe "enter → use AutoByteus → enter again with a job still running → Stop" passes in the desktop app, and the screens match the founder-approved design.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | SCN-001 | Full mode hides AutoByteus; only an unlabeled round icon (top right, over the app) | The app opens beside the AutoByteus navigation under a slim bar that never covers it; Full screen (per visit) is the app alone with one floating AutoByteus button whose menu leads back | The app's page gets the rest of the area | R1 screenshot 03; approved design VIS-005, VIS-007, VIS-025 |
| BEH-002 | User | SCN-002 | Exit is behind the icon (2 clicks), labelled "Exit application" | Leaving is ordinary navigation (or "Back to AutoByteus" in the Full screen menu); it reads as leaving, not stopping | Normal AutoByteus returns at once | R1 04, 05 |
| BEH-003 | System | SCN-002, SCN-003 | Leaving keeps the backend and its job running | Same, now guaranteed by tests | Backend and job untouched by leaving | R1 |
| BEH-004 | User | SCN-003 | No sign that the app runs | Running row in the navigation, dot on the collapsed strip, chip on the card and page | — | R1 05, 06; VIS-001, VIS-019 |
| BEH-005 | User | SCN-004 | Re-entry goes through the setup page and Enter; the page restarts, unsaved text lost | One click back in; the page as left | Same backend, job continued | R1 07, 08 |
| BEH-006 | User | SCN-006 | "Reload application" reloads only the page | Same behavior, honest label "Reload page" | Backend not restarted | R1 `reload` |
| BEH-007 | User | SCN-005 | No current supported behavior (no Stop) | Explicit Stop, confirmed, that really stops the app | — | Code |
| BEH-008 | System | SCN-005 | A stopped backend is started again by the app's own events or tool calls | A user-stopped app stays stopped until the user enters it | On-demand start of apps the user did not stop | Code |
| BEH-009 | User | SCN-007 | Setup page shows developer notices, technical details, override/provenance tables; an agent chooser listing all of the user's agents; folder tabs "loaded workspaces / custom path" | Only the app, Enter/Stop, Agent activity, the app's agents by name with runtime/model/folder (Default or Custom), and the app's settings | Every setting a user can set today stays settable, except swapping in another agent where the app names its own (founder) | R1 02, 07; R2; founder |
| BEH-011 | User | SCN-003, SCN-009 | Runs an app started appear in the left run list among the user's own runs (founder's screenshot: two "Lead Radar — Find leads for this target…" rows); they can be typed into, deleted, and a new run started beside them | Not in the run list or Workspaces; listed under the app as Agent activity; opened read-only; a Settings switch shows them in the run history for debugging | Opening a run in the normal run view; the run's own stop | Founder screenshot 2026-12-04; source analysis in `product-design-request.md` |
| BEH-012 | System | SCN-008 | Each app's folder is named after its full application ID (`applications/bundle-app__<hex package source>__<hex app id>/`, ~150 characters); its `runtime` subfolder is the default workspace of every agent run the app starts and also holds the engine's `engine.lock` and `engine-status.json`; next to it are `db/` (the app's database) and `logs/` | `applications/<app id>/` (e.g. `applications/lead-radar/`), `-2`… only on a clash; agents work in their own `workspace` subfolder, apart from the engine's files and the app's data | The app's database, settings, logs and files; past runs still find their files | Founder 2026-12-04; `application-storage-paths.ts`, `create-application-orchestration-services.ts:162` (Read); folder listing (names only) |

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Founder / any AutoByteus user | Use an app and AutoByteus side by side | Leave and return freely; the app keeps working; stop it on purpose | Must never lose the app's work by leaving |
| Application authors (Lead Radar, Proofline) | Their backend runs their jobs | Backend never restarted by leaving or entering | No change to their apps or the SDK contract |
| Developer debugging an app | See the runs an app started | One switch lists them in the run history | Off by default |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | Enter an application (beside the navigation, or in Full screen) | SCN-001 |
| UC-002 | Leave the application for other AutoByteus work, leaving it running | SCN-002 |
| UC-003 | See which applications are running and enter one directly | SCN-003, SCN-004 |
| UC-004 | Stop an application explicitly | SCN-005 |
| UC-005 | Reload the application's page | SCN-006 |
| UC-006 | Open an application's page: set it up and enter (simplified); Configure while it runs | SCN-007 |
| UC-007 | An application's agents work in a short, readable folder; existing applications keep their data | SCN-008 |
| UC-008 | See what the agents an application started are doing, without them cluttering the run list | SCN-009 |

### Out Of Scope

- The applications themselves (Lead Radar, Proofline) and the Application SDK contracts.
- Starting applications automatically after an AutoByteus restart (today a restart stops every app backend; a running Lead Radar search is marked interrupted by Lead Radar). Recorded as a follow-up question (FU-732-01).
- Application package install/update/remove (Settings), and application reload/repair/quarantine (autobyteus-296). There is no new screen for removing an app; only the rule that a removed app's runs become ordinary history.
- Stopping a single run from Agent activity (the run view's own stop stays).
- The phone runtime: Applications are not offered there (`mobileFeatureGates.ts`); nothing changes for the phone.

### Non-Goals

- Keeping an app's page alive across a window reload or an AutoByteus restart (the backend state is what survives; the page opens fresh then).
- A limit on how many applications may run at once.

### Preserved Behavior Boundary

- BEH-003 preserved column; REQ-002; the setup values a user can set today (REQ-009), except the agent swap the founder removed; the app page sandbox and its handshake (autobyteus-39 isolation); per-window node binding (a window shows the apps of its own node); the internal-agents visibility rule (autobyteus-308) unchanged.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | An entered application shows in the main area beside the AutoByteus navigation, under a slim AutoByteus bar that never covers it. Enter (and the running row) always opens the app beside the navigation. The bar holds: the app's tile and name; "● N agents working" while its agents work (it opens Agent activity); a Full screen button; and a ⋯ menu with Agent activity, Configure, Reload page and Stop application. The bar has no "Running" word. Full screen, for that visit only (not remembered), shows the app alone: the navigation, the icon strip and the bar hide, the app's page fills the window, and AutoByteus is one floating button in the top-right corner (the product's earlier host-controls button, with a green dot while agents work; it covers the app's top-right corner, which the founder accepted). Its menu holds the app name, "● N agents working" (or "Agent activity"), Exit full screen, Back to AutoByteus, Configure, Reload page and Stop application. | BEH-001 | Must | Founder could not find the way back; round 3 chose beside-navigation; round 4 made Full screen the app alone | N/A | Founder (design rounds 3, 4); DEC-003 |
| REQ-002 | Leaving an application (any navigation, browser Back, "Back to AutoByteus" in the Full screen menu) never stops it: its backend process and its jobs keep running. | BEH-002, BEH-003 | Must | Founder's rule DEC-001 | R1 (already true) | DEC-001 |
| REQ-003 | "Back to AutoByteus" (Full screen menu) returns to the AutoByteus screen used before entering (the Applications page when there was none). | BEH-002 | Should | Natural "back" | N/A | DEC-005; design round 3 |
| REQ-004 | While away, the app's page stays alive in that window, so entering again shows it exactly as left (scroll, selection, typed text) and its live updates continued. | BEH-005 | Must | "finding it as left" | Browser keeps a hidden iframe running; to be proven in Electron (ASM-001) | DEC-002 |
| REQ-005 | Every running application is shown as running: a row with a green dot under Applications in the left navigation (bold while the app is shown; one click enters it), a dot on the collapsed icon strip, and on its Applications card and application page a "Running · N agents working" chip with Stop and Enter. The mark comes from the node, so it is right in every window of that node and after a window reload. | BEH-004 | Must | Visible "running" and a way back in | N/A | DEC-006, DEC-008 |
| REQ-006 | Entering a running application (its row, or Enter on its card or page) shows it at once, with no setup step and no starting state. | BEH-005 | Must | One-click return | N/A | DEC-007 |
| REQ-007 | "Stop application" (bar menu, card, application page) asks once: "Stop {{name}}?", saying how many working agents stop with it (none mentioned when none). On confirm it ends the app's agent and team runs and its backend, closes its page and removes its running marks; if the user was in the app, they land on the screen used before entering. A stopped app stays stopped (its own pending events or tool calls do not start it; this holds after an AutoByteus restart) until the user enters it again, which starts it fresh. The app's saved data is kept. | BEH-007, BEH-008 | Must | Founder: only Stop stops | Code read; to be proven | DEC-004 |
| REQ-008 | "Reload page" reloads only the app's page; the backend and its jobs keep running. | BEH-006 | Should | Honest label next to Stop | R1 | DEC-009 |
| REQ-009 | The application page shows only: a header (the app's icon, name and own one-line description, the running chip, Enter and, when running, Stop; the plain reason under Enter when it cannot be entered yet, including "Save or cancel your changes first."), Agent activity (when the app has runs), Agents, and Settings. Configure inside the entered app shows the same Agents and Settings.<br>**Agents:** each agent or team the app uses is shown by name with a tag ("comes with the app"); there is no chooser and no way to swap in another agent or team (founder). Slot names show as headings only when an app has two or more; the manifest's slot descriptions are not shown. Runtime and model are editable; a team's per-member models are folded away under "Different model for each member". Exceptions: (a) a slot whose app names no agent or team asks the user to choose one; (b) a saved choice of the user's own agent stays working, tagged "your earlier choice", with a one-way "Use the app's agent"; (c) a saved choice that no longer exists says so, with "Use the app's agent"; (d) an optional slot has an on/off switch.<br>**Folder** (for an agent, and for a team, wherever the app lets the folder be set): "Default folder" (the app's `workspace` folder, path shown) or "Custom folder" (a path field and, in the desktop app, Browse). A custom path that cannot be found shows "This folder can't be found." with "Use the default folder". The old "loaded workspaces" list is removed; saved paths keep working.<br>**Settings:** fields edit in place; a secret saves like any field (placeholder "Saved. Type to change it." or "Not set"). One Save/Cancel row appears only with unsaved changes. While the app runs, that row carries "Changes apply to {{name}}'s new work. Agents working now keep their current settings."; saved changes are used from the app's next work without a restart.<br>**Removed:** technical details, developer notices, the baseline/override/effective configuration tables, the "current selection" card, status codes, the separate entry box, "Details" in full mode. Every value a user can set today stays settable, except the agent swap the founder removed. The app manifest and SDK are unchanged. | BEH-009 | Must | Founder's request | Live config reads (Read: `application-handler-context-factory.ts`; Lead Radar, Proofline job code) | DEC-012, DEC-015 |
| REQ-010 | User-visible texts on the Applications page, the application page, the entered app, Agent activity, the app-run notice and the Settings "Applications" card are plain (no "iframe host", "runtime orchestration", "manifest", "execution resource", "host-managed", "slot", "loaded workspace" wording), in English and Chinese (zh-CN), as in the approved spec. The Settings card reads "Applications" / "Use applications on this node." | BEH-009 | Should | Founder: only what is meaningful to users | N/A | DEC-012 |
| REQ-011 | The agent and team runs an application started are not in the user's run history or Workspaces list, and the app's own default folder is not listed in Workspaces. They are listed under the app as **Agent activity** (bar count, ⋯ menu, application page), newest first: agent or team, status, time, and what it was asked. Status words follow one rule: Working (doing work now), Done (finished and waiting), Stopped (a stop ended it while working), Failed (ended with an error). "N agents working" counts Working only, and after Stop, Working rows become Stopped while Done rows stay Done.<br>Opening one shows the normal run view **read-only**, however it is opened (from Agent activity, from the run history, or from a link): the message box is replaced by "{{app}} runs this agent. Use {{app}} to change its work." with "Open {{app}}"; there is no "+" (new run); model settings are read-only; the run's own stop stays.<br>A Settings → Server Settings → Basics → Applications card switch "Show application runs" (off by default; disabled while Applications are off) lists them in the run history too. The app's folder is then listed under the app's name and tile, with no remove (×) and no "+". While the app is installed, its runs cannot be deleted (Archive is allowed). After an app is removed, its runs are ordinary history (listed, writable, deletable). A Custom folder the user chose is his own and stays listed; only the app's runs in it are hidden. | BEH-011 | Must | Founder's question 2026-12-04; the app owns these runs | Owning application recorded per run (Read) | DEC-013, DEC-016, DEC-017 |
| REQ-012 | An application's folder is `~/.autobyteus/server-data/applications/<the app's own id>/` (e.g. `lead-radar`); only when two installed packages use the same app id does the later one get `-2`, `-3`. The agent and team runs an application starts work by default in that folder's own `workspace` subfolder, which holds none of the engine's files or the app's data. | BEH-012 | Must | Founder: the long path "makes LLM easy to make mistake"; agents could overwrite the engine's and the app's files | N/A | Founder 2026-12-04 ("just in this ticket"); DEC-014 |
| REQ-013 | Existing installs move to the short folders once, when AutoByteus starts and before any application backend starts, without losing anything: the app's database, settings, logs and files are kept, and past runs that recorded the old folder still find their files. A second start changes nothing; a failed move leaves the app on its old folder, working, and says so. | BEH-012 | Must | The founder's own Lead Radar data lives in the old folder | To be proven on synthesized data (TESTING.md) | DEC-014 |

## Acceptance Criteria

| AC ID | Requirement IDs | Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Alternate / Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | BEH-001 / SCN-001 | Enter an app | The app shows in the main area beside the navigation; the bar shows tile, name, Full screen and ⋯ (and "● N agents working" when agents work); nothing overlays the app; Full screen hides navigation, strip and bar, the page fills the window and only the floating button shows, whose menu has Exit full screen and Back to AutoByteus; the next Enter opens beside the navigation again | Narrow window (390 px): strip kept, bar on one line (name truncates, count as "● N"); Full screen menu fits | Web component tests; probe screenshots |
| AC-002 | REQ-002, REQ-003 | BEH-002, BEH-003 / SCN-002 | App running a job; click another navigation item, or "Back to AutoByteus" in the Full screen menu | That screen shows; "Back to AutoByteus" leads to the screen used before entering; backend `startedAt` and worker unchanged; the job keeps counting | Browser Back does the same | Browser probe (job app), Electron isolated instance |
| AC-003 | REQ-005 | BEH-004 / SCN-003 | App running, user on another AutoByteus screen | Running row under Applications, dot on the collapsed strip, chip with Stop and Enter on card and page; after a window reload, and in a second window of the node, all still show it | An app whose backend failed shows no running mark | Probe; web tests |
| AC-004 | REQ-004, REQ-006 | BEH-005 / SCN-004 | From AC-003, click the app's row (or Enter on the card or page) | The app at once, no setup step and no starting state; the same page (same page id, typed text still there); the job continued; same backend | After a window reload: a new page connected to the same running backend, job continued | Probe |
| AC-005 | REQ-007, REQ-011 | BEH-007, BEH-008 / SCN-005 | App running with a job, one working and one done agent run; Stop application, confirm | The dialog names the 1 working agent; afterwards backend stopped, the app's runs ended, page closed, running marks gone everywhere; Agent activity shows the working run as Stopped and the done run as Done; an app event or tool call does not start it; Enter starts a new backend (new worker) and the app's saved data is still there | Cancel changes nothing; the stop mark survives an AutoByteus restart until Enter | Server E2E; probe |
| AC-006 | REQ-008 | BEH-006 / SCN-006 | Menu → Reload page | New page; same backend worker; job continued | — | Probe |
| AC-007 | REQ-009, REQ-010 | BEH-009 / SCN-007 | Open an app's page; change values; Configure while running | Only the listed sections; none of the removed items or wording; agent by name, no chooser; Default/Custom folder for agent and team; Enter disabled with the plain reason when setup is incomplete or changes are unsaved; the running note by Save only while running; saved agents/models/folder/settings are used by the app's next work without a restart | Rare agent-line cases (a)–(d) behave as listed; a missing custom folder shows the warning and "Use the default folder" | Web tests; server test of the saved launch configuration; probe screenshots (en, zh-CN) |
| AC-008 | REQ-001…REQ-008 | SCN-001…SCN-006 | Isolated desktop instance (Electron) of this build | Enter → use AutoByteus → enter again with a job still running (page as left) → Stop works | — | Isolated desktop instance probe (TESTING.md) |
| AC-009 | REQ-012 | BEH-012 / SCN-008 | Install and enter a new app; start an agent run and a team run from it | Its folder is `applications/<app id>/`; the runs' workspace is `applications/<app id>/workspace`; no engine file or app data is in it; a second package with the same app id gets `<app id>-2` | — | Server unit + E2E on a test node |
| AC-010 | REQ-013 | BEH-012 / SCN-008 | A test data root synthesized in the released layout (long folder, app database, settings, a past app run recording the old workspace path) | After start: the short folder holds the same database, settings and files; the app opens with its data; the past run's files open; a second start changes nothing | A failed move (e.g. target exists): the app keeps working on its old folder and the problem is reported | Migration tests on synthesized data, never real data (TESTING.md) |
| AC-011 | REQ-011 | BEH-011 / SCN-009 | An app has started runs; the user has his own runs | His run history and Workspaces show only his runs and folders; Agent activity lists the app's runs with the status rule; opening one shows the notice, no composer, no "+", read-only model settings, the run's stop; with "Show application runs" on, the app's folder appears under the app's name with its runs, without ×, "+" or delete on its runs | Switch disabled while Applications are off; after the app is removed its runs are ordinary history (listed, writable, deletable); a run in the user's own custom folder is hidden while the folder stays | Server run-history tests; web tests; probe |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor | Goal | Trigger / Entry Surface | Starting Condition | Steps | Expected Outcome | Alternate / Error | Validity | Evidence | Related IDs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | User | Use an app | Applications → app → Enter | App set up | Enter; optionally Full screen | App beside the navigation under the bar; "Starting {{name}}…" first when not running | Setup incomplete: Enter disabled with reason; backend fails: "{{name}} couldn't start" with Try again | Supported Normal Scenario | Founder; R1; VIS-004, VIS-014 | REQ-001, AC-001 |
| SCN-002 | User | User | Do something else in AutoByteus | Any navigation; "Back to AutoByteus" in the Full screen menu | App running, job running | Click | AutoByteus screen; app keeps running | Browser Back | Supported Normal Scenario | Founder | REQ-002, REQ-003, AC-002 |
| SCN-003 | User | User | See what is running | Left navigation, strip, Applications page | App running | Look | Running marks | Window reload; second window | Supported Normal Scenario | Founder; Task | REQ-005, AC-003 |
| SCN-004 | User | User | Return to the app | Running row / card or page Enter | App running | Click | App at once, page as left | After window reload: fresh page, same backend | Supported Normal Scenario | Founder | REQ-004, REQ-006, AC-004 |
| SCN-005 | User | User | Stop the app | Bar menu / card / page Stop | App running | Stop, confirm | App fully stopped until entered again | Cancel | Supported Normal Scenario | Founder ("only when you actually stop") | REQ-007, AC-005 |
| SCN-006 | User | User | Reload a stuck page | Bar menu | App running | Reload page | Fresh page, same backend | — | Supported Normal Scenario | R1 | REQ-008, AC-006 |
| SCN-007 | User | User | Set up an app and enter it; adjust it while it runs | Application page; ⋯ → Configure | Running or not | Change model, folder, settings; Save | Simple page; changes used by the app's next work | Incomplete setup; unsaved changes; missing custom folder | Supported Normal Scenario | Founder 2026-12-04 | REQ-009, REQ-010, AC-007 |
| SCN-008 | System | AutoByteus | Agents of an app write files reliably | App starts an agent run; AutoByteus starts after an upgrade | App installed | Run works in the app's short folder; an upgrade moves old folders once | Short paths; nothing lost | Move fails: old folder kept, reported | Supported Normal Scenario | Founder 2026-12-04 | REQ-012, REQ-013, AC-009, AC-010 |
| SCN-009 | User | User | See what an app's agents do, keep his own run list clean | Bar count / ⋯ Agent activity / application page; Settings switch | App has started runs | Open Agent activity; open a run | Read-only run view | Switch on: runs in run history under the app's folder; app removed: ordinary history | Supported Normal Scenario | Founder 2026-12-04 | REQ-011, AC-011 |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`
- Linked UI/UX specification (Product-owned, approved): `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-full-mode-exit-732/ui-ux-spec.md`; final references VIS-001…VIS-025 in `visual-references/` beside it; runnable reference per `ui-reference-runbook.md` (design repository `/Users/normy/autobyteus_org/autobyteus-web-design`, branch `personal` @ `b8408807`; source pin `autobyteus-web` `origin/personal@0ce9abfd1c`).
- Product ticket / design repository: `product-ticket.md` and `design-change-log.md` in the same folder; ticket closed and integrated by the Product Team 2026-12-04.
- UI/UX user-confirmation reference: the founder, 2026-12-04, after round 3: "okayyy. Yeah, you will send it to Solution Designer, ask Solution Designer to review."; round 4, 2026-12-05: "this seems much cleaner now. ask solution designer to validate the consistencies. if everythign works, then its one approval." (approved by the Solution Designer's review round 3) Solution Designer review rounds 1 and 2 are recorded in `product-design-request.md`, approved at round 2.
- Normative details: every visible detail in VIS-001…VIS-024 and the spec, except the content the spec marks illustrative (app names and descriptions, the synthetic app page, run texts, counts, times, paths other than the folder pattern) and its reference-only limits ("Offline" in the run view, `localStorage` standing in for node state).
- The Solution Designer's earlier `evidence/mockup/` is superseded and is history only.
- Required states: starting, running (with and without working agents), couldn't start, stopping, setup incomplete, unsaved changes, Stop confirmation, Agent activity empty, narrow window, Full screen.

## Quality And Non-Functional Requirements

| Quality ID | Related IDs | Area | Measurable Requirement | Conditions | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-006, AC-004 | Performance | Entering a running app with a live page shows it without a new page load (no bootstrap) | Desktop | Probe: same page id |
| QR-002 | REQ-001 | Accessibility | Bar buttons, menu and side panels follow the spec's keyboard rules (aria labels, `aria-pressed`, menu arrows/Esc, dialog focus) | — | Component tests |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `Yes`:
  - a per-application "stopped by the user" mark (REQ-007);
  - a server setting "Show application runs" (REQ-011);
  - every installed application's storage folder is renamed and its agents' default folder changes (REQ-012, REQ-013).
- Must be preserved:
  - the app's own data and settings through leave, enter, Stop and enter;
  - through the folder move, everything in the old folder (app database, platform state, logs, runtime files) and the files of past runs that recorded the old path;
  - users' saved launch choices, including custom folders and earlier agent choices.
- Constraints: the move runs only while no application backend runs (at startup); it is never run on real user data in tests; the founder sees the migration with the design (DEC-014).
- Acceptable loss: page-only state when the page is closed by Stop, a window reload or an AutoByteus restart.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| Application SDK page handshake | Unchanged; one page per entry kept alive | `ApplicationSurface.vue` | None expected |
| Application backend SDK context (`agentResources.requireRunnable`, `configuration.read`) | Unchanged; already live reads per call, which is what makes changes apply to new work | `application-handler-context-factory.ts` | None |
| Lead Radar v1.0.0 | Its searches end as "interrupted"/stopped when Stop ends its runs and backend | PTM | Wording of its own state is the app's |

## Supplemental Artifacts

| Artifact Path | Purpose | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- |
| `evidence/repro/application-full-mode-repro.mjs`, `evidence/repro/r1/`, `evidence/repro/r2-setup/` | Reproduction of today's behavior and setup page | BEH-001…009 | Done | Evidence |
| `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-full-mode-exit-732/ui-ux-spec.md` and `visual-references/` | Approved UI/UX (Product-owned) | REQ-001, REQ-003, REQ-005, REQ-007, REQ-009, REQ-010, REQ-011 | Approved | Part of approval basis |
| `product-design-request.md` | Request to the Product Team, DEC-013 source analysis, review rounds | DEC-002…004, DEC-012, DEC-013, DEC-015…017 | Done | Record |
| `evidence/mockup/` | Early recommendation pictures | — | Superseded | History |

## Assumptions

| Assumption ID | Assumption | Why | Validation | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | A hidden (not removed) iframe keeps running and keeps its state in Electron's Chromium | REQ-004 | Probe in Electron (AC-008) | Open |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | What does leaving mean? | Core model | Founder, 2026-12-04: "you get out of this application doesn't necessarily mean that the application is stopped completely"; "only when you actually stop the application … the application is not running" | Leave = keep running; only an explicit Stop stops; Enter again | Founder | Decided |
| DEC-002 | When the user leaves, is the app's page kept alive or reopened on return? | "As left" vs simpler | (a) keep alive; (b) reopen | (a) keep alive. Approved in the design (UXJ-001 step 5: "its page as left (typed text kept)") | Founder | Decided (design approval) |
| DEC-003 | What is the always-visible way back? | The founder's main pain | Bar with back button; keep the navigation; floating button | Founder's round 3: the app opens beside the navigation, so the navigation is the way out. Round 4: Full screen (per visit) is the app alone with one floating AutoByteus button whose menu has Exit full screen and Back to AutoByteus | Founder | Decided (design rounds 3, 4) |
| DEC-004 | What does Stop stop? | A Stop that does not stop | (a) backend + the app's runs, held stopped until Enter, confirmed; (b) backend only | (a), with the count of working agents in the dialog | Founder | Decided (design approval) |
| DEC-005 | Where does "Back to AutoByteus" lead? | Predictable back | Previous screen / Applications page | Previous AutoByteus screen (Applications when none) | Solution Designer | Decided |
| DEC-006 | Where is "running" shown? | Way back in | Navigation, strip, card, page, bar | All; the navigation row enters in one click | Solution Designer; design | Decided |
| DEC-007 | Re-entry path for a running app | One click | Straight in / setup page | Straight in; the setup stays reachable as Configure | Solution Designer | Decided |
| DEC-008 | Source of "running" | Truth across windows | Window memory / node | Node (backend status and the app's runs), so every window and a reload agree | Solution Designer | Decided |
| DEC-009 | "Reload application" label | It reloads only the page (R1) | Keep / rename | "Reload page" | Solution Designer | Decided |
| DEC-010 | Phone and remote | Same shell? | Phone runtime hides Applications; a desktop browser through remote access uses the same web shell | Phone: no change; remote desktop browser: same behavior (no Browse) | Solution Designer | Decided |
| DEC-011 | After an AutoByteus restart | Apps' backends end on restart today | Keep / auto-start | Keep today's behavior (not running until entered or started on demand, unless stopped by the user); auto-start proposed as FU-732-01 | Solution Designer | Decided |
| DEC-012 | What stays on the application page? | Founder: remove what users do not understand | Inventory of `ApplicationShell.vue`, `ApplicationLaunchSetupPanel.vue`, slot/team/agent editors, en strings | As REQ-009. The founder removed the agent swap ("application itself uses specified agent or agent teams. so there is no need to add 'use different agent'"), the folder tabs ("i think its default folder, and custom folder right?"; "why there is your folders. this is strange") and the slot descriptions (round 3) | Founder | Decided (design approval) |
| DEC-013 | Are the agent/team runs an application starts shown in the normal run list? | Founder: "do we really want to display the agent or agent team resource started by the application? … for end users" | As today / under the app / developer switch; precedent: internal agents hidden with "Show internal agents" (autobyteus-308) | Under the app as Agent activity, read-only, hidden from the run list by default, with "Show application runs" in the Settings Applications card (founder's suggestion) | Founder | Decided (design approval) |
| DEC-014 | Short application folders, in this ticket? | Moves existing user data (hard to undo) | Founder 2026-12-04: "its just one application … more than 10 would be really really rare"; "no need to be in follow up, just i this ticket" | Short folder `applications/<app id>/` (+`-2` on a clash), agents in its own `workspace` subfolder (founder asked why `workspace`: it keeps agents away from `db/`, `logs/` and the engine files), one-time move at startup that keeps past runs' files reachable. The migration mechanism is shown to the founder with the design (data contract first) | Founder (scope); migration mechanism delegated by the founder to the Solution Designer, 2026-12-05 ("you decide…") | Decided |
| DEC-015 | Do changes saved while an app runs apply at once or at its next start? | Configure inside a running app | Read: an app reads its agent setup (`requireRunnable`) and settings (`configuration.read`, `resolveSecret`) through live host calls in its job code (Lead Radar, Proofline) | They apply to its next work without a restart; agents already working keep what they started with. A note by Save says so while the app runs (Product placed it there) | Solution Designer | Decided |
| DEC-016 | What can be done to an app's run outside the app? | The app keeps records of its runs (bindings); Agent activity lists from them | A new run beside it would land in the app's hidden folder; deleting breaks Agent activity and what the app may read | Read-only however opened (no composer, no "+"); no delete while the app is installed (Archive allowed); the app's folder is listed only with the switch on, under the app's name, without × or "+"; after removal, ordinary history | Solution Designer | Decided |
| DEC-017 | What do the status words of Agent activity mean? | The count and Stop dialog must agree | — | Working / Done / Stopped / Failed as in REQ-011; the count is Working only; Stop turns Working into Stopped and leaves Done | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | AC IDs | Scenario IDs | Supplemental |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001 | AC-001, AC-008 | SCN-001 | VIS-004…007, VIS-018, VIS-021, VIS-025 |
| REQ-002 | UC-002 | BEH-002, BEH-003 | AC-002, AC-008 | SCN-002 | R1 |
| REQ-003 | UC-002 | BEH-002 | AC-002 | SCN-002 | VIS-025 |
| REQ-004 | UC-003 | BEH-005 | AC-004, AC-008 | SCN-004 | — |
| REQ-005 | UC-003 | BEH-004 | AC-003 | SCN-003 | VIS-001, VIS-003, VIS-019 |
| REQ-006 | UC-003 | BEH-005 | AC-004 | SCN-004 | — |
| REQ-007 | UC-004 | BEH-007, BEH-008 | AC-005, AC-008 | SCN-005 | VIS-010 |
| REQ-008 | UC-005 | BEH-006 | AC-006 | SCN-006 | VIS-006 |
| REQ-009 | UC-006 | BEH-009 | AC-007 | SCN-007 | VIS-002, VIS-009, VIS-015…017, VIS-020 |
| REQ-010 | UC-006 | BEH-009 | AC-007 | SCN-007 | VIS-012, VIS-022, VIS-023 |
| REQ-011 | UC-008 | BEH-011 | AC-005, AC-011 | SCN-009 | VIS-008, VIS-011, VIS-012, VIS-013, VIS-024 |
| REQ-012 | UC-007 | BEH-012 | AC-009 | SCN-008 | — |
| REQ-013 | UC-007 | BEH-012 | AC-010 | SCN-008 | — |

## Architecture Phase Input

- Scenarios SCN-001…SCN-009.
- Constraints: the app page stays sandboxed; per-window node binding; no SDK contract change; Electron renderer = same web app.
- Deferred to design:
  - the folder-move migration (repository migration conventions; data contract first);
  - where kept-alive pages live (beside the routes, in the layout's main area);
  - the running-apps read and its refresh;
  - the Stop route and the "stopped by the user" mark;
  - holding on-demand starts;
  - the app-run visibility rule in run history and Workspaces;
  - the read-only enforcement on the server side;
  - the status mapping from bindings and run state.
- Facts to verify: a hidden iframe keeps state in Electron; Stop racing an on-demand start.

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `Yes`
- Applicable UI/UX approval and final visual-reference basis are recorded: `Yes`
- Material assumptions and decisions are visible: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: none

### Approved Basis Ready For Design

- Approval recorded: `Yes` (Document Status)
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: none. The migration mechanism was shown to the founder (2026-12-05), who delegated the decision to the Solution Designer: "you decide, i think you understand the projects very well, you i think you can reasonable about the reasonable solutions" (design-spec, SR-003).
