# API/E2E Execution Coverage Report

`T/` is this ticket's folder, `S/` is `autobyteus-server-ts/`, `W/` is `autobyteus-web/`, `E/` is `T/evidence/`.

## Round

- Coverage investigation: `T/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `T/api-e2e-revision-record.md` / `API-REV-002`
- Test progress log: `T/api-e2e-test-progress.md`
- Round and trigger: 2; `/code_reviewer`, source review of `IR-002` passed (CRR-003)
- Prior round reviewed: 1 (`API-REV-001`, `Fail`, 81%: E2E-02, AC-006)
- Base merged since the prior round: `No` (`origin/personal` is at `402992cdf6`, not merged; code review's trial merge was
  clean, with `GLOSSARY.md`, `W/docs/settings.md` and `W/generated/graphql.ts` changed on both sides)
- Deviations from the investigation's plan: REP-15 and REP-16 (the two committed page probes) added during the round,
  with a base comparison and a temporary teardown swap for REP-16; J-04 (optional, real model) not run
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/switch-continues-agents-959/tickets/in-progress/switch-continues-agents-959/evidence`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: requested (the durable coverage paths below)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-3 | `7ffed03cd9` (source and tests as `74e331956e`), then `b0c36e2194` and `423eda03e4` (my two test commits; no source change) | macOS (Darwin 25.6.0) arm64, Node 22.23.1 | vitest; server composed by `buildStudioServer` in the test process, or `dist/app.js` built from `7ffed03cd9` (`E/API-R2-server-build.log`) | `env -i`, temporary `HOME`; stand-in vendor programs with invented accounts |
| ENV-4 | as ENV-3 | same | the built server; a Nuxt dev server (desktop pages) or the built `/mobile` bundle (phone pages); headless Google Chrome | the same stand-ins; own data folders and ports. Other work on this computer kept the load between 7 and 284 (highest during the base comparison) |
| ENV-1, ENV-2 | round 1 (`9f9c821d5d`) | as round 1 | reused results only | ENV-2 ran the real `codex`, Claude Code, `grok` and `agy` behind a fence |

## Cases

