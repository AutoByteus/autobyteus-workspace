# Docs Sync Report — agy-lost-conversation-718 (autobyteus-718)

## Scope

- Ticket: `agy-lost-conversation-718` (Project Task `autobyteus-718`, urgent FU-007 of autobyteus-706; a product defect). `task_size` `Small`, `architectural_risk` `Low`, direct route; the review gates are `Not Applicable`.
- Trigger: API/E2E `Pass` (API-REV-001, 95.3%), sent to delivery on 2026-12-03 during the beta.8 merge freeze.
- Bootstrap base reference: autobyteus-706's held branch `codex/agy-live-model-706` @ `156d677c8e` (on `origin/personal` @ `ca6f2adb64`).
- Integrated base reference used for docs sync: `origin/personal` @ `0aa999bdc2` (the beta.8 release commit, a version bump), merged into the ticket branch as `4ada3c8a8c`; 706's commits are already in the branch.
- Post-integration verification reference: `evidence/delivery/dr001-typecheck-*.log`; on resume `evidence/delivery/dr002-*.log` after merging `76205fcfb3` (ticket documents only: no docs impact).

## Why Docs Were Updated

- Summary: agy 1.5.22 answers a lost conversation in a new shape (a `result` ERROR before `init`), and the product now treats that as a lost session, and any other pre-`init` `result` as a startup refusal carrying the CLI's reason. Two module documents describe this behavior.
- Why this should live in long-lived project docs: the restore rule decides whether a run renews or fails; a reader changing it must know both CLI shapes and that only the saved ID counts.

## Long-Lived Docs Reviewed

Include the project's `DESIGN.md`, testing guideline and release guide.

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project document; DEC-001 keeps agy 1.5.14's shape (an external dependency's behavior, not compatibility between our own versions, rule 9) | No change | |
| `docs/design-cases.md` | It has a design case on lost-session renewal | No change | It records a lesson about application-scope runs, unchanged here |
| `TESTING.md` | Project document | No change | No command, gate or rule changes; the flaky test seen in implementation is covered by its Rule 12 and its busy-Mac note (FU-001) |
| `RELEASE.md` | Project document; no release in this ticket | No change | |
| `autobyteus-server-ts/docs/modules/agent_execution.md` | It describes the lost-session renewal per runtime | Updated (by the implementation) | It states both CLI shapes, `AgyStartupRefusedError` and that only the restored ID is a missing session. Checked against the code diff and the drift probes (`IMP-09`: an unknown model and an unknown `--agent` answer with a pre-`init` `result`) |
| `autobyteus-server-ts/docs/modules/antigravity_cli_runtime.md` (restore paragraph, about line 149) | It describes restore and the lost-session case for AGY | Updated (by delivery) | It still said the one case acted on is the stderr warning followed by a new conversation (agy 1.5.14). It now states both shapes, only for the saved ID, and that any other pre-`init` `result` fails with the CLI's reason |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/agent_execution.md` | Corrected rule | The AGY lost-session rule with both CLI shapes and the new startup refusal error | The behavior changed |
| `autobyteus-server-ts/docs/modules/antigravity_cli_runtime.md` | Stale paragraph corrected | The restore paragraph names the 1.5.22 shape and the startup refusal | It described only the older CLI's shape, which would mislead a reader about agy 1.5.22 |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| How agy refuses to start | Since 1.5.22 a refusal arrives as a `result` before `init` with the CLI's status and reason, then exit 1; only the factory, which knows the restored ID, decides a missing session | `requirements-doc.md` DEC-002, `design-spec.md`, `evidence/IMP-09-agy-pre-init-probes.log` | `antigravity_cli_runtime.md`, `agent_execution.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| A pre-`init` `result` reported as `AGY_STREAM_BEFORE_INIT` | `AgyStartupRefusedError` (`AGY_STARTUP_REFUSED: <reason>`); other pre-`init` events keep the old code | The two module docs |
| `agy-restore-live`'s expectation of a conflict or timeout for an unknown ID (red since agy 1.5.22, 706's DEC-009) | It expects `SavedRuntimeSessionMissingError` for that ID | The test's comment |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

Not used.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: done: finalized after 706 once the freeze ended (see `release-deployment-report.md`).
- Notes: release notes are in `release-notes.md` for whichever later release includes the change.
