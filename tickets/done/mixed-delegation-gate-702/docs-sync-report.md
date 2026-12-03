# Docs Sync Report — mixed-delegation-gate-702 (autobyteus-702)

## Scope

- Ticket: `mixed-delegation-gate-702` (Project Task `autobyteus-702`, urgent FU-001 of autobyteus-701, plus 701's FU-005). `task_size` `Medium`, `architectural_risk` `Low`, direct route; the review gates are `Not Applicable`.
- Trigger: API/E2E `Pass` (API-REV-001, 94.2%), sent to delivery on 2026-12-03.
- Bootstrap base reference: `origin/personal` @ `f50a80e57e`.
- Integrated base reference used for docs sync: `origin/personal` @ `b8dc529f70` (29 commits since the bootstrap, including autobyteus-704, 705 and 707), merged into the ticket branch as `7b405d5227` with no conflict and no file changed by both sides.
- Post-integration verification reference: `evidence/delivery/dr001-*` (both typechecks at baseline, the database-rule unit tests, the ticket's live files loading); the plan is in `release-deployment-report.md`.

## Why Docs Were Updated

- Summary: the ticket replaced a live suite that could never pass (`mixed-task-delegation.e2e.test.ts`, 935 lines) with two suites and a helper that prove the delegated-copy lifecycle live on Claude, Codex and AutoByteus under the Collaboration Model. `autobyteus-server-ts/docs/modules/codex_integration.md` described the old suite as a working proof and gave a command for it (autobyteus-701's FU-005); it now describes the new suites, their gates and their variables.
- Why this should live in long-lived project docs: the gates' variables, the throwaway `CODEX_HOME` rule and the runtimes covered (with LM Studio's gap and why) are what a later reader needs before running a live suite; the headers give the exact commands.

## Long-Lived Docs Reviewed

Include the project's `DESIGN.md`, testing guideline and release guide.

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project document; the ticket changes no component, owner or convention | No change | |
| `TESTING.md` | Project document; the new suites state a start load in their headers and use the throwaway-`CODEX_HOME` rule | Needs follow-up (FU-002; 701's FU-004) | No gate listing names these suites. The headers attribute a start load of 40 to TESTING.md, whose Machine load rule says 20 here (`TESTING.md:276-279`); the 40 is autobyteus-701 DEC-005's bound, carried by REQ-009. A project rule's number changes only with the founder's agreement, so TESTING.md was not edited. The throwaway-`CODEX_HOME` rule matches what TESTING.md already says for Codex live suites |
| `RELEASE.md` | Project document; no release in this ticket | No change | |
| `autobyteus-server-ts/docs/modules/codex_integration.md` (Validation Notes) | It described the replaced suite and gave its command | Updated | Rewritten by the implementation for the new suites (see below). Delivery corrected one sentence: it read "Run live by autobyteus-702 on 2026-12-03" with the three runtimes, which was wrong for Codex (its runs were on 2026-12-02) and is a ticket's run record, not a rule (project-documents.md); it now states the runtimes covered and LM Studio's gap, without a date. Checked against the suites' headers and `mixed-delegation-live.ts`: the gates, `CODEX_E2E_MODEL` (default `gpt-6.1-terra` at medium), `RUN_DEEPSEEK_E2E` and the throwaway `CODEX_HOME` all match the code |
| `autobyteus-server-ts/docs/design/collaboration_model.md` | The authority the suites assert (CM-5, CM-7, CM-13) | No change | The ticket changes no product behavior |
| `autobyteus-server-ts/docs/modules/agent_runtimes.md`, `mcp_server_management.md` | They list `RUN_LMSTUDIO_E2E` among gate variables | No change | Generic lists for other suites; they do not name the replaced suite |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/codex_integration.md` | Replacement of a stale paragraph | The paragraph on `mixed-task-delegation.e2e.test.ts` (an `AutoByteus (LMStudio), Codex, Claude` proof with a command that could not pass) now describes both suites, what each case proves per runtime, the per-runtime gates, the throwaway `CODEX_HOME`, the Claude delegator in `api-key` mode, and the runtimes covered (LM Studio is not, and why). Delivery's edit: the dated run record removed | The old paragraph presented a suite that never ran as a proof (701 FU-005); the corrected one is true |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The delegated-copy lifecycle a live suite proves | Reply, idle shutdown one grace period after quiet, a refused unrelated wake, the delegator's wake by run ID, stop of the delegator changing nothing, approval waits, a delegated Team copy idling out as a whole and a grandchild waking its delegator | `requirements-doc.md` (BEH-002..BEH-006), `design-spec.md` | `codex_integration.md` Validation Notes |
| Why UC-002 has no mutation red | A copy waiting for approval is protected by three owners of different concerns (the idle schedule, the termination guard, input admission), so one mutation at one of them stays green; the case is red on the base and its failure signal is the copy's `offline` status | DEC-007, `implementation-handoff.md` IMP-16..IMP-18 | Stays in the ticket: it explains one case's proof, not a rule |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `mixed-task-delegation.e2e.test.ts` as it was (delegation inside the coordinator's own Team, `TASK_EXECUTION_STARTED`, Team-root `taskExecutions` and task-record files, the root-stop cascade, `TEAM_COMMUNICATION_MESSAGE` reply detection, an LM Studio runtime) | The same file rewritten (154 lines) plus `mixed-task-delegation-approval-and-team.e2e.test.ts` and the helper `tests/e2e/helpers/mixed-delegation-live.ts`; the shared `delegated-copy-live-gate.ts` gained Team copies, manual approval and run streams | The suites' headers; `codex_integration.md`; `implementation-handoff.md` (each removed assertion with its reason, AC-009) |
| The old suite's two type errors, listed in `typecheck-baseline.json` as `tests/e2e/runtime/mixed-task-delegation.e2e.test.ts: 2` | The rewritten suite has none, so its entry is removed (the server baseline is 965 test-file errors in 296 files, and the merged state matches it) | `autobyteus-server-ts/typecheck-baseline.json` |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

Not used: one long-lived document was updated.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket, finalize on `origin/personal`, bring the user's checkout up to date, clean up, save the record copy.
- Notes: no release (see `release-deployment-report.md`).
