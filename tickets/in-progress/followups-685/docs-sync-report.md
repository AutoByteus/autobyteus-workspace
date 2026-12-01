# Docs Sync Report — Round A

## Scope

- Ticket: `followups-685` (Project Task `autobyteus-685`; requested by `/project_task_manager` for the founder, 2026-12-01: "Dispatch 685", one Task for the small follow-ups). This report covers **Round A** (test code only). Round B to D are later rounds of the same ticket and are not delivered here.
- Trigger: API/E2E's handoff, `API-REV-A1` `Pass` (95 %), Round A, on the direct route (`task_size` `Small`, `architectural_risk` `Low`; the review documents are `N/A — not applicable`). Implementation `IR-A1` (`2d3a437925`, handoff `5b0a723b0d`), API/E2E's commit `f28a43f145`.
- Bootstrap base reference: `origin/personal` `b835c56f5c`.
- Integrated base reference used for docs sync: `origin/personal` `b835c56f5c` (the base had not moved: the ticket commit contains it, so there was nothing to merge).
- Post-integration verification reference: `evidence/delivery/` (the ticket commit `f28a43f145`, checked in a separate delivery worktree).

## Why Docs Were Updated

- Summary: Round A changes three test files and no product code, so no product doc describes anything it changes. The lessons it teaches are rules for how tests are written, and those belong in `TESTING.md`: a case asserts the order the product defines and not the send order (677 FU-004), waits for a record the product writes when a turn ends instead of reading it as the message arrives (677 FU-005), and gives a heavy `beforeAll` its own hook timeout (654 FU-008). Delivery added one rule, Rule 11, committed on its own.
- Why this should live in long-lived project docs: all three lessons surfaced on a loaded machine, after the tests that taught them were written. The checks that would have caught them belong in the guideline the test writers read (project-documents.md, "When a later stage catches a problem"), not only in this ticket's fixes.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `TESTING.md` | The guideline for how tests are written; the three lessons above | `Updated` | Rule 11 added after Rule 10. Rule 9 already says to find the cause before calling a failure flaky; Rule 11 states the two test-writing practices that cause these failures. The section on file-system event waits (`OS_FILE_EVENT_WAIT_MS`) is about another wait and stays |
| `DESIGN.md`, `RELEASE.md`, `AGENTS.md` (repository root) | The skill's list of project documents | `No change` | Unchanged between the bootstrap base and the ticket commit; nothing Round A does is a design convention or a release step |
| `autobyteus-server-ts/docs/modules/run_events.md` (the PRS e2e entry), `autobyteus-server-ts/docs/modules/agent_definition.md` and `model_routing.md` (RC-38, RC-39 to RC-41 entries) | They name the two changed e2e files | `No change` | They name the files and what the cases cover; the cases cover the same behavior, with the same gates (`RUN_AGY_FAILURE_E2E=1`, `ANTIGRAVITY_CLI_COMMAND`) |
| `docs/design-cases.md` | Delivery checks it for a design miss found during the round | `No change` | None: Round A found test faults, not a design fault |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `TESTING.md` | Rule | Rule 11: assert what the product defines; wait for what the assertion reads; a heavy `beforeAll` gets its own hook timeout; a failure only a slow machine causes is the test's to fix | 677 FU-004 and FU-005, 654 FU-008 (commit `docs(testing)`, on its own) |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Why a load-sensitive e2e case fails | A case that asserts the send order, or reads a record written when a turn ends the moment the message arrives, fails when the machine is slow and passes when it is quiet: the cause is the test | `evidence/implementation/IMP-A3-00-classification.md`, `design-spec.md` A-2 to A-4 | `TESTING.md` Rule 11 |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| RC-50's assertion of the first three rows as `PAGE-55`, `PAGE-54`, `PAGE-53` (the send order, 30 ms apart) | The whole order against the node's own log, by the product's rule (`participantMessageOrder`) | `TESTING.md` Rule 11; the case's own comment |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: handoff summary, the release/deployment report and finalization of Round A.
- Notes: Round B (and C, D) will extend this ticket; its delivery appends `DR-002` and updates these documents.
