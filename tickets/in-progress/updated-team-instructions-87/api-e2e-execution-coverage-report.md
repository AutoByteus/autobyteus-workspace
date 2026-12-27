# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; `/code_reviewer` CRR-003 Pass
- Prior round reviewed: `None`
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: API-09 added a test-limit baseline fix (the investigation records it)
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
| ENV-4 | `a92157442e`, new clones with no build output | same; desktop build steps in a disposable `ubuntu:22.04` runner | Node 22.23.2, pnpm 10.28.2, Go 1.27.4; Docker 29.8.1 with a throwaway buildx builder | `env -i`, new `HOME`, `TMPDIR`, `RUNNER_TEMP`; disposable build-only signing identity; no registry login, nothing published |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | picked groups | server unit and integration | `vitest run <467 files> --no-watch` under `env -i`; the files are listed in the evidence | ENV-1 | Pass | `API-01-server-unit-integration.log` | `Test Files  466 passed \| 1 skipped (467)`, `Tests  3736 passed \| 2 skipped (3738)` | the groups' files outside IMP-19's folders |
| API-02 | AC-004, AC-006, AC-007 | server unit and integration | IMP-19 | — | Pass | — | — | Reused: ran on the tree committed as `7c332d61bf`; no server code changed since |
| API-03 | AC-003 wording, AC-004 contracts | SDKs, applications, web | IMP-20, IMP-06, IMP-07 | — | Pass | — | — | Reused: the code they exercise is unchanged since they ran (`2c591869f0` changes iOS and records only) |
| API-05 | UC-005, AC-004 | Brief Studio's team, the team editor's save | `node probes/api05-brief-studio-team-edit.mjs <worktree>` | ENV-1 | Pass | `API-05-brief-studio-team-edit.log`, `probes/api05-brief-studio-team-edit.mjs` | three `APPLICATION TEAM, … -> … is part of the app's implementation and cannot be changed from the app.`, `UNCHANGED true`, `OWN TEAM, writer removed -> {"updateAgentTeamDefinition"…` | a user cannot change Brief Studio's writer; the refusal is older than this ticket |
| API-06 | UC-005, AC-004, REQ-004, REQ-005 | built server, a team of the user's own used by an application | `vitest run tests/e2e/applications/app-runtime/application-team-member-leaving.e2e.test.ts` (first test) | ENV-1 | Pass | `API-06-API-07-member-leaving.log` | `✓ … replaced while it works, it keeps the application's tool, and the file it publishes reaches the application as its own` | the test holds the writer's answer until the team is saved; both cases passed again after the builds (`API-06-API-07-member-leaving-repeat.log`, `Tests  2 passed (2)`) |
| API-07 | UC-005, AC-004 | the page's whole-team Stop (`POST …/agent-conversations/<binding>/interrupt`, no member) | same file (second test) | ENV-1 | Pass | `API-06-API-07-member-leaving.log` | `✓ … removed while it works, it goes on until the page's Stop for the whole team, which reaches it` | no sample application offers a whole-team Stop; the route is what the SDK call reaches |
| API-10 | UC-002, UC-005, AC-001, AC-004 | data written by the base build, then this build | `node probes/api10-upgrade-from-base.mjs <worktree> <base clone>` | ENV-1, ENV-2 | Pass | `API-10-upgrade-from-base.log`, `probes/api10-upgrade-from-base.mjs` | `failures 0`; `PASS a shared team edited before the upgrade: the conversation now follows it`; `PASS the binding lists the new members and the one that left` | the base build's two conversations are read as stored and continued with their history |
| API-15 | AC-004 (the new durable cases) | the server built from `305b61e3f5`, before the leaving-member fixes | the new test file, and a copy of it without the `formerMembers` assertions, in a local clone | ENV-3 | Pass | `API-15-new-test-on-prefix-build.log` | `Tests  4 failed (4)`; `ApplicationAgentToolError: Application tool execution failed.`; `Timed out waiting for the removed writer's turn stopped` | the expected result here is failure: the test tells the fixed build from the faulty one |
| API-08 | AC-001 to AC-005, UC-014 | built server | `vitest run` on `application-update-reaches-agents.e2e.test.ts` and `application-update-skill-folders.e2e.test.ts` | ENV-1 | Pass | `API-08-ticket-built-server-suites.log` | `Test Files  2 passed (2)`, `Tests  9 passed (9)`; the seven `AC-00x` test names | the ticket's own suites, run again on the delivered build |
| API-11 | UC-006, AC-005 | a team inside an Org, built server | `node probes/api11-org-and-api14-process.mjs <worktree> <server checkout> --case=org` | ENV-1, ENV-2 | Pass | `API-11-org-team-edit.log` | this build: `API11 failures 0`; base control: `FAIL a member stopped alone … {"team":"ORGTEAM-ONE"` | the base control shows the probe can fail |
| API-14 | UC-004, AC-003 | process runtime (scripted AGY CLI), built server | `node probes/api11-org-and-api14-process.mjs <worktree> <worktree> --case=agy` | ENV-1 | Pass | `API-14-process-runtime-replacement.log` | `after the replacement no agent process of the old version is left \| {"launched":1,"alive":0}` | AC-003's "no old agent process is left" for a runtime that has a process |
| API-09 | picked groups (passing-through behavior) | built server | `vitest run <29 application, team and org built-server files> --no-watch` under `env -i` with the scripted AGY CLI gate; then `application-configuration.e2e.test.ts` alone, before and after its limit fix | ENV-1 | Pass | `API-09-built-server-reach-first-run.log`, `API-09-configuration-reruns.log` | first run: `Test Files  1 failed \| 28 passed (29)`, `Tests  7 failed \| 180 passed (187)`, all seven in that one file; each rerun: `Tests  14 passed (14)` | a limit in the test, not this change: API-20c and API-20d had Vitest's 5 s default and timed out in the busy run, API-21, API-22, API-25 and API-24 failed on what they left, and API-26's server start passed its 240 s limit; fixed in `a910f0bb0f` (FU-004) |
| API-12 | changed build inputs (the SDK packages; the typecheck baseline) | fresh clones of `a92157442e`, the release jobs' own steps | `probes/api12-sdk-verify-job.sh`; `probes/api12-desktop-linux-x64-job.sh` (`container`, then `host`); `docker buildx build -f autobyteus-server-ts/docker/Dockerfile.monorepo` as the image job passes it | ENV-4 | Pass | `API-12-fresh-start-sdk-verify.log`, `API-12-fresh-start-desktop-linux-x64.log`, `API-12-fresh-start-desktop-linux-x64-host.log`, `API-12-fresh-start-desktop-earlier-attempts.log`, `API-12-fresh-start-server-image.log`, `API-12-fresh-start-server-image-first-run.log`, `probes/api12-runner-image.Dockerfile` | `### DONE`; `# pass 84` / `# fail 0`; `Verified the AppImage runtime loads and extracts AppRun in a clean ubuntu:24.04 image without libz.so`; `Packaged server startup validation passed`; `#56 [runtime 17/17]` then `exit 0` | three reruns, none for the code: a Go unit's socket path under my long `TMPDIR`, the startup check's migrations on the slow disk under it, and an npm `ETIMEDOUT` in the image's third-party runtime step. Not run: macOS, Windows and Linux ARM64 jobs (their runners) |
| API-13 | gates | repository | server and web typecheck, licensing, artifact hygiene, test catalog, contract dist, module cycles, secrets | ENV-1 | Pass | `API-13-gates.log` | `[typecheck] production errors: 0; test-file errors: 759 in 261 files (baseline 759 in 261 files)`; web `84 in 34 files (baseline 84 in 34 files)`; `check:test-catalog: … OK`; `result: no new reciprocal folder pair (exit 0)`; `secret gate: PASS (no secrets found)`; every `### EXIT 0` | the module-cycle review lines are the three IMP-12 recorded and CRR-003 accepted |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 new texts after a replacement, and the older ones when the older version is installed again | Yes | API-08 (`replaced while it runs …`, `an older version installed over it gives the older texts and members`), API-10 (data of the base build) | Proven | |
| AC-002 stopped and stays stopped, conversations go on after Enter with history and new texts; an application that was off; moved skills | Yes | API-08 (three `AC-002` paths, two moved-skills cases) | Proven | |
| AC-003 a held turn is stopped, no old agent process left, the other application untouched; the question names the stop only when running, in both languages | Yes | API-08 (`replaced while a turn is held open …`), API-14 (process runtime), API-03 (component spec IMP-06; IMP-07 screenshots, seen again: English and Chinese) | Proven | |
| AC-004 members added, dropped, rules changed; binding lists, stream, refusal, lead told, a returning member's history; a member removed or replaced while it works finishes and its file appears | Yes | API-08 (added, dropped, returned, rules, lead told), API-06 (replaced while working: tool and file), API-07 (removed, whole-team Stop), API-10 (existing data), API-02 (IMP-19 leaving-member integration), API-15 (the new cases fail on the build before the fix) | Proven | The criterion's example, "Brief Studio: the draft in the brief", has no user sequence: Brief Studio's own team cannot be saved (API-05) and a new version stops the application first. Its outcome is proven with a team of the user's own (API-06); Brief Studio's handling of a former member's file only in process (API-03, IMP-18) |
| AC-005 edited team and agent instructions reach new and continued runs, also a member stopped alone; what runs keeps them | Yes | API-08 (`the user's own team, edited …`), API-11 (a team inside an Org) | Proven | |
| AC-006 a run that cannot be stopped, or a broken package, replaces nothing | Yes | API-02 (IMP-19: `application-replacement-stop.integration`, `application-catalog-transition-service`, `application-run-control-service` tests) | Proven | |
| AC-007 the new version no longer has the team | No | API-02 (IMP-19: `team-run-follows-definition.integration`, `… whose team is gone keeps its members and restores, with a warning`) | Proven | |

