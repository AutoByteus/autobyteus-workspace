# Docs Sync Report

## Scope

- Ticket: `turn-failure-error-and-continue` (Project Task `autobyteus-83`)
- Trigger: the validated package from the Code Reviewer (test-code review `CRR-009` Pass), reviewed route, `Large` / `High`
- Bootstrap base reference: `origin/personal` `5fb7eccc55`
- Integrated base reference used for docs sync: `origin/personal` `c1c29f4283`, merged into the ticket branch by merge `ea9c52e35a` (parents `dc9401a83d` and `c1c29f4283`)
- Post-integration verification reference: the rerun plan in `release-deployment-report.md` ("Initial Delivery Integration Refresh"), run on `ea9c52e35a`; docs edits are on top of it

## Why Docs Were Updated

- Summary: a failed turn is now a stored record, one card at its turn, an Error status wherever a run's status shows, a one-click Continue and a Switch model picker, on every runtime, standalone, Team and Org. The implementation updated the server-side docs and the glossary; the web docs (the one place that says how the frontend shows a run's status, a Team's and an Org's, and how an error reaches the conversation) did not change at all and still said "a stopped run is gray" and described only the generic `ERROR` event. Review round `SR-015` (an Org unit's standing) had no doc either.
- Why this should live in long-lived project docs: the next change to a run's row, a Team's status, the conversation's error rows or the phone must know that "offline" is liveness and "Error" is a display rule over `last_turn_failed`, that a failure is a stored record folded into one card, and that one claim decides who continues it.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | the project's design rules; the ticket's design cases | No change | the three design cases of this ticket live in `docs/design-cases.md`, which `DESIGN.md` links by file, not by case number (no reference to a renumbered case) |
| `TESTING.md` | the project's testing guideline; API/E2E recorded two discrepancies | No change by delivery | already updated by API/E2E on the branch: `pnpm test:e2e` is the repository root's script, and the Linux fresh-start recipe; the base's own edits (editable vault, Applications wording) merged cleanly beside them. Checked after the merge: both read true |
| `RELEASE.md` | the project's release guide | No change | read for this delivery: the opening, Finalization Target, Secret Gate and Release Decision (the sections from "Checks Before Tagging" on are the release's own and do not apply: no release). No step of what delivery uses was wrong or missing; the guide's two path and tool details that differ here (the user's checkout path, `gitleaks` not on `PATH`) are recorded as deviations in the report, not as fixes to the guide |
| `GLOSSARY.md` | the ticket's terms (Failed turn, Shown preface) | No change by delivery | updated by implementation; merged beside the base's own edit without conflict |
| `docs/design-cases.md` | three cases added by this ticket and two sets added by autobyteus-779 and autobyteus-774 on the base | Updated | the only textual conflict of the merge: both sides added cases 46-48. This ticket's three cases are now 50, 51 and 52, each with a "Cited as Case N in autobyteus-83's records" line (the file's own rule: the later-merged ticket renumbers, as in the autobyteus-774 precedent) |
| `autobyteus-server-ts/docs/design/agent_websocket_streaming_protocol.md` | `TURN_FAILED`, `CONTINUE_TURN`, `CONTINUE_TURN_RESULT`, `last_turn_failed` | No change by delivery | updated by implementation; read and checked against the code's frame shapes |
| `autobyteus-server-ts/docs/modules/run_events.md` | the failure, the claim, Continue, `last_turn_failed`, the run-status feed's Org list | No change by delivery | updated by implementation, thorough; its anchor is cited by the new web section |
| `autobyteus-server-ts/docs/modules/agent_execution.md`, `agent_memory.md`, `model_routing.md`, `autobyteus-ts/docs/agent_memory_design.md`, `test-support/conversation-order/README.md` | files the ticket changed | No change by delivery | updated by implementation |
| `autobyteus-server-ts/docs/modules/run_history.md` | the ticket added three lines (the preface); `SR-015` added `standingOf` | Updated | see below |
| `autobyteus-server-ts/docs/modules/agent_runtimes.md` | the GraphQL query `fallbackLaunchSuggestion` is named by no doc | Updated | see below |
| `autobyteus-web/docs/agent_execution_architecture.md` | the web owner of run status, the stream handlers and the conversation's error rows | Updated | see below |
| `autobyteus-web/docs/agent_teams.md`, `agent_orgs.md`, `projects.md`, `workspace_layout.md`, `remote_access.md` | each states what a stopped or offline row shows | Updated | see below |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/agent_execution_architecture.md` | New section, new handler entry, amended list | "A Failed Turn: The Card, Continue And Switch Model": the one card per turn (`turnFailureHandler.ts`), the latest-card-only rule and who may continue (`canContinueFailedTurn`), one click one command (`continueFailedTurn.ts`) with the outcome vocabulary and what each does to the card, Switch model's picker (`ChatModelMenu`, only models that can run now, suggestion first), the shown preface (`FullMessageToggle.vue`); "A failed run reads Error, not Offline": `displayedRunStatus`, `displayedTeamStatus`, `agentOrgRunShowsError`, liveness stays on the raw status. A `turnFailureHandler.ts` entry in the handler list. "Error Event Nuance" now lists `TURN_FAILED` and says the terminal `ERROR` adds no row of its own | the web had no description of any of it |
| `autobyteus-web/docs/agent_teams.md` | Corrected | "A stopped run is gray" now says: unless a member's latest turn failed and the failure is open; the Team reads Error exactly when its own status is idle or offline and a member's failure is open; a working member keeps it running; Stop and input read the raw status | the text was wrong after this ticket |
| `autobyteus-web/docs/agent_orgs.md` | Corrected | the Org root row "keeps its own dot" except that it reads Error while a unit's failure is open and none is working (DEC-021 B); a Team row reads Error the same way | same |
| `autobyteus-web/docs/projects.md` | Added | a Task's root that is not live and whose latest turn failed reads Error; a closed Task's root stays Offline whatever its last turn did (DEC-018) | the "Task root line" described only Offline for such a root |
| `autobyteus-web/docs/workspace_layout.md` | Corrected | a stopped run's rows show offline, or Error where the row's latest turn failed | same |
| `autobyteus-web/docs/remote_access.md` | Added | the phone's failed-turn card, Continue and Switch model, and the Error reading in its run list | the phone chapter listed every phone feature but this one |
| `autobyteus-server-ts/docs/modules/run_history.md` | Added | `AgentRunHistoryCatalogService.standingOf`: a unit run of an Org container has no row of its own and answers from its Org's row; an Org's agent unit switches like any run (Model Routing's automatic switch, the person's Switch model); an archived Org's unit is refused as "the run was archived" | `SR-015` / `IR-006` changed it; no doc said so |
| `autobyteus-server-ts/docs/modules/agent_runtimes.md` | Added | the query `fallbackLaunchSuggestion(agentDefinitionId, failedRuntimeKind, failedLlmModelIdentifier)`: the picker's suggestion, never the failed launch, `null` when nothing fits, reads and changes nothing | no doc named the query |
| `docs/design-cases.md` | Conflict resolved by renumbering | cases 50, 51, 52 (see above) | the merge |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| A failure is a stored record, one per turn | `TURN_FAILED` is replayed from a `turn_failure` raw trace, so a live view and a reload fold the same frame into the same card | design-spec (DS-006), DEC-020 | `autobyteus-web/docs/agent_execution_architecture.md`, `run_events.md` (existing) |
| "Offline" is liveness, "Error" is display | `last_turn_failed` rides beside `status`; only the displayed word changes, never Stop, input or restore | requirements REQ-004, SR-006/SR-007 | `autobyteus-web/docs/agent_execution_architecture.md`, `agent_teams.md`, `agent_orgs.md`, `projects.md` |
| One claim per failure | Continue (two clients) and Model Routing race for one claim; the loser is told `already_continued` | DEC-016 | `run_events.md` (existing), the web section (outcomes) |
| An Org unit's standing is its Org's | a unit run has no catalog row of its own; the switch and the archive check ask `standingOf` | SR-015, `IR-006` | `run_history.md` |
| A closed Task's worker stays offline | finished work is not a run to continue | DEC-018 | `autobyteus-web/docs/projects.md` |
| The Org row shows Error | red dot and "Error" while a unit's failure is open and none is working | DEC-021 (B) | `agent_orgs.md`, the web section |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| "An error is a live row only" (`run_events.md`) | the stored failure and its card | `run_events.md` (replaced by implementation), the web section |
| Continue as a notice posted through `LiveAgentRoots.postNotice` | `FailedTurnContinuation` with `AgentInputTarget`; `LiveAgentRoots` is Model Routing's alone | `run_events.md` (Continue paragraph) |
| "A stopped run is gray" | a stopped run whose latest turn failed reads Error | `agent_teams.md`, `workspace_layout.md`, the web section |

## Docs Impact Found Beyond The Design's Doc List

The design named five server docs. The web docs and `run_history.md`, `agent_runtimes.md`, `agent_orgs.md`, `projects.md`, `workspace_layout.md` and `remote_access.md` were not on it and were stale or silent. Added by this delivery (above). Not a follow-up: they describe this ticket's own change.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket, hygiene and secret gates, finalization
- Notes: no code was touched by the docs edits; each claim was checked against the source file it names (`turnFailureHandler.ts`, `runStatusDisplay.ts`, `workspaceTeamAggregateStatus.ts`, `workspaceHistoryTeamBranchStatus.ts`, `taskRootPresentation.ts`, `activeContextStore.ts`, `agent-run-history-catalog-service.ts`, `standalone-in-place-runtime-switch.ts`, `available-agent-runtimes.ts`) and against `run_events.md`.
