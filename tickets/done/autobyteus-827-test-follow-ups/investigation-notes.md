# Investigation Notes: autobyteus-827

## Investigation Meta

- Package identifier: `autobyteus-827-test-follow-ups`
- Request / ticket: Project Task autobyteus-827, text of 2026-12-29 (five items)
- Workspace root / task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-827-test-follow-ups`, branch `codex/autobyteus-827-test-follow-ups`
- Repository mode: Git
- Base: `origin/personal`. Investigated at `1b88350f44`, then fast-forwarded to `f547dadce7` (autobyteus-996, 1.5.22-beta.5). Of the files this ticket reads, only `agy-failure-cli.mjs` changed in between (14 lines added).
- Finalization target: `personal`
- Bootstrap: done; dependencies installed, server and SDK packages built (INV-00 to INV-04)
- Current solution revision: `SR-001`, `SR-002`
- Authorities read: `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `reality-check.md`, `project-documents.md`, `handoff.md`, 2026-12-29
- Status: complete

## Initial Request And Clarifications

- Original: one ticket of about thirty small test follow-ups. On 2026-12-29 the user cut it to five exact errors: "Your scope is now these FIVE and nothing else"; "A new failure you find is a follow-up, unless it has the same cause as one of the five."
- Item 1: "CHECK FIRST whether the product or the test is wrong; a product fault is told to the user."
- Findings on items that moved elsewhere were handed over in `findings-on-moved-items.md`.

## Source Log

| Date | Type | Source | Finding |
| --- | --- | --- | --- |
| 2026-12-29 | Code | `autobyteus-server-ts/src/agent-team-execution/services/team-run-service.ts:264-292` | `restoreForInput` and `resolveManagedTeamRun` return any registered Team root, also one that is stopping |
| 2026-12-29 | Code | `…/domain/root-team-run-materialization-gate.ts:9-12` | A stopping root refuses work with "is not accepting materializing operations" |
| 2026-12-29 | Code | `…/services/agent-team-run-manager.ts:198-240, 452-463` | `restoreTeamRun` already waits for a stopping root (`completeStoppingRoot`) and then restores it |
| 2026-12-29 | Code | `src/standalone-agent-run-root/services/standalone-agent-run-root-manager.ts:129-150, 279-289` | A single agent's run waits until its stop has ended, then is loaded again |
| 2026-12-29 | Code | `src/services/agent-streaming/agent-team-stream-handler.ts:175-187` | The user's message asks for the active run, else `restoreForInput` |
| 2026-12-29 | Code | `src/agent-team-execution/services/team-run-agent-access.ts:89-104` | A peer owner's message uses `resolveManagedTeamRun` |
| 2026-12-29 | Code | `src/agent-org-execution/container/compose-agent-org-containers.ts:63-66`, `agent-org-container.ts:39-45` | An Org's Team unit uses `resolveManagedTeamRun` too; the Org counts as live until all units have stopped |
| 2026-12-29 | Code | `src/remote-collaboration/inbound/delegated-run-state-handler.ts` | Closing a peer's Team records it closed, then stops it |
| 2026-12-29 | Git | `d374ced87b` (autobyteus-461) | Introduced the shortcut |
| 2026-12-29 | Git | `2435819d10` (2026-12-20) | Fixed the seven migration order tests; `9eca7e472a`, `7cc7d41756`, `d1ac2769b7` kept them current |
| 2026-12-29 | Git | `c17a11f2ef`, `dd8d688fba` | Removed what the message-history suite imports |
| 2026-12-29 | Web | releases.electronjs.org | Electron 42.11.16, the desktop app's, holds Chromium 148.0.7778.280 |

## Runtime, Probe, Or Reproduction Findings

All under `probes/check.sh` (clean environment, temporary home). Logs: `evidence/<ID>*.log`.

