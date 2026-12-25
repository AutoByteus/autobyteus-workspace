# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1; implementation complete (IR-001), then the Solution Designer's request of 2026-12-25 to continue
- Prior round reviewed: none
- Base merged since the prior round: `No`. `origin/personal` (`5e77d09f71`) is not merged here. A trial merge (`git merge-tree`) is clean; the files changed on both sides are `autobyteus-web/docs/applications.md` and `autobyteus-web/package.json`
- Deviations from the investigation's plan, and why:
  - API-11: the node was killed (`SIGKILL`, so the page is told nothing) and kept down 90 s instead of restarted after 60 s, so the stream's retry had reached its 30 s step; a second run with the run listed was added as a comparison.
  - API-15 (the probe's own failure paths) and API-16 (two server E2E files that build the changed fixture) were added.
  - UOR and API-13 runs needed host workarounds that change no product or test behavior, see Temporary Methods.
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-69-app-run-status/tickets/in-progress/application-run-offline-in-workspace-69/evidence`

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `f1fa395666` production, with the probe later committed as `b462f7bc0b` | Linux 7.0.0-48, Node 22.23.2 | built `autobyteus-server-ts/dist`, Nuxt dev server, Google Chrome 151 headless | probe-owned data root; scripted Antigravity CLI; 1440x900, `en-US`, UTC; "Show application runs" off; `env -i`, scratch `HOME` |
| ENV-2 | `a538da59b5` (production unchanged) | same | same | same, with a short `TMPDIR` under `/tmp` |
| ENV-3 | `a538da59b5` | same | production phone bundle (`build:mobile-web`) served by two probe-owned built nodes at `/mobile`; desktop comparison window on Nuxt dev | the phone probe's own data, pairing and credentials |
| ENV-4 | `a538da59b5` | same | server E2E (Vitest) over real HTTP, GraphQL and WebSocket on a test-owned server | scripted runtimes |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-001, 006 | store rule | `Reused` IMP-01 | | `Pass` | | | The new spec fails on the base; the source changed since only by a comment |
| API-02 | AC-008, 009 | web specs | `Reused` IMP-03, IMP-08 | | `Pass` | | | 242 focused specs pass; the one suite failure is FU-003 (on the base, not this ticket) |
| API-03 | — | typechecks, guards, `others` | `Reused` IMP-04, IMP-06, IMP-07 | | `Pass` | | | IMP-06 had red cases, each a filed failure of the base that the change does not reach (FU-004, FU-27-10, autobyteus-823 FU-001). Only a comment changed since |
| API-04 | AC-007, 009 | listed working runs | `Reused` IMP-05 R5, R6 | | `Pass` | | | Unchanged code path |
| UOR-001 | UC-001 to 004; AC-001 to 004; REQ-001, 002, 004 | application's single agent: node, web page, streams | open from Agent activity; idle; the application's next input; leave and reopen; the application ends the run; reopen the ended run | ENV-1, ENV-2 | `Pass` | `UOR-head-run.log`, `UOR-confirm-run.log`, `UOR-001-head.png` | `idle: {"header": "Idle", "row": "Idle"} over 4 list reads ; running: {"header": "Running", "row": "Running"} over 5 list reads` and `endedReopened: {"header": "Offline", "row": "Offline"}` | Each state held at least 20 s; no list read held the run |
| UOR-002 | UC-005, 003; AC-005, 006; REQ-001, 003 | application's Team | open; team stream closed and refused across 4 list reads; the application ends the Team; stream allowed again | ENV-1, ENV-2 | `Pass` | same logs, `UOR-002-head.png` | `withoutStream: {"header": "Running", "team": "running", "member": "Running"} over 4 list reads` then `reconnected: {"header": "Offline", "team": "offline", "member": "Offline"}` | While still refused, the view already read Offline after the Team ended: the failed stream's recovery reads the node over HTTP (`teamStreamAutoRecovery`), not the list |
| UOR-003 | UC-006, 003; AC-007 | the user's own run outside the list | open; six newer runs; idle; follow-up typed in the view; ended from outside | ENV-1, ENV-2 | `Pass` | same logs, `UOR-003-head.png` | `idle: "Idle" over 4 list reads ; running: "Running" over 4 list reads ; ended: "Offline"` | Its stream was still open after the idle wait; the follow-up and the end arrived over it |
| UOR-004 | UC-007; AC-008 | listed run ended elsewhere | open a listed run; terminate from outside | ENV-1, ENV-2 | `Pass` | same logs, `UOR-004-head.png` | `listed: "Idle" over 4 list reads ; ended: "Offline" over 4 list reads` | The page closed that run's stream |
| UOR-005 | UC-003; AC-003 | the user's Stop on an unlisted application run | the row's Stop button in Workspaces | ENV-1, ENV-2 | `Pass` | same logs, `UOR-005-head.png` | `stopped: {"header": "Offline", "row": "Offline"}` | The node reports `STOPPED` |
| UOR-006 | UC-003; AC-003 | the user stops the application | Applications page, card Stop, confirm; back to the run | ENV-1, ENV-2 | `Pass` | same logs, `UOR-006-head.png` | `stopped: {"header": "Offline", "row": "Offline"}` | |
| API-10 | AC-001 to 007 | the probe against the pre-fix source | the three changed store files taken from `6a569d8bd7`, probe run, files restored | ENV-1 | `Pass` | `API-10-base-run.log`, `API-10-UOR-001-base.png` | `UOR-001 Fail`, `002`, `003`, `005`, `006` with `"header":"Offline"` after `1 list reads`; `UOR-004 Pass` | Expected: the durable probe catches the reported fault |
| API-11 | UC-001; design risk | stale window after a node outage | `probes/app-run-status-outage.mjs`, unlisted and `--shown` | ENV-1 | `Pass` (measurement) | `API-11-outage.log`, `API-11-unlisted-after.png` | unlisted `seconds from healthy node to the view showing its state: 27.6`; listed `2.7` | Stream opens at 14, 16, 20, 28, 44, 74, 104, 134 s. Found FU-005 |
| API-13 | REQ-005 (phone) | production phone bundle | `build:mobile-web`; `test:e2e:mobile-shell --cases=MSP-02,MSP-12,MSP-20` | ENV-3 | `Pass` | `API-13-mobile-shell-result.json` | `"result": "Pass"` for the three; no unknown browser error | A first start stopped before any case: a node was not healthy within 120 s on a busy host with a temp path too long for its local sockets |
| API-14 | — | repository gates | `check:test-catalog`, `check_licensing.py`, `check_repository_artifact_hygiene.py`, `check:module-cycles --ticket`, `check_secrets.sh` | ENV-2 (`4ef312673a`) | `Pass` | none (rerun on the final commit; result in the handoff message) | `3757 test files in 67 groups ... OK`; `no new reciprocal folder pair`; `secret gate: PASS` | |
| API-15 | — | the new probe's own failure paths | non-empty output folder; a filter matching no case; Ctrl+C during a case | ENV-1 | `Pass` | `API-15-probe-failure-paths.log` | `leftover processes: 0`, `leftover temp folders: 0` after `interrupted by SIGINT` | |
| API-16 | — | server E2E that build the changed fixture | `vitest run` on `application-run-deletion` and `application-run-control` E2E | ENV-4 | `Pass` | `API-16-server-fixture-e2e.log` | `Tests  10 passed (10)` | |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | UOR-001, API-10 | `Proven` | |
| AC-002 | Yes | UOR-001 | `Proven` | |
| AC-003 | Yes | UOR-001, UOR-005, UOR-006 | `Proven` | |
| AC-004 | Yes | UOR-001 | `Proven` | |
| AC-005 | Yes | UOR-002 | `Proven` | |
| AC-006 | Yes | UOR-002, API-01 | `Proven` | |
| AC-007 | Yes | UOR-003 | `Proven` | |
| AC-008 | Yes | UOR-004 (single run, stream closed), API-02 (Team, Error stays Error) | `Proven` | |
| AC-009 | Yes | API-02, API-04, API-13 | `Proven` | |

## Validation Confidence Scorecard

"Post-repository" counts API-01 to API-04 only (reused specs, gates and listed controls).

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 70% | 98% | UOR-001 to 006 | a listed Team turned inactive is proven by specs only | a browser case for it |
| Changed-boundary execution directness | 70% | 97% | UOR-*, API-10 | none material | — |
| Cross-boundary integration realism and mock gap | 55% | 95% | real node, application, streams, page | the Team's lost connection is made inside the page | a real network cut |
| Environment, configuration, identity, and fixture fidelity | 75% | 94% | built node, fixture application, API-13, API-16 | scripted agent runtime; Nuxt dev server on desktop | a real provider run (the rule does not depend on one) |
| Failure, edge-case, lifecycle, and recovery evidence | 60% | 95% | UOR-002, 003, 005, 006, API-11 | only one outage length measured | — |
| User-surface, browser, and desktop-shell confidence | 55% | 94% | real Chrome journeys, screenshots, API-13 | packaged desktop app not started (no shell code changed) | an isolated packaged app |
| Durable regression coverage quality and relevance | 65% | 96% | new probe: fails 5 of 6 on the old code, passed twice on the change, API-15 | about 8 minutes per run | — |

- Overall post-repository confidence: 64%
- Overall final confidence: 96%
- Calculation method: simple mean of the seven categories (450/7 and 669/7)
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks:
  - An open run the list does not hold learns the truth after a lost connection on its stream's next retry: at most 30 s after the node is back (27.6 s measured; a listed run 2.7 s), and at once when a hidden page is shown again. Until then it shows its last status, and the desktop has no "not reachable" mark. I judge this acceptable: it is the price of no longer guessing from a missing list row, and the guess was wrong for every working run.
  - FU-005 (tool call left "running" after a node crash) is outside this ticket.

## Broader Validation Decision

- Decision: `Required`
- Execution mode: `Browser`, `Lifecycle`
- Confidence gap or residual risk it addresses, and the expected gain: the specs double the stream stores, so only a real node, page and streams show that an unlisted run keeps its status and learns its end; 64% to 96%
- Browser validation needed: yes, the reported fault is what the open view shows over time
- If `Not Required`: —
- If `Blocked`: —

## Desktop Application Validation

- Approach executed: browser probes on a real built node; no isolated desktop instance (as planned)
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: UOR-001 to 006, API-11; nothing shell-specific changed
- Effect on any already-running desktop application: `None`
- Behavior not directly proven and its confidence consequence: the packaged app was not started; the change is renderer store code

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Upstream recipient notified: —

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/run-history/unlisted-open-run-probe.mjs` | `Added` | UOR-001 to 006 | |
| `autobyteus-web/package.json` (`test:e2e:unlisted-open-run`) | `Updated` | UOR-* | |
| `autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs` (query `stopProbeBinding`) | `Updated` | UOR-001, 002 | |

- Added or updated paths attached for proportional test-code review: `Not Applicable`
- Diff or repository evidence supplied for removed paths: none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Agent runtime and model | scripted Antigravity CLI (`agy-failure-cli.mjs`) | no model, account or key in a browser probe; `HOLD_TURN` keeps a turn working on demand | the status rule is runtime-independent |
| Application | the test fixture application with a single agent and a Team | repository is public; test-owned only | none material |
| Lost Team connection (UOR-002) | the page's team socket closed and its reconnects sent to a closed port | stopping the node would end the run; cutting the network would reload the dev page | the loss is injected, not a real network fault |
| Node outage (API-11) | `SIGKILL` and restart of the probe's node | — | one outage length |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Nodes, dev servers, browsers of every run | `Yes` | ended by each probe | no process of mine left |
| `probes/app-run-status-outage.mjs` | `Yes` | kept in the ticket (measurement, not durable) | committed |
| Pre-fix store files for API-10 | `Yes` | `git checkout --` on exit (trap) | tree clean |
| Scratch `autobyteus_org/scratch-69-api/` and `/tmp/ab69-msp-tmp/` | `Yes` | removed after the last commit | see handoff message |
| Phone bundle in git-ignored `autobyteus-web/dist`, `dist-mobile` | `Yes` | left in the worktree (ignored build output) | — |
| Host workarounds: `--browser-executable=/usr/bin/google-chrome` (scratch `HOME` has no bundled browser); short `TMPDIR`; before each browser run, waited for free file-watcher instances (the host's 128 were used up by other sessions, so the dev server could not start: `EMFILE`) | `Yes` | nothing to undo | no setting or other session touched |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: —
- Next recipient from `get_handoff_rules`: see the handoff message
- Notes: follow-ups `FU-005` added by this round (`follow-ups.md`, not urgent). FU-001 to FU-004 are unchanged.
