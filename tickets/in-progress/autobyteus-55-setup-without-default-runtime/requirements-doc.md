# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-010`
- Package identifier: `autobyteus-55-setup-without-default-runtime`
- Request / ticket: Project Task `autobyteus-55` (project `project_f34a9537-07d7-449a-b78f-16368f1aa619`): "Applications: keep the setup page usable when the bundled default slot cannot run (for example no Codex login), so the user can switch the runtime and model instead of the application being quarantined". Prerequisite P-2 of `autobyteus-36`.
- Requested by (the user, or the delegating agent's address): `/project_task_manager` (run `project_task_manager_5def73d0ea524e15bf96b1b228286a1b`), on Ryan's direction
- Requirements owner: Solution Designer (software engineering team)
- Date: 2026-12-06 (SR-005); first baseline 2026-12-04
- Approved by and reference: `Solution Designer within the direction (user informed)`. SR-001..SR-003 on 2026-12-04. SR-005 on 2026-12-06, after the user asked in this conversation to base the work on the latest `origin/personal` and "redo the analysis. What is still needed for this ticket? … what is still relevant, you have to judge it". Ryan gave the wording and layout to the team ("you know the best user experience"); he sees the final texts and a screenshot before the merge (REQ-010).
- Exact approved requirements baseline / solution revision: this document at SR-010 (SR-008: Ryan's case as a hard check; SR-009: Save/Cancel stays in view; SR-010: sign-in texts and wording fix; SR-006: Ryan waived his pre-merge check, DEC-016; SR-007: TXT-CHOICE-GONE and the AC-028 reading, from the implementation engineer's question). SR-005 re-bases the ticket on `origin/personal` `262545ca43`, which contains autobyteus-732 ("application full-mode exit", merge `a53309f6f6`): 732 rebuilt the same application page to a design the founder approved on 2026-12-04/05, after Task comments 4 and 5. SR-005 keeps what 732 does not do and retires what 732 already did or decided differently (§ Superseded By autobyteus-732).
- Behavior-defining supplements and their approved versions: the UI texts in § UI texts (TXT-*), SR-005; autobyteus-732's approved page (its `requirements-doc.md` REQ-009, REQ-010, DEC-012, and the Product Team's approved UI/UX spec it links), which this ticket builds on and does not change.

## Problem And Desired Outcome

