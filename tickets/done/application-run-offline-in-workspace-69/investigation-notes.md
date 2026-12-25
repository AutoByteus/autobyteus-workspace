# Investigation Notes

## Investigation Meta

- Package identifier: `application-run-offline-in-workspace-69` (autobyteus-69)
- Task worktree / branch: `autobyteus-worktrees/autobyteus-69-app-run-status` / `codex/autobyteus-69-app-run-status`
- Resolved base: `origin/personal` at `6a569d8bd7` (v1.5.21-beta.8 plus docs); still the newest on 2026-12-25 when this was handed on
- Finalization target: `origin/personal`
- Bootstrap: done (install, server build, `nuxt prepare`); no blocker
- Current solution revision: SR-002
- Authorities read (2026-12-25): `requirements-engineering.md`, `design-principles.md`, `ticket-scope.md`, `finding-the-cause.md`, `project-documents.md`, `handoff.md`, `reality-check.md`; the repository's `DESIGN.md`, and `TESTING.md`'s browser-probe and environment sections
- Investigation status: complete

## Initial Request And Clarifications

- The user (2026-12-24, on 1.5.21-beta.2): an application's agent, opened from its Agent activity, first shows busy (blue), "after a while" Offline, while it still works; with all his applications.
- His screenshots: the run's view says Offline, and two minutes later the application's Agent activity still says Working. The view also shows a notice about a lost Codex session.
- Constraints: public repository, so no names of private applications and no screenshots of his; test-owned instances only.

## Answers To The Task's Questions

| Question | Answer | Established |
| --- | --- | --- |
| Why Offline while it works? | The web page reads the run list every 5 s. A run that is open but not in the list is taken as not running: its stream is closed and Offline is written. With "Show application runs" off (the default), no application run is in the list. | Reproduced (R1), and removed by a trial patch of that rule |
| Only the status, or live updates too? | Live updates stop too, since the stream is closed. A second input of the application never appears in the view. | Reproduced (R3) |
| Is the lost Codex session connected? | It is not needed for the fault: it appears with a scripted agent and no Codex. Why his run lost its session was not looked into further: FU-001. | Reproduced without Codex |
| Are runs not started by an application affected? | Yes: a working run of the user's own that six newer runs of the same agent and folder push out of the list. | Reproduced (R4) |
| Is 39767a9740 (autobyteus-729) related? | No. It is about how a Team's status is put together from its members. | Read |
| On the newest `origin/personal`? | Yes, at `6a569d8bd7`. | Reproduced |

## Source Log

| Date | Source Type | Exact Source | Relevant Finding |
| --- | --- | --- | --- |
| 2026-12-25 | Code | `autobyteus-web/stores/runHistoryLoadActions.ts:281-320` `reconcileDiscoveredActiveRuns` | The cause: every open single run that is not listed as active is disconnected and written Offline; "not listed" and "listed as not active" are one case |
| 2026-12-25 | Code | same file, Team loop | A Team whose stream is connected is skipped (autobyteus-461 SR-045); one whose stream is not, is written Offline, also when it is only missing from the list |
| 2026-12-25 | Code | `composables/runHistory/useRunHistorySectionLoad.ts` | The list is read again every 5 s while it is on screen; the rule runs after every read |
| 2026-12-25 | Code | server `run-history/services/workspace-run-history-service.ts`, `application-run-visibility.ts` | Not listed: applications' runs while the setting is off, runs beyond the newest six per agent and folder (Workspaces list), archived runs, hidden internal agents, runs delegated from a stored run, closed delegations |
| 2026-12-25 | Code | server `services/agent-streaming/agent-stream-handler.ts:271-284` `unbindStoppedRun`; `application-run-stream-sessions.ts:59`; `agent-run-follower.ts` | A run's stream reports its end by itself with the stopped status, for the user's and for applications' runs; it stays open and follows a restore |
| 2026-12-25 | Code | `stores/__tests__/collaboration/delegatedRunsNotListed.spec.ts`, third test | Pins the fault: "a run the user opened that is not listed is torn down as before" |
| 2026-12-25 | Doc | `tickets/done/application-runs-delete-and-status-80/requirements-doc.md` REQ-007 | An application's run view is read-only with "Stop available": the red Stop in its row is approved behavior |
| 2026-12-25 | Doc | `autobyteus-web/docs/agent_execution_architecture.md`, `docs/applications.md` | "The view and the run-list row show the run's real status and follow it live": the documented behavior, which the page breaks when the list does not hold the run |

