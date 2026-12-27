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

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): Medium
- Architectural risk (`Low`/`High`): High
- Input route (`Reviewed`/`Direct Low-Risk`): Reviewed
- Successful-output route (`Code Review`/`Delivery`): Code Review
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `f8d55c93eb` (server built by `test:integration:prepare`; later commits add one test file and ticket documents) | Linux 7.0.0-48-generic | Node 22.23.2, built server | `env -i`, scratch `HOME` and `TMPDIR`, `umask 022`, test-owned data folders; stand-in OpenAI-compatible model on loopback, scripted AGY CLI |
| ENV-2 | base `9f784903c0` | same | local clone without `tickets/`, `pnpm install --frozen-lockfile`, server build | as ENV-1 |
| ENV-3 | `305b61e3f5`, the ticket before the leaving-member fixes | same | same clone, rebuilt | as ENV-1 |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | picked groups | server unit and integration | `vitest run <467 files> --no-watch` under `env -i`; the files are listed in the evidence | ENV-1 | Pass | `API-01-server-unit-integration.log` | `Test Files  466 passed \| 1 skipped (467)`, `Tests  3736 passed \| 2 skipped (3738)` | the groups' files outside IMP-19's folders |
| API-02 | AC-004, AC-006, AC-007 | server unit and integration | IMP-19 | — | Pass | — | — | Reused: ran on the tree committed as `7c332d61bf`; no server code changed since |
| API-03 | AC-003 wording, AC-004 contracts | SDKs, applications, web | IMP-20, IMP-06, IMP-07 | — | Pass | — | — | Reused: the code they exercise is unchanged since they ran (`2c591869f0` changes iOS and records only) |
| API-05 | UC-005, AC-004 | Brief Studio's team, the team editor's save | `node probes/api05-brief-studio-team-edit.mjs <worktree>` | ENV-1 | Pass | `API-05-brief-studio-team-edit.log`, `probes/api05-brief-studio-team-edit.mjs` | three `APPLICATION TEAM, … -> … is part of the app's implementation and cannot be changed from the app.`, `UNCHANGED true`, `OWN TEAM, writer removed -> {"updateAgentTeamDefinition"…` | a user cannot change Brief Studio's writer; the refusal is older than this ticket |
| API-06 | UC-005, AC-004, REQ-004, REQ-005 | built server, a team of the user's own used by an application | `vitest run tests/e2e/applications/app-runtime/application-team-member-leaving.e2e.test.ts` (first test) | ENV-1 | Pass | `API-06-API-07-member-leaving.log` | `✓ … replaced while it works, it keeps the application's tool, and the file it publishes reaches the application as its own` | the test holds the writer's answer until the team is saved |
| API-07 | UC-005, AC-004 | the page's whole-team Stop (`POST …/agent-conversations/<binding>/interrupt`, no member) | same file (second test) | ENV-1 | Pass | `API-06-API-07-member-leaving.log` | `✓ … removed while it works, it goes on until the page's Stop for the whole team, which reaches it` | no sample application offers a whole-team Stop; the route is what the SDK call reaches |
| API-10 | UC-002, UC-005, AC-001, AC-004 | data written by the base build, then this build | `node probes/api10-upgrade-from-base.mjs <worktree> <base clone>` | ENV-1, ENV-2 | Pass | `API-10-upgrade-from-base.log`, `probes/api10-upgrade-from-base.mjs` | `failures 0`; `PASS a shared team edited before the upgrade: the conversation now follows it`; `PASS the binding lists the new members and the one that left` | the base build's two conversations are read as stored and continued with their history |
| API-15 | AC-004 (the new durable cases) | the server built from `305b61e3f5`, before the leaving-member fixes | the new test file, and a copy of it without the `formerMembers` assertions, in a local clone | ENV-3 | Pass | `API-15-new-test-on-prefix-build.log` | `Tests  4 failed (4)`; `ApplicationAgentToolError: Application tool execution failed.`; `Timed out waiting for the removed writer's turn stopped` | the expected result here is failure: the test tells the fixed build from the faulty one |
| API-08 | AC-001 to AC-005, UC-014 | built server | `vitest run` on `application-update-reaches-agents.e2e.test.ts` and `application-update-skill-folders.e2e.test.ts` | ENV-1 | Pass | `API-08-ticket-built-server-suites.log` | `Test Files  2 passed (2)`, `Tests  9 passed (9)`; the seven `AC-00x` test names | the ticket's own suites, run again on the delivered build |
| API-11 | UC-006, AC-005 | a team inside an Org, built server | `node probes/api11-org-and-api14-process.mjs <worktree> <server checkout> --case=org` | ENV-1, ENV-2 | Pass | `API-11-org-team-edit.log` | this build: `API11 failures 0`; base control: `FAIL a member stopped alone … {"team":"ORGTEAM-ONE"` | the base control shows the probe can fail |
| API-14 | UC-004, AC-003 | process runtime (scripted AGY CLI), built server | `node probes/api11-org-and-api14-process.mjs <worktree> <worktree> --case=agy` | ENV-1 | Pass | `API-14-process-runtime-replacement.log` | `after the replacement no agent process of the old version is left \| {"launched":1,"alive":0}` | AC-003's "no old agent process is left" for a runtime that has a process |
| API-09 | picked groups (passing-through behavior) | built server | `vitest run <29 application, team and org built-server files> --no-watch` under `env -i` with the scripted AGY CLI gate; then `application-configuration.e2e.test.ts` alone, before and after its limit fix | ENV-1 | Pass | `API-09-built-server-reach-first-run.log`, `API-09-configuration-reruns.log` | first run: `Test Files  1 failed \| 28 passed (29)`, `Tests  7 failed \| 180 passed (187)`, all seven in that one file; each rerun: `Tests  14 passed (14)` | a limit in the test, not this change: API-20c and API-20d had Vitest's 5 s default and timed out in the busy run, API-21, API-22, API-25 and API-24 failed on what they left, and API-26's server start passed its 240 s limit; fixed in `a910f0bb0f` (FU-004) |
