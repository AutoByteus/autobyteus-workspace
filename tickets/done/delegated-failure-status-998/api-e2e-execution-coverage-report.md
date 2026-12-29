# API/E2E Execution Coverage Report — autobyteus-998

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1, implementation_engineer's handoff (IR-001 on SR-003)
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: API-15 added after the first suite runs (planned before it ran). API-05 … API-13
  first ran with one test error (below).
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/delegated-failure-status-998/tickets/in-progress/delegated-failure-status-998/evidence/`

First run of the new suite: 8 of 9. DSR-E2E-001 looked for the tool's description in the `tools` of the native model's request.
`get_agent_status` is a searchable tool there, so it is not in that list; the model gets its definition from `search_tools`. The
test was wrong, not the product; it now reads the description through that call.

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `f95c9d289c` (product code `07cd5913bd`) plus the new test file | macOS 26.7.5, arm64 | Node 22.23.1, pnpm 10.28.2, `autobyteus-server-ts/dist/app.js` built in this round | `env -i` with `PATH`, a temporary `HOME`, `TMPDIR`; every node on its own temp data root and free loopback port; no provider key |

## Cases

`Look For` quotes a line of the evidence file, or names the key in `API-05-built-server-suite.json` (each holds the answers as
returned).

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001…UC-006; AC-001, 002, 004, 005, 007, 008 | Unit: tool native and MCP, failure reader, journal line | `Reused`: IMP-01 (and IMP-08, red on the base class) | — | Pass | — | — | No source or unit test file changed between `07cd5913bd` and the validated tree |
| API-02 | UC-006; AC-008 | Existing server suite that calls the tool | `Reused`: IMP-07 | — | Pass | — | — | Same |
| API-03 | — | Server build | `pnpm -C autobyteus-server-ts build` | ENV-1 | Pass | `API-03-server-build.log` | `Sanitized built-module/bootstrap smoke passed without DATABASE_URL.`, `build exit 0` | — |
| API-04 | Kind 9 | Studio server composition: HTTP contract, preclose order, file watch exit, Application profile order, built-server state locations | `test:integration:prepare` once, then the five files (command in the file header) | ENV-1 | Pass | `API-04-studio-server-composition.log` | `Test Files  5 passed (5)`, `Tests  9 passed (9)` | — |
| API-05 | UC-003; AC-004, AC-007 | Built server: live team, two failed members, one healthy | DSR-E2E-001 | ENV-1 | Pass | `API-05-built-server-suite.log`, `.json` | `DSR-E2E-001` `live`: team `error`, `lead` `idle` with no reason, `reviewer` `"You've hit your usage limit. Try again later."`, `tester` `"Model service unavailable."` | Exact answer asserted: no other field, none on the team |
| API-06 | UC-002; AC-002, AC-003 | Built server: team stopped by a user, then restart | DSR-E2E-002 | ENV-1 | Pass | same | `DSR-E2E-002` `stopped by a user` and `after a server restart`: the same answer, `stopped`, two reasons, none on `lead` or the team | Stored traces unchanged (hash) and no worker turn started by the two reads; the team not live after either |
| API-07 | UC-001; AC-001, AC-003, AC-004 | Built server: delegated agents fail at the limit; one stopped by a user, one still live at a restart | DSR-E2E-003 | ENV-1 | Pass | same | `DSR-E2E-003` `stopped by a user`, `after a server restart`: `status` `stopped`, `reason` as above, no other new field | — |
| API-08 | UC-004; AC-005 | Built server: after a restart only the coordinator is started | DSR-E2E-004 | ENV-1 | Pass | same | `DSR-E2E-004`: team `running`, then `idle`; `reviewer`, `tester` stay `stopped` with their reasons | — |
| API-09 | UC-005; AC-006, REQ-005 | Built server: works again (the failure card's Continue, the manager's message), stopped, restarted | DSR-E2E-005 | ENV-1 | Pass | same | `DSR-E2E-005` `all worked again` (`idle`), `stopped`, `after a server restart`: no `reason` anywhere | — |
| API-10 | UC-001, UC-005; REQ-001, REQ-005 | Built server: a stopped failed agent moved to the native runtime, then messaged | DSR-E2E-006 | ENV-1 | Pass | same | `DSR-E2E-006`: reason kept after the model change; none once it worked and was stopped | — |
| API-11 | UC-005; REQ-005 | Built server: a retried turn stopped before it answers, by a user and by a restart | DSR-E2E-007 | ENV-1 | Pass | same | `DSR-E2E-007` `the retry stopped by a user`, `after a server restart during the other retry`: `stopped`, no `reason` | — |
| API-12 | UC-001, UC-002; REQ-001 | Built server: idle shutdown ends a failed team and a failed agent | DSR-E2E-008, grace 60 s | ENV-1 | Pass | same | `DSR-E2E-008` `shut down by themselves 60 s after the last failure`: all `stopped`, each with its reason | — |
| API-13 | UC-001, UC-003; AC-009, AC-001, AC-004 | Built server: what a native and an MCP manager receive | DSR-E2E-001 (`search_tools`), DSR-E2E-009 (MCP tool list and calls) | ENV-1 | Pass | same; `API-05-built-server-suite-first-run.log` | `DSR-E2E-001` `what search_tools gave the native delegator's model` and `DSR-E2E-009` `the tool listed over MCP`: `A reason says that its last turn failed, and why; one that stopped normally has none.` | The first run failed on the test's own lookup (above) |
| API-14 | — | Typecheck with tests, architecture tests, catalog check, on the final test file | Commands in the file header | ENV-1 | Pass | `API-14-typecheck-architecture-catalog.log` | `[typecheck] PASS` (test-file errors 712, the baseline), `Tests  91 passed (91)`, `3760 test files in 80 groups, 763 folder lines; OK` | — |
| API-15 | UC-001; AC-001, AC-003, REQ-002 | Built server: a delegated native agent refused by its model provider (429), then a restart | DSR-E2E-010 | ENV-1 | Pass | `API-05-built-server-suite.log`, `.json` | `DSR-E2E-010`: `reason` `"429 The usage limit of this model has been reached."`, the `message` of the turn's `TURN_FAILED` on the history page, live and after the restart | The native runtime's failure record has its own writer |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 usage limit, stopped: `stopped` and the message unchanged, no other new field | Yes | API-07, API-12, API-13 (Codex), API-15 (native) | Proven | — |
| AC-002 team stopped: only the failed member has a `reason`, the team none | Yes | API-06 | Proven | — |
| AC-003 AC-001 and AC-002 after a restart, nothing started since: the same answers | Yes | API-06, API-07, API-15 | Proven | — |
| AC-004 failed and still live: `error` with the `reason` | Yes | API-05, API-07, API-13, API-15 | Proven | — |
| AC-005 live team, failed member not live: team as today, the member `stopped` with its `reason` | Yes | API-08 | Proven | — |
| AC-006 works again, then stopped: `idle`, then `stopped`, no `reason` | Yes | API-09, API-10 | Proven | — |
| AC-007 a failure that is not a usage limit: its message | Yes | API-05, API-06 | Proven | — |
| AC-008 existing answers and refusals; a read starts nothing | Yes | API-01, API-02, API-06 | Proven | — |
| AC-009 the description explains `reason`, native and MCP | Yes | API-13 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

