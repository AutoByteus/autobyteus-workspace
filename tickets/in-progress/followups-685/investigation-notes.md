# Investigation Notes

## Meta

- Package: `followups-685`. Task autobyteus-685 is one Task for the smaller follow-ups of autobyteus-654 and autobyteus-677, by the founder's one-ticket rule.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/followups-685`, branch `codex/followups-685`, base `origin/personal` @ `b835c56f5c` (2026-12-01).
- Evidence sources:
  - the archived tickets `tickets/done/small-followups-654/` and `tickets/done/message-sender-677/`;
  - the record copies `/Users/normy/autobyteus_org/autobyteus-delivery-records/small-followups-654-20261130/` (with `supplementary-tmp-evidence/654-d/`) and `.../message-sender-677-20261201/`.

## Verification of every item against `b835c56f5c`

None of the items is fixed on the current base. Nothing is dropped.

| Item | Checked how | Status on the base |
| --- | --- | --- |
| 654 FU-007 (a member tap right after load does nothing) | `services/runOpen/teamRunOpenCoordinator.ts:59–62` still throws "Team context '…' became mounted while it was loading."; `stores/runHistoryLoadActions.ts:379` still mounts every active Team with `openTeamRun({ selectRun: false })` | **Present** |
| 654 FU-005 (add-node form squeezed) | `components/settings/nodes/AddNodePanel.vue:3`: the grid switches to four columns at the **viewport** breakpoint `md:`, not at the card's width; no commit since autobyteus-363 | **Present** (rendered check in its round) |
| 654 FU-006 (live Claude suites cannot run on the vault) | The three suites gate on `RUN_CLAUDE_E2E` and never initialize the test vault (no vault helper import) | **Present** |
| 654 FU-002 (Projects Refresh error clears under load) | No commit to the Projects store or the probe since 654's instrumentation | **Present (cause not proven)** |
| 654 FU-008 (`languageDetector.spec.ts` hook timeout) | `beforeAll` at line 37 imports Monaco with the default 10 s hook timeout; `vitest.config.mts` sets none | **Present** |
| 654 FU-009 (PT-E2E-017 flake) | Watch item. Instrumentation `2c49f37cbf` is in | **Watch only**: no build work unless a failure record appears |
| 677 FU-001 (no notices on earlier trace pages) | `event-monitor-active-trace-page-projection.ts:137–138` still leaves out `system_task_notification` ("no system-notice visual") | **Present** |
| 677 FU-002 (peer runs label every person message "You") | `UserMessage.vue:123` still sets `peerOwnerNode` to null when `peerRun` | **Present** |
| 677 FU-003 (five Org-root e2e journeys) | Unchanged since 677's delivery, which ran them on its final tree (`DEL-20`) | **Present** |
| 677 FU-004 (RC-50 intermittent) | `remote-delegation-two-server.e2e.test.ts:2100` is unchanged | **Present** |
| 677 FU-005 (PRS-01 reads before the write) | `peer-runtime-switch-two-server.e2e.test.ts:334–349`: `receives(alpha, …)`, then `activeRecords(runId)` at 349 with no wait. The same pattern is at 420→426 and 436→446 | **Present** |
| R, F, G | Not started (the founder's decision) | Put to him when reached |

## RC cases under load (677 FU-004 detail)

From 677's `DEL-14-investigation/` and `README.md`. The first run was at load 184–197:

| Case | Failure | Cause |
| --- | --- | --- |
| RC-12 | "a busy member did not hold the Team past the grace period" | load |
| RC-31 | "AGY exact background ownership discovery remains unconfirmed" | load |
| RC-35 | a request built from an earlier step's undefined run id | a **cascade** from an earlier failure, not load itself |
| RC-37 | a timed-out snapshot | load |
| RC-50 | the last three messages in a random order | the case's own assumption: 30 ms spacing, while the product orders by `createdAt` then message id (`participantMessageOrder`) |

The whole file alone passes 61 of 62 (only RC-50 fails), and 62 of 62 on the base build.

## Rounds (smallest and safest first)

| Round | Items | Kind | Expected size / risk |
| --- | --- | --- | --- |
| **A** | 654 FU-008, 677 FU-004, 677 FU-005 | test code only | Small / Low |
| B | 677 FU-003 (five Org-root journeys), 654 FU-006 (live Claude suites on the vault) | test code and test infrastructure | Medium / Low (to be designed) |
| C | 654 FU-005 (layout), 654 FU-007 (open race), 654 FU-002 (Refresh error: investigate first) | web | Small–Medium / Low (to be designed) |
| D | 677 FU-001 (notices on earlier pages), 677 FU-002 (peer-run labels: needs a robust "this node's owner" mark) | web and server projection; FU-002 may touch the wire | Medium; risk decided at design |
| — | R, F, G | the founder | Put to him in plain words with a recommendation when reached; F first needs the Product ticket's approval record |

- Each round is designed when it is reached and routed by its own classification.
- Before merging, check for overlap with autobyteus-684 (the Org view's live stream, server `org-view-session.ts`). Rounds C and D touch web open and feed paths.