Round 2 cases. `R2-ACC` is `E/API-R2-account-suites.log`, `R2-AGT` is `E/API-R2-agents-suite-final.log`. Each long log (these two, `API-R2-E2E-07-08`, `API-R2-REP-05-*`) has a `.excerpt.log` beside it with every test result line and the summary.

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E2E-02 | UC-005; REQ-005, AC-006 | built server, restart | `vitest run` of the restart, agents and Org-units account suites | ENV-3 | **Pass** (round 1: `Fail`) | R2-ACC | `✓ … after a restart, a Switch still continues each run that had stopped at the usage limit, and none that the person had stopped`; `Tests 30 passed (30)` | The implementation extended round 1's case: an Org's Agent and its Team's Agent continue once each and their Org is open; a stopped member and a stopped Org do not; the restart is a real `SIGTERM` |
| E2E-06 | UC-005; REQ-005, AC-006 | real HTTP node | the same run | ENV-3 | Pass | R2-ACC | `✓ … a Team member the person stopped, alone or with a Team he used again …`; `✓ … an Org the person stopped and uses again …` | Cases added by the implementation |
| E2E-01 | UC-003, 005; AC-006 | real HTTP node | the same run | ENV-3 | Pass | R2-ACC | `✓ … an Org's Agent and its Team's Agent that stopped at the usage limit …` | Rerun: the finder changed |
| E2E-03, 04, 05 | UC-001, 003, 004, 005; AC-001, 003, 004, 006 | real HTTP node | `vitest run` of `runtime-account-switch-agents.e2e.test.ts`, whole | ENV-3 (`423eda03e4`) | Pass | R2-AGT | `Tests 24 passed (24)` | Rerun: the finder and waker changed |
| E2E-07 | UC-005; REQ-005 "once per failure", AC-006 | real HTTP node | the same run; alone with `-t` in `E/API-R2-E2E-07-08.log` | ENV-3 | Pass | R2-AGT | `✓ … a stopped member sent on with Continue, into the limit again, is continued by the next Switch: the Stop held one turn` | The note still names the first turn; the member that was already sent on with Continue is not continued |
| E2E-08 | UC-005, UC-003; AC-003, AC-006 | real HTTP node | the same run | ENV-3 | Pass | R2-AGT | `✓ … a delegated Team whose member stopped at the limit and went quiet …` (about 64 s: the 60 s idle grace) | Going quiet writes no Stop note |
| UI-02 | UC-005; REQ-005, AC-006 | desktop page, built server | temporary case in the desktop probe (`E/probes/UI-02-*`): at the limit, a Team member, an Org Agent, an Org Team member and a single agent; the member and the first Org stopped with the settings' Stop; Team and Org used again; server restarted; Switch; then Continue on the two stopped cards | ENV-4 | Pass | `E/API-R2-UI-02-desktop-journey.log`; `E/UI-02-{member-stop-button,org-stop-button,control-continued,kept-org-shows-its-work,member-stays-stopped,member-continued,org-agent-stays-stopped,org-agent-continued}.png` | `turns started by the Switch: 2; account change notices: 2`; `member Continue: turn on the account switched to`; on the stopped member and Org Agent the card still has Continue and no `Account change` row; the unstopped Org Team member shows the row and its Org as running | Third run. Run 1 failed because my case had not signed the stand-in in; run 2 because it typed before the opened run had loaded. Neither reached a product step under test |
| REP-05 | AC-002, AC-006 regressions | background task count | the suite with `RUN_BACKGROUND_TASK_STATUS_E2E=1 AGY_FAKE_CASE=linked_skills` | ENV-3 | Pass | `E/API-R2-REP-05-background-task-count.log` | `4 passed \| 2 skipped (6)` | The 2 skipped are live |
| REP-06 | regressions | server typecheck, test catalog | `pnpm -C autobyteus-server-ts typecheck`; `pnpm check:test-catalog` | ENV-3 | Pass | `E/API-R2-typecheck-server.log`, `E/API-R2-test-catalog.log` | `production errors: 0`, test errors at baseline; `OK` | — |
| REP-08 | regressions of the changed test files | checks that read test sources | `vitest run tests/architecture/others tests/unit/e2e-helpers tests/unit/setup tests/unit/test-setup` | ENV-3 | Pass | `E/API-R2-source-reading-checks.log` | `33 passed (33)`, `153 passed (153)` | — |
| REP-09 | regressions | module dependency check on `423eda03e4` | `pnpm check:module-cycles --ticket` | ENV-3 | Pass | `E/API-R2-module-cycles.log` | `result: no new reciprocal folder pair`, `review: 3 finding(s)` | The same three as IMP-44 (first 150 characters of each line compared); disposition: accepted there and in code review, none added by test changes |
| REP-10 | UC-001 to 009; AC-001 to 009 | server unit, integration, typecheck, build | IMP-33 to 35, 39, 47 to 50 | — | Pass | the implementation handoff's rows | — | Reused: after those runs only two test fakes changed (IMP-48 to 50 ran them), then ticket documents |
| REP-11 | AC-009, regressions | 40 server e2e files that stop, restart or shut down runs, scripted gates on | `test:integration:prepare`, then `vitest run` of the files | ENV-3 | Pass | `E/API-R2-REP-11-e2e.log`, `E/API-R2-integration-prepare.log` | `33 passed \| 7 skipped (40)`, `279 passed \| 63 skipped (342)` | The 7 skipped files need live models or Docker. Shutdown, usage-limit switch, failed-turn and two-server suites ran |
| REP-15 | UC-005, 008; AC-006, 008 | desktop page | the committed desktop Agent Runtimes probe, whole | ENV-4 | Pass | `E/API-R2-REP-15-desktop-probe.log` | `Result: Pass`; `Pass ARP-card Same email, two workspaces: limit, Switch, Continue, second reset and removal` | `ARP-08` is not applicable on macOS |
| REP-16 | UC-005, 008; AC-006, 008 | phone page | `test:e2e:mobile-shell --cases=MSP-902-setup,MSP-902-1…15` | ENV-4 | Pass (15 of 15 cases) | `E/API-R2-REP-16-phone-probe.log`, `…-run2.log`, `…-on-base.log`, `…-teardown-swapped.log`; `E/probes/REP-16-teardown-order.diff.txt` | `MSP-902-<n> Pass` for all 15; `mobile-shell probe: Fail` in both runs here and on the base; `mobile-shell probe: Pass` with the swap | **The probe's own verdict is Fail, and that is out of this ticket's scope (FU-008):** its teardown closes the network-loss relay before the lossy phone's browser, so refused reconnects are logged under case 10. The same on base `e1f0d68ee4`. The served `/mobile` bundle was built at 09:25, after the last web source commit (`c31b808e22`, 09:23); no web source file changed since |

Reused from round 1 (kept under their IDs):

