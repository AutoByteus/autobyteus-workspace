# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-003`
- Package identifier: `autobyteus-55-setup-without-default-runtime`
- Request / ticket: Project Task `autobyteus-55` (project `project_f34a9537-07d7-449a-b78f-16368f1aa619`): "Applications: keep the setup page usable when the bundled default slot cannot run (for example no Codex login), so the user can switch the runtime and model instead of the application being quarantined". Prerequisite P-2 of `autobyteus-36`.
- Requested by (the user, or the delegating agent's address): `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), on Ryan's direction
- Requirements owner: Solution Designer (software engineering team)
- Date: 2026-12-04
- Approved by and reference: `Solution Designer within the direction (user informed)`; reference: SR-001, SR-002, SR-003 and the messages to the user in this conversation, 2026-12-04. Ryan gave the wording and layout to the team ("you know the best user experience"; Task comment 4: "design it for the best experience"); he sees the final texts and a screenshot before the merge (REQ-010).
- Exact approved requirements baseline / solution revision: this document at SR-003 (SR-002 adds Ryan's direction of Task comment 4: the setup page's workspace and technical panel; SR-003 adds Ryan's direction of Task comment 5: one save for the page and a sticky entry bar that always says what to do)
- Behavior-defining supplements and their approved versions: the UI texts in § UI, Interaction, And Experience Requirements (TXT-*), SR-003

## Problem And Desired Outcome

- Problem: on a node where the runtime of an application's bundled default is not usable (no Codex login, runtime not installed, no API key, model not offered), the server quarantines the application at startup and at import/update/reload. Its setup page cannot load or save (503), so the user cannot choose another runtime, and Studio shows a red box with an internal application ID and a server message. Even after signing in, Studio offers no way out but a restart. Brief Studio and Socratic (bundled, Codex by default) and Lead Radar 1.0.0 are affected.
- Affected actors or systems: Studio users without the default runtime; application backends; the server's startup and catalog transitions.
- Desired outcome: a slot that cannot run leaves the application set up-able. The setup page loads, says in plain words what is missing and how to fix it (choose another runtime or model here, or sign in / add the key), saves the user's choice, and lets the user enter as soon as the slot can run. Launching stays refused until then. Real definition errors still quarantine.
- Observable definition of success: on a node without a Codex login, the user opens Lead Radar's (or Brief Studio's) setup, reads a plain message, switches the slot to Claude or a native model, saves, and enters; or signs in to Codex from the same screen and enters, with no restart.
- Added by SR-002 (Ryan, Task comment 4: "Does the user have to set up the workspace for each application itself? ... the workspace should already be there"): the setup page shows only what a user decides, up front: the runtime and model (or the single plain message when they cannot run), the application's own settings, and one clear "Enter application". The workspace is not a setup step: every application already works in its own folder managed by AutoByteus (`APPLICATION_RUNTIME`), so the page says so in one line and keeps the folder choice behind "Change". The technical panel (package baseline, selected resource baseline, saved host override, effective configuration, provenance and internal IDs) and the raw issue lines move behind "Show technical details".

- Added by SR-003 (Ryan, Task comment 5, a real case: in Lead Radar's Application settings he ticked a Reddit site and "Enter application" stayed disabled with no visible reason): the page has ONE save for everything on it, and a bar fixed at the bottom of the window always shows "Enter application" with the plain reason next to it when entry is blocked ("You changed Sites to search: save to continue."), plus "Save and enter" when saving is all that is missing. Changed fields are marked; pressing the blocked Enter takes the user to the first thing to fix. The test: change a checkbox in Application settings and look at the page without scrolling: it is clear what to do.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | SCN-001 | Startup quarantines an application whose required slot is not runnable for a host reason; all its routes 503 | The application stays available; its setup loads and saves; only launching is refused until the slot can run | Startup recovery, binding recovery, other applications | investigation-notes BEH-001 |
| BEH-002 | User | SCN-002 | Import/update/reload of such a package quarantines it | Same as BEH-001 after any catalog change | Transition rollback, secret cleanup, reentry order | BEH-002 |
| BEH-003 | User | SCN-003, SCN-004 | Not-runnable but available setup shows a box headed `HOST_REQUIREMENT_MISSING` with raw server messages, one per member; Enter reason is the raw first message | A plain-words notice: what is missing, what it affects, how to fix it in order of ease; no internal identifiers; technical details on request; Enter reason in plain words | Live readiness on every read; Enter enables from a save or refresh | BEH-003 |
| BEH-004 | User | SCN-003 | Save works for an available application | Unchanged, now also reachable from SCN-001/002 | Selection validation, current-model checks | BEH-004 |
| BEH-005 | System | SCN-005 | Real definition errors quarantine | Unchanged | All | BEH-005 |
| BEH-006 | Operational | SCN-006 | Standalone host fails fast on any setup issue | Unchanged | All | BEH-006 |
| BEH-007 | User | SCN-003 | Application configuration (autobyteus-37) works and has its own gate reason | Unchanged; both reasons coexist on the page | All | BEH-007 |
| BEH-009 | User | SCN-008 | The page has a "Save setup" + "Cancel changes" pair in every slot card and a separate "Save settings" + "Cancel changes" pair at the end of Application settings. Any unsaved edit disables "Enter application"; the reason ("Save or cancel the application settings changes before entering", `saveOrResetBeforeEntry`) sits in the entry card at the very end of the page, below the fold, so the user sees a disabled button and no reason. Other reasons there are raw (`issues[0].message` of the launch readiness or the configuration readiness, a save error's server text). A failed slot save reloads the whole setup, discarding all unsaved edits | One save for the page in a bar fixed at the bottom of the window: "Enter application" always visible, with the plain reason next to it when blocked; "Save" and "Discard changes" when something is unsaved; "Save and enter" when saving is all that is missing; a "Saved" mark after a save. Changed fields are marked. Pressing the blocked Enter scrolls to and focuses the first thing to fix. Every blocker has a plain reason. A failed save keeps the user's edits | What each save stores and validates (same requests); "Reset to package defaults" per slot; Enter enables itself after a save or refresh (REQ-003) | investigation-notes BEH-009 |
| BEH-008 | User | SCN-007 | Each slot shows, before its controls, a panel "Package baseline / Selected resource baseline / Saved host override / Effective configuration" with provenance constants and internal IDs (`PACKAGE_AGENT_DEFAULT:bundle-agent__…`, `workspace: APPLICATION_RUNTIME`), a raw issue box (`HOST_CAPABILITY / RUNTIME_AUTHENTICATION_UNAVAILABLE`), an "Execution resource" select ("Use manifest default · …"), "Default runtime", "Default model", and a "Default workspace root" picker (Loaded workspaces / Custom path) that looks like a required step although it is an optional host override; the app card carries a technical notice ("The generic host now boots only the application backend and iframe…") | Up front only: the runtime and model choice, the application's settings, one clear Enter. One plain workspace line with the folder choice behind "Change"; nothing about workspaces when the slot does not let the user choose a folder. The technical panel, provenance, raw issues and stale-member details behind "Show technical details" in each slot; the other-agent choice and team member overrides behind "More options". Plain labels and texts (TXT-PAGE-*) | Every control keeps working with the same saved values; an application's own folder stays the default (`APPLICATION_RUNTIME`); a saved custom folder stays and is shown | investigation-notes BEH-008 |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Studio user without the default runtime | Set up and use an application | Understands the problem and fixes it on the same screen | Plain words, EN and zh-CN, no internal IDs |
| Application backend | Serve its UI and start runs | Runs start only when the slot is runnable | Launch refusal unchanged in meaning |
| autobyteus-36 (Lead Radar, finalized; 1.0.0 public) | AC-002/SCN-002, AC-010, DEC-009; its FU-008 | Lead Radar usable without Codex; API-24 rerun here (AC-009) | No change to Lead Radar; its README note is removed by the Project Task Manager after the merge, not by this team |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | An application whose slot cannot run for a host reason stays available after startup and after import/update/reload | SCN-001, SCN-002 |
| UC-002 | The setup page explains a not-runnable slot in plain words and offers the fixes | SCN-003, SCN-004 |
| UC-003 | The user fixes it (another runtime/model and save, or sign in / key / install and refresh) and enters | SCN-003, SCN-004 |
| UC-004 | The setup page shows only what a user decides up front (runtime and model, the application's settings, Enter); the workspace and technical detail stay out of the way unless asked for | SCN-007 |
| UC-005 | The user edits anything on the page, saves it once, and always sees why Enter is blocked and what to do, without scrolling | SCN-008 |

### Out Of Scope

- The message for an application quarantined by a real definition error (still today's red box; follow-up FU-001).
- The Applications catalog card (no setup status on the card).
- The standalone application host and the devkit (behavior preserved).
- Lead Radar, Brief Studio and Socratic packages (no change).
- The application's own configuration fields (autobyteus-37) and their texts (SR-003 moves only the section's save and cancel buttons into the page's one save and adds the "Changed" mark).
- Settings → Agent Runtimes and API Keys pages themselves (reused, not changed).
- Relayed-node and Claude API-key-mode specific advice (generic text applies; FU-002).
- A new manifest declaration for "this application needs the user's own folder (with a reason)" or "this application uses no files" (a package-format change; DEC-009, FU-003). Without it, the page decides from what the slot already declares (`supportedLaunchConfig.<kind>.workspaceRootPath`).
- What the launch configuration stores or how it is evaluated (the page's layout and texts change, not the saved values or the server's rules).
- The immersive control panel's own layout (it reuses the same setup panel, so it gets the same notice, disclosures, texts and the one save; its "Reload application" button and hint keep their place, the hint now uses the plain reason).
- Saving automatically when the user leaves a field (DEC-010: one explicit save instead).
- A save that spans the launch setup and the application settings atomically (they are two server resources; DEC-011).

### Non-Goals

- No automatic switch to another runtime; the user chooses.
- No new sign-in mechanism; Studio's existing sign-in is reused.

### Preserved Behavior Boundary

- BEH-004, BEH-005, BEH-006, BEH-007; launches refused (409 `APPLICATION_SETUP_REQUIRED`) while not `RUNNABLE`; every runnable application behaves as before (existing tests stay green, e.g. IC-01/IC-02).

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority / Criticality | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | A required slot that is not runnable for a host reason (any `HOST_REQUIREMENT_MISSING` issue: runtime not registered/available, runtime not signed in or key missing, model not offered or selection required, saved choice no longer valid, no effective configuration) does not quarantine the application, at startup or after any catalog change. Its setup reads, previews, available resources, saves and resets answer normally. | BEH-001, BEH-002 | Must | The user's direction | IC-02 shows the platform already serves such an application | Task direction; DEC-001 |
| REQ-002 | Real definition errors still quarantine: an invalid package default (`INVALID_PACKAGE`), a missing agent/team definition, an unregistered tool, a missing or disabled skill, a runtime kind with no adapter, an application tool name collision, a failed readiness evaluation. | BEH-005 | Must | Task direction | N/A | DEC-001 |
| REQ-003 | While a required slot is not runnable, launching any run of the application is refused by the server (as today, 409 with the readiness), and Studio's "Enter application" stays disabled with a short plain-words reason next to it. It enables itself as soon as a save or a refresh returns a runnable setup, without a restart or reload. | BEH-003, BEH-004 | Must | Task constraint | Gate already reacts to returned readiness (code) | Comment 2 (4) |
| REQ-004 | The setup page shows a notice instead of today's readiness box: the application's name, what is missing in plain words with the runtime's name (the app's one list of runtime names), the provider or model when that is what is missing, and what it affects (the application cannot start its agents, so it cannot be entered yet). Identical problems of several members are shown once. | BEH-003 | Must | Ryan's words | N/A | Comment 2 (1), (5); DEC-004, DEC-005 |
| REQ-005 | The notice lists the fixes, easiest first: (a) choose another runtime or model for the slot on this screen and save, shown only when the slot lets the user choose; (b) the fix for the missing thing: for a runtime Studio signs in with a button, a "Sign in to <runtime>" button on this screen that starts Studio's own sign-in and refreshes the setup by itself when it finishes (where this window cannot sign in on that node: the exact command to run there); for a runtime signed in from its command line, the exact command with a Copy button, then "Refresh setup"; for a missing key, a link to Settings → API Keys, then "Refresh setup"; for a runtime that is not available, a link to Settings → Agent Runtimes, then "Refresh setup"; for a saved choice that no longer works, "Reset to package defaults" or choose again. | BEH-003 | Must | Ryan's words; best UX | Commands measured (`codex login`, `claude auth login`) | Comment 2 (2); DEC-003 |
| REQ-006 | The visible text contains no internal identifiers (application ID, slot key, member address, issue code, status constant) and no server sign-in detail. A "Show technical details" control reveals the server's issue messages with slot and code. No secret or account identifier is ever shown. | BEH-003 | Must | Ryan's words; constraint | N/A | Comment 2 (3); constraint |
| REQ-007 | All new texts exist in English and Chinese (zh-CN), as the setup page's other texts do. | BEH-003 | Must | Ryan's words | N/A | Comment 2 (6) |
| REQ-008 | Applications that can run behave exactly as before; an application that becomes not runnable while the server runs keeps behaving as today except for the new notice. | BEH-003..BEH-007 | Must | "existing applications keep working" | N/A | Constraint |
| REQ-009 | The standalone application host keeps failing fast at startup on any setup issue, as today. | BEH-006 | Should | No setup page there; out of scope | N/A | DEC-002 |
| REQ-010 | Before the merge, Ryan is shown the final English and Chinese texts and a screenshot of the notice in his conversation; his answer is recorded. | — | Must | Comment 2 and 3 | N/A | Comments 2, 3 |
| REQ-011 | Module docs that state the not-ready quarantine are synced. | — | Must | Done-when | N/A | Task |
| REQ-012 | Up front, each slot shows its name, its short description, and the runtime and model choice (team: the team's runtime and model); its "Reset to package defaults" when it has a saved choice (the slot's own Save and Cancel go to the page's one save, REQ-016). The other-agent-or-team choice and team member overrides sit behind "More options" (closed by default, opened by itself when a saved choice already uses them). The application's settings section and one "Enter application" action follow. Plain labels replace the technical ones (TXT-PAGE-*). | BEH-008 | Must | Ryan, comment 4 (3) | N/A | Comment 4; DEC-008 |
| REQ-013 | The workspace is not a setup step. When the slot lets the user choose a folder, one line says the application works in its own folder managed by AutoByteus, with "Change" revealing the existing folder choice (loaded workspaces or custom path) and, once a custom folder is chosen, the line shows that folder with "Use the application's own folder" to go back. When the slot does not let the user choose a folder, the page says nothing about workspaces. | BEH-008 | Must | Ryan, comment 4 (1) | Every launch already resolves `APPLICATION_RUNTIME` per application (code) | Comment 4; DEC-007 |
| REQ-014 | The technical panel (package baseline, selected resource baseline, saved host override, effective configuration with provenance), the raw issue lines with scope and code, and stale-member details are shown only behind a per-slot "Show technical details", closed by default. The app card's technical notice about the generic host is removed from view (the card keeps its own "Show technical details"). No internal identifier is in the default view. | BEH-008 | Must | Ryan, comment 4 (2) | N/A | Comment 4 |
| REQ-016 | (SR-003) The page has one save for everything on it: the launch setup of every slot and the application's settings. "Save" saves every changed part; "Discard changes" returns every part to what is saved. The per-slot "Save setup" / "Cancel changes" and the settings section's own save / cancel buttons are removed. After a save in which every part succeeded, a small "Saved" mark shows until the next edit. No field saves by itself | BEH-009 | Must | Ryan, comment 5 (1) | Both saves are independent PUTs that already return the new state (code) | Comment 5; DEC-010, DEC-011 |
| REQ-017 | (SR-003) On the setup page, a bar fixed at the bottom of the window is always visible while the user scrolls. It holds "Enter application" and, while entry is blocked, the plain reason next to it (one or two short sentences, TXT-BAR-*), and "Discard changes" and "Save" while something is unsaved. "Save and enter" replaces Save as the main action when the unsaved changes are all that block entry as far as the page knows: it saves, then enters if the result can run; otherwise it stays and the bar shows the new reason. When nothing blocks, the bar says the application is ready | BEH-009 | Must | Ryan, comment 5 (2) | N/A | Comment 5; DEC-012 |
| REQ-018 | (SR-003) Every blocker has a plain reason in the bar, in this order, first match shown: loading; the setup could not load; saving; a part that was not saved (named); a change that cannot be saved yet (a slot choice not finished, with the editor's own reason, or a settings value that is not valid, by field name); unsaved changes, naming the changed fields by their labels ("You changed Sites to search: save to continue."); a required setting that is missing or not valid, by field name; the slot cannot run (TXT-GATE with the short reason of REQ-004's notice). When the first reason is unsaved changes and a later blocker is one saving cannot fix, the bar shows that one too. No raw server message, status constant or internal identifier is shown in the bar | BEH-009, BEH-003 | Must | Ryan, comment 5 (4) | Configuration issues carry `fieldKey` and a code (contract) | Comment 5 |
| REQ-019 | (SR-003) A field whose value differs from what is saved carries a "Changed" mark next to its label: each application setting, and a slot's runtime, model, folder, other agent or team, and member settings; a closed "More options" or folder choice that contains a change carries the mark too. The mark goes away when the change is saved or discarded | BEH-009 | Must | Ryan, comment 5 (3) | Drafts and saved values are compared today for the gate (code) | Comment 5 |
| REQ-020 | (SR-003) "Enter application" stays pressable while blocked but never enters then: pressing it scrolls to the first thing to fix (the field, the slot, the notice, or the part whose save failed), opens the closed disclosure that holds it, and moves the keyboard focus there. The button tells assistive technology that it is unavailable and the reason is announced politely when it changes | BEH-009 | Must | Ryan, comment 5 (3); accessibility | N/A | Comment 5 |
| REQ-021 | (SR-003) A save in which a part fails keeps the user's unsaved edits of every part (today a failed slot save reloads the whole setup and drops them); the failure is shown at that part in its own words and named in the bar. Saving one slot never resets another slot's unsaved edits | BEH-009 | Must | No lost work | Code: today's failed save calls the full reload | DEC-011 |
| REQ-015 | The page stays correct for every kind of slot: agent or team, one slot or several, required or optional, with or without runtime/model/workspace choices, a saved custom folder, a saved choice that no longer works (its fix stays reachable without opening details). | BEH-008 | Must | Ryan, comment 4 (4) | N/A | Comment 4 |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Related Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | BEH-001, SCN-001 | Server starts with Codex signed out; bundled Brief Studio and Socratic present | Both are `ACTIVE`; `GET …/execution-resource-configurations` 200 with `HOST_REQUIREMENT_MISSING` and sign-in issues; available resources 200; a valid PUT and DELETE 200 | Before the fix: 503 `QUARANTINED` (red test on the base) | Server e2e with the fake Codex signed out before startup |
| AC-002 | REQ-001 | BEH-002, SCN-002 | Codex signed out; import (and reload) of a package whose default slot uses Codex (a fixture; Lead Radar 1.0.0 in the real check) | Same as AC-001 after the import and after a reload | — | Server e2e (import + reload); real check with Lead Radar 1.0.0 |
| AC-003 | REQ-001, REQ-003 | BEH-004, SCN-003 | AC-001/AC-002 state | Saving another runtime/model the node can run (a native-runtime model, or Claude when signed in) returns `RUNNABLE` in the PUT response; Studio enables Enter without reload; entering opens the application and a launch from it starts a run | A choice that is not runnable either: still refused, notice updates | Server e2e (PUT → RUNNABLE → launch); Studio browser check |
| AC-004 | REQ-003 | SCN-001 | AC-001 state, no change | A launch from the application backend answers 409 `APPLICATION_SETUP_REQUIRED`, no run is created; Studio's Enter is disabled and shows the plain reason (TXT-GATE) | — | Server e2e; web unit test of the gate |
| AC-005 | REQ-004, REQ-006 | SCN-003 | Brief Studio, Codex signed out | The notice reads TXT-TITLE, one TXT-SIGNIN line (not three), TXT-EFFECT, the fixes; visible text has no application ID, slot key, member address, code or "HOST_REQUIREMENT_MISSING"; "Show technical details" reveals the server messages | — | Web component tests; screenshot |
| AC-006 | REQ-005, REQ-003 | SCN-004 | Codex App Server signed out, own node | "Sign in to Codex App Server" starts Studio's sign-in; while it runs, TXT-SIGNIN-WAITING; when it finishes signed in, the setup refreshes by itself and Enter enables; no restart | Remote node that cannot sign in: TXT-FIX-COMMAND with `codex login` "on the computer that runs this node"; sign-in not finished: Studio's own failure text | Web component tests (mocked sign-in); real check on own node when a Codex login is available, else evidence decision |
| AC-007 | REQ-005 | SCN-004 | Claude Agent SDK signed out (slot set to Claude) | TXT-FIX-COMMAND with `claude auth login` and a working Copy button; after signing in and "Refresh setup", `RUNNABLE` and Enter enabled | — | Web component test; server e2e with the Claude sign-in reading signed in after refresh |
| AC-008 | REQ-004, REQ-005 | SCN-004 | Each other kind: provider key missing (AutoByteus runtime, API provider), runtime not available, model not offered, saved choice no longer valid | The matching TXT line and fix (API Keys link / Agent Runtimes link / choose another / reset) | Unknown kind: TXT-OTHER with "choose another" and technical details | Web component tests per kind; server unit tests of the structured issue fields |
| AC-009 | REQ-001, REQ-003 | SCN-003 | Lead Radar 1.0.0 imported on a node without a Codex login | The user opens setup, switches `leadFinder` to Claude or a native model, saves and enters (with `tavilyApiKey` set in its configuration) | — | Real check in this ticket (Studio, built node): the rerun of autobyteus-36's API-24 with released Lead Radar 1.0.0 (Task comment 6, autobyteus-36 FU-008 (a)) |
| AC-010 | REQ-002 | SCN-005 | A package with a definition error (e.g. an agent naming an unregistered tool) | Still `QUARANTINED` with the setup-required detail, as today | — | Existing/updated server unit tests |
| AC-011 | REQ-009 | SCN-006 | Standalone host with a selected application whose slot is not runnable | Startup still throws `ApplicationSetupRequiredError` naming the issue | — | Server unit test |
| AC-012 | REQ-007 | SCN-003 | Studio language zh-CN | Every new text shows in Chinese (TXT-* zh-CN) | — | Localization parity test; screenshot |
| AC-013 | REQ-008 | — | Existing suites | Existing application e2e (IC-01, IC-02, reload/repair) and web tests pass, updated only where they asserted the removed quarantine or the raw box | — | Test runs |
| AC-014 | REQ-010 | — | Before merge | Ryan's answer to the texts and screenshot recorded in the delivery records | No answer: no merge; tell the Project Task Manager | Delivery |
| AC-015 | REQ-011 | — | Docs | `applications.md` and `application_orchestration.md` state the new rule | — | Docs sync report |
| AC-016 | REQ-012, REQ-014 | SCN-007 | Lead Radar, Brief Studio, Socratic setup, runnable | Default view shows: slot name and description, Runtime, Model, the workspace line, Save setup, the settings section (Lead Radar: its Tavily key), Enter. Not in the default view: "Package baseline", "Selected resource baseline", "Saved host override", "Effective configuration", any provenance constant, `bundle-agent__`/`bundle-app__` IDs, "Execution resource", "manifest", the generic-host notice | — | Web component tests; screenshot |
| AC-017 | REQ-013 | SCN-007 | Slot that supports a folder, nothing saved | Workspace line TXT-WS-OWN with "Change"; the folder picker is hidden until "Change"; choosing a folder and saving stores it as today; the line then shows TXT-WS-CUSTOM with the folder and "Use the application's own folder", which clears it on save | Slot without folder support: no workspace text at all | Web component tests |
| AC-018 | REQ-014 | SCN-007 | Any slot | "Show technical details" in the slot reveals the baseline/override/effective panel and raw issues exactly as today; "Hide technical details" closes it | — | Web component tests |
| AC-019 | REQ-012 | SCN-007 | Team slot (Brief Studio) | Up front: the team's Runtime and Model; member overrides behind "More options"; a saved member override opens "More options" by itself; changing the team runtime to a runnable one and saving makes all members runnable (`RUNNABLE`) | — | Web component tests; server e2e (team PUT) |
| AC-021 | REQ-016, REQ-017, REQ-018 | SCN-008 | Lead Radar runnable, settings complete; the user ticks a site in Sites to search; nothing else; the window shows the top of Application settings | Without scrolling, the bar at the bottom shows "You changed Sites to search: save to continue.", [Discard changes] and [Save and enter]; the field carries "Changed"; "Save and enter" saves the settings and enters the application | — | Web component test (shell + bar); browser screenshot (the Ryan case) |
| AC-022 | REQ-016, REQ-021 | SCN-008 | One slot's model changed and one setting changed | One "Save" sends the slot's PUT and the settings PUT; both saved; "Saved" shows; Enter enables when the result can run | The slot PUT fails: the settings still save; the slot keeps its edit and shows the failure; the bar says "Your changes to {slot} weren't saved…"; nothing is reloaded | Web unit tests of the save owner |
| AC-023 | REQ-017, REQ-018 | SCN-008, SCN-003 | Brief Studio, Codex signed out, nothing changed | The bar shows TXT-GATE ("Brief Studio can't run yet: Codex App Server isn't signed in. Fix it in the setup above."); no Save; after the user picks another runtime and model, the bar shows the unsaved reason with "Save and enter"; pressing it saves and enters when the result is runnable | The new choice is not runnable either: it saves, stays, and the bar shows the new TXT-GATE reason | Web component tests; screenshot |
| AC-024 | REQ-018 | SCN-008 | Each blocker in turn: loading, load error, saving, save error, slot choice not finished, setting value not valid, unsaved, required setting missing (Lead Radar without its Tavily key), not runnable | The bar shows the matching TXT-BAR text with the field or slot name; no raw server text, code or ID | Unsaved + a blocker saving cannot fix (only a setting changed, slot not runnable): both reasons, and "Save" instead of "Save and enter" | Web unit tests of the gate (every row) |
| AC-025 | REQ-019 | SCN-008 | A setting changed; a slot's model changed; a member override changed with "More options" closed | Each changed control's label carries "Changed"; the closed "More options" carries it; Save or Discard removes the marks | — | Web component tests |
| AC-026 | REQ-020 | SCN-008 | Blocked by a missing required setting below the fold; also by a change inside closed "More options" | Pressing "Enter application" does not enter; the page scrolls to the field (opening "More options" when needed) and focuses it; the button has `aria-disabled="true"`; the reason region is `aria-live="polite"` | — | Web component tests |
| AC-027 | REQ-016, REQ-017 | SCN-008 | The immersive "Configure" panel of an entered application | The same one save (Save / Discard changes with the reason) at the end of the setup panel; "Reload application" keeps its place and its hint uses the plain reason | — | Web component test |
| AC-020 | REQ-012, REQ-015 | SCN-007 | Slot that allows another agent or team (Lead Radar allows shared agents) | "More options" shows "Use another agent" (TXT-PAGE-RESOURCE) with the application's own agent first; a saved other agent opens "More options" by itself and shows its name in the slot summary | Saved choice no longer works: TXT-SAVED and "Reset to package defaults" visible without opening details | Web component tests |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor / Initiator / Governing Contract | Coherent Goal Or Governing Event | Supported Trigger / Entry Surface | Starting Condition | Product-Level Steps Or Event Sequence | Expected Outcome | Supported Alternate / Error Behavior | Scenario Validity | Independent Evidence / Decision Reference | Related Requirement / AC IDs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | System | Server startup | Bring applications into service | Server start | Default runtime not usable on this node | Catalog → readiness → availability | Application available; setup usable; launch refused | Definition error → quarantine (SCN-005) | Supported Normal Scenario | API-24, comment 1 | REQ-001, REQ-003; AC-001, AC-004 |
| SCN-002 | User | Studio user / package owner | Install or update an application | Settings → Applications import, catalog install (autobyteus-46), update, reload | Same | Import → transition → readiness → availability | Same as SCN-001 | Rollback on failure unchanged | Supported Normal Scenario | API-24 | REQ-001; AC-002, AC-009 |
| SCN-003 | User | Studio user | Use the application without the default runtime | Applications → Open app → setup | SCN-001/002 state | Read the notice → choose another runtime/model → Save → Enter | Application opens; its runs use the chosen runtime | Chosen runtime also not usable → notice updates, Enter stays disabled | Supported Normal Scenario | Task "done when" | REQ-003..REQ-007; AC-003, AC-005, AC-009, AC-012 |
| SCN-004 | User | Studio user | Use the default runtime after all | The notice's sign-in / command / key / install fix | SCN-001/002 state | Sign in (button or command) or save key / install → setup refreshes (by itself after the button, else "Refresh setup") → Enter | Application opens with its default | Sign-in not finished → Studio's failure text; still disabled | Supported Normal Scenario | Ryan's words | REQ-005; AC-006, AC-007, AC-008 |
| SCN-005 | System | Server | Keep broken packages out | Startup / transition | A real definition error | Readiness diagnostic → quarantine | Quarantined as today | — | Supported Normal Scenario | Code | REQ-002; AC-010 |
| SCN-006 | Operational | Developer (devkit) | Run one application standalone | `startStandaloneApplicationHost` | Slot not runnable | Readiness throws | Fails fast as today | — | Supported Normal Scenario | Code | REQ-009; AC-011 |
| SCN-008 | User | Studio user | Change something on the setup page and enter | Applications → Open app → setup | Any application | Edit a setting or a slot → the bar says what is unsaved → Save and enter (or Save, then Enter) | The application opens with the saved changes | A blocker saving cannot fix: the bar names it and Enter takes the user to it; a part fails to save: its edits stay and the failure is named | Supported Normal Scenario | Ryan, Task comment 5 (his real case) | REQ-016..REQ-021; AC-021..AC-027 |
| SCN-007 | User | Studio user | Get an application ready and open it, without technical decisions | Applications → Open app → setup | Any application | Read the slot's runtime and model (change them if wanted) → fill the application's settings → Enter; optionally "Change" the folder, "More options", "Show technical details" | A short page whose only required decisions are visible; nothing technical by default | A saved choice that no longer works shows its fix up front | Supported Normal Scenario | Ryan, Task comment 4 | REQ-012..REQ-015; AC-016..AC-020 |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`
- Linked UI/UX or interaction supplement: this section (no Product Team package; Ryan delegated wording and layout to the team)
- Linked runnable UI reference, separate design repository/root, UI/UX specification, and applicable support artifacts: N/A — not applicable
- Product ticket record and folder (externally owned): N/A — not applicable
- Design repository revision or commit: N/A — not applicable
- UI/UX user-confirmation reference: Ryan's check of the final texts and screenshot before merge (REQ-010, AC-014)
- Approved visual-reference baseline: N/A — the screenshot taken for REQ-010 becomes the reference
- Normative visual and interaction details:
  - The notice replaces the current readiness box at the top of the setup content, above the slot editors; amber (a step to finish, not an error), with a short title, the problem lines, one effect line, then "Fix it in one of these ways:" and the fixes as a short list in REQ-005's order; "Show technical details" at the end.
  - The sign-in button, the command (monospace, with Copy), and the settings links sit inside the matching fix line. "Refresh setup" is the existing header button; the fix texts name it.
  - The pre-entry gate keeps its layout; its reason line uses TXT-GATE.
  - Problem lines name runtimes with the app's runtime names (TXT uses `{runtime}`), the application by its name, the slot by its display name.
  - (SR-002) Page order: app card (name, description, its own "Show technical details"; no generic-host notice) → setup section with TXT-PAGE-HEADING / TXT-PAGE-DESCRIPTION and "Refresh setup" → the notice when not runnable → one card per slot: name, description, "Now: {runtime} · {model}" summary, Runtime and Model controls (team: the team's), the workspace line, "More options" (other agent or team, member overrides), Save setup / Cancel changes / Reset to package defaults, "Show technical details" (closed) → the application's settings section (unchanged) → the entry gate with one "Enter application".
  - (SR-002) "Show technical details" in a slot shows today's authority panel and raw issue lines unchanged in content.
  - (SR-003) The pre-entry card at the end of the page is replaced by the entry bar: fixed to the bottom of the setup page's scroll area, full content width, white with a top border and shadow. Left: the reason (or the ready line, or the "Saved" mark). Right: [Discard changes] (secondary, only when something is unsaved), [Save] (secondary when "Save and enter" shows, else primary, only when something is unsaved), [Save and enter] or [Enter application] (primary). On a narrow window the reason sits above the buttons. The page's last content gets bottom padding so the bar never covers it.
  - (SR-003) The "Changed" mark is a small blue pill next to the label, the same shape as the existing "Required" pill.
  - (SR-003) Page order (amends SR-002): the slot cards no longer have their own Save / Cancel; "Reset to package defaults" stays in the slot card; Application settings no longer have their own save / cancel; a part's save failure shows at the end of that part.
- Explicitly illustrative fixture content or permitted implementation variation: exact styling classes, icon, spacing; text keys' names.
- Required screens, states, transitions, feedback: not runnable (notice), signing in (waiting text, Cancel), sign-in failed (Studio's text), runnable after save/refresh/sign-in (notice gone, Enter enabled); (SR-003) the bar in every blocker state of REQ-018, unsaved (Discard / Save / Save and enter), saved ("Saved"), ready.
- Product decisions that need the user: none before design; the texts go to Ryan before merge (REQ-010).

### UI texts (TXT-*)

`{app}` application name, `{runtime}` runtime name, `{provider}` provider name, `{model}` model identifier, `{slot}` slot display name. Fixes in brackets are controls.

| Text ID | English | Chinese (zh-CN) |
| --- | --- | --- |
| TXT-TITLE | {app} can't run yet | {app} 暂时还不能运行 |
| TXT-SIGNIN | {app} is set to use {runtime}, which isn't signed in on this computer. | {app} 设置为使用 {runtime}，但这台电脑上的 {runtime} 尚未登录。 |
| TXT-KEY-PROVIDER | {app} is set to use a {provider} model, and no {provider} API key is saved in AutoByteus. | {app} 设置为使用 {provider} 的模型，但 AutoByteus 中还没有保存 {provider} 的 API 密钥。 |
| TXT-KEY-RUNTIME | {app} is set to use {runtime}, and its API key isn't saved in AutoByteus. | {app} 设置为使用 {runtime}，但 AutoByteus 中还没有保存它的 API 密钥。 |
| TXT-RUNTIME | {app} is set to use {runtime}, which isn't available on this computer. | {app} 设置为使用 {runtime}，但这台电脑上没有可用的 {runtime}。 |
| TXT-MODEL | {app} is set to use a model that {runtime} doesn't offer on this computer. | {app} 设置使用的模型，这台电脑上的 {runtime} 并不提供。 |
| TXT-SAVED | Your saved choice for {slot} no longer works with this version of {app}. | 你为 {slot} 保存的选择已不适用于当前版本的 {app}。 |
| TXT-OTHER | {app} can't use its current runtime on this computer. | {app} 无法在这台电脑上使用当前的运行时。 |
| TXT-EFFECT | Until this is fixed, {app} can't start its agents, so you can't enter it yet. | 在解决之前，{app} 无法启动它的智能体，所以暂时还不能进入。 |
| TXT-FIX-INTRO | Fix it in one of these ways: | 可以用以下任一方式解决： |
| TXT-FIX-CHOOSE | Choose another runtime or model for {slot} below (for example Claude, a model with an API key, or a local model), then press Save. | 在下方为 {slot} 选择其他运行时或模型（例如 Claude、使用 API 密钥的模型或本地模型），然后点击“保存”。 |
| TXT-FIX-SIGNIN | Or sign in to {runtime} here: [Sign in to {runtime}]. The setup refreshes by itself when you're done. | 或者在这里登录 {runtime}：[登录 {runtime}]。完成后设置会自动刷新。 |
| TXT-SIGNIN-WAITING | Finish signing in to {runtime} in your browser. [Cancel] | 请在浏览器中完成 {runtime} 的登录。[取消] |
| TXT-FIX-COMMAND | Or sign in to {runtime}: open a terminal on this computer, run this command, then press Refresh setup: `{command}` [Copy] | 或者登录 {runtime}：在这台电脑上打开终端，运行下面的命令，然后点击“刷新设置”：`{command}` [复制] |
| TXT-FIX-COMMAND-NODE | Or sign in to {runtime}: open a terminal on the computer that runs this node, run this command, then press Refresh setup: `{command}` [Copy] | 或者登录 {runtime}：在运行此节点的电脑上打开终端，运行下面的命令，然后点击“刷新设置”：`{command}` [复制] |
| TXT-FIX-KEY | Or save the {provider} API key in [Settings → API Keys], then press Refresh setup. | 或者在 [设置 → API 密钥] 中保存 {provider} 的 API 密钥，然后点击“刷新设置”。 |
| TXT-FIX-INSTALL | Or install {runtime} in [Settings → Agent Runtimes], then press Refresh setup. | 或者在 [设置 → 智能体运行时] 中安装 {runtime}，然后点击“刷新设置”。 |
| TXT-FIX-SAVED | Press Reset to package defaults, or choose again and press Save. | 点击“恢复软件包默认值”，或重新选择后点击“保存”。 |
| TXT-COPIED | Copied | 已复制 |
| TXT-GATE | {app} can't run yet: {short reason}. Fix it in the setup above. | {app} 暂时还不能运行：{short reason}。请在上方的设置中解决。 |
| TXT-SHORT-SIGNIN / -KEY / -RUNTIME / -MODEL / -SAVED / -OTHER | {runtime} isn't signed in / an API key is missing / {runtime} isn't available / the model isn't offered / the saved choice no longer works / its runtime can't be used | {runtime} 尚未登录 / 缺少 API 密钥 / {runtime} 不可用 / 不提供该模型 / 保存的选择已失效 / 无法使用其运行时 |

Setup page texts (SR-002). `{app}` application name; `{folder}` folder path.

| Text ID | English | Chinese (zh-CN) |
| --- | --- | --- |
| TXT-PAGE-PILL | App setup (every kind of page; the existing `titleAppSetup`) | 应用设置 |
| TXT-PAGE-HEADING | Before you start | 开始之前 |
| TXT-PAGE-DESCRIPTION | Check how {app}'s agents run and fill in its settings. Saving never starts anything. | 确认 {app} 的智能体如何运行，并填写它的设置。保存不会启动任何任务。 |
| TXT-PAGE-DESCRIPTION-SLOTS | (SR-003: the page of an application without settings) Check how {app}'s agents run. Saving never starts anything. | 确认 {app} 的智能体如何运行。保存不会启动任何任务。 |
| TXT-PAGE-DESCRIPTION-SETTINGS | (SR-003: the page of an application without slots) the existing text "Enter the settings this application needs. Saving never starts a run." | 现有文本 |
| TXT-PAGE-NOW | Now: {runtime} · {model} | 当前：{runtime} · {model} |
| TXT-PAGE-NOW-DEFAULT | The application's own setup | 应用自带的设置 |
| TXT-PAGE-RUNTIME | Runtime | 运行时 |
| TXT-PAGE-RUNTIME-HELP | Where {app}'s agents run. | {app} 的智能体在哪里运行。 |
| TXT-PAGE-RUNTIME-DEFAULT | The application's default ({runtime}) | 应用默认（{runtime}） |
| TXT-PAGE-MODEL | Model | 模型 |
| TXT-PAGE-MODEL-HELP | The model its agents use. | 它的智能体使用的模型。 |
| TXT-PAGE-MORE | More options | 更多选项 |
| TXT-PAGE-LESS | Fewer options | 收起选项 |
| TXT-PAGE-RESOURCE | Use another agent or team | 使用其他智能体或团队 |
| TXT-PAGE-RESOURCE-OWN | The application's own: {name} | 应用自带：{name} |
| TXT-PAGE-MEMBERS | Different runtime or model for one member | 为某个成员单独设置运行时或模型 |
| TXT-WS-OWN | Works in its own folder, managed by AutoByteus. [Change] | 在 AutoByteus 管理的专属文件夹中工作。[更改] |
| TXT-WS-CUSTOM | Works in the folder {folder}. [Change] [Use the application's own folder] | 在文件夹 {folder} 中工作。[更改] [使用应用的专属文件夹] |
| TXT-WS-PICK | Choose the folder its agents work in. Leave it unset to keep the application's own folder. | 选择它的智能体工作的文件夹。不设置则继续使用应用的专属文件夹。 |
| TXT-GATE-TITLE | Ready to start | 准备开始 |
| TXT-GATE-DESCRIPTION | When the setup above is done, enter {app}. Entering never starts a run by itself. | 上方设置完成后即可进入 {app}。进入本身不会启动任何任务。 |

Entry bar texts (SR-003). `{fields}` the changed fields' labels joined by TXT-BAR-JOIN-*; `{field}` a field label; `{part}` a slot's name or "Application settings"; `{reason}` the slot editor's own text. When the page has more than one slot, a slot control's label is followed by the slot's name in brackets, e.g. "Model (Writer team)".

| Text ID | English | Chinese (zh-CN) |
| --- | --- | --- |
| TXT-BAR-ENTER | Enter application (existing text) | 进入应用程序（现有文本） |
| TXT-BAR-SAVE | Save | 保存 |
| TXT-BAR-SAVE-ENTER | Save and enter | 保存并进入 |
| TXT-BAR-DISCARD | Discard changes | 放弃更改 |
| TXT-BAR-SAVED | Saved | 已保存 |
| TXT-BAR-READY | Ready. Entering doesn't start anything by itself. | 已就绪。进入本身不会启动任何任务。 |
| TXT-BAR-LOADING | Loading the setup… | 正在加载设置… |
| TXT-BAR-LOAD-ERROR | The setup couldn't be loaded. Press Refresh setup to try again. | 无法加载设置。请点击“刷新设置”重试。 |
| TXT-BAR-SAVING | Saving your changes… | 正在保存更改… |
| TXT-BAR-SAVE-ERROR | Your changes to {part} weren't saved. The reason is shown there. | 你对 {part} 的更改没有保存成功，原因显示在该处。 |
| TXT-BAR-INCOMPLETE | {part}: {reason} | {part}：{reason} |
| TXT-BAR-INVALID | Check {field} before saving. | 保存前请检查 {field}。 |
| TXT-BAR-UNSAVED | You changed {fields}: save to continue. | 你修改了 {fields}，保存后才能继续。 |
| TXT-BAR-JOIN-TWO | {a} and {b} | {a}和{b} |
| TXT-BAR-JOIN-MORE | {a}, {b} and {count} more | {a}、{b}以及另外 {count} 项 |
| TXT-BAR-MISSING | Fill in {field} to continue. | 请填写 {field} 后继续。 |
| TXT-BAR-NOT-VALID | Check {field} to continue. | 请检查 {field} 后继续。 |
| TXT-BAR-SECRET-UNAVAILABLE | Enter {field} again to continue. | 请重新输入 {field} 后继续。 |
| TXT-BAR-NOT-RUNNABLE | = TXT-GATE | = TXT-GATE |
| TXT-CHANGED | Changed | 已修改 |
| TXT-PART-SETTINGS | Application settings (the section's existing heading) | 应用程序设置（该区域现有标题） |
| TXT-PART-RESOURCE | Agent or team | 智能体或团队 |
| TXT-PART-FOLDER | Folder | 文件夹 |
| TXT-PART-MEMBERS | Member settings | 成员设置 |
| TXT-PART-MODEL-SETTINGS | Model settings | 模型参数 |

Runtime and Model use TXT-PAGE-RUNTIME / TXT-PAGE-MODEL. SR-003 changed TXT-FIX-CHOOSE and TXT-FIX-SAVED to name the bar's "Save". TXT-GATE-TITLE and TXT-GATE-DESCRIPTION are superseded by the bar (TXT-BAR-READY); the setup-kind specific gate texts go with the card. The configuration section's own save texts (`save`, `saving`, `cancelChanges`, `saved`, `saveOrResetBeforeEntry`) and the launch panel's `save`, `saving`, `cancelChanges`, `saved`, `saveOrResetChangesBeforeEntry`, `savingBeforeEntry`, `waitingForLoadBeforeEntry` are removed with their buttons and reasons.

Texts not listed keep their current wording. The settings section (autobyteus-37/39) is unchanged.

Commands (`{command}`): Codex App Server `codex login`; Grok Build `grok login --oauth`; Claude Agent SDK `claude auth login`; Antigravity CLI `agy` (sign in when it asks). "Show technical details" / "Hide technical details" reuse the existing texts.

## Quality And Non-Functional Requirements

| Quality ID | Related Requirement / AC IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-006 | Privacy | Visible notice text contains no internal ID, slot key, code, status constant or server sign-in detail | All issue kinds | Component tests assert absence |
| QR-002 | REQ-007 | Accessibility | Fix controls are buttons/links with names; the waiting text is announced politely | Notice | Component tests |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`
- Data or state that must be preserved: saved slot overrides, bindings, configuration values.
- Loss, reset, rebuild, or regeneration that is acceptable: none.
- Retention, privacy, compliance, volume, downtime, or operational constraints: none.
- Unknowns requiring downstream investigation: none.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| `@autobyteus/application-sdk-contracts` `ApplicationLaunchIssue` | May gain optional structured fields; clean cut, one release (DESIGN.md rule 9) | DESIGN.md | None |
| Studio sign-in (`useAgentRuntimes`, `startAgentRuntimeSignIn`) | Reused as is | Code | None |
| Codex / Claude CLIs | `codex login`, `claude auth login` | Measured | Vendor renames (low) |

## Supplemental Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- |
| This doc § UI texts | User-facing wording | REQ-004..REQ-007, REQ-012..REQ-020 | SR-003 | Approved within direction; Ryan checks before merge |
| Task context files (API-24 log, screenshots, P-2 proposal) | Evidence | AC-001, AC-002, AC-009 | Final | Evidence |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | A native-runtime model (LM Studio fixture, or an API-key model from the test vault) is acceptable as "a native model" for AC-003/AC-009 when no Claude login exists | Validation environment | API/E2E | Open |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | What is a "real definition error" vs a not-runnable slot? | Decides what quarantines | Launch readiness already separates `INVALID_PACKAGE` (package-scope) from `HOST_REQUIREMENT_MISSING` (host override / host capability); the definition validator covers definitions, tools, skills, runtime adapters | Everything the user can fix on the setup page or in Settings is "not runnable" (all `HOST_REQUIREMENT_MISSING` issues, including a stale saved choice, which today even blocks its own Reset). Everything that needs a new package is a definition error. Decided | Solution Designer | Decided |
| DEC-002 | Standalone host | It has no setup page | Keep fail-fast / relax | Keep fail-fast: out of the Task's scope, and a developer gets the reason at once | Solution Designer | Decided |
| DEC-003 | How to offer "sign in" | Easiest fix after "choose another" | Link to Settings / exact command only / button on this screen | A button on this screen that reuses Studio's own sign-in and refreshes the setup by itself: one click and no navigation; the command where the window cannot sign in, and for command-line runtimes (Studio does not offer claude.ai login) | Solution Designer | Decided |
| DEC-004 | Runtime names | Consistency | "Codex" (Ryan's example) vs the app's names ("Codex App Server") | The app's one list of names (GLOSSARY.md), the same name the user sees in Settings → Agent Runtimes where the runtime is signed in | Solution Designer | Decided |
| DEC-005 | One line per member or grouped | Brief Studio shows three identical lines today | Group by problem kind and runtime/provider/model | Grouped: one line per distinct problem | Solution Designer | Decided |
| DEC-006 | Interaction with autobyteus-37 and autobyteus-46 | Task asked | Configuration routes are not availability-gated; catalog installs use the same transition path | No change to either; both benefit; the configuration's own gate reason still comes first, as today | Solution Designer | Decided |
| DEC-007 | (SR-002) When to say anything about the workspace | Ryan: no workspace step; say nothing for applications that do not touch files | No manifest field says whether an application uses files; the slot does say whether the user may choose its folder (`supportedLaunchConfig.<kind>.workspaceRootPath`); every launch already gets the application's own folder | Use what the slot declares: a folder choice allowed → one line with "Change"; not allowed → nothing. This never hides a choice an application offers and never asks for one it does not | Solution Designer | Decided |
| DEC-008 | (SR-002) What else leaves the default view | Ryan: up front only runtime/model, settings, Enter | Resource select, member overrides, technical panel, raw issues, generic-host notice | Technical panel and raw issues → "Show technical details"; other agent/team and member overrides → "More options" (they are real choices, not technical, but rarely needed); generic-host notice removed (it describes the platform, not the app). "More options" opens by itself when a saved choice uses it, so no saved state is hidden | Solution Designer | Decided |
| DEC-009 | (SR-002) Applications that need the user's own folder | Ryan: "the page asks for it with a reason" | No application can require one today: the platform always gives a folder, and the manifest has no "folder required" or "reason" field. Adding one is a package-format change (SDK contracts, devkit validation, docs) | Not in this ticket: the page stays correct for every manifest that exists (the folder choice stays reachable under "Change"). Recorded as FU-003 with a suggested manifest field; Ryan is told and can pull it in | Solution Designer | Decided (Ryan informed) |

| DEC-010 | (SR-003) One save, or autosave when leaving a field | Ryan offered both | Autosave: a slot change is often two steps (runtime, then a model from that runtime's list), so saving the first step stores a choice that cannot run or is refused; a typed key would be stored the moment focus moves; every blur is a server write that may fail mid-typing. One save: one predictable action, and with "Save and enter" the common path is still one click | One explicit save for the whole page, in the bar, with "Save and enter"; a "Saved" mark after it. Ryan's first option | Solution Designer | Decided |
| DEC-011 | (SR-003) What one save does with two server resources | Launch setup (per slot) and settings are separate PUTs; no transaction spans them | Stop at the first failure / save every part and report each failure / a new combined server route | Save every changed part in page order (slots, then settings); a part that fails keeps its edits and shows its failure; the others are saved. A combined route would add a server contract for no user gain: each part's save is already validated on its own | Solution Designer | Decided |
| DEC-012 | (SR-003) When "Save and enter" shows | It must not promise entry it cannot give | Always when dirty / only when nothing else blocks | When the unsaved changes are the first blocker and every later blocker is one the save may fix (a settings problem when settings changed; a slot that cannot run when a slot changed). The server decides after the save; if the result cannot run, the page stays and shows why | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | Acceptance-Criteria IDs | Scenario IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001, BEH-002 | AC-001, AC-002, AC-003, AC-009 | SCN-001, SCN-002 | API-24 |
| REQ-002 | UC-001 | BEH-005 | AC-010 | SCN-005 | — |
| REQ-003 | UC-003 | BEH-003, BEH-004 | AC-003, AC-004, AC-006 | SCN-003 | — |
| REQ-004 | UC-002 | BEH-003 | AC-005, AC-008 | SCN-003 | TXT-* |
| REQ-005 | UC-002, UC-003 | BEH-003 | AC-006, AC-007, AC-008 | SCN-004 | TXT-* |
| REQ-006 | UC-002 | BEH-003 | AC-005 | SCN-003 | — |
| REQ-007 | UC-002 | BEH-003 | AC-012 | SCN-003 | TXT-* |
| REQ-008 | — | BEH-003..BEH-007 | AC-013 | — | — |
| REQ-009 | — | BEH-006 | AC-011 | SCN-006 | — |
| REQ-010 | — | — | AC-014 | — | — |
| REQ-011 | — | — | AC-015 | — | — |
| REQ-012 | UC-004 | BEH-008 | AC-016, AC-019, AC-020 | SCN-007 | TXT-PAGE-* |
| REQ-013 | UC-004 | BEH-008 | AC-017 | SCN-007 | TXT-WS-* |
| REQ-014 | UC-004 | BEH-008 | AC-016, AC-018 | SCN-007 | — |
| REQ-015 | UC-004 | BEH-008 | AC-020 | SCN-007 | — |
| REQ-016 | UC-005 | BEH-009 | AC-021, AC-022, AC-027 | SCN-008 | TXT-BAR-* |
| REQ-017 | UC-005 | BEH-009 | AC-021, AC-023, AC-027 | SCN-008 | TXT-BAR-* |
| REQ-018 | UC-005 | BEH-009, BEH-003 | AC-021, AC-023, AC-024 | SCN-008 | TXT-BAR-* |
| REQ-019 | UC-005 | BEH-009 | AC-025 | SCN-008 | TXT-CHANGED |
| REQ-020 | UC-005 | BEH-009 | AC-026 | SCN-008 | — |
| REQ-021 | UC-005 | BEH-009 | AC-022 | SCN-008 | — |

## Architecture Phase Input

- Approved scenario IDs: SCN-001..SCN-008.
- Constraints: launch refusal unchanged; definition-error quarantine unchanged; standalone fail-fast unchanged; no stored-data change; `ApplicationLaunchSetupPanel.vue` (524 lines) and `ApplicationTeamLaunchProfileEditor.vue` (506 lines) must not grow; one sign-in owner (`useAgentRuntimes`); the slot editors keep their draft and readiness contracts (SR-002 is layout and texts); (SR-003) `ApplicationShell.vue` (528 lines) must not grow; the save requests (slot PUT/DELETE, configuration PUT) stay as they are.
- Deferred to design: the structured issue fields; where the grouping/wording logic lives; how readiness separates the two kinds.
- Technical facts to verify: provider name availability at the validator; remote-node sign-in access on the setup page.
- Known risks: RSK-001, RSK-002 (investigation notes).

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `Yes` (Ryan's check before merge)
- Material assumptions and decisions are visible, each decision with reasoning and recommendation: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: None

### Approved Basis Ready For Design

- Approval recorded: `Yes` (Solution Designer within the direction; user informed)
- Exact requirements and supplement approval basis recorded: `Yes` (SR-003)
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: None