Delivery Condition "AC-001 to AC-005 proved in one running built server": API-08.

## Validation Confidence Scorecard (Mandatory)

"Post-repository" counts the repository's tests (API-01, 02, 03, 06, 07, 08, 09, 15); "final" adds the upgrade journey, the probes, the fresh-start builds and the gates.

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | 97% | API-08, API-06, API-07, API-02, API-05, API-10 | AC-004's Brief Studio example is proven only in process, and no user sequence reaches it | nothing that a user's sequence reaches |
| Changed-boundary execution directness | 95% | 97% | built server through GraphQL, REST, the page's routes and WebSocket (API-06 to API-09, API-11) | the model and the CLI at the far end are stand-ins | real providers |
| Cross-boundary integration realism and mock gap | 90% | 95% | API-10 (data of the base build), API-14 (a runtime with a process), API-03 (SDKs, sample applications) | no real provider run; Socratic Math Teacher's catch-up only by the implementation's probe (IMP-20) | a live run with a provider account |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | test-owned servers and data; fresh clones running the Linux desktop job, the server image job and the SDK verify job (API-12) | macOS, Windows and Linux ARM64 jobs need their runners | the release pipeline's own run |
| Failure, edge-case, lifecycle, and recovery evidence | 92% | 95% | held turns, a node restart, replaced and removed working members, failed stop and install, an upgrade (API-08, 06, 07, 02, 10, 14) | a machine lost in the middle of a replacement is not a case the requirements name | — |
| User-surface, browser, and desktop-shell confidence | 95% | 95% | the one changed sentence: component spec and the listing probe's screenshots in English and Chinese (IMP-06, IMP-07, seen again) | the sample applications' own pages were not driven in a browser; they did not change | a browser run of the sample applications |
| Durable regression coverage quality and relevance | 95% | 95% | the ticket's suites and unit/integration tests; the two new cases, shown to fail on the build before the fix (API-15) | the two new cases hold a model answer to order the events | — |