| Case ID | Result | Why It Still Holds | Evidence Files |
| --- | --- | --- | --- |
| J-01, J-02, J-03, J-AGY (AC-001, 002) | Pass | Of the wake path only the branch for a unit of an Org changed (`target.org`); the notice, the hand-over and the adapters did not. The journeys use single agents | `E/API-J-01-03-real-programs.log`, `E/API-J-AGY-and-E2E-03-05.log` |
| P-01 (QR-002) | Pass | The notice text is unchanged | the same logs |
| UI-01 (AC-008) | Pass | No web source or text changed | `E/UI-01-*.png`, `E/API-UI-01-*.log` |
| REP-01 (web specs, IMP-10 to 14, 25 to 28) | Pass | No web source or spec changed | the implementation handoff's rows |
| REP-02 (`llm-providers`) | Pass | Its server files are untouched since | `E/API-REP-02-03-server-suites.log` |
| REP-03 (round 1's server e2e) | Pass apart from BSV | The files that stop or restart runs ran again as REP-11. `background-step-stop-own-view` is red on the base commit too (FU-007) | `E/API-REP-03-bsv-on-base.log` |
| REP-04 (fresh-start build) | Pass (signing Not Tested) | No manifest, lockfile, generated file, script or workflow changed since | `E/API-REP-04-fresh-start-build.log` |
| REP-07 (web typecheck) | Pass | No web source changed | `E/API-REP-07-typecheck-web.log` |
| J-04 (real model) | Not Tested | Optional; no criterion asks what a model decides | — |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | J-01, J-02, J-03, J-AGY, E2E-04, REP-10 | Proven | Test accounts: the real programs ran with invented accounts and a scripted model. How a vendor treats a second real account is for the user's next real switch |
| AC-002 | Yes | J-01, J-02, J-AGY, REP-05 | Proven | The same. Grok Build reports no background tasks |
| AC-003 | Yes | E2E-02, E2E-05, E2E-01, E2E-08 | Proven | — |
| AC-004 | Yes | E2E-05, J-01, J-02, J-AGY | Proven | — |
| AC-005 | Yes | agents suite "a message during the stop itself" (R2-AGT), REP-10 | Proven | — |
| AC-006, loaded and unloaded delegated runs, once | Yes | E2E-03, E2E-05, E2E-08 | Proven | A real usage limit cannot be produced on demand; the criterion accepts a scripted one |
| AC-006, after a restart: an Org's agent and its Team's member continue once and the Org shows their work | Yes | E2E-02, UI-02 (`kept-org-shows-its-work.png`) | Proven | — |
| AC-006, not one the user stopped, already continued, or that failed otherwise | Yes | E2E-06, E2E-02, UI-02 (stopped); E2E-07 (already continued); REP-10 (`limit-stopped-runs` unit: other error kinds) | Proven | — |
| AC-007 | Yes | agents suite "a sign-in on the line in use", "a new sign-in while an agent works" (R2-AGT) | Proven | — |
| AC-008 | Yes | UI-01, REP-01, REP-15, REP-16 | Proven | — |
| AC-009 | Yes | E2E-02 (the restart file's first case), REP-11 | Proven | — |

QR-001 (the Switch answers as soon as the stops ended): the search for limit-stopped runs starts after the answer
(`runtime-account-restart.ts`, `void this.continueRuns`), and REP-10's unit cases cover the order. QR-002: P-01.

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed by API/E2E: `Yes`

| Path / Test | Change | Case IDs | Commit |
| --- | --- | --- | --- |
| `S/tests/e2e/runtime/runtime-management/runtime-account-switch-agents.e2e.test.ts` | Round 1: three cases. Round 2: two cases and the `delegateToTeam` helper | E2E-03, 04, 05; E2E-07, 08 | `b9be8a3bb6`, `b0c36e2194`, `423eda03e4` |
| `S/tests/e2e/runtime/runtime-management/runtime-account-switch-org-units.e2e.test.ts` | Round 1: one case | E2E-01 | `b9be8a3bb6` |
| `S/tests/e2e/runtime/runtime-management/runtime-account-switch-restart-built-server.e2e.test.ts` | Round 1: one case and helpers (extended since by the implementation, `b91da7da13`) | E2E-02 | `b9be8a3bb6` |
| `S/tests/e2e/helpers/runtime-accounts-e2e-node.ts` | Round 1: a node client opened after a restart no longer reuses a workspace folder name | E2E-02 | `b9be8a3bb6` |

- Added or updated paths attached for proportional test-code review: the four above. Round 1's were not reviewed then,
  because that result was `Fail`.
- Removed paths: none
- `pnpm check:test-catalog`: OK

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository | Final | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | 95% | every criterion, clause by clause above | the real-program journeys are from round 1's commit (their path is unchanged) | a rerun of the journeys |
| Changed-boundary execution directness | 95% | 95% | E2E-01 to 08 on a real node and the built server; UI-02 | the usage limit is scripted | a real limit, which cannot be produced on demand |
| Cross-boundary integration realism and mock gap | 95% | 95% | J-01 to 03, J-AGY (reused), E2E-02, UI-02 | accounts and models are stand-ins | the user's next real switch |
| Environment, configuration, identity, and fixture fidelity | 95% | 95% | ENV-3, ENV-4, REP-04, REP-11 | the packaged app was built, not started (no shell file changed) | — |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | E2E-02 to 08, REP-11 | a Team or Org stopped by an earlier version has no note (design, "Persisted Data") | — |
| User-surface, browser, and desktop-shell confidence | 90% | 95% | UI-02, REP-15, REP-16, UI-01 | UI-02 was desktop only; the phone's Stop uses the same mutations | — |
| Durable regression coverage quality and relevance | 95% | 95% | the changed test files, REP-06, REP-08 | the page journey with a Stop stays temporary | — |

- Overall post-repository confidence: 94%
- Overall final confidence: 95%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: vendor behavior on a real second account (only the user can check; not scored, as
  in the rule for user-only parts, so environment fidelity is 95% where round 1 counted it at 90%)

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode: `Browser` (desktop and phone pages), `Lifecycle` (built server restart)
- Confidence gap it addresses: the server suites enter a Stop and a Switch through GraphQL; nothing had pressed the
  pages' own Stop before a Switch, or looked at an Org's page after it was opened by the continuation
- Browser validation needed: yes (the reviewer asked for it, and the user's trigger is a button)

## Desktop Application Validation (When Applicable)

- Approach executed: web-equivalent only (server, renderer pages, phone page). No file under `W/electron` changed.
- Cases: UI-02, REP-15, REP-16.
- Effect on any already-running desktop application: `None`. Own data folders, own ports, temporary homes.
- Not directly proven: nothing shell-specific is in scope.

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: `Not Affected` (design spec; `IR-002` adds one new file per stopped failure)
- Representative existing data used: runs created before a server restart on the same data folder (E2E-02, UI-02)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: runs stopped before this version have no note (accepted by the design)

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification used for compatibility-related invalid scope: none
- Upstream recipient notified: not applicable

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Vendor accounts and sign-ins | `tests/fixtures/agent-runtimes-fake-cli.mjs` signs in invented accounts | The user's accounts are not switched without him | Vendor-side behavior on a real second account |
| Models | Scripted stand-ins (round 2); a scripted model on loopback (J journeys) | No key or quota of the user is used | What a model does after the notice |
| Usage limit | Stand-in turn held, then ended at the limit | A real limit cannot be produced on demand (AC-006 allows it) | The vendors' own limit wording is covered by existing adapter tests |
| Delegation, Org, Team | Real public GraphQL, WebSockets and the node's tool server | — | — |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Temporary case `W/tests/e2e/runtime-management/zz-ui959-case.mjs` and its registration in the desktop probe | Yes | removed and `git checkout --`; copies kept in `E/probes/` | done |
| Test servers, stand-in programs, Nuxt and Chrome of the probes | Yes | ended with their test processes | done; none of this round's is left (`ps`). A stand-in program of another ticket's folder was left alone |
| Temporary swap of the phone probe's teardown order | Yes | `git checkout --`; kept as `E/probes/REP-16-teardown-order.diff.txt` | done |
| Base copy `/private/tmp/959-base` (worktree of `e1f0d68ee4`, installed and built) | Yes | `git worktree remove --force` | done |
| `dist/` folders of Brief Studio, the application devkit and the frontend SDK (from `test:integration:prepare`) | Yes | removed | done. The two SDK `dist/` folders that were there before stay, uncommitted |
| Temporary `HOME` folders of the recorded runs | Yes | removed by the run wrapper | done |
| `T/code-review-report.md`, `T/code-review-revision-record.md` | No (the code reviewer's) | left uncommitted | — |

## Preliminary Classification (On `Fail`)

`N/A` (result is `Pass`). Round 1's E2E-02 failure (`Design Impact`, an Org's agents not continued after a restart) is
resolved by `SR-005` and `IR-002`.

## Latest Authoritative Result

- Result: **`Pass`**
- Criteria not proven: none
- Parts only the user can check or accepted as unverified risk: how each vendor treats a second real account at the
  user's next real switch (AC-001, AC-002)
- Evidence decisions: `DEC-006` (round 1), still the basis of J-AGY
- Preliminary classification and recommended owner: `N/A`
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional test-code review; architectural risk `High`)
- Notes: follow-ups FU-006 and FU-007 (round 1) stay open; FU-008 (urgent, the phone probe's teardown) was added
  this round and sent to the Solution Designer on 2026-12-26. None is this ticket's.