Post-repository: after the reused unit and server results, the build and the composition files (API-01 … API-04). Final: with the
built-server suite and API-14.

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 100% | Every criterion, table above | None material | — |
| Changed-boundary execution directness | 75% | 100% | The built server, real delegations, the tool called by a native and an MCP manager (API-05 … API-13, API-15) | None material | — |
| Cross-boundary integration realism and mock gap | 75% | 95% | Server, delegation, failure recording, storage and restart are real | Providers and CLIs are scripted; Claude, AGY and DeepSeek workers were not failed on a built server (Claude shares Codex's recorder path) | A live run on a real provider |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | Isolated node with fresh data, the product's own setup calls and settings | No data written by an older release (the reader is unchanged) | An upgrade run on copied data |
| Failure, edge-case, lifecycle, and recovery evidence | 50% | 95% | User stop, idle shutdown, restart, retry cut short, runtime switch | A server crash, as opposed to a restart, was not run | — |
| User-surface, browser, and desktop-shell confidence | N/A | N/A | No screen changes; the only caller is an agent | — | — |
| Durable regression coverage quality and relevance | 75% | 95% | Ten built-server cases on exact answers, about 110 s; unit cases from implementation | The suite is skipped where `dist/app.js` is not built | — |

- Overall post-repository confidence: 73%
- Overall final confidence: 97%
- Calculation method: average of the six applicable categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: no real provider's limit was hit (the runtime's message is passed on, shown with scripted
  runtimes); QR-001's timing is INV-04's measurement, not repeated.

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Lifecycle` (built server: restarts, idle shutdown, agent tool calls)
- Confidence gap it addresses, and the expected gain: AC-003 had no evidence, a usage limit was shown only by unit cases on stored
  records, and no real server had answered with a `reason` after a restart.
- Browser validation needed: No. No web file changed and no screen shows this answer.

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected` (read only)
- Representative existing data used: records the built server wrote, read after restarts (API-06, API-07, API-15)
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use outcome: API-06, API-07, API-15
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none material

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/agent-collaboration/delegated-agent-failure-reason-built-server.e2e.test.ts` (group `collaboration`) | Added | API-05 … API-13, API-15 | — |

- Added, updated or moved paths attached for proportional test-code review: `Not Applicable`
- Diff or repository evidence supplied for removed paths: `N/A`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Native model provider (LM Studio) | HTTP stand-in inside the suite; answers 429 to the refused worker | Deterministic tool calls and a failure on demand | A real provider's wording |
| Codex app server | `tests/fixtures/codex-usage-limit-app-server.mjs` | A usage limit cannot be produced on demand | Same |
| AGY CLI (the MCP manager) | `tests/fixtures/agy-failure-cli.mjs`, with real MCP calls | No account needed | The model's own choice to call the tool is not tested |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Built server nodes, their data roots, the idle-grace setting on them | Yes | Stopped and removed by the suite | No process and no temp root left |
| `dist/` of Brief Studio, the devkit and the frontend SDK (`test:integration:prepare`) | Yes | Removed | Gone |
| Scratch folder with full logs and the temporary `HOME` | Yes | Removed after copying the evidence | Gone |
| `autobyteus-server-ts/dist` (rebuilt, ignored by git) | Yes | Left | — |
| The two SDK `dist/` folders there before this round | No | Left, not committed | — |
| The user's running AutoByteus and its data | No | Not touched | — |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes: FU-003 added to `follow-ups.md` (a base behavior seen in the answers, not part of this ticket).