- Overall post-repository confidence: 93%
- Overall final confidence: 96%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: no real model provider was run; the macOS, Windows and Linux ARM64 release jobs were not run

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Lifecycle` and `Live API` on the built server (probes), and `Other`: fresh-start release builds
- Confidence gap or residual risk it addresses, and the expected gain: existing conversations after an update of AutoByteus (API-10), a runtime that has its own process (API-14), a team inside an Org (API-11), whether the reviewer's Brief Studio case can be reached by a user (API-05), and the changed build inputs (API-12)
- Browser validation needed, and why or why not: not needed. The only changed screen text is one paragraph of the Replace question, which IMP-07 rendered in a real browser in both languages; no other page, route or client state changed
- If `Not Required`: `N/A`
- If `Blocked`: `N/A`

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Directly Usable — No Migration`
- Representative existing data used: written by the server built from the base `9f784903c0`: an application's conversation with its bundled team, one with a team of the user's own, their bindings and run trees
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use outcome: API-10 (stored bindings read, history kept, the shared team followed after the upgrade, then a newer version installed); codec units in API-02
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No` (`formerMembers` is an optional field the one reader defaults to empty)
- Residual untested persisted-data risk: none specific to this change; data of releases older than the base is read by the same reader as before

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/app-runtime/application-team-member-leaving.e2e.test.ts` (2 cases) | Added (`34042f9ea3`) | API-06, API-07 | |
| `autobyteus-server-ts/tests/e2e/applications/app-config/application-configuration.e2e.test.ts` (API-20c, API-20d: 60 s limit; no assertion changed) | Updated (`a910f0bb0f`, baseline fix) | API-09 | |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: `N/A` (none removed)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model provider | stand-in OpenAI-compatible server on loopback (`LMSTUDIO_HOSTS`), in the suites and probes | no provider call or prompt composer changed; what the model is given is what is asserted | real model behavior is not exercised |
| Antigravity CLI | scripted CLI `tests/fixtures/agy-failure-cli.mjs` | the case is about processes, not the provider; no account needed | the real CLI's shutdown is Stop's, unchanged, and not exercised here |
| Applications | invented fixture packages, and Brief Studio as built from the repository (API-05) | the cases need versions that differ in team, members and texts | — |

