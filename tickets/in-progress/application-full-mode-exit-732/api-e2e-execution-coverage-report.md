# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `tickets/in-progress/application-full-mode-exit-732/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 1, after code review CRR-002 pass (9.5/10) from `/code_reviewer`
- Prior round reviewed: N/A
- Base merged since the prior round: No (base merged by implementation at `890ce40213`; the reused IMP checks already cover that merge)
- Deviations from the investigation's plan, and why: the round ended at the product Fail AF-001 (ARC-03), so the cases after API-10/11/13 were not run (the rule is to stop after a product Fail); they are `Next Round`. Added the diagnostic probe AF-001 to find the cause.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-full-mode-exit-732/tickets/in-progress/application-full-mode-exit-732/evidence/api-e2e/round-1/` (after the fast-forward; in my clone under the same relative path)

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` (on a later pass; this round ends in Fail)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `df2572c0b9` (code `69b27699f2`) in own clone `/private/tmp/api732/wt` | macOS 26 (Darwin 25.5.0), arm64 | built Studio server `autobyteus-server-ts/dist/app.js` via `startBuiltTestServer`; scripted AGY CLI `tests/fixtures/agy-failure-cli.mjs` (`AGY_FAKE_CASE=linked_skills`) | `env -i` with PATH, resolved HOME `/private/tmp/api732/home`, USER, TMPDIR; test data only (fixture package `configuration-probe`, opt-in `job` worker); runtime roots under `autobyteus-server-ts/tests/.tmp` |
| ENV-2 | base `b441ecbb5c` in `/private/tmp/api732/base` | same | built base server | same isolation; used only for the AF-001 comparison |

## Cases

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | all | units, guards, typechecks, codegen, render check | Reused IMP-01…IMP-30 | — | Pass | — | — | ran on the reviewed code `69b27699f2`; the commit tested only adds review records |
| API-10 (ARC-01) | AC-009 | built server: import, storage, app-started team run | `cd autobyteus-server-ts && env -i PATH HOME=/private/tmp/api732/home USER TMPDIR APPLICATION_RUN_CONTROL_EVIDENCE_DIR=… pnpm test --run tests/e2e/applications/application-run-control.e2e.test.ts` | ENV-1 | Pass | `arc/run3.log`, `arc/application-run-control-receipt.json` | `✓ ARC-01`; `"ARC-01.folders": ["configuration-probe","configuration-probe-2"]`; team and member `workspaceRootPath` `…/applications/configuration-probe/workspace`; `"ARC-01.workspaceEntries": []` | `db/`, `logs/` appear at first start (Enter), `runtime/`, `workspace/` at import |
| API-11 (ARC-02) | AC-003 | `/ws/applications/running` feed | same file | ENV-1 | Pass | same | `✓ ARC-02`; second window on connect `{"state":"RUNNING","workingAgentCount":1}`; invalid credential `{"closeCode":4401,"messages":0}` | |
| API-11 (ARC-03) | REQ-011 | GraphQL `applicationAgentActivity`, team stop | same file | ENV-1 | **Fail** | same; `team-summary-probe/*` | `AssertionError: expected '' to contain 'HOLD_TURN'`; `"ARC-03.activity"` rows `"request": ""` | **AF-001** (below). Everything else in ARC-03 passed (Working/Done status, newest first, the user's stop of one app run → Stopped, member-run stop refused); the request check is `expect.soft` so the journey continued |
| API-11 (ARC-04) | AC-005, REQ-007 | REST stop, feed, activity, page traffic | same file | ENV-1 | Pass | same | `✓ ARC-04`; stop answer `{"state":"stopped","lastFailure":null}`; feeds A and B `"stoppedApplicationIds":[app]`, no application entry; activity working→`STOPPED`, done stays `DONE` | |
| API-11 (ARC-05) | AC-005 | restart, Enter | same file | ENV-1 | Pass | same | `✓ ARC-05`; `"ARC-05.feedAfterRestart"` lists the app in `stoppedApplicationIds`; new worker pid after Enter | |
| API-13 (ARC-06) | AC-011 | run history, Workspaces, delete refusal, switch, removal | same file | ENV-1 | Pass | same | `✓ ARC-06`; `"ARC-06.deleteRefused"` `code: "RUN_OWNED_BY_APPLICATION"` | |
| AF-001 probe | REQ-011 | run history summary of an app-started team run | `node --import test-support/node-access/owner-credential-attachment.mjs team-summary-probe.mjs <root> <label>` under `env -i`, on both builds | ENV-1, ENV-2 | Fail (cause found) | `team-summary-probe/summary-probe-wt.json`, `summary-probe-base.json`, `team-summary-probe.mjs` | wt: `"summaryAfter8s": ""`, `"summaryAfterRestart": ""`, index row `"summary":""`, activity `"request": ""`; base: same `""` | the app asked with "Find leads for this target: summary probe" |
| API-02, F-01, F-02, API-03, API-12, API-20, API-21, API-30, API-31…34, API-40 | see plan | see plan | see plan | — | Next Round | — | — | not run: round ended at a product Fail |

### AF-001: Agent activity never says what an app's run was asked

- **Seen:** every Agent activity row for a run an application started has `request: ""`. That is the line REQ-011 calls "what it was asked" (also design record E example `"request":"Find leads for this target: autobyteus…"`). Reproduced on 2 of 2 server runs plus the probe: the working run, the done run, and after a restart.
- **Cause (code):** design record E reads `request` from the run history row `summary` (`application-execution-run-rows.ts:23,31`). That summary is written only by `recordRunTitle`/`recordRunActivity`, whose callers are the Studio's own input paths: `agent-execution/services/agent-run-command-coordinator.ts:110`, `services/agent-streaming/agent-team-stream-handler.ts:213`, `agent-org-stream-handler.ts:188` and remote collaboration's `recordFirstMessage`. An application's input goes through `application-platform/execution/application-execution-scope.ts` (`postAgentInput` → `run.postUserMessage`, line 154; `postTeamInput` → `run.postMessage`, line 164), including `initialInput` (`application-orchestration-host-service.ts:238-239`). That path records nothing, so the summary stays `""` for agent and team runs alike. No app fixture starts a single-agent run, so the agent case comes from reading the code, not from a run.
- **Older than this ticket:** the base build `b441ecbb5c` leaves the same summary empty (`summary-probe-base.json`). Before this ticket the run list showed it, as an untitled row. This ticket makes it user-facing in a new place: the Agent activity row, the only place REQ-011 gives the user to see what an app's agents are doing. The founder's released-build screenshot (BEH-011) shows Lead Radar rows titled "Find leads for this target…". I could not establish how those got their title without touching his node (constraint). Opening such a run in the Studio and typing into it would record the first message, which is one plausible way.
- **Preliminary classification:** `Design Impact`. The design picked a data source (record E ← run history `summary`) that the app path never fills. The implementation follows the design faithfully. A fix needs a design decision: record the first app input as the run summary in the app execution scope, or take the request from the run's first user message. Owner: Solution Designer via failure-origin review.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-003 | Yes | ARC-02 (+ IMP checks) | Proven on the server boundary; browser/Electron part Next Round | |
| AC-005 | Yes | ARC-04, ARC-05 | Proven on the server boundary; dialog/probe part Next Round | |
| AC-009 | Yes | ARC-01 | Proven on the server boundary | |
| AC-011 / REQ-011 | Yes | ARC-03, ARC-06, AF-001 probe | **Not Proven (Fail AF-001)** | list, status rule, hiding, switch, delete refusal pass; "what it was asked" is empty |
| AC-001, AC-002, AC-004, AC-006, AC-007, AC-008, AC-010 | Yes | — | Not Proven (Next Round) | round ended at the Fail |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 40% | 40% | API-01, ARC-01…06 | AF-001; most ACs not reached | fix AF-001, run the remaining plan |
| Changed-boundary execution directness | 60% | 60% | ARC-01…06 (built server, real transports) | browser/Electron not run | API-30, API-40 |
| Cross-boundary integration realism and mock gap | 60% | 60% | ARC (real worker, real WS, restart) | scripted AGY CLI stands in for the model | — |
| Environment, configuration, identity, and fixture fidelity | 70% | 70% | ENV-1/2 isolated | upgrade on base-written data not run | API-12 |
| Failure, edge-case, lifecycle, and recovery evidence | 60% | 60% | ARC-04/05, refusal 4401 | migration failure paths not run | API-12 |
| User-surface, browser, and desktop-shell confidence | N/A this round | N/A | — | not reached | API-30…34, API-40 |
| Durable regression coverage quality and relevance | 60% | 60% | new ARC file | web probes not yet rewritten | API-30…34 |

- Overall post-repository confidence: 50%
- Overall final confidence: 50% (broader validation not reached: the round ended at a product Fail)
- Calculation method: judgement over the categories, weighted to requirement proof
- Every critical acceptance criterion directly proven: `No`
- Any final applicable category below `90%`: `Yes`: all
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: AF-001; AC-008/ASM-001 hidden iframe in Electron not run; upgrade E2E not run

## Broader Validation Decision (Mandatory)

- Decision: `Required` (deferred to the next round; not run because of the Fail)
- Execution mode: `Browser` (API-30…34) and `Project Desktop Validation` (API-40, F-01 build)
- Confidence gap: AC-001…AC-008 user surfaces, the Electron hidden-iframe assumption ASM-001
- Browser validation needed: yes, the entered app, the bar, and Stop are user surfaces

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: migration `20261204_application_short_folders` at startup
- Cases proving it: API-12 Next Round (not run this round). Folder creation for a new import is proven by ARC-01.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/application-run-control.e2e.test.ts` | Added | ARC-01…ARC-06 | asserts `request` (soft) so the journey still runs past AF-001 |
| `autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs`, `build-package.d.mts` | Updated | ARC-04/05 | opt-in `job` worker (pid, startedAt, ticks) to prove that Stop stops it and Enter starts a new one |

- Added or updated paths attached for proportional test-code review: on the next Pass

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Agent runtime (Antigravity CLI) | scripted `agy-failure-cli.mjs` (`HOLD_TURN` keeps a turn working) | deterministic working/done states, no provider cost | model output not exercised (not under test) |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| `/private/tmp/api732` (own clone, base clone, homes, logs, probes) | Yes | removed by exact name after the evidence commit was fetched | see handoff |
| test servers and runtime roots under `tests/.tmp` | Yes | stopped/removed by the test and probe `finally` blocks | no server left running |
| `team-summary-probe.mjs` | Yes | kept as evidence in `team-summary-probe/` | — |

## Preliminary Classification (On `Fail`)

- `Design Impact`: AF-001. Record E's source (run history `summary`) is never written for app-started runs; the app execution scope's input path does not record a first-message summary. Recommended owner: Solution Designer (failure-origin review to confirm).

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven: REQ-011/AC-011 "what it was asked" (AF-001); AC-001, AC-002, AC-004, AC-006, AC-007, AC-008, AC-010 not reached
- Evidence decisions requested: None
- Preliminary classification and recommended owner: `Design Impact`, Solution Designer
- Next recipient from `get_handoff_rules`: `/code_reviewer` (failure-origin review)
- Notes: the next round starts on the fixed commit with ARC-03 first, then the full plan.
