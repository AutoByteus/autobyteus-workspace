# API/E2E Execution Coverage Report · autobyteus-153 `red-and-gated-tests`

## Round

- Coverage investigation (the plan; it lists the upstream documents): [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- API/E2E revision record and current revision ID: [api-e2e-revision-record.md](api-e2e-revision-record.md), `API-REV-001`
- Test progress log: [api-e2e-test-progress.md](api-e2e-test-progress.md)
- Round and trigger: 1; code review CRR-002 Pass
- Prior round reviewed: none
- Base merged since the prior round: `No`. `origin/personal` is still `9705dc1c2d` (checked 2026-12-23)
- Deviations from the investigation's plan, and why:
  - API-05 added: the root-only cases had last run as an ordinary user before three of those files and the `computers` harness changed.
  - API-03R added: the design's risk for live suites (agent programs now come from `PATH`) could be checked without a provider.
  - API-01C and API-01D added: to trace a version lookup seen in API-01, and to reconcile the case count with the earlier full run.
  - API-02T ran twice: the first attempt failed on my own setup (I had created the output folder the probe wants to create).
- Evidence folder: `/home/autobyteus/workspace/.codex/worktrees/red-and-gated-tests/tickets/in-progress/red-and-gated-tests/evidence`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Reviewed` (the review was required by the user's standing rule)
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `e5f939be6b` (test code as of `0d37f9639f`; no `src/` file newer than `dist/app.js`) | AutoByteus image host (`/opt/autobyteus/system-level` present), Linux aarch64, root | Node v22.23.5, pnpm 10.28.2, server `dist/` built, Chromium | `env -i`, scratch HOME, `TMPDIR=/tmp` (a private `/tmp`), no outside network: every request ends at an observer that records it |
| ENV-2 | as ENV-1 | as ENV-1, but uid 65534 (`nobody`) with no capability | as ENV-1 | user namespace, so file permissions apply to the test process; no permission in the worktree was changed |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REU-IMP-02/09 | UC-006; AC-007 | typecheck | IMP-02, IMP-09 | | `Pass` | | | IMP-09 ran at `0d37f9639f`, the last code commit. No `src/` file differs from base |
| REU-IMP-06 | UC-001; AC-001 | server integration | IMP-06 | | `Pass` | | | Ran at `0b6b57aca8`. Of the 7 files changed since, none is run or imported by `tests/integration` |
| REU-IMP-05/10/14 | UC-003; AC-004 | root-only cases and package contents, as root | IMP-10 (`computer-kept`, `computer-agent-kept`), IMP-05 (`episodic-catalog`), IMP-14 (architecture, with `server-package-contents`) | | `Pass` | | | Each file and what it reads is unchanged since its run. IMP-14 is on the final code; its one failure is NAS-86, red on base |
| REU-SD-04-4/8 | UC-004; AC-005 | built-server suites without a live gate | SD-04 runs 4 and 8; IMP-05, 10, 11, 13 | | `Pass` | | | Base moved only by release notes and a web version number. Suites whose files changed later were rerun. Of run 8's four failing files: two repaired, the two E17 cases are root's limit (API-05), one server start failed once (E19, FU-003) |
| REU-SD-04-AC-008 | UC-003, UC-007; AC-008 | two repaired suites | `evidence/SD-04-results.md`: 3 passed; 5 of 5 | | `Pass` | | | Neither file changed since the applied change `7c20afa84e`. This container has no `sqlite3` |
| API-01 | UC-002, UC-005; AC-002, AC-006; REQ-002, REQ-003 | 106 files behind `RUN_AGY_FAILURE_E2E`, built servers | `vitest run` with the gate and the two timing gates, two halves in turn | ENV-1 | `Pass` | `API-01-agy-gated-set.log` | `227 passed \| 34 skipped (261)`; `277 passed \| 25 skipped (302)`; `C14-01 measurement: delegated 72, listed 72` | 0 failed, 0 refused requests. Skipped: live gates, a macOS-only case, an upgrade suite that needs two app builds, one root-only case (run in API-05). One lookup of Prisma's version, from a host a suite starts itself (below) |
| API-01C | UC-005 | the one suite that asked | the file alone, then `-t LRN-1`, then `-t LRN-2` | ENV-1 | `Pass` | `API-01-version-lookup-trace.log` | lookups: LRN-1 `0`, LRN-2 `2`; `command: migrate deploy` | The 2 recorded rows are one version check (IPv4 and IPv6). The suite passes. FU-006 |
| API-01D | AC-002 | the one file of the earlier full run that has no gate | `vitest run tests/unit/setup/outside-request-guard.test.ts` | ENV-1 | `Pass` | | `19 passed (19)` (progress log) | 227 + 277 + 19 = 523 passed and 59 skipped, the same as SD-04 run 7 |
| API-02 | UC-002; AC-002 | the five other FU-008 suites, each with its gate | `vitest run` of the five files | ENV-1 | `Pass` | `API-02-gated-suites.log` | `12 passed \| 2 skipped (14)` | Skipped: the two live Claude and Codex cases |
| API-02T | UC-002; AC-003 | token meter: server, WebSocket, Chromium; and the probe's default mode | the suite with `RUN_TOKEN_TPS_E2E=1`; `node …/token-meter-tps-probe.mjs --output-dir <new>` | ENV-1 | `Pass` | `API-02-gated-suites.log`, `API-02-token-meter-suite-result.json`, `API-02-token-meter-suite.png`, `API-02-token-meter-probe-result.json`, `API-02-token-meter-probe.png` | `1 passed (1)`; `tps-out-probe pass`; `"errors": []` in both results | |
| API-03 | UC-004, UC-005; AC-005, AC-006; REQ-005, REQ-006 | a server started by the shared starter: its install mode, environment and lookups | probe with the changed starter and with base's, image marker seen and hidden | ENV-1 | `Pass` | `API-03-started-server-probe.log` | changed: `"serverInstallMode":"USER"`, `"suiteOwnPreloadLoaded":true`, `CHECKPOINT_DISABLE=1`, lookups `0`; base: `"NODE"`, lookups `2` | With the marker hidden both are `USER`: the change makes this host behave like any other |
| API-03R | UC-006 | runtimes a started server finds (design risk) | the same probe asking `runtimeAvailability` for each kind | ENV-1 | `Pass` | `API-03-started-server-probe.log` | the same six lines under `changed` and `base` | Five available, Antigravity not signed in under an empty HOME, in both. No provider was called |
| API-05 | UC-003; AC-004; REQ-004 | root-only cases as an ordinary user | `computer-kept`, `computer-agent-kept`, `episodic-catalog`, `remove-built-in-project-task-manager-startup`, `registered-package-definition-edit` | ENV-2 | `Pass` | `API-05-ordinary-user.log` | `# ran as: uid=65534(nobody)`; `68 passed (68)` | E-002 and E-004, red as root by DEC-004, pass. RPE-005, skipped as root, passes |
| API-04 | all | repository gates on the evidence commit | `check_secrets.sh 9705dc1c2d..HEAD`, artifact hygiene, licensing, `pnpm check:test-catalog` | ENV-1 host | `Pass` | `API-04-repository-gates.log` | `secret gate: PASS`; `Licensing is consistent.`; `3714 test files in 65 groups, 718 folder lines; OK` | Ran on `8664f69b62`, the evidence commit |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | REU-IMP-06 | `Proven` | |
| AC-002 | Yes | API-01, API-01D, API-02, API-02T | `Proven` | |
| AC-003 | Yes | API-02T | `Proven` | |
| AC-004 | Yes | REU-IMP-05/10/14, API-05 | `Proven` | |
| AC-005 | Yes | REU-SD-04-4/8, API-01, API-02, API-05, API-03 | `Proven` | |
| AC-006 | Yes | API-03 (changed `0`, base `2`), API-01 half A (`0`), SD-03 and SD-04 (two built-server suites) | `Proven` | |
| AC-007 | Yes | REU-IMP-02/09, API-04 | `Proven` | |
| AC-008 | No | REU-SD-04-AC-008 | `Proven` | |

**What the criteria do not cover (FU-006).** UC-005 says "any server test run" asks Prisma nothing. REQ-006 and the
design narrow this to the test setup and servers started through the two shared starters, and that is delivered. Some
suites start a standalone application host themselves with a hand-built environment. Four were seen asking
(`list-running-agents-native-and-mcp`, `deepseek-harness-standalone-host`, `native-application-tool-search`,
`remove-built-in-project-task-manager-startup`); four more build the environment the same way (read, not observed). On
an image host these hosts also stay image nodes. Those launch lines are not new in this change, and every suite passes.

## Validation Confidence Scorecard

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 93% | 95% | all AC cases | AC-005 rests partly on runs made before the dead-code removals, with the touched suites rerun | rerun the whole non-gated built-server set |
| Changed-boundary execution directness | 95% | 97% | API-01, API-02, API-03, API-05 | none of note: the change is test code, run as written | |
| Cross-boundary integration realism and mock gap | 90% | 92% | real built servers, sockets, Chromium; API-03R | providers are scripted stand-ins; no live suite ran, and they now start ordinary nodes | live suites with the test vault |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | ENV-1, ENV-2, marker hidden, `TMPDIR=/tmp` | a macOS developer computer was not available | a run there |
| Failure, edge-case, lifecycle, and recovery evidence | 92% | 95% | root and ordinary-user failures, restart suites, SD-04 repeats | one server start failed once in SD-04 (E19) and its cause is unknown; it did not recur here | FU-003 |
| User-surface, browser, and desktop-shell confidence | 97% | 97% | API-02T in Chromium | only the token meter is touched; no desktop shell change | |
| Durable regression coverage quality and relevance | 95% | 95% | no skip or longer limit added; one test title replaced to match approved behaviour (design E2f) | 13 files still write a member stream's address themselves (FU-004) | FU-004 |

- Overall post-repository confidence: 93%
- Overall final confidence: **95%**
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: live suites not run (no test vault configured here); FU-006

## Broader Validation Decision

- Decision: `Required` (run)
- Execution mode: `Other` (a temporary probe of a started server; existing tests as an ordinary user)
- Confidence gap it addressed: passing suites do not show what a started server is (API-03, API-03R); the ordinary-user half of REQ-004 was last proven before the files changed (API-05)
- Browser validation needed: only for the token meter, run in API-02T
- If `Not Required`: n/a
- If `Blocked`: n/a

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Agent CLIs (`agy`, Codex app-server, others) | the suites' scripted programs | scripted gates; no provider needed | real CLI behaviour is not shown |
| Model providers | the suites' stand-in servers | no test vault here | live suites (UC-006) not run |
| Outside network | a DNS sink that records and refuses | to see every request; tests must not need it | none: no test failed for want of it |
| Ordinary user, ordinary computer | user namespace; empty mount over `/opt/autobyteus` | no second computer | low: permissions and the marker are what the code reads |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| base copy of the starter, `test-support/live-e2e/test-runtime-bootstrap.base-api153.mjs` | Yes | removed after each use | `git status test-support` clean |
| probes and observer under `/var/tmp/api153` | Yes | removed at the end of the round; the run logs are kept there | done |
| processes and namespaces of the runs | Yes | ended with each run | no process left (checked) |
| `dist/` folders already untracked in the worktree | No | left as found | not committed |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: n/a
- Next recipient from `get_handoff_rules`: see the handoff message
- Notes: the code reviewer's question is answered: the whole Antigravity-gated set ran with `TMPDIR=/tmp` on the final code, 0 failed; no second case like `search-memory-owners`. Follow-ups: FU-001 to FU-005 as recorded, FU-006 added here; none urgent.
