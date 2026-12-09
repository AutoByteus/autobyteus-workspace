# Requirements Document

## Document Status

- Status: `Approved` (SR-004 behavior; SR-006 adds the full Use Cases table UC-001…UC-024, an evidence-only restructure of identities, no behavior changed)
- Current solution revision ID: `SR-006`
- Package identifier: `application-runs-delete-and-status-80`
- Request / ticket: Project Task `autobyteus-80`
- Requested by: `/project_task_manager` (run `project_task_manager_2f41a1df4e464bf2aa8970327d9d7ad0`), for the user (Ryan)
- Requirements owner: Solution Designer
- Date: 2026-12-09
- Approved by and reference: `Solution Designer within the direction (user informed)`; references: my message to the user in this conversation, 2026-12-09 (SR-001); for SR-003 the user's decision DEC-007 and his go-ahead (2026-12-09: "Go ahead with the merge design"), my message informing him of REQ-010/REQ-011 (2026-12-09)
- Exact approved requirements baseline / solution revision: this document at SR-004 (REQ-001…011, AC-001…018, SCN-001…014, DEC-001…003, DEC-005…008). SR-004 changed only the wording of AC-006, AC-014 and SCN-010 to match preserved behavior (architecture review AR-003, AR-004); no intended behavior changed, so the approval carries over (Solution Designer within the direction)
- Behavior-defining supplements and their approved versions: None

## Problem And Desired Outcome

- Problem:
  1. Nothing an application leaves behind can be deleted. Lead Radar keeps every search, failed ones included, and has no delete. Each search's agent run stays in the Runs list, and the node refuses the user's delete of it ("Remove the application to delete its runs"). The SDK lets an application start, message, follow and stop its runs, but not delete them.
  2. An application's working run shows "Offline" in the run view. Reproduced: the view shows a snapshot taken when it was opened, with status "offline", and never updates while the run works and ends. The Runs list row shows the same grey dot.
- Affected actors or systems: the user; installed applications (Lead Radar now; Proofline, Brief Studio, Socratic Math Teacher, future team-based apps); the node's run view, Runs list and application platform; the application SDK.
- Desired outcome: the user deletes a search in Lead Radar, and everything that search left behind goes with it: its leads and other results, its agent run in the Runs list, and that run's memory. Every application gets the same ability from the platform. An application's agent or team run shows its real, live status in the run view, like any other run, and stays read-only.
- Observable definition of success: on a built node with Lead Radar installed, deleting a failed, a finished and a running search removes them from Lead Radar, from Agent activity and the Runs list, and removes their runs' memory. The run view of a working Lead Radar run shows the same status words as other runs and follows the run live until it ends. The same holds for a team-based app's run.

## Relevant Current And Desired Behavior

| Behavior ID | Kind | Related Scenario IDs | Evidence-Backed Current Behavior | Desired Behavior | Intentionally Preserved Behavior | Investigation Evidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | SCN-001, SCN-002 | Lead Radar has no delete; failed searches stay | Delete for every search, with a confirmation | Start, Stop, Run again, draft actions | Notes: Lead Radar source at `246f0ca`; screenshot 10 |
| BEH-002 | Contract | SCN-003 | The SDK offers no delete of a run | An application can delete a run it started (agent or team), with its memory | Every existing SDK method and its behavior | SDK `index.ts:226` |
| BEH-003 | User | SCN-004 | The Runs list refuses the delete of an installed app's run | Still refused; the message says to delete it in the application | Delete of the user's own runs; Archive of app runs; after the app is removed, its runs are ordinary history | `application-run-visibility.ts:49`; probe SD-01 |
| BEH-004 | User | SCN-005 | An app run's view: status "Offline" and a frozen snapshot while the run works | Real status and live updates, as for any run | Read-only: no message box (the app's notice instead), no "+", model settings read-only, Stop stays | Screenshot 11; probe SD-01 |
| BEH-005 | User | SCN-005 | Runs list row of an app run: grey (offline) while working | Same status as the run view | Listing only with "Show application runs" on | Screenshot 11; status projection source |
| BEH-006 | User | SCN-006 | App team runs use the same lookups (read, not yet reproduced) | Same as BEH-004/005 for a team and its members | Read-only team view | Notes BEH-006 |
| BEH-007 | User | — | Agent activity shows Working/Done/Stopped/Failed correctly | A deleted run leaves Agent activity | Status words and rules (autobyteus-732 DEC-017) | `application-agent-activity-service.ts` |

## Stakeholders, Actors, And Outcomes

| Actor / Stakeholder | Goal Or Responsibility | Required Outcome | Important Constraint |
| --- | --- | --- | --- |
| User (Ryan) | Keep Lead Radar and the Runs list clean; trust the run view | Delete what he no longer wants; see what a run is doing | Deletion is permanent and confirmed |
| Installed application | Owns its records and decides what the user can delete | A platform capability to delete its own runs | Can delete only runs it started |
| Node (platform) | Owns runs, their memory and history | Removes a run completely and consistently when its app asks | Never deletes another app's or the user's runs on an app's request |
| Application developers | Build on the published SDK | Same ability for every app, documented | Published contract versions unchanged (DEC-003) |

