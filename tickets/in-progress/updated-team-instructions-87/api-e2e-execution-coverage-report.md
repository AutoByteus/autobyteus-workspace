# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `N/A` (first round in progress)
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; `/code_reviewer` CRR-003 Pass
- Prior round reviewed: `None`
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: `None`
- Evidence folder: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-87-updated-team-instructions/tickets/in-progress/updated-team-instructions-87/evidence/api-e2e/`

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | picked groups | server unit and integration | `vitest run <467 files> --no-watch` under `env -i`; the files are listed in the evidence | ENV-1 | Pass | `API-01-server-unit-integration.log` | `Test Files  466 passed \| 1 skipped (467)`, `Tests  3736 passed \| 2 skipped (3738)` | the groups' files outside IMP-19's folders |
| API-02 | AC-004, AC-006, AC-007 | server unit and integration | IMP-19 | — | Pass | — | — | Reused: ran on the tree committed as `7c332d61bf`; no server code changed since |
| API-03 | AC-003 wording, AC-004 contracts | SDKs, applications, web | IMP-20, IMP-06, IMP-07 | — | Pass | — | — | Reused: the code they exercise is unchanged since they ran (`2c591869f0` changes iOS and records only) |
| API-05 | UC-005, AC-004 | Brief Studio's team, the team editor's save | `node probes/api05-brief-studio-team-edit.mjs <worktree>` | ENV-1 | Pass | `API-05-brief-studio-team-edit.log`, `probes/api05-brief-studio-team-edit.mjs` | three `APPLICATION TEAM, … -> … is part of the app's implementation and cannot be changed from the app.`, `UNCHANGED true`, `OWN TEAM, writer removed -> {"updateAgentTeamDefinition"…` | a user cannot change Brief Studio's writer; the refusal is older than this ticket |
| API-06 | UC-005, AC-004, REQ-004, REQ-005 | built server, a team of the user's own used by an application | `vitest run tests/e2e/applications/app-runtime/application-team-member-leaving.e2e.test.ts` (first test) | ENV-1 | Pass | `API-06-API-07-member-leaving.log` | `✓ … replaced while it works, it keeps the application's tool, and the file it publishes reaches the application as its own` | the test holds the writer's answer until the team is saved |
| API-07 | UC-005, AC-004 | the page's whole-team Stop (`POST …/agent-conversations/<binding>/interrupt`, no member) | same file (second test) | ENV-1 | Pass | `API-06-API-07-member-leaving.log` | `✓ … removed while it works, it goes on until the page's Stop for the whole team, which reaches it` | no sample application offers a whole-team Stop; the route is what the SDK call reaches |