## Temporary Methods And Cleanup

The probes and job scripts are kept in `evidence/api-e2e/probes/`.

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Servers, test data folders and stand-ins started by suites and probes | Yes | stopped and removed by the suites and probes | no process of this run left; `tests/.tmp/server-data` (there before this run) left |
| Local clone for the base and pre-fix builds | Yes | removed | gone |
| Fresh clones, Go download, job home folders | Yes | removed | gone |
| Scratch folders `/tmp/abt87-api-e2e`, `/tmp/abt87h-*` | Yes | removed after the evidence files were checked | gone |
| Docker: runner image, BuildKit image, throwaway builder and its cache, run containers | Yes | removed by name or ID | image and volume lists as before; the default builder keeps the layer cache of the small runner image (not pruned) |
| Build output in the worktree | Yes | removed `applications/brief-studio/dist` and the devkit and frontend SDK `dist/` made by this run; kept the two that were there before | `git status` shows those two only |
| The user's AutoByteus, its data and his two server containers | No | not touched | containers still up; port 29695 untouched |

## Notes For The Next Roles

- AC-004's example "Brief Studio: the draft in the brief" has no user sequence today (API-05): saving an application's own team is refused. Code review premise S-2 (the team editor saves an application-owned team) does not hold for the same reason. No behavior change is asked; the outcome is proven with a team of the user's own.
- Follow-ups: FU-004 is fixed in this branch; FU-005 (added by API/E2E, not urgent) is for the Solution Designer to send with the others.
- For delivery: the four application SDK packages still say 0.7.0, which `application-sdk-v0.7.0` already released, so application authors get `applicationMemberOfRun` and `formerMembers` only with a later SDK release. Releasing is the release owner's decision (RELEASE.md).

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner (on `Fail`): `N/A`
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional test-code review)
- Notes: confidence 96%; 14 cases, all `Pass`