## Scope Guardrail (Mandatory)

### In-Scope Use Cases

Every use case in scope, with one `UC-*` identity used by the design spec, reviews, implementation handoff and tests (SR-006: the design's working labels U1…U22 became these IDs; UC-001…UC-005 keep their meaning, UC-004 narrowed to the run view with the Runs list and team view as UC-020 and UC-021; UC-006 is now the app's agent start, and the machinery requirement REQ-010 covers UC-006…UC-019, UC-022, UC-024). Evidence-only restructure: no intended behavior changed.

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | User, Lead Radar search detail, Delete | confirm → search, its rows and its platform run are gone; list re-reads | refused while its run is live or a delegated run works: error shown, nothing deleted | New | No delete (A-14) | SCN-001, SCN-002 | Supported Normal |
| UC-002 | Contract | App backend, `agentExecution.delete(bindingId)` | binding, its runs and rows gone; Agent activity re-reads | unknown or another app's ID resolves, nothing changes; live run refused | New | No method (A-11) | SCN-003; AC-005, AC-006, AC-011 | Supported Normal |
| UC-003 | User | User, Runs list Delete on an installed app's run | refused with a message naming the app | — | Changed (message) | Refused, generic message (A-12) | SCN-004; AC-010 | Supported Normal |
| UC-004 | User | User opens an app's run in the run view | real, live status; read-only | commands refused (`RUN_OWNED_BY_APPLICATION`) | Changed | Offline, frozen (SD-01) | SCN-005; AC-007, AC-009 | Supported Normal |
| UC-005 | Contract | App developer reads the developer guide | the run-lifecycle boundary and deletion are documented | — | New | Not documented | REQ-009 | Supported Normal |
| UC-006 | Contract | App backend, `startAgent` | run with app tools, no integrations | refused while the app platform quiesces or is closed | Refactored | Separate copy of the run machinery (A-21) | Same as current | Supported Normal (SCN-007) |
| UC-007 | Contract | App backend, `startAgentTeam` | members with app rules; teammates message each other | invalid team definition refused at start | Refactored | Same (copy) | Same as current (invalid team refused earlier, design SR-005) | Supported Normal (SCN-007) |
| UC-008 | System | App's agent calls a tool | app tools, no node integrations | — | Refactored | Same (copy) | Same as current | Supported Normal (SCN-008) |
| UC-009 | System | App's agent publishes an artifact | the app receives it | — | Refactored | Same (copy) | Same as current | Supported Normal (SCN-008) |
| UC-010 | Contract / Operational | App input to a stopped run; node start with an open binding | run restored idle with app rules; binding ATTACHED | refused without the Application profile | Refactored | Same (copy) | Same as current | Supported Normal (SCN-009, SCN-010) |
| UC-011 | Contract / User | App's or user's Stop of an app run | run ended, binding TERMINATED | member run: stop the team | Refactored | Same (copy) | Same as current | Supported Normal |
| UC-012 | User | User stops one app | only its runs end | — | Passing through | Per-app stop by bindings | Same as current | Supported Normal |
| UC-013 | Operational | App platform stops | all app runs end; user runs keep running | — | Refactored | Same (copy) | Same as current | Supported Normal (SCN-012) |
| UC-014 | User | User's own run | General rules (integrations) | — | Refactored | Same | Same as current | Supported Normal |
| UC-015 | System | Team definition changes | user teams follow; app teams keep members | — | Refactored | Same (copy hid app teams) | Same as current | Supported Normal (SCN-013) |
| UC-016 | Operational | Node restart | reminders/resume for user runs only | — | Refactored | Same (copy) | Same as current | Supported Normal (REQ-011) |
| UC-017 | System | User's agent or a peer messages a run by ID; running-agents listing | app run answers "not running", not listed | — | Refactored | Same (copy) | Same as current | Supported Normal (SCN-011; AC-015) |
| UC-018 | Operational | Runtime update | waits for app agents too | — | Refactored | Same (add-on count) | Same as current | Supported Normal |
| UC-019 | User | Workspace removal | blocked while an app run uses it | — | Changed | Not blocked (copy invisible) | Blocked | Supported Normal |
| UC-020 | User | Runs list holds an app run | real status dot | — | Changed | Grey (A-05) | SCN-005; AC-008 | Supported Normal |
| UC-021 | User | User opens an app's team; team rows | live team view and rows | commands refused | Changed | Offline | SCN-006; AC-008 | Supported Normal |
| UC-022 | Operational | Standalone application host runs an app | same outcomes as in the studio | app runs refused for the user's delete there too | Refactored | Own copy; app-run visibility not passed (SR-005, SR-006) | Same as the studio | Supported Normal |
| UC-023 | User | User deletes or archives his own run | removed | refused while live | Passing through | Catalog liveness check | Same as current | Supported Normal |
| UC-024 | User | User continues a run of an app he removed | run continues with the Application rules from its record | refused if the Application profile is not attached | Changed | Gets the user's integrations | SCN-014; DEC-008 | Supported Explicit Edge |

