# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1; Code Reviewer's pass, CRR-001
- Prior round reviewed: None
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: API-02 was planned and started as the whole server E2E suite (400 files). The team rule says that with a test catalog the picked groups bound the run, so the plan was wrong; the user asked why testing was still going on, and I stopped the whole-suite run after 202 files and ran only the picked files that stop a run. API-12 was narrowed from 188 files to the 15 that import a changed module
- Evidence folder: `tickets/in-progress/autobyteus-784-test-fixes/evidence/` in the ticket worktree

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` by the route (`High` risk); API/E2E added, updated or removed no durable test

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `a4c3433326` | macOS 26 (Darwin 25.6.0, arm64) | Node v22.23.1, vitest, worktree build | `env -i`, temporary `HOME`; BSV with its scripted Antigravity program |
| ENV-2 | `a4c3433326` | as ENV-1 | Real programs: Claude Code 2.1.358, codex-cli 0.180.0, grok 2.0.25, dsh 0.3.0-rc.5, agy 1.6.4, and the native in-process runtime | `env -i`, temporary `HOME` and data directory, model scripted on this machine (no provider account or key); `agy` under a sandbox that denies everything but loopback. Codex makes one public `git ls-remote` at start-up |
| ENV-3 | `a4c3433326` | as ENV-1 | Clean clone (`git clone --no-local`; `pnpm install --frozen-lockfile`; server `prebuild`, `build`; `nuxt prepare`; application-frontend-sdk build); Google Chrome; `nuxt dev` | `env -i`, temporary `HOME`, free ports. Unavailable runtimes come from leaving their programs off `PATH`. The web journey uses the native runtime with a model scripted on this machine |
| ENV-4 | `a4c3433326` | as ENV-1 | vitest in the worktree; scripted runtime programs; `claude`, `codex`, `dsh` installed here are on `PATH` for the suites that need a binary | `env -i`, temporary `HOME`, `security` and `open` stand-ins; no live-provider gate, no key |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001; AC-001, AC-002 | Server: stop with a view open | `background-step-stop-view.e2e.test.ts` five times, `RUN_AGY_FAILURE_E2E=1` | ENV-1 | `Pass` | `API-01-bsv-five-passes.log` | five runs, each `exit 0` | "Fails at the base" is IMP-02; registry and run units are IMP-01, IMP-12 |
| API-02 | UC-001 to UC-003; REQ-002 | Server E2E, real HTTP/GraphQL/WebSocket with scripted runtime programs | `vitest run`: whole suite shard 1 of 3 (134 files), 68 files of shard 2, then only the catalog-picked files that stop a run; failed files again, each alone | ENV-4 | `Pass` | `API-02-server-tests.log`, `API-02-context-file-base-comparison.log` | `of those run: 161`; `187 passed, 85 skipped by their gates, 1 failed` | The one failing file fails the same 4 tests with the same errors on base server source: not this ticket's, FU-011 (urgent). Four other failures of shard 1 pass alone: the test vault locked in a many-file run (3), `npm` missing from my `PATH` (1). Twelve picked files that ask for no stop were not run. Skipped files need a live provider, a released build or a measurement gate |
| API-03 | UC-001; REQ-001 | Server, real programs, standalone run and its view stream | `api784-probe/probe.sh.txt`, phase `stop`: six runtimes, a background step and a busy turn, Stop; no reads, reads with the fix, reads with the base behaviour, at natural timing and with the finish held 400 ms | ENV-2 | `Pass` | `API-03-standalone-stop-real-runtimes.log`, `api784-probe/` | with the fix every `missing={}`; `base-held` rows show `missing={'AGENT_STATUS(offline)': 1}`; `agent native step` `base` also misses `BACKGROUND_TASK_UPDATED(stopped,run_ended)` | Temporary probe, removed from the repository |
| API-04 | UC-001; REQ-001 | Server, real programs, team run: team view stream and the member's own stream | As API-03, phase `team`: a member's step or busy turn, stop the team | ENV-2 | `Pass` | `API-04-team-stop-real-runtimes.log` | with the fix every `missing={}`; `base-held` misses `M:AGENT_STATUS(offline)`; `team native step` `base` also misses `M:BACKGROUND_TASK_UPDATED(stopped,run_ended)` | Org runs were not run live; they stop their members through the same run registry and are covered by the `orgs` group's stop-related E2E files (API-02) |
| API-05 | UC-003; REQ-002 | Server, real programs: a message sent while a stop is under way | As API-03, phase `send`: the message goes out at once, 300 ms after Stop, and once the runtime has ended (finish held 1500 ms); with the fix and with the base behaviour | ENV-2 | `Pass` | `API-05-send-during-stop.log` | 30 runs, each `oldAndNew=0`; 29 `delivered=True` | The one `delivered=False` is Claude `immediate`: the message reached the server before the stop did, so it was "send, then stop" and the turn was interrupted, which no user can do in under a millisecond. Process samples count each run's own program: the native runtime has none, and a shared Codex app server would not show as a second one |
| API-06 | UC-002; REQ-002 | Server, real programs: the run's program dies by itself (`SIGKILL`), then a message is sent | As API-03, phase `died`, with the fix and with the base behaviour; Codex six more times each on branch and base server source | ENV-2 | `Pass` | `API-06-runtime-dies-by-itself.log` | branch and base lines agree: `accepted=True delivered=True`; `windowReads=0`, so no changed branch was entered | Claude's run stays active by design and takes the next message. Codex sometimes refuses it until a Stop (3 of 8 on branch source, 1 of 6 on base source): older defect, out of scope, FU-007 |
| API-07 | UC-001; REQ-001 | Web run view: Stop clicked while a background step runs, a second window watching, another client reading every 20 ms | `node journey.mjs <clone> <out> fix` and `base` (`api784-probe/journey.mjs.txt`) | ENV-3 | `Pass` | `API-07-web-stop-journey.log`, `API-07-fix-watcher-after-stop.png`, `API-07-base-watcher-after-stop.png` | `fix`: `AGENT_STATUS(offline)` and `BACKGROUND_TASK_UPDATED(stopped)` in both windows, row "Stopped: the run ended signal SIGTERM", `browserErrors: []`; `base`: no `BACKGROUND_TASK_UPDATED`, no "signal SIGTERM" | At the base the row still ends by the web's own fallback, so what a person sees differs only by the missing reason |
| API-08 | UC-004; AC-003, AC-004 | Model menu in Chrome | Composer menus probe U01 to U05 twice; U03 again with 4 of 6 runtimes unavailable; timed straight pointer moves into a side menu, branch and base component (`api784-probe/pointer-only.patch.py.txt`, clone only) | ENV-3 | `Pass` | `API-08-composer-menus.log`, `API-08-side-menu-1024x520-four-unavailable.png` | `U01` to `U05 Pass` in both runs; `unavailable 4, list scrolls True` at four sizes; `branch vs base ... identical: yes (24 moves each)` | U06 not run (needs a Claude sign-in for tests). A move of 300 ms or more that crosses another row switches runtime, at base and branch alike: FU-008. Short side menu: FU-009 |
| API-09 | UC-004, UC-005; AC-003, AC-005 | The probes' failing side | My own planted faults, one at a time, in the clone (`api784-probe/plant.py.txt`), each restored after its run | ENV-3 | `Pass` | `API-09-planted-faults.log` | `Requests nobody answered:`; the planted console text in four probes; `diagram-zoom: NOT CAUGHT`; `U03 Fail` for the side menu 20 px off; `1 failed \| 17 passed` without the hover cancel | Diagram zoom never failed on a console error (same at base): FU-010 |
| API-10 (Reused) | UC-005; AC-004 to AC-008 | Probe runs and planted faults | Implementation's checks `IMP-08`, `IMP-10`, `IMP-13`, `IMP-14`, `IMP-15` | See the handoff's Checks Run | `Pass` | See the handoff's Checks Run | See the handoff's Checks Run | Still valid: `git diff 04824805e2..HEAD` has no file outside the ticket folder; the application-page probes are unchanged since `41f217d21e`, the phone probe since `31ddb8e398`. Judged from their logs: `IMP-14` `probes with two passing runs in a row: 21 of 21`; `IMP-10` 15/15 and two planted faults; `IMP-15` and `IMP-08` a fault per changed assertion. Limit on AC-007: the second extensions start (2.1.7) is a copy of 2.0.2 with only its version changed; the one real older release cannot be imported |
| API-11 | — | Repository gates | `check_licensing.py`, `check_repository_artifact_hygiene.py`, `pnpm check:test-catalog`, `pnpm check:module-cycles --ticket` (clean clone), `scripts/check_secrets.sh origin/personal..HEAD`; typechecks reused (`IMP-16`) | ENV-1, ENV-3 | `Pass` | `API-11-gates.log` | each `exit 0` | Source unchanged since `IMP-16` |
| API-12 | REQ-002 | Server unit and integration of the groups only I picked | The 15 files of those groups that import a changed module (part of API-02's last large run) | ENV-4 | `Pass` | `API-02-server-tests.log` | 12 `✓` and 3 `↓` lines under `tests/unit` and `tests/integration` | The 3 skipped are live-provider suites |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-01 (and `IMP-02` for "fails at the base"); API-03, API-04, API-07 show the same on real programs and in the web | `Proven` | — |
| AC-002 | Yes | Reused unit tests (`IMP-01`, `IMP-12`); API-05, API-06 on real programs; API-12 | `Proven` | — |
| AC-003 | Yes | API-08, API-09; reused `IMP-06`, `IMP-08` | `Proven` | The pointer clause holds for a move that reaches the side menu within the 90 ms hover wait, as at the base. A slower move switches runtime at base and branch: FU-008 |
| AC-004 | Yes | API-10 (`IMP-14`), API-08 | `Proven` | U06 was not run (it needs a Claude sign-in for tests, and the user's is never used); the criterion says it is reported apart |
| AC-005 | Yes | API-10 (`IMP-08`, `IMP-10`, `IMP-15`), API-09 | `Proven` | Four probes do not fail on a `console.error` and never did: `fresh-run-auto-approval` (FU-005), composer menus and extensions (FU-006), diagram zoom (FU-010). They fail on an uncaught page error. Four more discard the errors of the first load as warm-up, as at the base |
| AC-006 | No | API-10 (`IMP-14`) | `Proven` | — |
| AC-007 | No | API-10 (`IMP-13`, `IMP-14`) | `Proven` | The second start version is a relabelled copy (API-10 Notes) |
| AC-008 | Yes | API-10 (`IMP-10`) | `Proven` | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 97% | API-01 to API-10, API-12 | AC-003's pointer clause holds only for a quick move, as at the base (FU-008); AC-007's second start version is a relabelled copy; U06 not run, as AC-004 allows | A real older extensions release that the probe can import |
| Changed-boundary execution directness | 85% | 97% | API-01, API-03 to API-06 | Each window was met with scripted timing of the model, not by chance | Nothing material |
| Cross-boundary integration realism and mock gap | 75% | 95% | API-03 to API-07 | The model is scripted; the web journey used the native runtime only; no org run was run live | A live-provider run; a live org run |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | ENV-1 to ENV-4 | macOS only; probes in Google Chrome; no packaged desktop build | A packaged build (nothing in the change is packaging behaviour) |
| Failure, edge-case, lifecycle, and recovery evidence | 80% | 95% | API-05, API-06, API-02 | A message sent in under a millisecond after Stop is not a user's timing; the older Codex defect (FU-007) stays | Fixing FU-007 |
| User-surface, browser, and desktop-shell confidence | 85% | 95% | API-07, API-08, API-09 | Straight pointer moves only; no Electron shell (not changed) | A person's own pointer use |
| Durable regression coverage quality and relevance | 90% | 92% | API-01, API-02, API-09, API-10 | No durable case for the other five runtimes (it needs six installed programs); four probes do not fail on a console error; one gated E2E file is red on the base (FU-011) | FU-005, FU-006, FU-010, FU-011 |

- Overall post-repository confidence: 84%
- Overall final confidence: 95%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: the scripted model; no live org run; the pointer's way for slow moves (older behaviour, FU-008)

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Live API` (the server with the six real runtime programs), `Browser`, `Lifecycle`
- Confidence gap or residual risk it addresses, and the expected gain: the repository proves the fix only with scripted Antigravity and unit tests. Each runtime ends its program and sends its last events its own way, and a person can press Stop on any of them. API-03 to API-06 run the stop, the send during a stop and a program's death on all six; API-07 and API-08 run the web's own side
- Browser validation needed, and why or why not: yes. The web reads the run while it stops (API-07), and the model menu's layout and pointer behaviour exist only in a real browser (API-08)
- If `Not Required`: —
- If `Blocked`: —

