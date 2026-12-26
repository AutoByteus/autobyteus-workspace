# API/E2E Execution Coverage Report: configure-switches-running-98

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: written with the round's result
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1; source review CRR-002 passed (IR-003, SR-009, ARCH-REV-007)
- Prior round reviewed: `N/A` (first round)
- Base merged since the prior round: `No` (`origin/personal` `9f784903c0` is the merge base)
- Deviations from the investigation's plan, and why: recorded at the end of the round
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-98-configure-switches-running/tickets/in-progress/configure-switches-running-98/evidence`

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architectural risk (`Low`/`High`): `High`
- Input route (`Reviewed`/`Direct Low-Risk`): `Reviewed`
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Required`

## Cases

A `Reused` row leaves its environment and evidence to the implementation check it names (implementation handoff, Checks Run).

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`/`Next Round`) | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | all | server units, migrations, architecture | `Reused` IMP-18 | | `Pass` | | | Later source changes are covered by the recorded merge and fix rerun plans |
| API-02 | all | server integration | `Reused` IMP-24 | | `Pass` | | | No integration test calls what changed later. Its first run's two failures were its own fakes, fixed and rerun |
| API-03 | REQ-010 | application unit folders, architecture, typecheck, build, gates | `Reused` IMP-28 | | `Pass` | | | Ran on code head `a81b33000e` |
| API-04 | AC-001, 003, 007, 012, 015 | switch E2E, 18 cases | `Reused` IMP-29 | | `Pass` | | | Code head. The one failure was the case's own helper, fixed, `SV-06` rerun alone |
| API-05 | UC-009 | Configure, import and usage-limit E2E | `Reused` IMP-30 | | `Pass` | | | Code head |
| API-06 | REQ-003, 011 | run restoring, restart, runtime switch, turn failure | `Reused` IMP-11, IMP-16, IMP-25 | | `Pass` | | | The files they exercise are unchanged since, or rerun per the plans. IMP-16's one failure is that test's own time limit, passed in a copy with longer limits |
| API-07 | AC-010, 014 | web suite, web typecheck, specs, sample app | `Reused` IMP-08, IMP-23, IMP-26 | | `Pass` | | | No web, contract or sample source changed since. IMP-08's one failure is recorded red on base |
| API-08 | AC-016 (a, b, c) | switch at Save of bound runs, scripted runtimes | `Reused` IMP-01 | | `Pass` | | | Restore code unchanged since `637a28b237` |