### Out Of Scope

- Deleting app runs directly from the Runs list or Agent activity (stays refused, DEC-001).
- Proofline, Brief Studio, Socratic Math Teacher: no delete feature is added to them; they gain the capability only (follow-up if wanted).
- Releasing AutoByteus, the SDK or Lead Radar: only with the user's yes (DEC-004).
- Lead Radar follow-ups of autobyteus-78 (e.g. a search that stays running forever).
- Files an agent wrote into an application's shared `workspace/` folder (not per run).
- The application listing's ability to require a minimum AutoByteus for a capability (FU-001).
- What happens to an app's runs when the app is removed (unchanged).

### Non-Goals

- Bulk deletion ("delete all failed searches") and undo.
- Changing which runs are listed where (Agent activity, "Show application runs").
- Making app runs writable by the user.
- Separate run machinery per application (one shared set of rules for application runs is enough: per-app separation rests on each run's binding, investigation third pass).

### Preserved Behavior Boundary

- BEH-001 preserved column; BEH-003: user's own run deletion and Archive unchanged, app-removal semantics unchanged; BEH-004: the read-only rules of autobyteus-732 REQ-011 (notice, no "+", read-only model settings, Stop); BEH-007 status words.
- Every existing SDK method keeps its behavior; installed apps built with SDK 0.1.1/0.1.2 keep working unchanged (no contract version change).
- UC-006…UC-019, UC-022, UC-024 (REQ-010, REQ-011): every behavior of the user's own runs; every behavior of application runs (start, input, stream to the app, artifacts to the app, Stop of a run, Stop of one app, platform stop, package update, binding recovery, standalone host); members of an app's team still talk to each other; an app's runs still get no integrations and are still invisible to the user's agents.

### Prerequisites

None.

### Review Authority

- Every blocking `Design Impact` or implementation-correction finding must cite an approved requirement, acceptance criterion, or preserved-behavior ID that it protects.
- A finding that would introduce new product behavior, policy, threat model, migration obligation, compatibility promise, or operational contract is a `Requirement Gap`; it requires explicit user approval before becoming authoritative.
- An adjacent concern outside the approved boundary may be recorded as a non-blocking risk, recommendation, or follow-up. It is not a required design correction, unless it is a prerequisite.
- A downstream reviewer comment does not amend this requirements basis.

## Requirements

| Requirement ID | Requirement | Related Behavior IDs | Priority / Criticality | Rationale | Feasibility Evidence | Source / Decision Reference |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | An application can delete a run it started, by its binding: an agent run, or a team run with all its member runs. If the run is still working, it is stopped first. Deleting removes the run from the node completely: its conversation and memory (traces, work journal, memory files), its run-history entry (so it leaves the Runs list and memory search), the ad-hoc Tasks delegated from it, and the node's record of the binding (so it leaves Agent activity). Deleting an already deleted or unknown binding succeeds and changes nothing. | BEH-002, BEH-007 | Must | The user's request; the app owns the decision, the platform owns the run | N/A | Task; DEC-001, DEC-006 |
| REQ-002 | An application can delete only runs it started itself. A request for another application's or the user's run changes nothing and is refused or reported as not found. | BEH-002 | Must | Isolation between apps and the user | N/A | DEC-001 |
| REQ-003 | In Lead Radar the user can delete any search (done, failed, stopped or running) after confirming. Deleting removes the search and everything it stored (profile, leads, drafts and decisions, companies, Tavily queries and results) and its run (REQ-001). A running search is stopped and deleted. A search whose run never started has only its own data to delete. | BEH-001 | Must | The user's request | N/A | Task; DEC-002 |
| REQ-004 | A deletion never leaves a half-deleted search the user can see. If the run cannot be deleted, the search stays as it was and the user sees why. If the search's data cannot be deleted after its run was, the search stays listed and deleting it again completes the deletion. | BEH-001 | Must | Consistency the Task asks for | N/A | DEC-002 |
| REQ-005 | The run view of an application's agent run shows the run's real status with the same words as any other run (e.g. working, idle, offline after it ended), and follows the run live (messages, tool calls, status) while it works, until it ends: when opened while working, when opened later, and after a page reload. | BEH-004 | Must | The user's request | Reproduced defect (SD-01) | Task |
| REQ-006 | The same holds for an application's team run and each of its members, and for the Runs list row of an application run (when "Show application runs" is on). | BEH-005, BEH-006 | Must | "In the future I also have agent team run"; one status everywhere | N/A | Task; DEC-005 |
| REQ-007 | The run view of an application's run stays read-only as today: the application's notice instead of the message box, no "+", read-only model settings, Stop available. | BEH-004 | Must | Task: "stays read-only to the user as today" | N/A | autobyteus-732 REQ-011 |
| REQ-008 | The Runs list still refuses to delete an installed application's run; its message tells the user to delete it in that application (or to remove the application). | BEH-003 | Should | One entry point for deletion keeps the app's records consistent | N/A | DEC-001 |
| REQ-010 | The node runs every agent and team run, the user's and the applications', on one run machinery: one place knows every live run. Each run gets the rules of whoever started it, fixed when it starts and kept for its whole life, including after a restart and after its application is removed: an application's run gets the application's tools and never the node's integrations, gets only the runtime hand-over notice, is never a collaboration root (no delegation, no Org, not resumed by the node after a restart), and, for a team, keeps its members when its definition changes; its published artifacts reach the application. The user's own runs behave exactly as before. Stopping one application ends only its runs; stopping the application platform ends all application runs and no user run. Studio features that show or guard runs (status, live view, file changes, team messages, runtime update guard, workspace removal guard) see application runs like any run. The same holds in the standalone application host. | UC-006 | Must | The user's decision: one machinery instead of a copy (DEC-007); the copy is the root cause of BEH-004…006 | Investigation third pass; use-case-spines.md section 7 | DEC-007, DEC-008 |
| REQ-011 | Application runs stay outside the user's collaboration as today: a user's agent cannot message an application's run by run ID (it is told the run is not running, as today), `list_running_agents` does not list them, and the node's restart reminders and restart resume do not include them. Members of an application's team still message each other. | UC-006 | Must | Preserves the isolation the separate copy gave for free | Investigation third pass (readers of live runs) | DEC-007 |
| REQ-009 | The capability is added without changing any published SDK contract version; it ships as a new SDK version whose compatibility row names the minimum AutoByteus, and the developer guide documents the run-lifecycle boundary (what an application owns, what the platform does on delete) and what an application sees on an older AutoByteus. | BEH-002 | Must | Task constraint; other apps get the same ability | Precedent SDK 0.1.2 (`openExternalLink`) | DEC-001, DEC-003 |

## Acceptance Criteria

| Acceptance-Criteria ID | Related Requirement IDs | Related Behavior / Scenario IDs | Preconditions / Trigger | Observable Expected Outcome | Important Alternate Or Failure Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-003, REQ-001 | BEH-001 / SCN-001 | Lead Radar has a Done, a Failed and a Stopped search, each with a run | The user deletes each after confirming; it leaves the Searches list; its leads, drafts, companies and Tavily rows are gone from `app.sqlite`; its run leaves Agent activity and the Runs list (switch on); its run folder and history row are gone; memory search no longer finds it | Cancel in the confirmation changes nothing | Lead Radar real-node e2e (scripted model, Tavily stand-in); built node UI end to end with screenshots |
| AC-002 | REQ-003, REQ-001 | SCN-002 | A search is running | Delete after confirming stops the run and deletes the search and run as in AC-001; no late event brings the search back | — | Lead Radar real-node e2e |
| AC-003 | REQ-003 | SCN-001 | A search whose launch failed (no run) | Delete removes it; nothing else changes | — | Lead Radar unit/e2e |
| AC-004 | REQ-004 | SCN-001 | The node refuses or fails the run deletion | The search stays with all its data, and the page shows a message; a retry after the node recovers deletes it | Data deletion fails after the run was deleted: the search stays listed; deleting again completes | Lead Radar unit tests with a failing context; e2e where practical |
| AC-005 | REQ-001 | SCN-003 | An app deletes a binding whose run's view is open, or that the Runs list shows | The Runs list and Agent activity no longer list it (on their next refresh, as for the user's own deletes); an open run view of it does not show it as running | Second delete of the same binding: success, no change | Server tests; built node check |
| AC-006 | REQ-002 | SCN-003 | App A asks to delete a binding of app B, or a user run's ID | Nothing is deleted. App B's binding ID is unknown in app A's database, so the call resolves exactly as for an unknown ID (REQ-001's idempotent delete); that is how "not found" is reported (SR-004 wording, ARCH-REV-001 AR-004) | — | Server tests: B's binding and runs unchanged after A's call |
| AC-007 | REQ-005 | BEH-004 / SCN-005 | A Lead Radar search's run is working | Its run view shows the same working status as a user run and updates live (new tool calls, messages); when the run ends, the status changes to the ended state without reopening; reopening or reloading shows the real status | — | SD-01 probe turned into a server test (first `AGENT_STATUS` live, frames follow); built UI screenshots while running and after finishing |
| AC-008 | REQ-006 | BEH-005, BEH-006 / SCN-005, SCN-006 | "Show application runs" on; an app agent run and an app team run (Brief Studio) are working | Runs list rows show the working dot; the team view shows real team and member statuses and live updates | — | Server tests; built UI check with Brief Studio |
| AC-009 | REQ-007 | BEH-004 | Opening an app run, working and ended | Notice instead of the message box, no "+", model settings read-only, Stop present (while working) | — | Existing web tests stay green; UI check |
| AC-010 | REQ-008 | BEH-003 | The user deletes an installed app's run from the Runs list | Refused with a message naming the app and pointing to it | After the app is removed: deletable as before | Server and web tests |
| AC-012 | REQ-010 | SCN-007, SCN-008 | An app starts an agent run and a team run (Lead Radar, Brief Studio) on each supported runtime | Runs start, stream to the app and deliver artifacts as before; an app agent's runtime session carries no integration variables and offers the app's tools; a user agent started at the same time still gets its integrations | — | Server tests per runtime factory; real-node e2e with Lead Radar and Brief Studio |
| AC-013 | REQ-010 | SCN-009 | App runs and user runs are working | Stop of one app ends only that app's runs; stopping the app platform ends every app run and no user run; the user's Stop on an app's run ends it through the app's binding as before | — | Server tests |
| AC-014 | REQ-010, REQ-011 | SCN-010 | The node restarts while an app run and a user run are busy | The user run gets its restart reminder/resume as before. The app run gets no restart reminder and the node's restart resume does not continue its work; the app platform's binding recovery restores it idle with the app's rules (no integrations), as today, and its binding stays ATTACHED; the app's next input continues it (SR-004 wording, AR-003) | A restore with the Application rules missing is refused with a clear error, never run with the user's rules | Server tests (ATTACHED binding still ATTACHED after restart, run built with the Application profile); real-node e2e restart |
| AC-015 | REQ-011 | SCN-011 | A user's agent knows an app run's ID | `send_message_to(target_agent_run_id)` answers that the run is not running; `list_running_agents` does not list it; members of an app's team message each other as before | — | Server tests, before and after the merge: user agent → app team member and → app standalone agent, peer → app team member: not running; app teammate → teammate: delivered |
| AC-016 | REQ-010 | SCN-012 | A team definition used by a user team run and an app team run changes | The user's team follows; the app's team keeps its members and gets no change notice | — | Server tests |
| AC-017 | REQ-010 | SCN-013 | The standalone application host runs Brief Studio | Start, input, stream, artifacts, stop and shutdown work as before; no integrations | — | Standalone host lifecycle suite; package `pnpm start` check |
| AC-018 | REQ-010 | SCN-007 | Source | One agent run manager and one team run manager per process; application platform code constructs no run manager, registry or run-service owner other than its two policy instances; the boundary test states it | — | Architecture test |
| AC-011 | REQ-009 | BEH-002 | SDK build and docs | Contract versions stay 5/6/7/1; SDK version and compatibility row added; the developer guide documents the boundary, the new method, and behavior on an older AutoByteus; apps built with SDK 0.1.2 still load and run | — | SDK gates (`application-sdk:verify`); docs review; an app built with 0.1.2 runs on the new node |

