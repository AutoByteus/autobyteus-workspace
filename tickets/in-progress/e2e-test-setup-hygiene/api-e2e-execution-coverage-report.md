# API/E2E Execution Coverage Report · autobyteus-151 `e2e-test-setup-hygiene`

## Round

- Coverage investigation (the plan; it lists the upstream documents): [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md)
- API/E2E revision record and current revision ID: [api-e2e-revision-record.md](api-e2e-revision-record.md) / `API-REV-001`
- Test progress log: [api-e2e-test-progress.md](api-e2e-test-progress.md)
- Round and trigger: 1, code review CRR-001 Pass (2026-12-23)
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: `API-05` added after `API-01`, to run the changed setup of the one vault suite nobody had run.
- Evidence folder: `/home/autobyteus/workspace/.codex/worktrees/e2e-test-setup-hygiene/tickets/in-progress/e2e-test-setup-hygiene/evidence/` (`API-*`)

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Reviewed` (code review by the user's standing rule; the size and risk class alone is direct)
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route` (API/E2E added, updated and removed no durable test)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | code `3a4c4fe40c` (HEAD `488f850270`, documents only on top) | AutoByteus image host, Linux 6.12, root, no `sqlite3` | Node 22.23.5, Vitest 4.1.12, built server `dist/` newer than every source file | `env -i`, empty `HOME`, `PATH` kept (it holds real `claude`, `agy`, `dsh`), 2 workers. Private user, network and mount namespaces: **no outside network**; a DNS sink and a packet capture record what tries to leave, with the sending process |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001, 002, 005 / AC-002, 004, 005, 006 / REQ-001, 002 | every e2e file, no gate, with every way out watched | `vitest run tests/e2e --maxWorkers=2` | ENV-1 | Pass | `API-01-e2e-run.log`, `API-01-outbound.log` | `Test Files  2 failed \| 167 passed \| 212 skipped (381)`; `Tests  2 failed \| 778 passed \| 1142 skipped (1922)`; `lines containing a guard refusal message: 0`; outbound: `4 dns  lvh.me ... VITEST WORKER (test process)` is the only name a test process looked up; no `tcp` or `udp` row | The 2 failed files are unchanged by the ticket (`sqlite3` missing; folder permissions as root): API-03 |
| API-02 | UC-001, 003 / AC-001, 002, 003 / REQ-001 to 004 | the guard on each way out, without and with a gate | throw-away e2e file (source in the `02a` log), twice | ENV-1 plus the probe file | Pass | `API-02a-ways-out-no-gate.log`, `API-02b-ways-out-with-gate.log` | 02a: `Requests to hosts this test file does not answer: GET https://api151-global-fetch.example/x, GET https://api151-stub-pass-through.example/` (query `?key=…` absent; neither name was looked up); `undici fetch: not refused (ENOTFOUND)`, same for `http.get` and the child. 02b: all five `not refused`, file passes | Marker: `false` in the test process, `true` in a started process, `false` with `--import` |
| API-03 | AC-002 | the 2 failed files with base's setup | `vitest run -c <base vitest.config.ts> <2 files>` | ENV-1 | Pass | `API-03-base-setup.log` | `Tests  2 failed \| 2 passed \| 3 skipped (7)`; `spawnSync sqlite3 ENOENT`; E-002 and E-004, as in API-01 | Both fail the same without the ticket's setup |
| API-04 | every ticket | repository gates on the evidence commit `4603658704` | hygiene, licensing, test catalog, secrets | ENV-1 without namespaces | Pass | `API-04-gates.log` | 4 lines `exit=0`; `secret gate: PASS (no secrets found)`; `3712 test files in 65 groups` | |
| API-05 | UC-004 / AC-005 | `github-credential-proxy-runtime-shells` setup and teardown | the suite with its scripted gates, no test vault | ENV-1 | Pass | `API-05-github-suite-setup.log` | `Tests  13 skipped (13)`; 7 lines `[live test skip] missing capability test.github.token` | The 7 enabled cases reach their token read, which is after `beforeAll` opened the vault and started the server. Their GitHub behaviour was **not** tested |
| REU-IMP-01 | AC-007 | the whole change | IMP-01 | | Pass | | | Same commit |
| REU-IMP-02 | AC-004, 005, 007 | gates and greps | IMP-02 | | Pass | | | Same commit |
| REU-IMP-03 | AC-007 | typecheck, server and web | IMP-03 | | Pass | | | Same commit; at the baseline |
| REU-IMP-04 | AC-001, 003 (unit) | the `others` group | IMP-04 | | Pass, with NAS-86 and one script that does not load, both on base | | | Same commit |
| REU-IMP-05 | REQ-004 | every integration file | IMP-05 | | Pass, with 1 failure base has (FU-009) | | | Same commit |
| REU-IMP-06 | AC-001 | the guard in a real suite | IMP-06 | | Pass | | | Same commit |
| REU-SD-03-unit | AC-007 | server unit suite | SD-03 "Unit suite" | | Pass, with failures base has | `SD-03-trial-results.md` | | Unit files and shared setup unchanged since the trial |
| REU-SD-04-AR-02 | AC-003, 005 | gate classification, scripted-gate suites, vault users | SD-03 "Scripted gates", SD-04, AR-02 | | Pass, with scripted-gate failures base has (FU-007, FU-008) | `SD-03-trial-results.md`, `SD-04-gate-classification.md`, `AR-02-scripted-gates.md` | `claude-keyed-session-restore.e2e.test.ts \| 1 passed` | Same setup and helper code; the trial differs from the commit by four other e2e files |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | REU-IMP-04, REU-IMP-06, API-02 | Proven | |
| AC-002 | Yes | API-01, API-03 | Proven | |
| AC-003 | Yes | REU-IMP-04, REU-SD-04-AR-02, API-02 (gate turns the guard off) | Proven | |
| AC-004 | Yes | API-01 (`agent-runtimes-graphql` 15/15, `agent-runtimes-running-agents` 4/4, `runtime-account-switch-restart-built-server` 1/1), REU-IMP-02 (grep) | Proven | |
| AC-005 | Yes | API-01 (ungated vault suites), REU-SD-04-AR-02 (gated, with scripted gates), API-05; grep: the helper and only the three suites E8 excludes | Proven | `github-credential-proxy-runtime-shells` has no run of its cases (test vault and real GitHub). The design accepts typecheck plus the two suites with the same vault lines for it (design-spec.md, "Scripted gates"); API-05 adds its setup and teardown |
| AC-006 | Yes | API-01 (`standalone-error-termination-lifecycle` 2/2, `model-metadata-provenance-graphql` 3/3) | Proven | |
| AC-007 | Yes | REU-IMP-01, 02, 03, REU-SD-03-unit; diff: no `src/` file, added `expect` lines only in the new unit test | Proven | |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 96% | 97% | all cases | one gated suite's live cases not run | test vault and real GitHub |
| Changed-boundary execution directness | 95% | 98% | API-01, API-02 | scripted-gate and integration results are reused | rerunning them |
| Cross-boundary integration realism and mock gap | 90% | 95% | API-01, API-02 (network level, no mocks in the mechanism) | live runs shown by a made-up gate, not a real provider | a live suite |
| Environment, configuration, identity, and fixture fidelity | 95% | 95% | ENV-1 is the host the ticket is about | no outside network here; root and no `sqlite3` | a second host |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | API-02 (caught error, stub pass-through, query left out, gate), REU-IMP-04, REU-IMP-06 | guard limits outside `fetch` are by design | none needed |
| User-surface, browser, and desktop-shell confidence | N/A | N/A | test code only | | |
| Durable regression coverage quality and relevance | 95% | 95% | the guard unit test; the suites themselves | no durable test that `vitest.config.ts` installs the guard for e2e files | a check of the installed setup |