| ID | Scenario | Observation | Established |
| --- | --- | --- | --- |
| INV-10 | Story §5.1 on this Mac, scripted CLI that ends at once | Passes whole (16 min) | Measured |
| INV-11 | Stop, then a message, on Agent, Team and Org; the programs need 1.5 s to end; messages at 0.3 s and 1.4 s | Agent: answered. Team: `TEAM_SEND_MESSAGE_FAILED`, "RootTeamRun '…' is not accepting materializing operations.", message lost. Org: acknowledged as failed with the same text | Reproduced |
| INV-12 | The same with the trial fix (`probes/prototype-item-1.patch`), two messages at 0.3 s | Team: answered; no error; the history row has no end time; the stop still answers success. Org: its Team answers, but the Org's row says it ended | Measured |
| INV-13 | 38 unit files around it, with the trial fix | 370 pass; 4 in `root-restore-admission.test.ts` fail only because their stand-in manager has no `getActiveTeamRun` | Measured |
| INV-15 | INV-12 again with the whole design (D-1 to D-3; the patch now holds all three) | Team: answered, no error, no end time, the stop succeeds. Org: exactly as on the base | Measured |
| INV-16 | 232 unit files around it, whole design | 2072 pass; only the same 4 of `root-restore-admission.test.ts` fail, for the same reason | Measured |
| INV-17 | Server typecheck, whole design | Passes | Measured |
| INV-14 | Story §5.1 on the base with a CLI that takes 1.5 s to end (`probes/slow-stop-agy.sh`) | S0 to S18 pass; S19 fails with the text reported from Linux: `TEAM_SEND_MESSAGE_FAILED`, "RootTeamRun 'research_team_…' is not accepting materializing operations." | Reproduced |
| INV-20 | Item 5: 19 migration files | 160 pass, 1 skipped (the release's own recorder) | Measured |
| INV-21 | Item 2 on the base | The suite cannot load; no test runs | Reproduced |
| INV-25 | Item 2 with the 912 rewrite (that part of the patch only) | 2 of 2 pass | Measured |
| INV-26 | The two specs without the stale mock | 8 of 8 pass | Measured |
| INV-23, INV-27 | Item 3: the crawl on the base; the three later checks alone | Crawl, iPhone size: 18 findings, 0 errors: 11 the quoted sentence, 6 "Messages No messages yet", 1 "Activity write_file launch/checklist.md", as IMP-14 reports. iPad upright: the same 18; iPad on its side: 11, the sentence only. The three later checks pass at all three sizes | Reproduced |
| INV-24 | Item 4 in the clean environment | No result: Playwright's browser is not in a temporary home. The installed Chrome is found there | Measured |
| INV-43 | Item 4 with the check's own default browser, Chromium 145.0.7632.6 | The 6 reported cases fail | Reproduced |
| INV-44 | Item 4 with the installed Chrome 159.0.8154.113 | 97 of 97 pass | Measured |
| INV-40, 41, 42 | Can the box scroll at all? The box at 9 scales in Chromium 145, 147, 151 and Chrome 159; as a control the box made 1 to 3 px too low | 145: too low by one device pixel at 0.91 only. 147, 151, 159: never. The control finds 1266 of 1296 | Measured |

- The trial fixes were undone; no product file is changed. The user decided on 2026-12-29 that a stopping Team rightly refuses (DEC-002, SR-003); INV-12, INV-13 and INV-15 to INV-17 remain as history of the withdrawn change.
- INV-11 and INV-12 end with exit 1 because the probe hands already stopped runs to the fixture's clean-up; every case printed its result.
- Reproduction for implementation: `probes/message-while-stopping.probe.ts` (its header says how to run it) and `probes/slow-stop-agy.sh` as `ANTIGRAVITY_CLI_COMMAND`.

## Relevant Technical Facts

- The two outcomes seen on Linux at S19 fit a race: the message lands during the stop (lost, the gate's text) or before it (answered, then the Team is stopped and shows an end time). The driver sends it right after `update_task` answers (`collaboration-contract-stories.e2e.test.ts:758-761`) and does not wait for node B.
- Contract S19 expects node B's row without an end time: the lead's own message starts the stopped Team again, and its report is then refused.
- `terminatedAt` is read by the row's shown state only when the run is not active, and by `restart-resume/root-history.ts:19`: a run marked ended is not resumed after a server restart. `terminateTeamRunAsOwner` first notes failed turns (file work) and then records the end, so a restore that waited for the stop could in theory record its start first.
- Nothing inside a Team's stop waits for `restoreForInput`: its callers are the two stream handlers, an application's reopening of an ended run, and a peer owner's command. `runTermination` waits only for the Team's own open work and its programs.
- The demo's quoted text is the product's standard task message (`task-execution-input.ts:76-81`).
- `mobile-messages-empty` marks the Messages screen's own empty statement; `mobile-team-message-row` a message; `mobile-activity-empty` is Activity's.
- Four checks share `mobile-demo-probe-support.mjs`, and `turn-failure-demo-probe.mjs` uses it too.

## Structural And Payload Surface Inventory

- Structural: one lifecycle method pair of `TeamRunService` and one line of the Org composition. No API, stored shape, permission, migration or deployment surface.
- Payload: tests, probes, one README.

## Persisted Data And State Facts

No stored shape changes.

## Supplemental Artifact Inventory

| Path | Owner | Purpose | Related | Status |
| --- | --- | --- | --- | --- |
| `probes/message-while-stopping.probe.ts` | Solution Designer | Reproduces the lost message | REQ-001 | Current |
| `probes/prototype-item-1.patch` | Solution Designer | The trial fix, evidence only | REQ-001 | D-1 to D-3 as tried; not a design authority |
| `probes/slow-stop-agy.sh` | Solution Designer | CLI that ends slowly | REQ-001, REQ-002 | Current |
| `probes/mb06-can-it-scroll.mjs` | Solution Designer | The box in several browsers | REQ-006 | Current |
| `ctx_9a110359b730__baseline-fixes-not-in-912.patch` (Task attachment) | autobyteus-912 | The rewrite of item 2, that part only | REQ-003 | Verified (INV-25) |
| `findings-on-moved-items.md` | Solution Designer | Facts on items that left this Task | none | Sent |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Status |
| --- | --- | --- | --- |
| ASM-001 | Assumption | Chromium 148 lays out the box as 147 and 151 do | Accepted |
| RSK-001 | Risk | The story was not run on the Linux computer; INV-14 stands in for its slowness | Open until API/E2E |