## Relevant Scenarios And Journeys

| Scenario ID | Kind | Actor / Initiator / Governing Contract | Coherent Goal Or Governing Event | Supported Trigger / Entry Surface | Starting Condition | Product-Level Steps Or Event Sequence | Expected Outcome | Supported Alternate / Error Behavior | Scenario Validity | Independent Evidence / Decision Reference | Related Requirement / AC IDs |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | User | User | Remove a finished or failed search he no longer wants | Lead Radar page, a search's Delete | Search done/failed/stopped | Select search → Delete → confirm | Search, its results and its run are gone everywhere | Cancel; node refuses → message, search kept | Supported Normal Scenario | Task (failed searches in screenshot 10) | REQ-001, 003, 004; AC-001, 003, 004 |
| SCN-002 | User | User | Abandon and remove a search still running | Same | Search running | Delete → confirm | Run stopped; all removed | — | Supported Normal Scenario | Task ("failed ones included"; a running search is one of the list's states) | REQ-003; AC-002 |
| SCN-003 | Contract | Application backend | Remove a run it started | `context.agentExecution` (new method) | App has bindings | App calls delete with a binding ID | Run and its memory removed; binding gone | Unknown/deleted binding: no change; other app's run: refused | Supported Normal Scenario | Task: "what the platform offers applications for it" | REQ-001, 002, 009; AC-005, 006, 011 |
| SCN-004 | User | User | Delete an app's run from the Runs list | Runs list delete (switch on) | App installed | Delete | Refused, told where to delete | App removed: deletable | Supported Normal Scenario | 732 DEC-016 | REQ-008; AC-010 |
| SCN-005 | User | User | See what an app's agent is doing | Agent activity / Runs list / link → run view | Run working or ended | Open; watch | Real status; live updates; read-only | Reload; reopen later | Supported Normal Scenario | Task screenshot 11 | REQ-005, 006, 007; AC-007, 008, 009 |
| SCN-007 | Contract | Application backend | Start its agent or team run and get its results | `context.agentExecution.startAgent`/`startAgentTeam` | App installed | Start → stream → artifacts → done | Same as today, on the one machinery | — | Supported Normal Scenario | Every installed app | REQ-010; AC-012, AC-018 |
| SCN-008 | Contract | Application's agent | Use the app's tools; never the node's integrations | Tool call in a run session | App run working | Calls app tool; integration variables absent | App tools work; no integration access | — | Supported Normal Scenario | Kernel builder `integrationRunAccess: null` ("Application runs get no integration access") | REQ-010; AC-012 |
| SCN-009 | User / Operational | User; server shutdown | Stop one app; stop the platform | App list Stop; server stop | Runs working | Stop | Only that app's runs / every app run end; user runs untouched by the platform stop | — | Supported Normal Scenario | `application-run-control-service.ts`; platform lifecycle | REQ-010; AC-013 |
| SCN-010 | Operational | Node restart | Continue after a restart | Node start; app input | Busy runs at shutdown | Restart → app sends input | User runs resumed/reminded; app runs restored idle by binding recovery with the app's rules, continued by the app's input | Restore without the Application rules: refused | Supported Normal Scenario | Restart resume (autobyteus-285/448/638); binding recovery | REQ-010, REQ-011; AC-014 |
| SCN-011 | Contract | User's agent | Message a run by ID | `send_message_to(target_agent_run_id)`, `list_running_agents` | An app run is live | Send / list | App run not reachable or listed | — | Supported Explicit Edge Scenario | Run-ID messaging contract (autobyteus-492); app isolation (A-25) | REQ-011; AC-015 |
| SCN-012 | User | User | Edit a team definition | Team definition editor | User and app team runs of it are live | Save | User team follows; app team keeps members | — | Supported Normal Scenario | Team following (DS-006 of its ticket); `NO_TEAM_DEFINITION_FOLLOWING` | REQ-010; AC-016 |
| SCN-013 | Operational | Developer | Run an app standalone | `pnpm start` / standalone host | Package built | Start, use, stop | As today | — | Supported Normal Scenario | Dual-host foundation `247795f5f4` | REQ-010; AC-017 |
| SCN-014 | User | User | Continue a run of an app he removed | Runs list → run view | App removed; its run is ordinary history | Open, send a message | The run continues with the rules it started with (no integrations) | — | Supported Explicit Edge Scenario | 732 DEC-016 (ordinary history after removal); DEC-008 | REQ-010 |
| SCN-006 | User | User | Same for an app's team run | Agent activity → team view | Team run working | Open; watch | Real team and member statuses; live | — | Supported Normal Scenario | Task ("in the future I also have agent team run"); Brief Studio | REQ-006; AC-008 |

## UI, Interaction, And Experience Requirements

- Applicable: `Yes` (small; no Product Design request)
- Linked UI/UX or interaction supplement: N/A — not applicable
- Product ticket / design repository / user confirmation / visual baseline: N/A — not applicable
- Normative details:
  - Lead Radar: a **Delete** action for the selected search, beside its existing actions (Stop / Run again). A confirmation names the search and says it cannot be undone, e.g. "Delete the search for autobyteus.com? Its leads, drafts and the agent's run are deleted. This can't be undone." For a running search it also says the search is stopped. After deleting, the list refreshes and the next search (or the empty state) is shown. While a delete is in progress the action cannot be pressed twice. (DEC-002)
  - Run view and Runs list: the existing status display and dot, no new element.
  - Runs list refusal message: names the app and says to delete the run in it (DEC-001).
- Product decisions that need the user: none (the UI details above are decided within the direction; DEC-002).

## Quality And Non-Functional Requirements

| Quality ID | Related Requirement / AC IDs | Area | Measurable Requirement Or Constraint | Conditions / Scope | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-002, AC-006 | Security | An app's delete reaches only bindings recorded under its own application ID | Every call | Server tests |
| QR-002 | REQ-001, AC-001 | Privacy | After deletion no file of the run remains in its run folder and no history/memory-search entry names it | Agent and team runs | e2e file checks |
| QR-003 | REQ-009, AC-011 | Compatibility | Apps built with SDK 0.1.1/0.1.2 load and run unchanged | New node | e2e with Lead Radar 1.0.1 package |

## Data Continuity And Acceptable Loss

- Persisted or external data affected: `Yes`
- Data or state that must be preserved: all other searches, runs, bindings, settings; the user's own runs.
- Loss that is acceptable: exactly what the user deletes (the search's data and its run's memory), by his confirmed action.
- Constraints: permanent delete; no migration (existing searches and bindings are deletable as they are).
- Unknowns requiring downstream investigation: whether an open run view or a stale Runs list of a deleted run needs a live notice (UNK-002).

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior Or Constraint | Evidence / Authority | Uncertainty Or Risk |
| --- | --- | --- | --- |
| Application SDK on npm | New method; contract versions unchanged; new version row | docs, RELEASE.md | Lead Radar's merge needs it published (DEC-004) |
| RELEASE.md SDK order | SDK ships after an AutoByteus release that carries the change | RELEASE.md:620 | Needs a beta first (DEC-004) |
| Application listing | Gates contract versions only | listing doc | FU-001 |

## Supplemental Artifacts

| Artifact Path | Purpose | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- |
| `probes/sd01-application-run-status.e2e.test.ts` | Reproduction | REQ-005, AC-007 | Current | Evidence only |

## Assumptions

| Assumption ID | Assumption | Why It Is Necessary | Validation Plan / Owner | Status |
| --- | --- | --- | --- | --- |
| ASM-001 | Team runs share the agent-run status gap | REQ-006 | Established by reading in design (investigation A-05…A-09); API/E2E reproduces it before the fix with Brief Studio (AC-008) | Read (High) |
| ASM-002 | Every Lead Radar search with a run has a binding found by its search ID | REQ-003 | Lead Radar always uses the search ID as `launchRequestId` (since 1.0.0) | Read |

## Decisions

| Decision ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Decision Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | Who owns which part of a deletion (the boundary)? | The Task asks the team to decide and record it for all apps | (a) App decides, platform deletes the run on the app's request; (b) user deletes runs in the Runs list and the platform tells the app; (c) both | The application owns its records and its user's delete action; the platform owns runs, their memory and history, and gives apps a delete of the runs they started. (b) would leave the app's records pointing at a missing run, needs a new event every app must handle, and two entry points disagree. So: (a). The Runs list keeps refusing an installed app's run (732 DEC-016), with a message pointing to the app; after the app is removed its runs are ordinary history. Documented in the developer guide. | Solution Designer | Decided |
| DEC-002 | Lead Radar's delete: which searches, what confirmation, order of deletion | Visible behavior; consistency | Any state vs not running; confirm vs none | Any search, including a running one (stopped then deleted), because a running search the user wants gone should not need two steps. Always confirm (permanent). Delete the run first, then the search's rows, so a failure never leaves a visible search without its run's records; a retry completes. | Solution Designer | Decided |
| DEC-003 | Is a contract version change needed? | Task constraint; every installed app | Bump backend definition contract 7→8 (the node accepts only one version: every installed app, Lead Radar 1.0.1 and Proofline included, would stop loading until rebuilt) vs additive method with unchanged contract versions (precedent: SDK 0.1.2 `openExternalLink`) | Additive: no contract version changes; SDK 0.1.3 with its compatibility row and minimum AutoByteus; the guide says what an app sees on an older AutoByteus (the call fails) and Lead Radar names its minimum AutoByteus, as it does today. Recorded why: a bump would break every installed app for one optional method. The listing cannot gate it (FU-001). | Solution Designer | Decided |
| DEC-004 | Releases needed to finish the ticket (delivery order; no effect on intended behavior) | Lead Radar builds only on the published SDK; RELEASE.md: an SDK change ships after an AutoByteus release that carries it | (a) After the platform merge: an AutoByteus beta, then SDK 0.1.3 on npm, then Lead Radar merged on main (no Lead Radar release); (b) same plus a Lead Radar release and listing entry; (c) merge the platform only, Lead Radar waits until a later beta | Decided (a): the shortest path to "merged" for both repositories; a Lead Radar release stays a separate yes. The beta and the npm publish are public and cannot be taken back, so each is still confirmed with the user right before it happens (Task constraint). | Solution Designer, by the user's delegation (2026-12-09: "release order of course you plan") | Decided |
| DEC-005 | Fix the Runs list row status and team runs too? | Consistency | Header only vs every place the status of an app run is shown | Every place: the header, the live view, the Runs list row, team and member statuses; one cause, one fix. | Solution Designer | Decided |
| DEC-006 | What does deleting a run remove? | Completeness | — | Same as the user's own delete of a run (run folder with conversation, traces, work journal; history row; memory-search entry; ad-hoc Tasks from it), plus the binding and its pending events. Not the app's shared workspace files (not per run). | Solution Designer | Decided |
| DEC-008 | Which rules does a run get after its application is removed (SCN-014)? | Security: today such a run, continued by the user, runs in the user's copy with his integrations | (a) the rules of whoever started it, from its own record, forever; (b) the user's rules once the app is gone | (a): the boundary must not depend on whether the app is still installed, and a run's record is the one fact that never changes; the only visible effect is that such a continued run has no integrations, which is the safer and more predictable answer. Within DEC-007's "each run carrying its starter's rules". | Solution Designer | Decided |
| DEC-007 | Keep the application scope's separate copy of the run machinery, or run application runs on the same machinery as the user's own runs, in this ticket? | The separate copy is why every status view missed app runs (A-01…A-09) and why the delete safety check knows only the user's runs; a follow-up would mean building workaround code now and removing it later | (a) keep the copy, add a shared live-run lookup (SR-002); (b) one copy, each run carrying its starter's rules (tools, integrations, Stop of an app), in this ticket; (c) (b) as a later ticket | The user's words (2026-12-09 07:30 CET): "if you're able to see a cleaner architecture, why not?" and "in this ticket, right? … Why as a follow-up?" Decided (b). The Solution Designer first verifies the single-copy design (per-run backend settings, Stop of one app, platform restart/update, the user's own runs unaffected) and reports if it does not hold. Verified (investigation third pass, use-case-spines.md section 7); the user said on 2026-12-09 "Go ahead with the merge design" after the history of the split and its benefits were discussed | User | Decided |
| DEC-009 | Go for the public releases and the Codex quota during the release smoke | Delivery DR-001 Blocked for confirmation; the user wants a new beta now (via `/project_task_manager`: "I think we could first release a new beta first"); Codex quota spent | (a) beta now, Codex waived in the smoke; (b) wait for the Codex reset | (a), the user's own call: "Waive codex please I have no codex tokens now" (2026-12-09). Residual: no live Codex turn on this change (FU-014) | (a). Release set (amends DEC-004's "no Lead Radar release"): beta `v1.5.16-beta.2` → SDK 0.1.3 on npm → Lead Radar 1.1.0 (SDK `^0.1.3`, minimum AutoByteus the beta) merged on `main` and released, because a user can delete searches only with that Lead Radar; the user's yes for the beta and, when needed, the SDK and Lead Radar releases, relayed by `/project_task_manager` | The user |
| DEC-010 | Release Lead Radar 1.1.0 without its real-Tavily search gate? | Lead Radar RELEASE.md "Release Decision": one real search with a real Tavily key must pass first. This machine has no validation Tavily key, the vault's Anthropic key is rejected (FU-014), Codex has no tokens, and Lead Radar's TESTING.md forbids the machine's own Claude login (delivery, 2026-12-09) | (a) waive the real search for 1.1.0, as the founder did for 1.0.1 (autobyteus-77 DEC-007); (b) the user assigns a validation Tavily key and a live model, delivery runs one real search, then releases; (c) merge to `main` only, release later | Recommend (a): 1.1.0 changes only Delete; the agent's prompt and tools are unchanged, so TESTING.md's live-run rule does not apply; the real-node suite (API-80-08) and the Delete suite passed against this AutoByteus change with the Tavily stand-in; the same waiver was given for 1.0.1. Waiving a project's own release gate is the user's call (public release, cannot be undone). Decided (a): the user, 2026-12-09: "If we need to release lead radar then do the release". The release is needed, because a user can delete searches only with Lead Radar 1.1.0 (DEC-009), and the real search cannot run here, so the release goes ahead without it. Delivery runs the real-node suite against beta.2 first, as the release guide asks for a release candidate | The user | Decided (a) |

