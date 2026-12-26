# API/E2E Execution Coverage Report

`T/` is this ticket's folder, `S/` is `autobyteus-server-ts/`, `W/` is `autobyteus-web/`, `E/` is `T/evidence/`.

## Round

- Coverage investigation: `T/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `T/api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `T/api-e2e-test-progress.md`
- Round and trigger: 1; `/code_reviewer`, source review passed (CRR-001). DEC-006 arrived during the round
- Prior round reviewed: none
- Base merged since the prior round: `No` (`origin/personal` is ahead of the branch's base and not merged; code review's trial merge was clean)
- Deviations from the investigation's plan: REP-06 to REP-09 (typechecks, source-reading checks, module cycle check) added during the round; J-04 (optional, real model) not run; UI-01's `en` half rests on the probes' own English assertions (this round's full desktop probe and IMP-27), only `zh-CN` was added by hand
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/switch-continues-agents-959/tickets/in-progress/switch-continues-agents-959/evidence`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: not requested this round: the result is `Fail`, so it goes to failure-origin review; the changed test files are listed below for the review after a pass

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `9f9c821d5d` (source as `c5a91fe6e5`; later commits are ticket documents) plus this round's test edits | macOS (Darwin 25.6.0) arm64, Node 22.23.1 | vitest; server composed by `buildStudioServer` in the test process, or `dist/app.js` built from the same tree (`E/API-00-server-build.log`) | `env -i`, temporary `HOME`; stand-in vendor programs with invented accounts |
| ENV-2 | as ENV-1 | same | the real `codex` 0.180.0, Claude Code 2.1.358, `grok` 2.0.25 and `agy` 1.6.4 | only the vendor program runs under `sandbox-exec`: no network beyond loopback, the user's sign-in files and keychain unreadable; scripted model on loopback; invented keys and accounts |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REP-01 | UC-001 to 009; AC-001 to 009; QR-001 | unit, integration, web specs, typecheck, guards, probes | IMP-10 to 12, 16, 17, 19 to 24, 26 to 28 | — | Pass | the implementation handoff's rows | — | Reused: source unchanged since `66dd2bcc32` except two probe files, and IMP-26 to 28 ran after those |
| E2E-03 | UC-005; AC-006 | real HTTP node | `vitest run` of `runtime-account-switch-agents.e2e.test.ts` (whole file) | ENV-1 | Pass | `E/API-J-01-03-and-agents-suite.log` | `✓ … the account switched to is at its limit too: no second try; the next Switch continues the agent once more` | — |
| E2E-04 | UC-001; AC-001 (start fails) | real HTTP node | the same run | ENV-1 | Pass | the same | `✓ … a continued agent whose program cannot start stays stopped, is not tried again, and goes on at the next message` | — |
| E2E-05 | UC-003, 004; AC-003, AC-004 | real HTTP node | the same run | ENV-1 | Pass | the same | `✓ … an idle delegator is not woken, only its working delegated run is; a run whose Task was cancelled is not continued` | The first run of this case failed on my test's own mistake (a second definition of the same name) |
| E2E-02 | UC-005; REQ-005, AC-006 | built server | `vitest run …restart-built-server.e2e.test.ts -t "usage limit"` | ENV-1 | **Fail** | `E/API-E2E-02-limit-then-restart-then-switch.log`, `E/API-E2E-02-restart-file-and-guard.log` (final) | `Running runs after the restart: 3 brought back` and `- "Org agent": 1` / `+ "Org agent": 0` | Single agent, Team member and delegated run continue; the Org's Agent and the Org Team's Agent do not |
| J-01 | UC-001, 002; AC-001, 002; QR-001, 002 | real Codex program, real server boundary | temporary journey (`E/probes/J-01-03-real-program-journey.probe.ts.txt`): agent mid-turn, agent idle with a background command, agent idle; Switch | ENV-2 | Pass | `E/API-J-01-03-real-programs.log` | `✓ … real codex: …`; `codex model requests after the Switch notice notice after-tool after-tool`; `background processes before the Switch 1` / `after the Switch 0` | Codex sends no background-task event: its terminals are listed at the Switch. A restore starts two `app-server` processes, also for an ordinary message after a Switch |
| J-02 | UC-001, 002; AC-001, 002 | real Claude Code program | the same journey | ENV-2 | Pass | the same | `✓ … real claude: …`; `claude background task frames`; `before the Switch 2` / `after the Switch 0` | Switch answered after about 2.2 s (Codex, Grok, Antigravity 0.2 to 0.3 s) |
| J-03 | UC-001; AC-001 | real Grok program | the same journey without the background agent | ENV-2 | Pass | the same | `✓ … real grok: …`; `grok model requests after the Switch notice after-tool` | — |
| J-AGY | UC-001, 002; AC-001, 002 (DEC-006) | real `agy` program | temporary journey (`E/probes/J-AGY-real-agy-journey.probe.ts.txt`) | ENV-2 | Pass | `E/API-J-AGY-and-E2E-03-05.log` | `✓ … real agy: …`; `requests after the Switch added:notice added:notice added:after-tool added:after-tool`; `background processes before the Switch 1` / `after the Switch 0` | The real program, not the stand-in. AutoByteus's relay path was not used |
| P-01 | QR-002 | notices and server log lines | asserted in J-01 to J-03 and J-AGY; search of the evidence logs' `Account change` lines | ENV-1, ENV-2 | Pass | the same logs | no `@example` and no account folder in the notice or in an `Account change` line | — |
| J-04 | UC-001 | real model | — | — | Not Tested | — | — | Optional; no criterion asks what a model decides |
| E2E-01 | UC-003, 005; AC-006 | real HTTP node | `vitest run` of `runtime-account-switch-org-units.e2e.test.ts` (whole file, no restart) | ENV-1 | Pass | `E/API-E2E-account-suites-final.log` | `✓ … an Org's Agent and its Team's Agent that stopped at the usage limit of the account that was left continue, once` | The same two Org agents as E2E-02, without a restart |
| REP-02 | UC-005 | `llm-providers` server unit and integration, and the embedding and model-routing files of the group | one `vitest run` of 202 files with REP-03 | ENV-1 | Pass | `E/API-REP-02-03-server-suites.log` | no `FAIL` line for a file under `tests/unit/{llm-management,embeddings,model-routing}` or `tests/e2e/llm-management` | The real-model embedding quality test skips (needs real models) |
| REP-03 | AC-009, regressions | server e2e of the picked groups, scripted gates on | the same run; then the 7 failed files alone after `test:integration:prepare` | ENV-1 | Pass, apart from E2E-02 and BSV (Notes) | `E/API-REP-02-03-server-suites.log`, `E/API-REP-03-rerun-failed-files.log` | first: `7 failed \| 166 passed \| 29 skipped (202)`, `942 passed`; rerun: `2 failed \| 104 passed (106)` | Of the 7: a missing Brief Studio package (setup), three `SECRET_VAULT_LOCKED` by run order (FU-006), one scripted-AGY case that failed once under load (`DCM-729`), my own two test mistakes in the restart file; all pass on rerun. Left: E2E-02 (product) and `background-step-stop-own-view` BSV. BSV fails with the same message on the base commit `e1f0d68ee4` (`E/API-REP-03-bsv-on-base.log`): not this ticket's, urgent follow-up FU-007 |
| REP-05 | AC-002, AC-006 regressions | background task status | `RUN_BACKGROUND_TASK_STATUS_E2E=1 AGY_FAKE_CASE=linked_skills vitest run …background-task-status-count.e2e.test.ts` | ENV-1 | Pass | `E/API-REP-03-rerun-failed-files.log` | `4 passed \| 2 skipped (6)` | The 2 skipped are live |
| REP-04 | release build | fresh clone | `git clone --no-local`; repository hygiene and licensing; `pnpm install --frozen-lockfile`; the desktop job's `pnpm build:electron:mac -- --arm64`; its Prisma, terminal-runtime and signing checks | ENV-1 | Pass (signing: Not Tested) | `E/API-REP-04-fresh-start-build.log` | `tracked files changed by the build: 0`; `engine exit 0`, `bundle exit 0` | `verify-macos-signing-policy` exits 1 because a local build is unsigned (needs the runner's secrets). Server Docker, Android and other operating systems not built |
| REP-06 | regressions | server typecheck | `pnpm -C autobyteus-server-ts typecheck` | ENV-1 | Pass | `E/API-REP-06-typecheck-server.log` | `exit 0`; production 0 errors, test files at their baseline count | — |
| REP-07 | regressions | web typecheck | `pnpm -C autobyteus-web typecheck` | ENV-1 | Pass | `E/API-REP-07-typecheck-web.log` | `exit 0`; `Nuxt app … 58 errors`, `Electron main … 26 errors` (both baseline) | — |
| REP-08 | regressions of the changed test files | checks that read test sources | `vitest run tests/architecture/others tests/unit/e2e-helpers tests/unit/setup tests/unit/test-setup` | ENV-1 | Pass | `E/API-REP-08-source-reading-checks.log` | `33 passed (33)`, `153 passed (153)` | — |
| REP-09 | regressions | module dependency check on the clean commit | `pnpm check:module-cycles --ticket` | ENV-1 | Pass | `E/API-REP-09-module-cycles.log` | `result: no new reciprocal folder pair (exit 0)`, `review: 3 finding(s)` | The same three findings as IMP-19; disposition: already judged by the implementation and code review (C-5), no new one from the test changes |
| UI-01 | UC-008; AC-008 | built pages, `zh-CN`, phone and desktop | `test:e2e:mobile-shell --cases=MSP-959-1` and `test:e2e:agent-runtimes-settings --skip-server-build`, each with temporary `zh-CN` steps (reverted) | ENV-1 | Pass | `E/API-UI-01-phone-zh.log`, `E/API-UI-01-desktop-zh.log`, `E/UI-01-phone-zh-{question-none,question-one,question-two,switched,notice}.png`, `E/UI-01-desktop-zh-{switched,notice}.png` | the note `智能体现在使用 … 正在工作或已达到用量上限的智能体会自动继续。`; the phone question for 0, 1 and 2 running agents; the row label `账号变更`; `mobile-shell probe: Pass`, `Result: Pass` | The notice's body is English in both languages, as other platform notices are (it is what the agent reads). A first desktop run failed in my own added step (the row was replaced while I scrolled to it); fixed and rerun whole |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | J-01, J-02, J-03, J-AGY, E2E-04, REP-01 | Proven | Test accounts: the real programs ran with invented accounts and a scripted model. How a vendor treats a second real account is for the user's next real switch |
| AC-002 | Yes | J-01, J-02, J-AGY, REP-05 | Proven | The same. Grok Build reports no background tasks |
| AC-003 | Yes | E2E-05, E2E-01, E2E-02 (Team member and delegated run), REP-01 | Proven | — |
| AC-004 | Yes | E2E-05, J-01, J-02, J-AGY, REP-01 | Proven | — |
| AC-005 | Yes | `runtime-account-switch-agents` ("a message during the stop itself"), REP-01 | Proven | — |
| AC-006 | Yes | E2E-03, E2E-05, E2E-01, E2E-02 | **Not Proven** | The criterion's own two runs (loaded, and delegated and unloaded) pass. REQ-005's "includes … unloaded meanwhile" fails for an Org's agents after a restart of AutoByteus (E2E-02) |
| AC-007 | Yes | `runtime-account-switch-agents` ("a sign-in on the line in use", "a new sign-in while an agent works"), REP-01 | Proven | — |
| AC-008 | Yes | REP-01 (web specs, IMP-26, IMP-27), UI-01 | Proven | — |
| AC-009 | Yes | REP-01 (IMP-24), E2E-02 (the restart file's first case), REP-03 | Proven | — |

QR-001 (answer order, at most 3 starts at once): REP-01. In the journeys the Switch answered in 0.2 to 0.3 s, Claude Code in 2.2 s (its stop takes that long). QR-002 (nothing of the account in the notice or log): P-01.

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | Note |
| --- | --- | --- | --- |
| `S/tests/e2e/runtime/runtime-management/runtime-account-switch-agents.e2e.test.ts` | Updated: three cases | E2E-03, E2E-04, E2E-05 | Pass |
| `S/tests/e2e/runtime/runtime-management/runtime-account-switch-org-units.e2e.test.ts` | Updated: one case | E2E-01 | Pass |
| `S/tests/e2e/runtime/runtime-management/runtime-account-switch-restart-built-server.e2e.test.ts` | Updated: one case and its helpers | E2E-02 | **The new case fails on the product today**: it stays red until the Org finding is fixed |
| `S/tests/e2e/helpers/runtime-accounts-e2e-node.ts` | Updated: a node client opened after a restart no longer reuses a workspace folder name | E2E-02 | Used by 8 test files; all ran |

- Added or updated paths attached for proportional test-code review: `Not Applicable` (result is `Fail`)
- Removed paths: none
- `pnpm check:test-catalog`: OK

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository | Final | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 50% | 50% | all criteria but AC-006 proven | REQ-005/AC-006 fails for an Org's agents after a restart | the fix, then E2E-02 |
| Changed-boundary execution directness | 90% | 95% | E2E-01 to 05 (real node, built server), J-01 to 03, J-AGY | the usage limit is scripted | a real limit, which cannot be produced on demand |
| Cross-boundary integration realism and mock gap | 75% | 95% | J-01 to 03, J-AGY: the four real programs | accounts and models are stand-ins | the user's next real switch |
| Environment, configuration, identity, and fixture fidelity | 75% | 90% | ENV-1, ENV-2, REP-04 | no real second account; the packaged app was built, not started | the same |
| Failure, edge-case, lifecycle, and recovery evidence | 50% | 50% | E2E-03, 04, 05; E2E-02 | the restart path fails for Org units | the fix |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | UI-01, REP-01 (IMP-26, IMP-27) | nothing shell-specific is in scope | — |
| Durable regression coverage quality and relevance | 95% | 95% | the changed test files, REP-08 | real-program behavior stays a temporary journey (needs the vendors' programs) | — |

- Overall post-repository confidence: 73%
- Overall final confidence: 81%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `No` (AC-006)
- Any final applicable category below `90%`: `Yes`: requirement proof; lifecycle and recovery
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: the Org restart finding; vendor behavior on a real second account

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode: `Lifecycle` (built server restart), `Live API` with the real vendor programs, `Browser` (desktop and phone pages)
- Confidence gap it addresses: the stand-in programs cannot show that each real program takes the notice, reads the hand-over with its own tool and loses its background processes; the web specs do not show the pages in Chinese
- Browser validation needed: yes, for the question, the note and the notice row (AC-008)

## Desktop Application Validation (When Applicable)

- Approach executed: web-equivalent only (server, renderer pages, phone page). No file under `autobyteus-web/electron` changed.
- Cases: UI-01, REP-01 (IMP-26, IMP-27). The packaged build of REP-04 was built and never started.
- Effect on any already-running desktop application: `None`. Own data folders, own ports, temporary homes; the installed `AutoByteus.app` was not touched.
- Not directly proven: nothing shell-specific is in scope.

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Not Affected` (design spec)
- Representative existing data used: runs created before a server restart on the same data folder (E2E-02)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none found

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (`workingAgentsStopped` and the old stopper are removed)
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification used for compatibility-related invalid scope: none
- Upstream recipient notified: not applicable

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Vendor accounts and sign-ins | `tests/fixtures/agent-runtimes-fake-cli.mjs` signs in two invented accounts | The user's accounts are not switched without him | Vendor-side behavior on a real second account |
| Models | Scripted model on loopback (J journeys, J-AGY) | No key or quota of the user is used | What a model does after the notice |
| Usage limit | Stand-in turn held, then ended at the limit | A real limit cannot be produced on demand (AC-006 allows it) | The vendors' own limit wording is covered by existing adapter tests |
| Delegation, Org, Team | Real public GraphQL, WebSockets and the node's tool server | — | — |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Temporary journey files under `S/tests/` | Yes | removed after the runs; their sources are kept in `E/probes/` | done |
| Temporary `zh-CN` steps in three `W/tests/e2e/` probe files | Yes | `git checkout --` | done; `git status` shows no change under `autobyteus-web/` |
| Vendor programs, scripted model servers, test servers | Yes | ended with their test processes | done; no process of this round is left (checked with `ps`) |
| Fresh clone and base-commit worktree under `/private/tmp` | Yes | removed | done |
| Build output this run created in the worktree | Yes | removed (ignored folders that existed before are left) | done: the five `dist/` folders of the SDK packages, devkit and Brief Studio |
| Temporary `HOME` folders of the recorded runs | Yes | removed by the run wrapper | done |
| Throwaway folders made by hand in the OS temporary folder while probing `agy` | Yes | not removed: they cannot be told apart from other processes' folders | left for the OS; fake key and invented accounts only |