- Overall post-repository confidence: 94%
- Overall final confidence: **96%**
- Calculation method: simple average of the six applicable categories
- Every critical acceptance criterion directly proven: `Yes` (AC-005 with the design's accepted check for one gated suite)
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: requests outside the global `fetch` are not guarded (FU-012, FU-013); the live cases of one gated suite are unrun.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (done)
- Execution mode: `Other` — network-level observation of the real test run
- Confidence gap or residual risk it addresses, and the expected gain: the guard reported on itself; nothing had measured what actually leaves the computer
- Browser validation needed: no; no UI, web or desktop change
- If `Not Required`: N/A
- If `Blocked`: N/A

## Persisted-Data Transition Checks

Not applicable (no product code).

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| the outside network | namespaces with a DNS sink answering "no such name" | to see every attempt and reach nothing | what a host would answer is not tested; SD-03 ran the e2e files with a network and had the same result |
| providers, runtime CLIs | the suites' own stubs and fake CLIs | e2e without live gates | none for this ticket |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| probe file `tests/e2e/api151-outside-routes.e2e.test.ts` | Yes | removed after API-02 | done |
| `vitest.base-api151.config.ts` | Yes | removed after API-03 | done |
| observer, wrapper, logs in `/tmp/api151`; test temp data in `/tmp/a151t` | Yes | removed at the end of the round; evidence kept in the ticket folder | done |
| namespaces and their processes | Yes | end with each run | no process left |

The running node, its data and the user's checkout were not used.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes: before the proposed TESTING.md text in `follow-ups.md` is applied, its "reaches only this computer" should be narrowed to the test process's global `fetch` (FU-013).