## Traceability

| Requirement ID | Use-Case IDs | Behavior IDs | Acceptance-Criteria IDs | Scenario IDs | Supplemental / Product Design Evidence |
| --- | --- | --- | --- | --- | --- |
| REQ-001 | UC-001, UC-002 | BEH-002, BEH-007 | AC-001, AC-002, AC-005 | SCN-001…003 | — |
| REQ-002 | UC-002 | BEH-002 | AC-006 | SCN-003 | — |
| REQ-003 | UC-001 | BEH-001 | AC-001…003 | SCN-001, SCN-002 | — |
| REQ-004 | UC-001 | BEH-001 | AC-004 | SCN-001 | — |
| REQ-005 | UC-004 | BEH-004 | AC-007 | SCN-005 | SD-01 |
| REQ-006 | UC-020, UC-021 | BEH-005, BEH-006 | AC-008 | SCN-005, SCN-006 | — |
| REQ-007 | UC-004 | BEH-004 | AC-009 | SCN-005 | — |
| REQ-008 | UC-003 | BEH-003 | AC-010 | SCN-004 | — |
| REQ-009 | UC-002, UC-005 | BEH-002 | AC-011 | SCN-003 | — |
| REQ-010 | UC-006…UC-019, UC-022, UC-024 | BEH-004…006 (root cause) | AC-012…014, AC-016…018 | SCN-007…010, SCN-012…014 | use-case-spines.md |
| REQ-011 | UC-016, UC-017 | — | AC-014, AC-015 | SCN-010, SCN-011 | use-case-spines.md |