- Problem: on a node where the runtime of an application's bundled default is not usable (no Codex login, runtime not installed, no API key, model not offered), the server quarantines the application at startup and at import/update/reload. Its setup cannot load or save (503), so the user cannot choose another runtime, and Studio shows "Couldn't load this app's setup" with a raw server text that contains the internal application ID. Brief Studio and Socratic (bundled, Codex by default) and Lead Radar 1.0.0 are affected. This is still true on `origin/personal` `262545ca43` (investigation § SR-005).
- When an application is not quarantined but cannot run, 732's page shows the server's raw issue sentences in an amber box in each agent card (one per team member, e.g. three identical Codex lines for Brief Studio), and the reason under Enter is the first raw sentence.
- Affected actors or systems: Studio users without the default runtime; application backends; the server's startup and catalog transitions.
- Desired outcome: a slot that cannot run leaves the application set up-able. The application page loads, says in plain words what is missing and how to fix it (choose another runtime or model here, or sign in / add the key / install), saves the user's choice, and lets the user enter as soon as the slot can run. Launching stays refused until then. Real definition errors still quarantine.
- Observable definition of success: on a node without a Codex login, the user opens Lead Radar's (or Brief Studio's) page, reads a plain message, switches the agent to Claude or a native model, saves, and enters; or signs in to Codex from the same page and enters, with no restart.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | System | SCN-001 | Startup quarantines an application whose required slot is not runnable for a host reason; all its routes 503 | The application stays available; its setup loads and saves; only launching is refused until the slot can run | Startup recovery, binding recovery, other applications | investigation-notes BEH-001; § SR-005 |
| BEH-002 | User | SCN-002 | Import/update/reload of such a package quarantines it | Same as BEH-001 after any catalog change | Transition rollback, secret cleanup, reentry order | BEH-002 |
| BEH-003 | User | SCN-003, SCN-004 | (732 page) an available but not-runnable application shows raw server sentences in an amber box in each agent card, one per member; the reason under Enter is the raw first sentence | One plain notice at the top of Agents: what is missing, what it affects, how to fix it in order of ease, with "Check again"; no internal identifiers or server sentences; the reason under Enter in plain words | Live readiness on every read; Enter enables from a save or a check | BEH-003; § SR-005 |
| BEH-004 | User | SCN-003 | Save works for an available application | Unchanged, now also reachable from SCN-001/002 | Selection validation, current-model checks, 732's per-part Save/Cancel | BEH-004 |
| BEH-005 | System | SCN-005 | Real definition errors quarantine | Unchanged | All | BEH-005 |
| BEH-006 | Operational | SCN-006 | Standalone host fails fast on any setup issue | Unchanged | All | BEH-006 |
| BEH-007 | User | SCN-003 | Application settings (autobyteus-37) work and have their own gate reason | Unchanged | All | BEH-007 |
| BEH-009 | User | SCN-008 | (732 page, IMP-32) after a settings change the reason shows under Enter at the top, but the section's Save/Cancel row sits after the whole section, out of view on a long settings list (Lead Radar: about 390 px below the view at 1280×800) | The row stays visible while its part is on screen (REQ-023) | 732's per-part Save/Cancel, their place, texts and order | IMP-32 |
| BEH-010 | User | SCN-007 | (Reachable only once BEH-001 is fixed) a saved choice that cannot be used anymore (the user's agent or team was deleted or changed) shows the server's sentence next to the agent line, and for a team "Loading current team members…" forever; the same raw sentence becomes the reason under Enter | Plain words, no stuck loading line; 732's "Use the app's agent" fix stays the way out | 732's agent-line cases (a)-(d) | § SR-005; CRR-001 CR-001, CRR-002 CR-003 |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| Studio user without the default runtime | Set up and use an application | Understands the problem and fixes it on the same page | Plain words, EN and zh-CN, no internal IDs |
| Application backend | Serve its UI and start runs | Runs start only when the slot is runnable | Launch refusal unchanged in meaning |
| autobyteus-36 (Lead Radar, finalized; 1.0.0 public) | Its FU-008 | Lead Radar usable without Codex; API-24 rerun here (AC-009) | No change to Lead Radar; its README note is removed by the Project Task Manager after the merge, not by this team |
| autobyteus-732 (finalized on `origin/personal`) | The application page's founder-approved layout | Unchanged by this ticket, except the notice added at the top of Agents and the plain texts replacing raw server sentences | No layout, section or button changes beyond that |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

| Use-Case ID | Use Case | Related Scenario IDs |
| --- | --- | --- |
| UC-001 | An application whose slot cannot run for a host reason stays available after startup and after import/update/reload | SCN-001, SCN-002 |
| UC-002 | The application page explains a not-runnable slot in plain words and offers the fixes | SCN-003, SCN-004 |
| UC-003 | The user fixes it (another runtime/model and Save, or sign in / key / install and Check again) and enters | SCN-003, SCN-004 |
| UC-006 | A saved choice that can no longer be used shows plain words and its way back, never a stuck loading line | SCN-007 |

UC-004 and UC-005 are retired (§ Superseded By autobyteus-732).

### Out Of Scope

- The application page's layout, sections, Save/Cancel rows, folder choice and header (autobyteus-732, founder-approved).
- The message for an application quarantined by a real definition error (732's "Couldn't load this app's setup" with the raw text; follow-up FU-001).
- The Applications catalog card and the running row (no setup status there).
- The standalone application host and the devkit (behavior preserved).
- Lead Radar, Brief Studio and Socratic packages (no change).
- The application's own settings fields (autobyteus-37) and their texts.
- Settings → Agent Runtimes and API Keys pages themselves (reused, not changed).
- Relayed-node and Claude API-key-mode specific advice (generic text applies; FU-002).
- What the launch configuration stores or how it is evaluated.
- What a failed slot save does to unsaved edits elsewhere (732's behavior: it reloads the setup; FU-007).

### Non-Goals

- No automatic switch to another runtime; the user chooses.
- No new sign-in mechanism; Studio's existing sign-in is reused.

### Preserved Behavior Boundary

- BEH-004, BEH-005, BEH-006, BEH-007; launches refused (409 `APPLICATION_SETUP_REQUIRED`) while not `RUNNABLE`; every runnable application behaves as before (existing tests stay green, e.g. IC-01/IC-02 and autobyteus-732's page, full-mode and Stop tests).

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
| REQ-001 | A required slot that is not runnable for a host reason (any `HOST_REQUIREMENT_MISSING` issue: runtime not registered/available, runtime not signed in or key missing, model not offered or selection required, saved choice no longer valid, no effective configuration) does not quarantine the application, at startup or after any catalog change. Its setup reads, previews, available resources, saves and resets answer normally. | BEH-001, BEH-002 | Must | The user's direction | Implemented and green on the new base (commits `017ab39c28`, `e6af2c65d2`; investigation § SR-005) | Task direction; DEC-001 |
| REQ-002 | Real definition errors still quarantine: an invalid package default (`INVALID_PACKAGE`), a missing agent/team definition, an unregistered tool, a missing or disabled skill, a runtime kind with no adapter, an application tool name collision, a failed readiness evaluation. | BEH-005 | Must | Task direction | Same | DEC-001 |
| REQ-003 | While a required slot is not runnable, launching any run of the application is refused by the server (as today, 409 with the readiness), and Enter on the application page stays disabled with a short plain-words reason under it (TXT-ENTRY-NOT-RUNNABLE). It enables itself as soon as a save, "Check again" or a finished sign-in returns a runnable setup, without a restart or reload. | BEH-003, BEH-004 | Must | Task constraint | 732's header already shows the gate's reason under Enter | Comment 2 (4) |
| REQ-004 | When the application cannot run, the Agents section shows one notice at its top, above the agent cards, in place of the raw issue boxes in each card: what is missing in plain words with the runtime's name (the app's one list of runtime names), the provider or model when that is what is missing, and what it affects (the application cannot start its agents, so it cannot be entered yet). Identical problems of several members or agents are shown once. The same notice shows in Configure inside an entered application (732 reuses the same panel there). | BEH-003 | Must | Ryan's words | N/A | Comment 2 (1), (5); DEC-004, DEC-005, DEC-013 |
| REQ-005 | The notice lists the fixes, easiest first: (a) choose another runtime or model for the agent on this page and Save, shown only when the agent lets the user choose; (b) the fix for the missing thing: for a runtime Studio signs in with a button, a "Sign in to <runtime>" button that starts Studio's own sign-in and checks again by itself when it finishes (where this window cannot sign in on that node: the exact command to run there); for a runtime signed in from its command line, the exact command with a Copy button, then "Check again"; for a missing key, a link to Settings → API Keys, then "Check again"; for a runtime that is not available, a link to Settings → Agent Runtimes, then "Check again"; for a saved choice that no longer works, "Reset to defaults" or choose again. The notice ends with a "Check again" button that re-reads the agents' setup and keeps the user's unsaved changes. | BEH-003 | Must | Ryan's words; best UX; 732 removed the page's Refresh button | Commands measured (`codex login`, `claude auth login`) | Comment 2 (2); DEC-003, DEC-014 |
| REQ-006 | Nothing visible on the application page for a not-runnable or stale slot contains an internal identifier (application ID, slot key, member address, issue code, status constant) or a server sentence: not the notice, not an agent card, not the reason under Enter. No secret or account identifier is ever shown. There is no "Show technical details" (732 removed technical details from the page; the server's sentences stay in the API responses). | BEH-003, BEH-010 | Must | Ryan's words; constraint; 732 DEC-012 | N/A | Comment 2 (3); DEC-013 |
| REQ-007 | All new texts exist in English and Chinese (zh-CN), as the page's other texts do. | BEH-003 | Must | Ryan's words | N/A | Comment 2 (6) |
| REQ-008 | Applications that can run behave exactly as before, including everything 732 built (header, Enter/Stop, Agent activity, Agents, Settings, full mode, Configure). An application that becomes not runnable while the server runs behaves as today except for the notice and the plain texts. | BEH-003..BEH-007 | Must | "existing applications keep working" | N/A | Constraint |
| REQ-009 | The standalone application host keeps failing fast at startup on any setup issue, as today. | BEH-006 | Should | No setup page there; out of scope | N/A | DEC-002 |
| REQ-010 | (SR-006: Ryan waived his own check) The final English and Chinese texts are exactly those of § UI texts; the screenshots (the notice EN and zh-CN, a stale choice, his checkbox case of AC-021) are kept in the ticket's evidence. No pre-merge check by Ryan. | — | Must | Comments 2, 3, 5; Ryan 2026-12-06 | N/A | DEC-016 |
| REQ-011 | Module docs that state the not-ready quarantine are synced. | — | Must | Done-when | N/A | Task |
| REQ-015 | The page stays correct for every kind of slot: agent or team, one slot or several, required or optional, a saved choice that no longer works (its fix reachable on the page). | BEH-003, BEH-010 | Must | Ryan, comment 4 (4) | N/A | Comment 4 |
| REQ-022 | (SR-005) A saved or chosen agent or team that cannot be used shows plain words next to the agent line (TXT-CHOICE-UNAVAILABLE for a saved one, TXT-CHOICE-INVALID for a new choice the server refused), never the server's sentence; a team that cannot be used shows no "Loading current team members…" line; the reason under Enter for it is the same plain text. 732's "Use the app's agent" stays the way back. | BEH-010 | Must | No raw text; no stuck loading (found by code review of the earlier implementation, CR-001 and CR-003, and still present on 732's editors) | Code read on the new base (§ SR-005) | DEC-013 |
| REQ-023 | (SR-009) While a part of the page (an agent card, or Settings) has unsaved changes and its Save/Cancel row would lie below the visible area while that part is on screen, the row stays visible, pinned to the bottom of the visible area inside its own part, until the row's own place scrolls into view or the changes are saved or cancelled. Nothing else moves: the row keeps 732's place, buttons, texts and running note | BEH-009 | Must | Ryan's real case (Task comment 5) and the Project Task Manager's AC-021: in 732's layout the Settings Save/Cancel row of Lead Radar is about 390 px below the view when the user ticks Reddit, so the user reads "Save or cancel your changes first." and sees no Save (IMP-32) | IMP-32 measurements; the shell's `overflow-auto` page container and the Configure side panel are the scroll containers, no card clips its content | DEC-017 |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Related Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | BEH-001, SCN-001 | Server starts with Codex signed out; bundled Brief Studio and Socratic present | Both are `ACTIVE`; `GET …/execution-resource-configurations` 200 with `HOST_REQUIREMENT_MISSING` and sign-in issues; available resources 200; a valid PUT and DELETE 200 | Before the fix: 503 `QUARANTINED` | Server e2e (implemented, green on the new base) |
| AC-002 | REQ-001 | BEH-002, SCN-002 | Codex signed out; import (and reload) of a package whose default slot uses Codex (a fixture; Lead Radar 1.0.0 in the real check) | Same as AC-001 after the import and after a reload | — | Server e2e (implemented, green); real check with Lead Radar 1.0.0 |
| AC-003 | REQ-001, REQ-003 | BEH-004, SCN-003 | AC-001/AC-002 state | Saving another runtime/model the node can run (a native-runtime model, or Claude when signed in) returns `RUNNABLE` in the PUT response; the notice goes away and Enter enables without reload; entering opens the application and a launch from it starts a run | A choice that is not runnable either: still refused, the notice shows the new problem | Server e2e (PUT → RUNNABLE → launch); Studio browser check |
| AC-004 | REQ-003 | SCN-001 | AC-001 state, no change | A launch from the application backend answers 409 `APPLICATION_SETUP_REQUIRED`, no run is created; Enter is disabled with TXT-ENTRY-NOT-RUNNABLE under it | — | Server e2e; web unit test of the gate |
| AC-005 | REQ-004, REQ-006 | SCN-003 | Brief Studio, Codex signed out | The notice at the top of Agents reads TXT-TITLE, one TXT-SIGNIN line (not three), TXT-EFFECT, the fixes and "Check again"; no amber raw-issue box in the agent card; visible text has no application ID, slot key, member address, code, "HOST_REQUIREMENT_MISSING" or server sentence | — | Web component tests; screenshot |
| AC-006 | REQ-005, REQ-003 | SCN-004 | Codex App Server signed out, own node | "Sign in to Codex App Server" starts Studio's sign-in; while it runs, TXT-SIGNIN-WAITING; when it finishes signed in, the agents' setup is read again by itself, the notice goes away and Enter enables; no restart | (SR-010) Also right after the node starts, before any runtime check: the button starts the sign-in (no silent refusal). A refused start shows TXT-SIGNIN-NOT-STARTED (+ the command); a sign-in that finished without signing in shows Studio's `signIn.failed` text with the button again. Remote node that cannot sign in: TXT-FIX-COMMAND-NODE with `codex login`; sign-in not finished: Studio's own failure text | Web component tests (mocked sign-in); real check on own node when a Codex login is available, else evidence decision |
| AC-007 | REQ-005 | SCN-004 | Claude Agent SDK signed out (agent set to Claude) | TXT-FIX-COMMAND with `claude auth login` and a working Copy button; after signing in and "Check again", `RUNNABLE` and Enter enabled | — | Web component test; server e2e with the Claude sign-in reading signed in after the check |
| AC-008 | REQ-004, REQ-005 | SCN-004 | Each other kind: provider key missing (AutoByteus runtime, API provider), runtime key missing (DeepSeek Harness), runtime not available, model not offered, saved choice no longer valid | The matching TXT line and fix (API Keys link / Agent Runtimes link / choose another / Reset to defaults) | Unknown kind: TXT-OTHER with "choose another" | Web unit tests per kind; server unit tests of the structured issue fields (implemented) |
| AC-009 | REQ-001, REQ-003 | SCN-003 | Lead Radar 1.0.0 imported on a node without a Codex login | The user opens its page, switches its agent to Claude or a native model, saves and enters (with `tavilyApiKey` set in its settings) | — | Real check in this ticket (Studio, built node): the rerun of autobyteus-36's API-24 with released Lead Radar 1.0.0 (Task comment 6, autobyteus-36 FU-008 (a)) |
| AC-010 | REQ-002 | SCN-005 | A package with a definition error (e.g. an agent naming an unregistered tool) | Still `QUARANTINED` with the setup-required detail, as today | — | Server unit tests (implemented) |
| AC-011 | REQ-009 | SCN-006 | Standalone host with a selected application whose slot is not runnable | Startup still throws `ApplicationSetupRequiredError` naming the issue | — | Server unit test (implemented) |
| AC-012 | REQ-007 | SCN-003 | Studio language zh-CN | Every new text shows in Chinese (TXT-* zh-CN) | — | Localization parity test; screenshot |
| AC-013 | REQ-008 | — | Existing suites | Existing application e2e (IC-01, IC-02, reload/repair), 732's web tests (shell, panel, full mode) and the other web tests pass, updated only where they asserted the removed quarantine or the raw issue box | — | Test runs |
| AC-014 | REQ-010 | — | Before merge | The shown texts match § UI texts (EN, zh-CN) and the screenshots are in the evidence; no internal ID, code or server sentence visible | — | Code review; API/E2E screenshots |
| AC-015 | REQ-011 | — | Docs | `applications.md` and `application_orchestration.md` state the new rule | — | Docs sync report |
| AC-021 | REQ-010, REQ-008, REQ-023 | SCN-008 | (SR-008, the Project Task Manager's acceptance case from Ryan's report of 2026-12-04) Lead Radar runnable, settings complete, a 1280×800 window, the page at the position where its Reddit checkbox (sites to search) is visible, with the least scrolling from the top | The user ticks Reddit and, WITHOUT scrolling further, sees both: Enter disabled with "Save or cancel your changes first." under it, and the Settings section's Save/Cancel row next to the change. After Save, Enter enables | If both are not visible in the same view, this is a finding back to the Solution Designer (not fixed silently) | Rendered check (screenshot of that one view, kept in the ticket evidence) |
| AC-023 | REQ-003, REQ-004 | SCN-003 | Brief Studio, Codex signed out, nothing changed | Enter disabled with TXT-ENTRY-NOT-RUNNABLE ("Can't run yet: Codex App Server isn't signed in.") under it; the notice at the top of Agents; after the user picks another runtime and model and presses the agent's Save, the result decides: runnable → notice gone, Enter enabled; not runnable → the notice and the reason show the new problem | — | Web component tests; screenshot |
| AC-028 | REQ-022, REQ-006 | SCN-007 | (SR-007) A saved choice of the user's own agent or team that was since deleted or can no longer be used; also a new choice the server refuses in preview | Saved choice that is gone: the agent line names it TXT-CHOICE-GONE with 732's "isn't available any more" tag and "Use the app's agent", and no second line saying the same (TXT-CHOICE-UNAVAILABLE is not shown with it). Saved choice that still exists but cannot be used: TXT-CHOICE-UNAVAILABLE. New choice refused: TXT-CHOICE-INVALID. No server sentence or internal ID (e.g. `deleted-team-42`) anywhere; a team shows no "Loading current team members…". Under Enter: for a saved choice, TXT-ENTRY-NOT-RUNNABLE with TXT-SHORT-SAVED ("Can't run yet: the saved choice no longer works."); for an unsaved new choice, 732's "Save or cancel your changes first." (732's gate order) | — | Web component tests (slot editor, team editor, panel) |
| AC-029 | REQ-005 | SCN-004 | The user changed one agent's model (unsaved) and a setting (unsaved), then presses "Check again" | The agents' setup and readiness are read again; the unsaved agent change and the unsaved setting stay; an agent the user did not change takes the new state | The read fails: the notice stays, the unsaved changes stay, a plain line says the check failed (TXT-CHECK-FAILED) | Web unit tests |
| AC-030 | REQ-004 | SCN-003 | An entered application's Configure (full mode), its runtime signed out since | The same notice at the top of Agents in the Configure panel | — | Web component test |
| AC-031 | REQ-023 | SCN-008 | (SR-009) An agent with an unsaved model change whose card is taller than the view (a team with members open), and Settings with an unsaved change; also the Configure panel of an entered application | Each part's Save/Cancel row is visible at the bottom of the view while that part is on screen and its row's own place is below; it stops at its own place; rows of two parts never overlap; nothing is pinned without unsaved changes | — | Rendered check (probe) at 1280×800; component test of the row's pinned class only when dirty |

AC-016..AC-020, AC-022 and AC-024..AC-027 are retired (§ Superseded By autobyteus-732).

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor / Initiator / Governing Contract | Coherent Goal Or Governing Event | Supported Trigger / Entry Surface | Starting Condition | Product-Level Steps Or Event Sequence | Expected Outcome | Supported Alternate / Error Behavior | Scenario Validity | Independent Evidence / Decision Reference | Related Requirement / AC IDs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | System | Server startup | Bring applications into service | Server start | Default runtime not usable on this node | Catalog → readiness → availability | Application available; setup usable; launch refused | Definition error → quarantine (SCN-005) | Supported Normal Scenario | API-24, comment 1 | REQ-001, REQ-003; AC-001, AC-004 |
| SCN-002 | User | Studio user / package owner | Install or update an application | Settings → Applications import, catalog install (autobyteus-46), update, reload | Same | Import → transition → readiness → availability | Same as SCN-001 | Rollback on failure unchanged | Supported Normal Scenario | API-24 | REQ-001; AC-002, AC-009 |
| SCN-003 | User | Studio user | Use the application without the default runtime | Applications → the application's page | SCN-001/002 state | Read the notice → choose another runtime/model in the agent card → Save → Enter | Application opens; its runs use the chosen runtime | Chosen runtime also not usable → the notice updates, Enter stays disabled | Supported Normal Scenario | Task "done when" | REQ-003..REQ-007; AC-003, AC-005, AC-009, AC-012, AC-023, AC-030 |
| SCN-004 | User | Studio user | Use the default runtime after all | The notice's sign-in / command / key / install fix | SCN-001/002 state | Sign in (button or command) or save key / install → setup checked again (by itself after the button, else "Check again") → Enter | Application opens with its default | Sign-in not finished → Studio's failure text; still disabled | Supported Normal Scenario | Ryan's words | REQ-005; AC-006, AC-007, AC-008, AC-029 |
| SCN-005 | System | Server | Keep broken packages out | Startup / transition | A real definition error | Readiness diagnostic → quarantine | Quarantined as today | — | Supported Normal Scenario | Code | REQ-002; AC-010 |
| SCN-006 | Operational | Developer (devkit) | Run one application standalone | `startStandaloneApplicationHost` | Slot not runnable | Readiness throws | Fails fast as today | — | Supported Normal Scenario | Code | REQ-009; AC-011 |
| SCN-007 | User | Studio user | Recover from a saved choice that no longer works | The application's page | The user's saved agent or team was deleted or changed | Read the plain line → "Use the app's agent" (or Reset to defaults) → Save if needed → Enter | Application uses its own agent again | — | Supported Explicit Edge Scenario | Code read; CR-001, CR-003 | REQ-022, REQ-015; AC-028 |
| SCN-008 | User | Studio user | Change a setting and enter (Ryan's case) | The application's page | Runnable application | Change a setting → Save in that section → Enter | Application opens with the saved change | — | Supported Normal Scenario | Ryan, Task comment 5; 732 REQ-009 | AC-021 |

## Superseded By autobyteus-732

autobyteus-732 (finalized on `origin/personal`, merge `a53309f6f6`) rebuilt the application page to the founder's approved design (732 DEC-012, approved 2026-12-04 after round 3 and 2026-12-05 after round 4, i.e. after Task comments 4 and 5). Its requirement REQ-009 lists exactly what the page shows. Re-doing this ticket's SR-002/SR-003 page changes on top of it would contradict that approved design, so they are retired. The judgment per item (DEC-015):

| Retired ID | What it asked | What 732 does instead | Judgment |
| --- | --- | --- | --- |
| REQ-012 (comment 4 (3)) | Only runtime, model, settings and Enter up front; "More options" for the agent swap and member overrides | Agents by name with a tag, no chooser and no swap at all (founder); member models folded under "Different model for each member"; slot descriptions removed | Done by 732, further than asked |
| REQ-013 (comment 4 (1)) | The folder not a setup step; one line with "Change" | "Default folder" (path shown) or "Custom folder" (founder's own words in 732 DEC-012) | Decided by the founder differently; done |
| REQ-014 (comment 4 (2)) | Technical panel and internal IDs behind "Show technical details" | Technical details, tables, status codes and the generic-host notice removed altogether | Done by 732, further than asked |
| REQ-016 (comment 5 (1)) | One save for the whole page | One Save/Cancel row per part (each agent, Settings), shown only with unsaved changes, right below the change; the founder approved it | Decided by the founder differently; the problem (a save button the user does not see) is solved by showing Save next to the change |
| REQ-017 (comment 5 (2)) | A sticky bottom bar with Enter, the reason and "Save and enter" | Enter and its plain reason in the page header ("Save or cancel your changes first.") | Decided by the founder differently; AC-021 checks Ryan's own test case on the new page |
| REQ-018 (comment 5 (4)) | A plain reason for every blocker | 732 gives plain reasons for unsaved changes, loading and saving; the not-runnable reason stays raw | Partly kept: the not-runnable reason becomes plain (REQ-003); the saved-choice reason too (REQ-022) |
| REQ-019 (comment 5 (3)) | "Changed" marks | Save/Cancel appear only where something changed | Retired: the row already marks the changed part |
| REQ-020 (comment 5 (3)) | Pressing the blocked Enter scrolls to the first thing to fix | Not in the approved design | Retired: a new interaction on the founder-approved header; Ryan can ask for it again |
| REQ-021 | A failed save keeps every unsaved edit | 732 reloads the agents' setup after a failed agent save | Out of this ticket (FU-007); "Check again" (REQ-005) keeps edits |
| UC-004, UC-005; AC-016..AC-020, AC-022, AC-024..AC-027; TXT-PAGE-*, TXT-WS-*, TXT-GATE-*, TXT-BAR-*, TXT-CHANGED, TXT-PART-*; DEC-007, DEC-008, DEC-010..DEC-012 | — | — | Retired with the requirements above; DEC-009/FU-003 (a manifest field for "folder required") stays a follow-up |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes`
- Linked UI/UX or interaction supplement: this section, on top of autobyteus-732's approved page (its `ui-ux-spec.md`, linked from 732's requirements doc in `tickets/done/application-full-mode-exit-732/`).
- Linked runnable UI reference, separate design repository/root, UI/UX specification, and applicable support artifacts: N/A — not applicable to this ticket's addition
- Product ticket record and folder (externally owned): N/A — not applicable
- Design repository revision or commit: N/A — not applicable
- UI/UX user-confirmation reference: Ryan saw the texts in this conversation on 2026-12-06 and waived a pre-merge check ("no i dont check myself … as long as its clean i dont check"); DEC-016
- Approved visual-reference baseline: 732's approved page; the screenshots taken for REQ-010 become this ticket's reference
- Normative visual and interaction details:
  - The notice sits inside the Agents section, right under its heading and above the first agent card; amber (a step to finish, not an error), like 732's other amber reason text. Title, the problem lines, one effect line, "Fix it in one of these ways:" and the fixes as a short list in REQ-005's order, then a secondary "Check again" button.
  - The sign-in button, the command (monospace, with Copy) and the settings links sit inside their fix line.
  - The agent cards no longer show 732's amber raw-issue box. A stale or refused choice shows TXT-CHOICE-* in the place 732 shows the server sentence.
  - The reason under Enter in the header uses TXT-ENTRY-NOT-RUNNABLE when the slot cannot run; 732's other reasons are unchanged.
  - Problem lines name runtimes with the app's runtime names, the application by its name, the agent by its slot name when the application has two or more (732 shows slot names only then).
- Explicitly illustrative fixture content or permitted implementation variation: exact styling classes, icon, spacing; text keys' names.
- Required screens, states, transitions, feedback: not runnable (notice), signing in (waiting text, Cancel), sign-in failed (Studio's text), checking again (button busy), check failed (TXT-CHECK-FAILED), runnable after save/check/sign-in (notice gone, Enter enabled); a stale or refused choice (TXT-CHOICE-*).
- Product decisions that need the user: none (DEC-016).

### UI texts (TXT-*)

`{app}` application name, `{runtime}` runtime name, `{provider}` provider name, `{slot}` the agent's slot name. Fixes in brackets are controls.

| Text ID | English | Chinese (zh-CN) |
| --- | --- | --- |
| TXT-TITLE | {app} can't run yet | {app} 暂时还不能运行 |
| TXT-SIGNIN | {app} is set to use {runtime}, which isn't signed in on this computer. | {app} 设置为使用 {runtime}，但这台电脑上的 {runtime} 尚未登录。 |
| TXT-KEY-PROVIDER | (SR-010 wording fix: "a Anthropic model") {app} is set to use a model from {provider}, and no {provider} API key is saved in AutoByteus. | {app} 设置为使用 {provider} 的模型，但 AutoByteus 中还没有保存 {provider} 的 API 密钥。 |
| TXT-KEY-RUNTIME | {app} is set to use {runtime}, and its API key isn't saved in AutoByteus. | {app} 设置为使用 {runtime}，但 AutoByteus 中还没有保存它的 API 密钥。 |
| TXT-RUNTIME | {app} is set to use {runtime}, which isn't available on this computer. | {app} 设置为使用 {runtime}，但这台电脑上没有可用的 {runtime}。 |
| TXT-MODEL | {app} is set to use a model that {runtime} doesn't offer on this computer. | {app} 设置使用的模型，这台电脑上的 {runtime} 并不提供。 |
| TXT-SAVED | Your saved choice for {slot} no longer works with this version of {app}. | 你为 {slot} 保存的选择已不适用于当前版本的 {app}。 |
| TXT-OTHER | {app} can't use its current runtime on this computer. | {app} 无法在这台电脑上使用当前的运行时。 |
| TXT-EFFECT | Until this is fixed, {app} can't start its agents, so you can't enter it yet. | 在解决之前，{app} 无法启动它的智能体，所以暂时还不能进入。 |
| TXT-FIX-INTRO | Fix it in one of these ways: | 可以用以下任一方式解决： |
| TXT-FIX-CHOOSE | Choose another runtime or model below (for example Claude, a model with an API key, or a local model), then press Save. | 在下方选择其他运行时或模型（例如 Claude、使用 API 密钥的模型或本地模型），然后点击“保存”。 |
| TXT-FIX-CHOOSE-SLOT | (two or more agents) Choose another runtime or model for {slot} below (for example Claude, a model with an API key, or a local model), then press Save. | 在下方为 {slot} 选择其他运行时或模型（例如 Claude、使用 API 密钥的模型或本地模型），然后点击“保存”。 |
| TXT-FIX-SIGNIN | Or sign in to {runtime} here: [Sign in to {runtime}]. The setup is checked again when you're done. | 或者在这里登录 {runtime}：[登录 {runtime}]。完成后会自动重新检查。 |
| TXT-SIGNIN-WAITING | Finish signing in to {runtime} in your browser. [Cancel] | 请在浏览器中完成 {runtime} 的登录。[取消] |
| TXT-SIGNIN-NOT-STARTED | (SR-010) Couldn't start signing in to {runtime}. Try again in a moment. (followed by the TXT-FIX-COMMAND line when the runtime has a command) | 无法开始登录 {runtime}，请稍后再试。 |
| (Studio's existing) `settings.agentRuntimes.signIn.failed` | (SR-010, CR-004) shown when a started sign-in finished without signing in, with the button to try again | existing zh-CN text |
| TXT-FIX-COMMAND | Or sign in to {runtime}: open a terminal on this computer, run this command, then press Check again: `{command}` [Copy] | 或者登录 {runtime}：在这台电脑上打开终端，运行下面的命令，然后点击“重新检查”：`{command}` [复制] |
| TXT-FIX-COMMAND-NODE | Or sign in to {runtime}: open a terminal on the computer that runs this node, run this command, then press Check again: `{command}` [Copy] | 或者登录 {runtime}：在运行此节点的电脑上打开终端，运行下面的命令，然后点击“重新检查”：`{command}` [复制] |
| TXT-FIX-KEY | Or save the {provider} API key in [Settings → API Keys], then press Check again. | 或者在 [设置 → API 密钥] 中保存 {provider} 的 API 密钥，然后点击“重新检查”。 |
| TXT-FIX-INSTALL | Or install {runtime} in [Settings → Agent Runtimes], then press Check again. | 或者在 [设置 → 智能体运行时] 中安装 {runtime}，然后点击“重新检查”。 |
| TXT-FIX-SAVED | Press Reset to defaults, or choose again and press Save. | 点击“恢复默认”，或重新选择后点击“保存”。 |
| TXT-CHECK-AGAIN | Check again | 重新检查 |
| TXT-CHECKING | Checking… | 正在检查… |
| TXT-CHECK-FAILED | Couldn't check again. Try once more in a moment. | 无法重新检查，请稍后再试。 |
| TXT-COPY / TXT-COPIED | Copy / Copied | 复制 / 已复制 |
| TXT-ENTRY-NOT-RUNNABLE | Can't run yet: {short reason}. | 暂时还不能运行：{short reason}。 |
| TXT-SHORT-SIGNIN / -KEY / -RUNTIME / -MODEL / -SAVED / -OTHER | {runtime} isn't signed in / an API key is missing / {runtime} isn't available / the model isn't offered / the saved choice no longer works / its runtime can't be used | {runtime} 尚未登录 / 缺少 API 密钥 / {runtime} 不可用 / 不提供该模型 / 保存的选择已失效 / 无法使用其运行时 |
| TXT-CHOICE-UNAVAILABLE | This choice isn't available right now. | 此选项当前不可用。 |
| TXT-CHOICE-INVALID | This choice can't be used here. Choose another one. | 此选项无法在这里使用，请另选一个。 |
| TXT-CHOICE-GONE | (SR-007; the name of a saved agent or team that no longer exists, on 732's agent line before its "isn't available any more" tag) Your earlier choice | 你之前的选择 |

"Reset to defaults" in TXT-FIX-SAVED is 732's existing button label (`resetToPackageDefaults`); the zh-CN text names that button's existing Chinese label (the implementation uses the label as it is in the zh-CN messages). Commands (`{command}`): Codex App Server `codex login`; Grok Build `grok login --oauth`; Claude Agent SDK `claude auth login`; Antigravity CLI `agy` (sign in when it asks). Texts not listed keep their 732 wording.

## Quality And Non-Functional Requirements

| Quality ID | Related Requirement / AC IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-006 | Privacy | Visible text contains no internal ID, slot key, code, status constant or server sentence | All issue kinds, stale choices | Component tests assert absence |
| QR-002 | REQ-007 | Accessibility | Fix controls are buttons/links with names; the waiting text and the check result are announced politely | Notice | Component tests |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `No`
- Data or state that must be preserved: saved slot overrides, bindings, configuration values; the user's unsaved changes across "Check again".
- Loss, reset, rebuild, or regeneration that is acceptable: none.
- Retention, privacy, compliance, volume, downtime, or operational constraints: none.
- Unknowns requiring downstream investigation: none.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| `@autobyteus/application-sdk-contracts` `ApplicationLaunchIssue` | Gains the optional `cause`; clean cut, one release (DESIGN.md rule 9) | DESIGN.md; implemented | None |
| Studio sign-in (`composables/settings/useAgentRuntimes.ts`) | Reused as is (unchanged by 732) | Code | None |
| Codex / Claude CLIs | `codex login`, `claude auth login` | Measured | Vendor renames (low) |
| autobyteus-732 page | Layout unchanged; this ticket adds the notice and replaces raw texts only | 732 requirements REQ-009, DEC-012 | None |

## Supplemental Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- |
| This doc § UI texts | User-facing wording | REQ-003..REQ-007, REQ-022 | SR-006 | Approved within direction; shown to Ryan 2026-12-06, no further check (DEC-016) |
| `tickets/done/application-full-mode-exit-732/requirements-doc.md` (on `origin/personal`) | The page this ticket builds on | REQ-008, AC-021 | Final (finalized ticket) | Founder-approved, not changed here |
| Task context files (API-24 log, screenshots, P-2 proposal) | Evidence | AC-001, AC-002, AC-009 | Final | Evidence |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | A native-runtime model (LM Studio fixture, or an API-key model from the test vault) is acceptable as "a native model" for AC-003/AC-009 when no Claude login exists | Validation environment | API/E2E | Open |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | What is a "real definition error" vs a not-runnable slot? | Decides what quarantines | Launch readiness already separates `INVALID_PACKAGE` (package-scope) from `HOST_REQUIREMENT_MISSING` (host override / host capability); the definition validator covers definitions, tools, skills, runtime adapters | Everything the user can fix on the page or in Settings is "not runnable" (all `HOST_REQUIREMENT_MISSING` issues, including a stale saved choice, which otherwise even blocks its own Reset). Everything that needs a new package is a definition error | Solution Designer | Decided |
| DEC-002 | Standalone host | It has no setup page | Keep fail-fast / relax | Keep fail-fast: out of the Task's scope, and a developer gets the reason at once | Solution Designer | Decided |
| DEC-003 | How to offer "sign in" | Easiest fix after "choose another" | Link to Settings / exact command only / button on this page | A button on this page that reuses Studio's own sign-in and checks again by itself; the command where the window cannot sign in, and for command-line runtimes | Solution Designer | Decided |
| DEC-004 | Runtime names | Consistency | "Codex" (Ryan's example) vs the app's names ("Codex App Server") | The app's one list of names (GLOSSARY.md), the same name the user sees in Settings → Agent Runtimes | Solution Designer | Decided |
| DEC-005 | One line per member or grouped | Brief Studio shows three identical lines | Group by problem kind and runtime/provider | Grouped: one line per distinct problem | Solution Designer | Decided |
| DEC-006 | Interaction with autobyteus-37 and autobyteus-46 | Task asked | Configuration routes are not availability-gated; catalog installs use the same transition path | No change to either; both benefit; the settings' own gate reason keeps its 732 place in the order | Solution Designer | Decided |
| DEC-009 | Applications that need the user's own folder | Ryan: "the page asks for it with a reason" | No manifest field for it; a package-format change | Not in this ticket; FU-003 | Solution Designer | Decided (Ryan informed) |
| DEC-013 | (SR-005) Where the notice goes on 732's page, and "Show technical details" | 732 removed technical details and every developer notice from the page (founder) after Task comment 2 asked for them behind a toggle; 732 shows raw issue lines inside each agent card | (a) one notice at the top of Agents; (b) a plain box in each agent card; (c) above the Agents section | (a): the problem concerns the agents, so it sits where the fix is made; one notice groups identical problems of several members and agents (DEC-005), which per-card boxes cannot. No technical-details toggle: the founder's later decision for the same page wins over the earlier suggestion; the server sentences stay in the API for support | Solution Designer | Decided |
| DEC-014 | (SR-005) How the user re-checks after fixing outside the page | 732 removed "Refresh setup" (only "Try again" after a load error) | Ask the user to reload the page / a "Check again" button in the notice / poll | "Check again" in the notice: only shown when there is something to check, one click, keeps the user's unsaved changes (a page reload would lose them); the sign-in button needs no click at all | Solution Designer | Decided |
| DEC-015 | (SR-005) What of Task comments 4 and 5 is still this ticket's after autobyteus-732 | The user asked the designer to judge relevance on the latest base | 732's approved design (its DEC-012) answers comment 4 and the core of comment 5 differently and later | Keep the plain reasons (comment 5 (4)) and check Ryan's own test case on the new page (AC-021); retire the rest (§ Superseded By autobyteus-732). Re-doing them would contradict a founder-approved design that came after the comments | Solution Designer (the user delegated the judgment, 2026-12-06) | Decided |
| DEC-016 | (SR-006) Does Ryan check the texts and screenshots before the merge? | Task comments 2 and 3 asked for it | Ryan, 2026-12-06, after reading the designed message in this conversation: "no i dont check myself. what is your message you designed? as long as its clean i dont check" | No pre-merge check; "clean" is verified by code review and API/E2E (AC-014: texts as in § UI texts, no ID, code or server sentence) | Ryan | Decided |
| DEC-017 | (SR-009) How to make Save visible next to the change on 732's page | AC-021 failed (IMP-32): Enter and its reason are 1,144 px from the Settings Save row, so no view holds both while the header scrolls | (a) pin the part's own Save/Cancel row to the bottom of the view while its part is on screen (CSS sticky inside the part); (b) a sticky header with Enter and the reason; (c) a page-level save bar (SR-003, retired) | (a): the smallest change that answers Ryan's case: the reason stays in the header (visible right after the change, as IMP-32 shows), and Save is right in view next to the part being edited; it adds no control, keeps 732's per-part saves and positions, and only shows when something is unsaved. (b) takes height from every application page all the time; (c) contradicts 732's approved per-part saves. Within the direction (Ryan's comment 5, the manager's acceptance case); the user is informed | Solution Designer | Decided |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | Acceptance-Criteria IDs | Scenario IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-001 | BEH-001, BEH-002 | AC-001, AC-002, AC-003, AC-009 | SCN-001, SCN-002 | API-24 |
| REQ-002 | UC-001 | BEH-005 | AC-010 | SCN-005 | — |
| REQ-003 | UC-003 | BEH-003, BEH-004 | AC-003, AC-004, AC-006, AC-023 | SCN-003 | TXT-ENTRY-NOT-RUNNABLE |
| REQ-004 | UC-002 | BEH-003 | AC-005, AC-008, AC-023, AC-030 | SCN-003 | TXT-* |
| REQ-005 | UC-002, UC-003 | BEH-003 | AC-006, AC-007, AC-008, AC-029 | SCN-004 | TXT-* |
| REQ-006 | UC-002, UC-006 | BEH-003, BEH-010 | AC-005, AC-028 | SCN-003, SCN-007 | — |
| REQ-007 | UC-002 | BEH-003 | AC-012 | SCN-003 | TXT-* |
| REQ-008 | — | BEH-003..BEH-007 | AC-013, AC-021 | SCN-008 | 732 |
| REQ-009 | — | BEH-006 | AC-011 | SCN-006 | — |
| REQ-010 | — | — | AC-014, AC-021 | — | — |
| REQ-011 | — | — | AC-015 | — | — |
| REQ-015 | UC-002, UC-006 | BEH-003, BEH-010 | AC-008, AC-028 | SCN-007 | — |
| REQ-022 | UC-006 | BEH-010 | AC-028 | SCN-007 | TXT-CHOICE-* |
| REQ-023 | — | BEH-009 | AC-021, AC-031 | SCN-008 | IMP-32 |

## Architecture Phase Input

- Approved scenario IDs: SCN-001..SCN-008.
- Constraints: launch refusal unchanged; definition-error quarantine unchanged; standalone fail-fast unchanged; no stored-data change; 732's page layout unchanged; `ApplicationLaunchSetupPanel.vue` (465 lines) must stay at or under 500; `ApplicationTeamLaunchProfileEditor.vue` (514) must not grow; one sign-in owner (`useAgentRuntimes`).
- Server part: implemented, reviewed (CRR-001/CRR-002 raised no server finding) and green on the new base.
- Known risks: RSK-001, RSK-002 (investigation notes).

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `Yes` (732's approved page is the base; nothing here changes it beyond the notice and plain texts)
- Applicable UI/UX approval and final visual-reference basis are recorded: `Yes` (DEC-016)
- Material assumptions and decisions are visible, each decision with reasoning and recommendation: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: None

### Approved Basis Ready For Design

- Approval recorded: `Yes` (Solution Designer within the direction, the user having delegated the relevance judgment; user informed)
- Exact requirements and supplement approval basis recorded: `Yes` (SR-005)
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: None