## Existing Use Cases And Supported Product Paths

The requirements doc's Use Cases table holds the current behavior per `UC-*` with its evidence.

## Relevant Codebase And Technical Facts

| Path / Component | Current Behavior | Implication |
| --- | --- | --- |
| The list (`ListWorkspaceRunHistory`) | A chosen part of the runs | Absence says nothing about a run |
| The run's stream | Sends status and events, and the end | It is the source for an open run; the Teams' rule (SR-045) and autobyteus-541 D-C1 already say so |
| `agentRunStore.connectToAgentStream` / `agentRunStreamReconnection.ts` | A lost stream reconnects by itself; its snapshot brings the status | An unlisted run needs nothing from the list |
| `agentRunStore.terminateRun` | The user's Stop closes the stream and writes Offline itself | Does not depend on the refresh |
| `stores/topLevelRunSources.ts:17-18` | Already computes the listed agent and Team run IDs, for another purpose | The same fact is needed here: share it |

## Structural And Payload Surface Inventory

- Payload: none.
- Structural: web page only. No API, stored data, server, stream, security or deployment change: confirmed absent.

## Runtime, Probe, Or Reproduction Findings

Probe: `probes/app-run-status-repro.mjs`. It starts a real built node, the web page, Chrome and a test application with the scripted Antigravity agent (`HOLD_TURN` keeps it working); no model and no key. Each opened view is sampled for 20 s: shown status against the application's own.

| Case | Unchanged code (`evidence/base-6a569d8bd7/`) | Trial patch (`evidence/premise-check/`) |
| --- | --- | --- |
| R1 application's single agent, working | Running until 3 s, **Offline** from 4 s while working; its stream closed at 3.2 s | Running throughout |
| R2 application's team, working | Running throughout | same |
| R3 application's idle agent, then a second input | Idle, **Offline** from 4 s; after the second input Offline while working, the message missing | Idle, then Running, the message shown |
| R4 the user's working run, pushed out of the list | **Offline** from 6 s while running; its stream closed at 5.2 s | Running throughout |
| R5 the user's working run, listed | Running | same |
| R6 as R1 with "Show application runs" on | Running | same |

No page errors in either run.

The first status sample of a view can be `Initializing` for up to a second, until its stream's snapshot (autobyteus-541).

- Trial patch: in the single-run loop, runs that the list does not hold were skipped. Web tests with it (`stores/__tests__/run-history`, `delegatedRunsNotListed.spec.ts`): 183 passed, 1 failed, which is the test that pins the fault.
- Not tried: the same change in the Team loop (read only); an application run's end while unlisted, and reopening after the fix (AC-003, AC-004).
- Temporary diagnostics: the trial patch, reverted; `git status` showed no changed tracked file.
- Reproduction for implementation, from the worktree root (`<scratch>` is an own folder outside the repository with `home` and `tmp`):

```
env -i PATH="$HOME/.nvm/versions/node/v22.23.2/bin:/usr/bin:/bin" HOME=<scratch>/home TMPDIR=<scratch>/tmp LANG=C.UTF-8 COREPACK_HOME="$HOME/.cache/node/corepack" node tickets/in-progress/application-run-offline-in-workspace-69/probes/app-run-status-repro.mjs --output-dir=<new folder> [--seconds=20] [--only=R1,R3]
```

It records and asserts nothing.

## Persisted Data And State Facts

None affected.

## Product Design Request Context

Not stated; not applicable.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Related IDs | Status |
| --- | --- | --- | --- | --- |
| `probes/app-run-status-repro.mjs` | Solution Designer | Reproduction | AC-001, 002, 005, 007, 009 | Kept in the ticket; API/E2E decides on a durable check |
| `evidence/base-6a569d8bd7/`, `evidence/premise-check/` | Solution Designer | Results before the change and with the trial patch | same | Final |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution | Status |
| --- | --- | --- | --- | --- |
| U-001 | Unknown | Why the user's run lost its Codex session | FU-001 | Follow-up |
| R-001 | Risk | A run the list no longer holds keeps its connection after it ended, until the page is loaded again | Design spec, Risks | Accepted |

## Requirement Implications

One cause serves all changed use cases, so the user's own runs are in scope (DEC-001).

## Notes For Architecture Design

The list may speak only about runs it holds. `runHistoryLoadActions.ts` has 496 lines: the change must not take it over 500.