## Desktop Application Validation (When Applicable)

- Approach executed, and any deviation from the investigation's plan: web boundary only. The changed web code runs the same in the desktop renderer; `electron/` is not touched by the change
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: API-07, API-08 (web); no shell-specific behavior changed
- Effect on any already-running desktop application: `None`. Every server used a temporary `HOME` and data directory and its own port
- Behavior not directly proven and its confidence consequence: a packaged desktop build was not run; nothing in the change is packaging or shell behaviour

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Not Affected` (no stored shape is read or written differently)

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: —
- Upstream recipient notified: —

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No`

None. BSV, the registry and run unit tests, the model-menu component specs and the probes added or changed by implementation hold the behaviour in the repository.

- Added or updated paths attached for proportional test-code review: `Not Applicable`
- Diff or repository evidence supplied for removed paths: none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| The model behind the runtime programs (API-03 to API-07) | A scripted model server on this machine that answers each program's own API | No provider account or key is needed or used; the change is in the server's run registry, above the model | Real provider latency and streaming shapes are not exercised; the stop path does not depend on them |
| Runtime programs in the repository suites | Scripted Antigravity, Claude, Codex, Grok and DeepSeek stand-ins behind their `RUN_*` gates | As the suites are built | Covered by the real programs in API-03 to API-06 |
| Unavailable runtimes (API-08) | Their programs left off `PATH` | The menu shows a runtime as unavailable that way | None |
| A second available runtime (API-08 pointer check) | The repository's scripted Grok CLI on `PATH` | A rich enough menu without a sign-in | None: the check is about pointer and layout |
| macOS `security` and `open` | Stand-ins first on `PATH` (exit 44 and 0) | So that nothing can raise a keychain prompt or open an application on this Mac | Programs run without a keychain credential, on synthetic keys |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Server probe under `autobyteus-server-ts/tests/e2e/zz-api784/` | Yes | Removed; sources kept in `evidence/api784-probe/` | Done |
| Five server source files checked out at the base for the base-source runs | Yes | Restored from `HEAD` | Done; `git status` clean for `src` |
| Planted faults and the pointer-check patch in the clone | Yes | Restored with `git checkout` after each run | Done |
| Scratch folder `/private/tmp/api784.co7aCH` (scripts, clone, temporary homes) and `/tmp/api784.scratch` | Yes | Delete at the end of the round | Done (13 GB removed) |
| Temporary folders `api784-*` under `$TMPDIR` | Yes | Delete at the end of the round | Done |
| Runtime programs, sleepers and servers started by the runs | Yes | End with their runs; checked at the end of the round | Done; no process of this run is left |
| Temporary folders the server test suites make under `$TMPDIR` | Yes (the stopped run may have left some) | Left: their names cannot be told from other agents' runs | Not deleted |
| Server `dist` in the worktree, rebuilt at `HEAD` | Yes | Ignored build output, left in place | Done |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: —
- Next recipient from `get_handoff_rules`: `/code_reviewer`
- Notes: nothing was released or uploaded. The urgent follow-up FU-011 was sent to the Solution Designer on 2026-12-27; FU-007 to FU-010 are not urgent and are in `follow-ups.md`