## Preliminary Classification (On `Fail`)

- What the failing case (E2E-02) scripted: the stand-in Codex program ends five held turns at the usage limit. The server is the built `dist/app.js`, stopped and started again for real on the same data folder; the Switch is the public GraphQL mutation. This matches its Reality Checks row.
- Expected: after the restart, the Switch continues the single agent, the Team member, the delegated run, the Org's own Agent and the Org Team's Agent once each (REQ-005: "includes runs that were unloaded meanwhile"; AC-006).
- Observed: 1, 1, 1, **0, 0**. The server log says 3 continued, 0 skipped, 0 failed; the two Org agents are not looked at at all. Without the restart both continue (E2E-01). Seen in four runs.
- Cause, as far as read: `LimitStoppedRuns.roots()` (`S/src/restart-resume/limit-stopped-runs.ts`) takes `running.liveRoots()` and `delegations.openLocalRuns()` and drops `agent_org`; after a restart only person-started Agent and Team roots are loaded again (`running-run-record.ts`, `RECORDED_KINDS`), never an Org or its units. The design's DS-003 root sources therefore cannot reach an unloaded Org unit.
- Classification: **`Design Impact`** (Solution Designer), for failure-origin review to confirm.
- Effect on the user: after closing or updating AutoByteus while the limit is used up, then switching, an Org's agents stay stopped with no message about it. Continuing or messaging each by hand should work (not run).
- Related, not the same: FU-003 (an update restart does not continue a *working* Org unit).

## Latest Authoritative Result

- Result: **`Fail`**
- Criteria not proven: AC-006 (REQ-005, the unloaded Org unit after a restart)
- Parts only the user can check or accepted as unverified risk: none. For the user's next real switch: how each vendor treats a second real account
- Evidence decisions: AC-001/002 on real Antigravity, `DEC-006`: the first of its two ways was used, the real `agy` through the product's account launch on a local model (J-AGY), not the stand-in proof
- Preliminary classification and recommended owner: `Design Impact`, Solution Designer
- Next recipient from `get_handoff_rules`: `/code_reviewer` (failure-origin review)
- Notes: CR-001 (the doc sentence about `workingAgentsStopped`) is still open for the implementer or delivery. Follow-up added this round: FU-006 (server e2e run order leaves the vault locked), FU-007 (urgent: a gated check red on the base; sent to the Solution Designer 2026-12-26)
