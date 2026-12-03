# Docs Sync Report — runtime-switch-delegated-restore (autobyteus-workspace-11)

## Scope

- Ticket: `runtime-switch-delegated-restore` (Project Task `autobyteus-workspace-11`, requested by `/project_task_manager`).
- Trigger: API/E2E `API-REV-001` (`Pass`, 97.5 %), direct route, `task_size: Medium`, `architectural_risk: Low`. Independent review gates: `Not Applicable` (direct route).
- Bootstrap base reference: `origin/personal` @ `4a8c53c0f4`.
- Integrated base reference used for docs sync: `origin/personal` @ `bade199959`, merged into the delivery branch as `446166a202` (16 base commits from autobyteus-710 and autobyteus-725; no file overlap outside `tickets/`).
- Post-integration verification reference: `evidence/DEL-01-integrated-state-checks.log`, `DEL-02-built-server-e2e-rs01-rs10.log`, `DEL-03b-fu001-n1-verbose.log`, `DEL-07-ac007-real-copy-merged-base.log` (summarised in `release-deployment-report.md`).

## Why Docs Were Updated

- Summary: since autobyteus-677 (2026-11-30) a delegation's work packet (the Task) is stored as a `system_task_notification` from `system.task_delegation`. Two readers still read the old kind: the restore guard (`AgentConversationActivityInspector`) did not count it as saved conversation, so a delegated run that stopped before its first reply was refused with "has no saved conversation to continue"; and the Work Journal wrote it as `Notice:`, which is not work, so a runtime hand-over named no file to read for the Task. The code now counts the packet as conversation and journals it as `New task:` (a request, renderer revision 6). Four documents describe those two readers, so they had to change with the code.
- Why this should live in long-lived project docs: the next change to a stored record's kind has to find every reader of the old kind. The module docs say what each reader counts, `GLOSSARY.md` names the packet, and `docs/design-cases.md` (Case 35) records the lesson (grep every reader of the old kind and decide for each).

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/agent_memory.md` | owns the restore guard (`AgentConversationActivityInspector`) | `Updated` (implementation) | Delivery checked the text against the code: `present` = a `user` record, an `assistant` record, or a `system_task_notification` whose `sender_id` is `TASK_DELEGATION_NOTICE_SENDER_ID`; other notices do not count. Equals `hasConversationRecord` in `agent-conversation-activity-inspector.ts`. |
| `autobyteus-server-ts/docs/modules/agent_work_journal.md` | owns the journal's renderer, reader and revision | `Updated` (implementation) | Delivery checked: manifest example `renderer_revision: 6` = `WORK_JOURNAL_RENDERER_REVISION`; `New task:` entry and the `Notice:` rest equal `non-tool-record-lines.ts`; the reader maps `New task:` to `request` (`journal-entry-reader.ts`). The remaining "renderer revision 5" at line 181 is a dated note of an older rule (autobyteus-377) and stays true. |
| `GLOSSARY.md` | the term "Work packet" | `Updated` (implementation) | New entry; "Work entry" (an entry that is not a notice) stays true and now counts the packet. |
| `docs/design-cases.md` | Case 35 (a re-kinded record) | `Updated` (Solution Designer, before implementation) | Read; matches the final change. |
| `autobyteus-server-ts/docs/modules/agent_orgs.md` | describes the delegation work packet ("memory records it as a notice") | `Updated` (delivery) | The sentence stayed true but a reader would not learn that the packet is the run's request to the restore guard and the journal. One sentence added with links to the two module docs. |
| `TESTING.md` | testing guideline; API/E2E recorded that its first whole-suite E2E run followed the guideline's bare command | `Updated` (delivery) | See "Docs Updated". |
| `DESIGN.md` | project design rules | `No change` | Read. Nothing in the rules is contradicted. The lesson of this ticket is a design case, and it is in `docs/design-cases.md` (Case 35, next to Case 37's lesson for a moved location), not a new rule. |
| `RELEASE.md` | release guide | `No change` | Read. Nothing in the ticket changes a finalization step. One stale path found, not this ticket's: FU-002. |
| `autobyteus-server-ts/docs/modules/agent_execution.md` (`Notice:` of background-task notices), `run_events.md` (usage-limit continue notice), `memory_search.md` (renderer revision as a cache key), `remote_collaboration.md`, `run_history.md` (run title from the packet), `docs/design/collaboration_model.md` | name the work packet, a notice, or the renderer revision | `No change` | Each describes another notice, the generic cache key, or the packet's content as a title. None says that the restore guard or the journal treats the packet as a notice. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/agent_memory.md` | Behavior contract | what the guard counts as saved conversation (implementation) | D-1 |
| `autobyteus-server-ts/docs/modules/agent_work_journal.md` | Behavior contract | renderer revision 5 → 6; `New task:` entry head (implementation) | D-2, D-3 |
| `GLOSSARY.md` | Term | "Work packet" (implementation) | D-4 |
| `docs/design-cases.md` | Design lesson | Case 35 extended (Solution Designer) | the fix missed two readers |
| `autobyteus-server-ts/docs/modules/agent_orgs.md` | Cross-reference | the work-packet paragraph now says that the restore guard counts the packet as saved conversation and the journal writes it as `New task:` (delivery) | the paragraph said only "memory records it as a notice" |
| `TESTING.md` | Command correction | the Server E2E row (Test layers) and the whole-suite row for server source now say to run `pnpm test:e2e` under `env -i` (the whole-suite row gives the `env -i PATH=… HOME=<resolved temp> TMPDIR=…` prefix) and name the observed failure: from the interactive shell, 3 tests of `agent-runtime-update-notifications.e2e.test.ts` failed that pass under `env -i` (API-09 attempt 1 and its isolated rerun) | API/E2E's report recorded that the guideline's bare command contradicts its own "Clean environment elsewhere" rule; two later runs followed the bare command |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| A stored record's kind and its readers | A record's `trace_type` is not what a reader needs; each reader decides what the record means. After autobyteus-677 re-kinded the packet, the guard and the journal were not updated. Grep every reader of the old kind when a kind changes | `investigation-notes.md`, `design-spec.md` | `docs/design-cases.md` Case 35 |
| What the restore guard counts | `user`, `assistant`, or the work packet (by sender); other notices (skill update, tool list, background task, team change, hand-over, usage limit, restart resume, provider turn) never count, with or without a `sender_id` | `requirements-doc.md` (DEC-002), `design-spec.md` D-1 | `agent_memory.md` |
| The journal's word for the packet | `New task:` (the UI's name), a request; every other `system_task_notification` stays `Notice:`; a file holding only the packet counts one work entry, so a runtime hand-over names it with the read instruction | `design-spec.md` D-2, D-3 | `agent_work_journal.md`, `GLOSSARY.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| the guard's `hasConversationTrace` (`user`/`assistant` only) | `hasConversationRecord` (also the work packet by its sender) | `agent_memory.md` |
| the packet shown as `Notice:` in the Work Journal (renderer revision 5) | `New task:`, a request (renderer revision 6; the existing revision mechanism rebuilds changed journals, no migration) | `agent_work_journal.md` |

## No-Impact Decision

Not used: documents changed.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket, finalize on `origin/personal` per `RELEASE.md`, update the user's checkout, clean up.
- Notes: follow-ups for the Solution Designer to send: FU-002 (new, delivery: `RELEASE.md` names a main-checkout path that no longer exists). FU-001 (a red test on the base) was fixed by autobyteus-725 and needs no sending.
