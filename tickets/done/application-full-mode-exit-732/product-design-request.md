# Product Design Request — autobyteus-732 (application full mode)

- Classification: `Product Design Requested`, purpose `New Request`
- From: Solution Designer (Software Engineering Team), package `application-full-mode-exit-732`, SR-001
- Requested by: the founder, in the Solution Designer's conversation, 2026-12-04: "lets first work on the UI design" → asked who: "product team".
- Ticket: autobyteus-732 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a` (delegated by `/project_task_manager`)
- Worktree (read-only for you; code is AutoByteus `personal` at `0ce9abfd1c`): `/Users/normy/autobyteus_org/autobyteus-worktrees/application-full-mode-exit-732`

## The founder's requested outcome, in his words

1. (Task, with screenshot `13.png`) "when I enter the custom app … I cannot come back to use my AutoByteus itself. What I actually assume I want is that the user can enter full application mode, but can also EXIT, and the user can also LEAVE THE APPLICATION RUNNING and ENTER AGAIN."
2. (2026-12-04) "when you launch one application … you can keep the application running, but only when you actually stop the application then … the application is not running. But then you can just enter the application again in general. … you get out of this application doesn't necessarily mean that the application is stopped completely."
3. (2026-12-04, with a picture of the "Show technical details" box) "the application configuration page should be simplified quite a lot because it contains so much stuff that users don't understand. It contains a lot of technical details … Do we really need that? … the UI should only contain the stuff … meaningful for the users."
4. (2026-12-04) "lets first work on the UI design" — the UI is designed and approved before the technical design.

## What the design must answer (the founder's open decisions)

| ID | Decision | Solution Designer's recommendation (a starting point, not a constraint) |
| --- | --- | --- |
| DEC-002 | While the user is away, is the app's page kept alive (exactly as left, unsaved text kept) or reopened on return? | Keep alive |
| DEC-003 | The always-visible way back to AutoByteus in full mode | A slim AutoByteus bar above the app: "← AutoByteus", app name, "Running", a ⋯ menu (Configure, Reload page, Stop application); never covering the app |
| DEC-004 | What Stop does and how it is confirmed | Confirm, then end the app's agent runs and its backend; saved data stays; stays stopped until entered again |
| DEC-012 | What stays on the application page (before entering) and in Configure inside full mode | The app (icon, name, description), Enter (and Stop when running), plain reason when it cannot be entered, the agents it uses (team/agent choice, runtime, model, folder; per-member models folded away), its settings. Remove technical details, developer notices, the baseline/override/effective tables, the "current selection" card, status codes, the separate entry box |

Also in scope for the design: where "running" is shown (left navigation under Applications, one click enters; the Applications card with Enter/Stop), plain wording on the Applications page, the application page and full mode (English and Chinese), and the states: running, not running, starting, backend failed, setup incomplete, Stop confirmation, narrow window.

## Addition (founder, 2026-12-04, with a screenshot of the left run list)

"also do we really want to display the agent or agent team resource started by the application? i think if there is one configuration, normally when developers they want to show it right? but for end users. any ideas?" His screenshot: two "LR Lead Radar — Find leads for this target: autoby… 1h" rows (grey dot) in the left run list, among his own runs.

| ID | Decision | Solution Designer's recommendation (starting point) |
| --- | --- | --- |
| DEC-013 | Where the agent/team runs an application starts are shown | Not in the normal run list or chats. Under the application: the running mark can say "2 agents working"; an "Agent activity" item in the app's ⋯ menu (and on its card) lists the runs it started with status and opens each in the normal run view (transparency about credits and tools, and what developers need). Stop ends exactly those runs. No separate developer switch |

### Source analysis for DEC-013 (Solution Designer, 2026-12-04; Read, not run)

- **Why they appear.** The left run list comes from `listWorkspaceRunHistory` (`autobyteus-server-ts/src/run-history/services/workspace-run-history-service.ts`). Its row rule `listed()` already hides two kinds of runs: a run delegated from another run (shown under its parent) and a peer run whose Task closed. Nothing hides a run an application started, so Lead Radar's search runs are listed like the user's own, grouped by their folder (by default the application's own runtime folder) and named after the agent ("Lead Radar"), with the app's prompt as summary ("Find leads for this target: …").
- **The node knows the owner.** An agent run stores `applicationExecutionContext` (application and binding) in its metadata; a team run stores `applicationBinding` in its execution tree. The application's bindings (`listRunBindings`) give each run's status (attached, terminated, failed, orphaned).
- **What opening one does today.** The run opens in the normal run view. The only special handling is that its model cannot be changed while the application owns it (`studio-run-model-config-service.ts`). Nothing stops the user from typing into it: a message goes to the application's agent around the application, which did not ask for it.
- **The list data carries no owner today** (`runHistoryQueries.ts` fields), so the web cannot group them yet; the server can.
- **Precedent:** internal agents are already hidden from the run history by default with a "Show internal agents" server setting (autobyteus-308). Their rule works by agent definition; for application runs the per-run owner record is the exact rule, because an application can also run one of the user's own shared agents.

### Proposal for DEC-013 (one recommendation, for the Product Team to design with the founder)

1. **The normal run list shows only the user's own work.** A run an application started is not a row in the left run list or its folders. (Same rule the list already applies to delegated runs, which live under their parent.)
2. **The application owns its runs in the UI.**
   - The running mark tells how much is happening: "Lead Radar · Running · 2 agents working" (count of its runs that are working now).
   - "Agent activity" in the app's ⋯ menu in full mode, and on its Applications card: a short list of the runs it started (agent or team name, the first line of what it was asked, status Working / Done / Stopped / Failed, time). Newest first.
   - Clicking one opens the normal run view **read-only**: the conversation, tool calls, files and cost are visible; the composer is replaced by a line such as "Lead Radar runs this agent. Use Lead Radar to change its work." Stopping a single run there is allowed (it is the user's machine and credits); typing is not.
3. **Stop application ends exactly the runs shown as working in Agent activity**; the confirmation can say how many ("2 agents working will stop").
4. **When an application is removed**, its past runs come back into the normal run list (in their folder), so nothing the user paid for disappears.
5. **Same rule as internal agents (founder, 2026-12-04: "i think it also does not show the internal ones").** AutoByteus already keeps its own internal agents (such as the Model Router) out of the run history, the Workspaces list, the Agents list, pickers and the Memory page, with one server setting to show them: Settings → Server Settings → Basics → "Internal agents" (`AUTOBYTEUS_SHOW_INTERNAL_AGENTS`, rule in `autobyteus-server-ts/src/agent-definition/services/internal-agent-visibility.ts`; the run history drops their rows in `agent-run-history-service.ts`; their folders in `workspaces/internal-workspaces.ts`). Application runs follow the same pattern: hidden from the user's run history by default, with a switch for developers. **Where the switch lives (founder, 2026-12-04, with a picture of the Settings "Applications" card): in the existing "Applications" card** (Settings → Server Settings → Basics, `components/settings/ApplicationsFeatureToggleCard.vue`, which today holds only "Enabled" and much empty space), as a second toggle under "Enabled": "Show runs started by applications in the run history". It sits with the subject it belongs to, and is disabled while Applications are off. The card's own texts are developer wording today ("Control whether the Applications module is available on the currently bound node.", "Persisted as an explicit runtime setting for this node.") and should become plain (REQ-010), e.g. "Applications" / "Use applications on this node." (Replaces the earlier "no developer switch" and "beside Internal agents".)

Feasibility: the owner is recorded per run (Read), the list's row rule is the natural place to leave them out, and the bindings give the per-application list. Not built or measured yet.

## Addition 2 (founder, 2026-12-04, with a picture of your draft's Agents section)

"normally for applications, they already specifiy the agent or agent team resources. in the configuration area, do we still allow them to select or that area is locked?"

**Today (Read):** not locked. Each slot in the app's `application.json` says which kinds (agent / team) and which sources it accepts: `bundle` = the agents/teams that come with the app, `shared` = the user's own. The chooser (`components/applications/setup/ApplicationExecutionResourceSlotEditor.vue`) lists "Use the app's default · …", "No resource selected" (only when the slot is not required) and every fitting agent/team. Lead Radar (`leadFinder`, AGENT, `bundle`+`shared`, required, default its own `lead-radar` agent), Brief Studio and Socratic Math Teacher all allow `shared`, so their dropdown lists all of the user's own agents. A bundle-only slot with one agent still shows a dropdown with one real choice.

**Recommendation (one):** the app decides, and the screen shows it plainly. No change to the app manifest or the SDK.

1. The agent/team the app comes with is shown as a **fixed name**, not a dropdown: e.g. "Agent: Lead Radar · comes with the app". Runtime, model and folder stay editable below it (they change cost and quality, and they are what users do change).
2. Only when the app allows other agents/teams (`shared` allowed, or more than one fitting option), a small link "Use a different agent…" (team: "Use a different team…") opens the chooser with only the fitting ones. When one is chosen, the line reads "Agent: My Researcher · your choice" with "Use the app's agent" to go back.
3. A slot that is not required gets "Don't use" in that chooser, not a "No resource selected" line in the main view.
4. A saved choice that no longer exists shows a plain warning on that line with "Use the app's agent".
5. Wording: no "(default)", "App's default" or "resource"; per-member models for a team stay folded away as in your draft.

Why: swapping an app's agent is an expert move (the app was built around its own agent's instructions and tools); end users should see what the app uses and only meet the chooser on purpose. Developers testing their own agent keep the same power one click away.

**Superseded by the founder (2026-12-04, with a picture of your "Use a different agent…" link):** "because i think application itself uses specified agent or agent teams. so there is no need to add 'use different agent' functionality right?" Decided:

1. **Remove "Use a different agent…" / "Use a different team…".** The line is just the name: "Agent: Documentation Writer · comes with the app". Runtime, model and folder stay as in your draft.
2. Every app today names its own agent/team for every slot (Lead Radar `lead-radar`, Brief Studio `brief-studio-team`, Socratic Math Teacher `socratic-math-team`), so for them there is no chooser at all.
3. Three rare cases, no extra screen needed:
   - (a) A slot where the app names no agent/team of its own (allowed by the contract, used by no app today): a plain "Choose an agent" dropdown, because the app cannot start without one.
   - (b) A user who earlier saved one of his own agents/teams for a slot: keep it working, show "Agent: My Researcher · your earlier choice" with one link "Use the app's agent" (one-way; no chooser).
   - (c) A slot the app marks optional: an on/off switch on that line.

## Addition 3 (founder, 2026-12-04, with a picture of your three folder tabs)

"also why there is apps folder, your folder, and other folder, so confusing, i think its default folder, and custom folder right?"

**Today (Read, `components/applications/setup/ApplicationWorkspaceRootSelector.vue`):** two tabs, "loaded workspaces" (a list of the user's workspace folders) and "custom path" (a text field + Browse); an empty value means the app's own folder, which the screen never names. Your draft made that third case visible as "App's folder".

**Decided with the founder: two choices.**

1. **Default folder** (selected unless changed): shows the path, e.g. `~/.autobyteus/server-data/applications/signal-desk/workspace`. Nothing to fill in.
2. **Custom folder**: one path field with a Browse button (native folder picker in the desktop app). ~~Suggestions from the user's workspace folders~~ dropped too (founder, 2026-12-04: "why there is your folders. this is strange").

**Why "Your folders" can go entirely (Read):** it is the list of folders already opened in AutoByteus's Workspaces. Picking one only fills in the same path text the custom field takes: the selector emits a path either way, and the server opens the folder by its path when a run starts (`agent-run-provisioning-service.ts` → `workspaceManager.ensureWorkspaceByRootPath`). It is a shortcut, not a different kind of folder. Saved choices made from that list are plain paths and keep working as "Custom folder".

Wording: "Default folder" / "Custom folder"; no "loaded workspace path". A custom path that no longer exists: a plain warning under the field with "Use the default folder".

## Solution Designer review of the founder-approved design, round 1 (2026-12-04)

Package: `/Users/normy/autobyteus_org/autobyteus-web-design-worktrees/application-full-mode-exit-732/tickets/in-progress/application-full-mode-exit-732/ui-ux-spec.md`, VIS-001…VIS-023, design commit `0fe47f7e`. The founder asked for review until the Solution Designer approves.

**Accepted as approved by the founder:** round 3 (the app opens beside the navigation; Full screen optional; "← AutoByteus" only in Full screen; no "Running" word in the bar). It changes REQ-001, REQ-003, AC-001 and AC-002, which I will update when I integrate the design (SR-002). Also accepted: the slot descriptions are removed, the chip wraps, and the secret placeholder change.

**Answer to the open question (Read, not run).** An app asks AutoByteus for its agent setup and its settings each time it starts new work. The calls are `context.agentResources.requireRunnable(slotKey)` and `context.configuration.read()` / `resolveSecret()`, and each is a live call to the host (`application-handler-context-factory.ts`). Lead Radar and Proofline make these calls inside their job code (`entry.mjs` lines 505, 1055, 1116; 557, 566). So a change saved while the app runs applies to its **next** work, with no restart. Agents already working keep the model and folder they started with.

**Changes requested (5):**

1. **Configure note while running.** While the app runs, show one line in Configure (and on the application page when it runs) near Save: "Changes apply to Signal Desk's new work. Agents working now keep their current settings." Show nothing when the app isn't running. Remove the "per the open question" wording in TR-008.
2. **Teams get the same Default folder.** The server uses the app's folder as the default for a team and its members exactly as for an agent (`application-launch-override-overlay.ts`: team, team scope and member all fall back to the app's folder). In the reference, the team editor gives no `defaultPath`, so a team whose folder can be set shows only a path field. It should show "Default folder | Custom folder" like the agent. Remove the "no default (team)" variant. VIS-016's team shows no folder because its slot doesn't allow one, which is correct.
3. **The app's own folder in the Workspaces list.** The Workspaces list names a folder after its last path part (`filesystem-workspace.ts`), so every app's default folder would appear as "workspace" (today "runtime").
   - While application runs are hidden, the app's own folder is not listed in Workspaces at all. This is the same rule as internal agents' folders (`workspaces/internal-workspaces.ts`).
   - With "Show application runs" on, it is listed with the app's name and tile ("Signal Desk"), holding that app's runs.
   - Please redo VIS-013 that way. It now shows app runs under `prototype-workspace`, which no app run would be in by default.
   - A Custom folder the user chose is his own and stays listed as now; only the app's runs in it are hidden.
4. **The read-only run view holds however the run is opened:** from Agent activity, from the run history with the switch on, or from a link.
   - Hide the "+" (new run) in the header of an app's run. A new run there would be the user's own run in the app's hidden folder.
   - The model gear stays read-only, as today for runs an app owns.
   - The run's own stop stays (single-run stop from the run view, as in the data table).
   - After the app is removed, its runs are ordinary history without the notice (spec Out Of Scope already says they return to the list).
5. **Status words, one rule.**
   - Working = the agent is doing work now.
   - Done = it finished and waits.
   - Stopped = Stop (or a single-run stop) ended it while working.
   - Failed = it ended with an error.
   - "N agents working" counts Working only.
   - After Stop, Working rows become Stopped and Done rows stay Done. Please put this in the State Behavior table (the reference already behaves so in UXJ-004).

Everything else is consistent with the requirements and the evidence.

## Solution Designer review, round 2 (2026-12-04; design commit `bb21239b`)

All five round-1 changes are in and correct:
- VIS-009: the note under Save while running.
- VIS-016: the team gets Default | Custom folder.
- VIS-013: "Signal Desk" folder, no × and no +.
- VIS-024: the notice holds and there is no "+".
- State Behavior: the status rule.

Showing the note only next to Save is accepted (it appears exactly when a change is about to be saved).

**One change requested:**

6. **No delete on an app's run while the app is installed.** VIS-024 shows the trash icon on a "Signal Desk" run row in the run history.
   - The app keeps a record of each run it started (its bindings), and Agent activity lists from those records.
   - Deleting the run's history from under the app leaves the app pointing at a run that no longer exists: a broken Agent activity row, and the app may read that run.
   - This also follows the read-only rule ("Signal Desk runs this agent").
   - Hide delete on an app's run rows. Archive (hide from the list) may stay.
   - After the app is removed, its runs are ordinary history and can be deleted.

## Solution Designer review, round 3 (design round 4, commit `7d78e078`, 2026-12-05)

Founder: "this seems much cleaner now. ask solution designer to validate the consistencies. if everythign works, then its one approval."

**Consistent with the requirements and the data contract:**
- Enter and the running row always open the app beside the navigation, and the bar there is unchanged.
- Full screen lasts for one visit; that removes my stored "Full screen choice" record (J).
- Back to AutoByteus keeps the app running and returns to the earlier screen.
- Side panels and Stop are unchanged.

I updated REQ-001, REQ-002, REQ-003, AC-001, AC-002, BEH-001, BEH-002, SCN-002, DEC-003 and DEC-005 to round 4.

**Approved, with 4 text-only fixes in the spec. No new founder round is needed; integrate with them.**
1. The REQ-001 row of the spec still begins "A slim bar always above the app, never over it". Make it "beside the navigation, a slim bar above the app, never over it".
2. The REQ-007 row lists Stop from "bar menu, card, page". Add "the Full screen menu".
3. "Alternatives rejected" still says "A bigger floating button: it still covers the app", which contradicts the chosen floating button. Reword it: a floating button as the *only* way out was rejected (rounds 1–2). In round 4 it appears only in Full screen, which the user chooses for that visit, while the navigation stays the way out by default.
4. The floating button reuses the unlabeled icon the founder could not find in the original problem. Give it a visible hover tooltip (`title`) equal to its label, "AutoByteus controls for {{name}}". This is not a new look.

## Requirements context

- Canonical requirements: `requirements-doc.md` (Ready for Approval; REQ-001…REQ-010, AC-001…AC-008, SCN-001…SCN-007, decisions DEC-001…DEC-012). DEC-001 is the founder's own rule: leaving never stops; only an explicit Stop stops.
- Evidence: `investigation-notes.md` (BEH-001…BEH-010).

## Current product (reproduced 2026-12-04 on an isolated test instance)

- Full mode: AutoByteus disappears; the only host control is an unlabeled 48 px round icon at the top right, on top of the app's own header (`evidence/repro/r1/03-…png`; the founder's own screenshot `13.png` shows the same on Lead Radar).
- The icon opens a "Host controls" side panel: Details, Configure, Reload application, Exit application (`r1/04-…png`). Exit returns to the Applications list (`r1/05-…png`).
- Leaving never stopped the backend; a job kept running (measured). No running sign anywhere (`r1/05`, `r1/06`). Entering again goes through the setup page and a second "Enter application" (`r1/07`); the page restarts, unsaved text lost (`r1/08`).
- "Reload application" reloads only the page. There is no Stop.
- The application (setup) page: `evidence/repro/r2-setup/S1`, `S2` (technical details opened), `S3` (Configure in full mode); its full visible text is in `r2-setup/result.json` (`steps.setupText`, `steps.configurePanelText`).
- Phone: Applications are not offered in the phone runtime; no phone design needed. A desktop browser through remote access uses the same screens.
- The Solution Designer's rough pictures of the recommendation: `evidence/mockup/A…E` (illustrations only, not the AutoByteus style).

## Feasibility status (do not design a visible element on an unproven claim without marking it)

| Item | Status |
| --- | --- |
| Leaving keeps backend and jobs running | Proven (reproduced) |
| Running mark from the node (true in every window and after reload) | Feasible (status exists per app; a list read is new work) |
| Page kept alive while away (DEC-002) | Unproven in Electron (a hidden iframe should keep running; to be proven) |
| Stop that ends the app's runs and keeps it stopped (DEC-004) | Feasible by code reading; new server work; unproven |
| Everything settable today stays settable on the simplified page | Required (REQ-009) |

## Constraints and non-goals

- The host shell is ours; do not change the applications themselves (Lead Radar, Proofline) or the Application SDK contract.
- No auto-start of apps after an AutoByteus restart (follow-up, not this design).
- Plain words for the founder (he reads English). No release.

## Expected output

The approved UI/UX result with the founder's explicit confirmation, its specification and final references, returned to the Solution Designer (run `solution_designer_eab38551f6ef4b548aa875a6e1f2d958`), so the requirements can be finalized on exactly what he approved.

## Files

All paths under `/Users/normy/autobyteus_org/autobyteus-worktrees/application-full-mode-exit-732/tickets/in-progress/application-full-mode-exit-732/`:
`requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `evidence/repro/r1/*.png`, `evidence/repro/r2-setup/*.png` and `result.json`, `evidence/mockup/*.png`. Founder's screenshot: `/Users/normy/.autobyteus/server-data/projects/project_a1377344-25db-482a-97cc-ecfdb0fb495a/tasks/project_task_afd553fb-7cf3-46d4-b9a8-8e1c40193b70/context/ctx_02f1790786ed__13.png`.

## Route record

- Sent with `delegate_task` to `/product_team` (the founder named it; no handoff rule covers Product Design). Result (2026-12-04): delegated; Product Team run `product_team_a6af496d754c4a54841892a00a332fab`, coordinator (Product UI/UX Designer) run `product_ui_ux_designer_b00a9f17af3a48c4afd1fd7a94ba0458`. No Task key (this work is part of autobyteus-732).
