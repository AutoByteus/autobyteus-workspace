# Handoff Summary (autobyteus-97)

## What Changes For Users

- An application's tools keep working after an error in its run.
- A failed run that works again counts as attached again.
- An AutoByteus agent whose turn stops on an internal error shows a failed turn and answers the next message.

No step is needed from users or application authors; no stored data changes.

## Classification And Route

`task_size` `Medium`, `architectural_risk` `High`. Architecture review (`ARCH-REV-004`), implementation (`IR-002`), source review (`CRR-002`, 10/10), API/E2E (`API-REV-002`, pass, 94%), test-code review (`CRR-004`, pass).

## Integrated State

- Ticket branch `fix/autobyteus-97-application-tools-after-error`; validated product code `5ba1d1b9ba`, tests `b98661f5b2`.
- Merged `origin/personal` twice: `88bad7cab8` (autobyteus-959) as `28233e821a`, then `611f31392b` (autobyteus-965) as `3c73a33e29`.
- By hand in the first merge: `docs/design-cases.md` (Cases 81 to 83), and `tests/helpers/observed-application-run.ts` got `turnFailureStops: NO_TURN_FAILURE_STOPS`, which `TeamRunService` now requires (git showed no conflict).
- Where 959 and this ticket meet in behavior (read, not run): the newly recorded failed turn (AutoByteus runtime, internal error) is never continued by itself after an account change. Only runtimes with accounts are stopped and continued, a stopped run is picked only for a usage-limit failure, and the AutoByteus backend has no process account. Application-owned runs are not continued at all.

## Verification

Judged from evidence: sufficient, no user check needed. Table and rerun results in `release-deployment-report.md`.

## Overlap Check (AC-009)

Checked on 2026-12-26 against the final ticket state:

- **autobyteus-98** (`e10d51c1db`): no source file in common. One text conflict in `docs/custom-application-development.md`; both also change `application_orchestration.md` and `application_communication_model.md`. It builds on `ObservedRunLifecycle`.
- **autobyteus-87** (`87209ba19b`): committed work conflicts only in `docs/design-cases.md`. Its **uncommitted** work in progress also changes `agent-run-lifecycle-observer.ts`, `team-run-service.ts`, `application-run-ownership-service.ts`, `observed-run-lifecycle-event.ts`, two unit tests (`application-key-problem`, `application-run-ownership-service`) and three documents this ticket changes. It must merge `origin/personal` with this ticket and carry these changes on.

## Release

No tag and no beta from this ticket (Project Task Manager, 2026-12-26; AC-009): the Mac cuts the next beta, which includes this fix.

## Accepted Limits And Residual Risk

- A single agent's failed turn can have no error text on Claude Code and Codex, as before this ticket (FU-005).
- A Codex app-server that dies while serving two runs of one folder can leave them refusing messages until stopped, as before (FU-006).
- No live model provider; packaged desktop, macOS and Windows not run.

No acceptance criterion rests on an accepted unverified risk (`DEC-*`).

## Follow-ups

`follow-ups.md`, FU-001 to FU-006. FU-004 is urgent and already with the Project Task Manager: do not send it again. Delivery added none.