## Architecture Phase Input

- Approved scenario IDs: SCN-001…SCN-006.
- Constraints: read-only rules of 732; no contract version change; the app may touch only its own bindings; reuse the user's delete removal.
- Deferred to design: the SDK method's name and result; where the node routes run-view lookups for app runs; deletion order inside the node; a live notice for open views (UNK-002); Lead Radar's command and UI placement within DEC-002.
- Technical facts to verify: team-run status gap (ASM-001); history list refresh after a delete; late run events after a binding is deleted.
- Known risks: the shared memory folder with two catalog-service instances (shared state per folder: verified safe by `agent-run-history-catalog-state.ts`).

## Readiness Check

### Content Ready For Approval

- Relevant current behavior is evidence-backed: `Yes`
- Desired and preserved behavior are explicit: `Yes`
- Scope and non-goals are clear: `Yes`
- Requirements and acceptance criteria are testable and traceable: `Yes`
- Applicable scenarios are covered with validity and evidence: `Yes`
- Product design and supplemental evidence is integrated consistently: `N/A`
- Applicable UI/UX approval and final visual-reference basis are recorded: `N/A`
- Material assumptions and decisions are visible, each with reasoning and recommendation: `Yes`
- Content ready for approval: `Yes`
- Remaining content blocker: None (DEC-004 decided, delivery only)

### Approved Basis Ready For Design

- Approval recorded: `Yes` (Solution Designer within the direction; user informed)
- Exact requirements and supplement approval basis recorded: `Yes`
- Approved requirements package ready for architecture design: `Yes`
- Remaining blocker: None (DEC-004 decided 2026-12-09)
