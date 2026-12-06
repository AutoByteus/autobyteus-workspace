# API/E2E Execution Coverage Report

The run record and the result. The plan is `api-e2e-coverage-investigation.md`.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1, `/implementation_engineer`'s IR-003 handoff
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: filled at the end of the round
- Evidence folder: `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/evidence/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `40a09f814e` (product code identical to `8ab9d66025`; the commit adds server tests only) | Linux aarch64 container, root | Node v22.23.5, vitest, server built by `test:integration:prepare` | `env -i`, temp `HOME` |

## Cases

(rows are written as the cases complete)

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-008, AC-010, AC-011, AC-013 | server unit, integration, typecheck, architecture, migrations | IMP-23/23e, IMP-24, IMP-33, IMP-34, IMP-42, IMP-43 | — | `Pass` | — | — | `Reused`: no server product file changed after these ran |
| API-02 | AC-004..AC-008, AC-012, AC-013, AC-023, AC-028..AC-030 | web suite, typecheck, guards, mutants, contracts | IMP-21, IMP-30, IMP-39, IMP-40, IMP-41, IMP-44, IMP-45 | — | `Pass` | — | — | `Reused`: no web or contract file changed after `8ab9d66025` |
| API-03 | AC-001, AC-002 | red on the base and under mutation | IMP-29, IMP-31 | — | `Pass` | — | — | `Reused`: readiness code unchanged since |
| API-04 | AC-003, AC-005, AC-012, AC-021, AC-023, AC-028, AC-031 | browser probe at 1280×800 | IMP-32 | — | `Pass` | — | — | `Reused`: same source. It stages the signed-out and gone-choice states by rewriting one GET; API-09..API-18 use the real states |
| API-05 | AC-003, AC-028, REQ-001 | server E2E, real studio server over HTTP, scripted CLIs and a loopback model | `vitest run` on the two ticket e2e files (SU-04, SI-04 added) | ENV-1 | `Pass` | `API-05-new-server-e2e-cases.log`, `API-05-negative-control-saved-choice.log` | 8/8 passed; the control is red at "after a package reload" | Committed `40a09f814e` |
