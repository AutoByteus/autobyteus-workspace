# Docs Sync Report — agy-background-gate-701 (autobyteus-701)

## Scope

- Ticket: `agy-background-gate-701` (Project Task `autobyteus-701`, urgent follow-up FU-004 of autobyteus-688). `task_size` `Small`, `architectural_risk` `Low`, direct route; the review gates are `Not Applicable` (the code reviewer ran once as the failure-origin exception, CRR-001).
- Trigger: API/E2E `Pass` (API-REV-002, 94.5%), sent to delivery on 2026-12-02.
- Bootstrap base reference: `origin/personal` @ `81e5c8139f`.
- Integrated base reference used for docs sync: `origin/personal` @ `83229dc3d2` (44 commits since the bootstrap), merged into the ticket branch as `bf78823d10` with no conflict and no file changed by both sides.
- Post-integration verification reference: `evidence/delivery/dr001-*` (group 1 of the merge rerun plan, both typechecks at baseline, the ticket's files loading on the merged state); the plan is in `release-deployment-report.md`.

## Why Docs Were Updated

- Summary: no long-lived document was changed. The ticket is test code only (two live gates, one helper, one baseline line); it changes no product source and no behavior a document describes.
- Why this should live in long-lived project docs: nothing durable is new. The way to run each gate is in its own header (REQ-007), which is the place a person who runs it reads. Two discrepancies found while checking are recorded as follow-ups below, not fixed here.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project document; the ticket changes no component, owner or convention | No change | Nothing in it names the gates, the delegated-copy idle shutdown's tests or the helper |
| `TESTING.md` | Project document; the ticket adds live gates and a helper, and the gates' headers state a start load | Needs follow-up (FU-004) | No gate listing names the two gates or `RUN_AGY_BACKGROUND_E2E` (`git grep` outside `tickets/` finds none). The headers attribute a start load of 40 to TESTING.md, whose Machine load rule says 20 here. The 40 is DEC-005's, approved for these runs; a project rule's number changes only with the founder's agreement, so TESTING.md was not edited. Proposed fix: FU-004 |
| `RELEASE.md` | Project document; no release in this ticket | No change | The ticket changes no workflow, script, Docker or release step |
| `autobyteus-server-ts/docs/modules/codex_integration.md` | It documents a live delegated-child suite (`mixed-task-delegation.e2e.test.ts`) with the same two defects as these gates (FU-001) | Needs follow-up (FU-005) | It presents a suite that cannot pass on the base as a working proof. Outside this ticket's files; fixed together with FU-001's rework |
| `autobyteus-web/docs/agent_execution_architecture.md`, `agent_teams.md`, `chat.md` | They mention `TASK_EXECUTION_STARTED`, the event the old gates waited for | No change | They are correct: each says `RUN_TREE_CHANGED` replaced it (autobyteus-461), which is the premise the new gates use |
| Idle-shutdown design docs (`idle-shutdown-background-tasks`, archived under `tickets/done/`) | The rule the gates prove | No change | The rule is unchanged (no product source changed); the gates assert its original acceptance criteria |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| None | — | — | — |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| How a live gate creates a real delegated copy | The delegator delegates to a catalog agent outside its own Team (a teammate or its own Team is refused with `COLLABORATION_SELF_TARGET_REJECTED`); the copy is found in the delegator's run tree and read on its own stream and `/ws/run-status` | `investigation-notes.md`, the helper `tests/e2e/helpers/delegated-copy-live-gate.ts` | The helper's own header and the two gate headers (code comments), where a later live gate for the same rule starts. FU-001's rework of `mixed-task-delegation.e2e.test.ts` is told to reuse it |
| The AGY daemon's full-time check starts from the task's launch, not from the copy's idle | A background task is tracked when its turn ends, so the copy's idle and the task's `started_at` are the same moment; the model's own steps after starting the daemon vary the idle by seconds | `api-e2e-execution-coverage-report.md` (API-REV-002 review of the fix), `code-review-report.md` CR-001 | The gate's own comments next to the assertion |

No new section was added to a project document: both lessons are specific to these gates and live in their code.

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The two gates' delegation to a member of the coordinator's own Team, and their wait for `TASK_EXECUTION_STARTED` | Catalog delegation to an agent outside the delegator; the copy found in the run tree | The gates' headers; web docs already say `RUN_TREE_CHANGED` replaced the event |
| The Claude gate's two type errors in `typecheck-baseline.json` | Removed from the baseline (the rewritten gate has none; server baseline 967 in 297 files) | `autobyteus-server-ts/typecheck-baseline.json` |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

- Docs impact: `No impact`
- Rationale: the ticket changes test code only and no behavior, command, component or convention that `DESIGN.md`, `TESTING.md` or `RELEASE.md` describes, and no long-lived document names the two gates or their variable. The two discrepancies found (a start-load attribution in the gate headers, and a document that overstates another suite) are not caused by this change and are recorded as FU-004 and FU-005.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket, finalize on `origin/personal`, bring the user's checkout up to date, clean up.
- Notes: no release (see `release-deployment-report.md`).
