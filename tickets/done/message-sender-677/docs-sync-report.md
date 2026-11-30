# Docs Sync Report — autobyteus-677 (message-sender-677)

## Scope

- Ticket: `message-sender-677` (Project Task `autobyteus-677`, requested by `/project_task_manager`: it merges autobyteus-674's FU-001 and FU-002 and is a precondition for a beta that carries 674). A conversation row says who wrote a message, and shows the person's picture and "You" only for a message the person on this node wrote (REQ-001): a delegation's work packet is a "New task" notice row, live and read back, in a standalone delegated run, a Team and an Org, on desktop and phone (REQ-002); a message another node's owner posts into a run here is "Owner of node <name>" with the default icon (REQ-003); runs stored before read back the same way through **a one-time registered migration**, `20261130_message_sender_marks`, whose per-file backups are removed automatically after success (REQ-004, DEC-002, the founder's decision); 674's privacy stays (REQ-005).
- Trigger: API-REV-002 `Pass` (96 %); test-code review CRR-004 `Pass`; source review CRR-001 `Pass`, CRR-002 `Fail` (CR-001: `peerOwnerNode` null in the ingest options broke 12 golden snapshots of autobyteus-ts), CRR-003 `Pass` (9.4/10); architecture review ARCH-REV-001 `Fail` (AR-001 to AR-003), ARCH-REV-002 `Pass`. `task_size` `Large`, `architectural_risk` `High`, route `Code Review` (reviewed).
- Bootstrap base reference: `origin/personal` `a6fbab07eb`.
- Integrated base reference used for docs sync: `origin/personal` `445f5f2c9f` (the base had moved 31 commits; merged as `72985c5ec1`, no conflict).
- Later base refreshes (delivery's second and third, merged as `296c710bf8` and `52ecb32100`; `origin/personal` `918f75425c` and `393eb49593`): checked against the docs this ticket wrote or changed. The second base changed one of them, `autobyteus-web/docs/agent_execution_architecture.md` (two lines unrelated to this ticket: a send's restore wording and one action's description); the merge was clean and the ticket's sections stand, as does the clause added to `autobyteus-server-ts/docs/modules/agent_execution.md`, whose paragraph the second base also edited elsewhere. The third base (application configuration and the secret vault) changed no doc this ticket touches. The fourth (autobyteus-654) changed `autobyteus-server-ts/docs/modules/run_events.md` and `autobyteus-web/docs/agent_execution_architecture.md`, and the fifth (autobyteus-18) `run_events.md`; each merged clean, and this ticket's passages in both files (the "present as notice" sentence in `run_events.md`, the New task row in the web doc) are intact and still true next to theirs: 654's `recordAsNotice` tag is recorded unless set false, so a delegation's notice keeps its trace, and its runtime hand-over notice opts out. No doc edit was needed.
- Post-integration verification reference: `evidence/delivery/` on the ticket branch; the release/deployment report lists it.

## Why Docs Were Updated

- Summary: the ticket wrote the change itself (the server's `agent_memory.md` "Who Wrote An Input", `agent_orgs.md`, `agent_tools.md`, `remote_collaboration.md`, `run_events.md`; the web's `agent_execution_architecture.md` and `agent_management.md`; design case 35; the migration fixtures' README). Delivery's review of the branch against the code found them accurate, with two discrepancies, both fixed:
  - `docs/design-cases.md` case 35 still listed "read-time rules beside each text's one owner cover runs stored before" as the fix. That was the first design; SR-003 (the founder's decision) replaced it with the one-time migration, and the readers hold no rule for the old shapes (`agent_memory.md` says so). Corrected to the migration.
  - `autobyteus-server-ts/docs/modules/agent_execution.md` lists the senders an external runtime's memory records as `system_task_notification` traces and did not name a delegation's work packet (`system.task_delegation`, in `RECORDED_SYSTEM_NOTICE_SENDER_IDS` since this ticket). One clause and a link to `agent_memory.md#who-wrote-an-input-autobyteus-677` added.
- Why this should live in long-lived project docs: a later change to an input's sender must keep the one mechanism ("present as notice" with a sender, and `peer_owner`), a later migration must classify this one (`message-sender-marks-predecessors.ts`), and a later reader of a stored run must know that a `user` trace is always the person's or a marked peer owner's.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules; rule 9 (no compatibility between versions) | No change | The ticket applies it as the founder decided: a migration converts old data once, and the runtime holds no rule for the old shapes |
| `TESTING.md` | Test layers; "Fresh-start build"; the demo rule; the autobyteus-673 row (a behavior removed or replaced); the base's new rules (`MSP-<ticket>-<n>` case IDs, the derived episodic catalog) | No change | The ticket's checks follow them: the contract packages' `src/` and `dist/` are build inputs, so API/E2E ran the fresh-start build (API-005); the upgrade runs on data a released build wrote. The autobyteus-673 row did apply in spirit: the ticket replaced how a delegation is recorded, and delivery ran the e2e folders that read it (`DEL-10` to `DEL-13`) |
| `RELEASE.md` | Finalization and release rules; "Release with an app-data migration" (a release that converts users' data cannot normally be rolled back, and its notes must say so) | No change | Read from the branch (the base's `RELEASE.md` is the merged one); `release-notes.md` states that this release cannot be rolled back |
| `autobyteus-server-ts/docs/design/data_migration_guideline.md` | The guideline the migration answers (§2 checklist, §4 rollback, §9 cost) | No change | The ticket's `migration-checklist.md` answers it point by point; the guideline needs no new rule |
| `autobyteus-server-ts/docs/modules/agent_memory.md` ("Who Wrote An Input") | Where an input's sender is recorded | Updated in the ticket (kept) | A notice input is recorded once as a `system_task_notification` trace from its sender; `peer_owner {node_name}` is a `user` trace with `peer_owner_node`, replayed as `peerOwnerNode`; the migration |
| `autobyteus-server-ts/docs/modules/agent_orgs.md`, `agent_tools.md`, `remote_collaboration.md`, `run_events.md` | The delegation packet, the peer owner's message, the notice | Updated in the ticket (kept) | `buildTaskAssigneeWorkPacket` tags `present_as_notice` from `system.task_delegation`; `postAsNotice` posts it through the receiving root's own input path; the heading carries `peer_owner`; `presentAsNoticePostOptions` is the one "show the notice once forwarded" |
| `autobyteus-server-ts/docs/modules/agent_execution.md` (the allow-listed notice senders) | The list of notices an external runtime records | **Updated by delivery** | One clause: a delegation's work packet (`system.task_delegation`) with a link to `agent_memory.md` |
| `autobyteus-web/docs/agent_execution_architecture.md`, `agent_management.md` | The "New task" notice row and the "Owner of node <name>" row | Updated in the ticket (kept) | "New task" is never a "You" row; only the person's own messages show the picture; a peer run's rows show as before (`peerRun`) |
| `docs/design-cases.md` (case 35) | The design lesson | Updated in the ticket; **one bullet corrected by delivery** | The fix reads "a one-time startup migration … so the readers hold no rule for the old shapes (SR-003)" |
| `autobyteus-server-ts/tests/app-data-migrations/message-sender-marks/fixtures/README.md` | How the fixtures were generated | Updated in the ticket (kept) | Generated once by the released recorders |
| `autobyteus-server-ts/docs/modules/person_profile.md`, `autobyteus-web/docs/agent_management.md` (674's text) | They describe the person's picture | No change needed | They say "the person's own messages ("You") show their picture"; 677 makes that exact, and `agent_management.md` already adds the 677 paragraph |
| `autobyteus-server-ts/docs/modules/run_history.md` (the 20260905 first-message-summary migration) | Whether a notice as a run's first trace breaks the history summary | No change | `message-sender-marks-predecessors.ts` classifies the four earlier readers as prerequisites (this migration runs after them) and the registry test fails on an unclassified one |
| `GLOSSARY.md` | Whether "New task" or "Owner of node" needs a term | No change | The glossary's notice entries are specific (owed, hand-over, background task); "New task" and "Owner of node <name>" are row labels, described where they are used (`agent_management.md`, `agent_execution_architecture.md`) |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `docs/design-cases.md` | Correction | Case 35's fix bullet: read-time rules → the one-time migration `20261130_message_sender_marks` (SR-003) | The ticket's final design |
| `autobyteus-server-ts/docs/modules/agent_execution.md` | Behavior | A delegation's work packet joins the senders an external runtime records as `system_task_notification` traces, with a link | `RECORDED_SYSTEM_NOTICE_SENDER_IDS` (REQ-002) |

All statements were checked against the code on the branch: `runtime-memory-event-accumulator.ts` (`RECORDED_SYSTEM_NOTICE_SENDER_IDS` includes `TASK_DELEGATION_NOTICE_SENDER_ID`), the migration's folder (`message-sender-marks-app-data-migration.ts`, its predecessors file and the registry entry, appended last, dated after the newest released entry), `live-agent-org-container.ts` (the notice is no member input) and API/E2E's results (UP-001, UP-002, MS-E2E-001 to MS-E2E-004, O-001, O-002, D-004, P-001).

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| One mechanism for "not the person's" | A delegation's packet is a SYSTEM input presented as a notice from `system.task_delegation`; another node's owner's message is a `user` trace with `peer_owner_node`; a `user` trace without it is this node's person's | `design-spec.md` S-1 to S-7; DEC-001, DEC-003 | `agent_memory.md`, `agent_orgs.md`, `run_events.md` |
| Old runs are converted once | The migration rewrites only matching `user` traces, backs each file up, verifies, and deletes the backup; a failure restores and retries; after it, no reader holds an old-shape rule | `migration-checklist.md`; DEC-002 | `agent_memory.md`, `docs/design-cases.md` case 35 |
| Check each way a kind is produced | A design that attaches an identity to every row of kind X must open a rendered run of each way that kind is produced | the ticket's own lesson | `docs/design-cases.md` case 35 |

## Discrepancies Recorded In The Ticket's Reports

- `follow-ups.md` FU-001 (earlier trace pages show no notice visual) and FU-002 (a peer run labels every person-written message "You") are the implementation's and the code reviewer's, kept as written. 674's FU-001 and FU-002, which this ticket resolves, are in `tickets/done/person-avatar-674/follow-ups.md` as written and are not edited.
- Delivery added FU-003 (five Org-root e2e journeys that fail on the base too) and FU-004 (RC-50 is intermittent under load), with the causes read in `evidence/delivery/DEL-14-investigation/`.

## Final Result

- Result: `Updated` (two long-lived docs); the ticket's own doc edits were checked against the code and kept.
- Follow-up needed: `None` for docs.
