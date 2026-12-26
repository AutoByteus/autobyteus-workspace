# API/E2E Execution Coverage Report — autobyteus-97

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 1; implementation review passed (`code-review-report.md`, CRR-002)
- Prior round reviewed: N/A
- Base merged since the prior round: N/A (first round)
- Deviations from the investigation's plan, and why: cases API-24, API-25 and API-26 were added during the round. API-24 and API-25 probes were first run before their Planned Cases rows were written; the rows and reality checks were added right after.
- Evidence folder: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-97-application-tools-after-error/tickets/in-progress/application-tools-after-error-97/evidence/api-e2e`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | code `5ba1d1b9ba` (HEAD `791582d04e`/`559289209d` add documents only) | Linux 7.0.0, Node v22.23.2 | Repository suites on the worktree build | `env -i`, own `HOME`, `TMPDIR` on tmpfs |
| ENV-2 | same | same | Built Studio node; real Codex CLI 0.180.0 | Model provider is a local stand-in; own `CODEX_HOME`; no account or key |
| ENV-3 | same | same | Built Studio node; real Claude Code 2.1.358 | Stand-in Messages provider; own `CLAUDE_CONFIG_DIR`; placeholder token |
| ENV-4 | same | same | Built Studio node; scripted Antigravity CLI from the repository's fixtures | — |
| ENV-5 | same | same | Built Studio node, `nuxt dev`, Google Chrome 151.0.7922.173 headless; scripted LM Studio model | 1440×1000, `en-US`, UTC |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | All | Build | `pnpm test:integration:prepare` | ENV-1 | Pass | — (every later node case starts this build) | — | — |
| API-02 | All / AC-001 to AC-011 | Server unit, integration, architecture | IMP-12 | — | Reused | implementation handoff | — | Ran on `5ba1d1b9ba`; no code changed since |
| API-03 | UC-010 / AC-011 | `autobyteus-ts` | IMP-11, IMP-09 | — | Reused | implementation handoff | — | Same |
| API-04 | All | Typechecks, gates | IMP-13, IMP-02, IMP-16 | — | Reused | implementation handoff | — | Same |
| API-05 | UC-001 to UC-006 / AC-001 to AC-006 | Real node, existing files | IMP-15, IMP-17 | — | Reused | implementation handoff | — | Same |
| API-07 | UC-009 / AC-010 and Codex event forms | Server unit | `pnpm exec vitest run tests/unit/agent-execution/compaction tests/unit/agent-execution/backends/codex --no-watch` | ENV-1 | Pass | `API-07-compaction-codex-units.log` | `Tests  418 passed (418)` | — |
| API-08 | Conversation-order invariant | Web, server, `autobyteus-ts` together | `pnpm test:conversation-order`; then the two failing files at HEAD and with the changed server files at base | ENV-1 | Pass | `API-08-conversation-order.log`, `API-08-head-against-base.log` | `[head writers]       Tests  8 failed \| 3 passed (11)` and the same line for `[base writers]`; card files `12 passed` | No failure comes from this change. The 8 writer-gate failures are identical on base (FU-004, urgent, sent). The first run's 11 card failures were `TMPDIR` on the hard drive; 24/24 on tmpfs at HEAD and base |
| API-09 | — | Web guards | `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | ENV-1 | Pass | `API-09-web-guards.log` | `[guard:web-boundary] Passed.`, `exit 0` | — |
| API-10 | UC-001, UC-002 / AC-001, AC-002; REQ-002 | Real Codex on a real node | Stand-in drops the answer stream mid-turn; Codex reconnects; the application tool is called. Single and team | ENV-2 | Pass | `API-10-codex-journey.log` | `the CLI reported it as an error it retries (willRetry) :: [[true,"Reconnecting... 1/5"]]`, `binding ATTACHED, no last error` | — |
| API-12 | UC-003, UC-004, UC-006 / AC-003, AC-004, AC-006 | Real Codex, failed turns | Turn refused (HTTP 400) twice, then a usage limit; the next message calls the tool each time | ENV-2 | Pass | `API-10-codex-journey.log`, `API-12-codex-status-before-error.log` | `RESULT FAIL (3)` lists only the single agent's missing failure text; every status, `RUN_FAILED`, conversation, tool and re-attach line is `PASS` | The missing text is pre-existing (API-24, FU-005) |
| API-13 | UC-004 side path / AC-004 | Real Codex process ends at rest | After a failed turn, the run's Codex app-server is killed; send again | ENV-2 | Fail | `API-10-codex-journey.log` | `FAIL API-13 single: the next message is accepted :: {"error":"AgentRun is not accepting input.","code":null}` | First run accepted the message; a rerun on a fresh node did not. Investigated as API-25. Also seen: the team is told one `RUN_FAILED` ("Codex app server process closed unexpectedly (1).") when the program ends at rest and the single agent is told nothing; the design tells a team every error that names no turn |
| API-14 | UC-001 to UC-004 / AC-001 to AC-004 | Real Claude Code on a real node | Baseline; overloaded once (529, mended); refused turns (400); CLI process killed. Single and team | ENV-3 | Pass | `API-14-claude-journey.log` | `RESULT PASS` for baseline, mended and gone; in `## failed` only the single agent's text lines fail | Single agent's failure text is empty every time, also at base (FU-005) |
| API-15 | UC-009 / AC-010 (CR-001) | Scripted Antigravity program killed mid-turn | Kill the member's CLI while its turn is held; send again | ENV-4 | Pass | `API-15-16-agy-team-member.log` | `FAILED with a text :: {"status":"FAILED","lastErrorMessage":"Antigravity runtime stopped unexpectedly."}`, then `binding ATTACHED, last error cleared` | — |
| API-16 | UC-009 / AC-010 | Scripted Antigravity, message not sent | Stop a member's turn; sign-in expires; send; sign in; send | ENV-4 | Pass | `API-15-16-agy-team-member.log` | `a Stop is no failure`, `one RUN_STARTED, 2 RUN_FAILED in all` | — |
| API-17 | UC-010 / AC-011 | Native runtime, real node | TAE-6 (team member), TAE-7 (single) in `application-tools-after-error.e2e.test.ts` | ENV-1 | Pass | `API-17-19-tae-head.log` | `Tests  8 passed (8)`; the TAE-6 and TAE-7 lines | Skipped when run as root (folder permissions do not apply) |
| API-18 | UC-010 / AC-011 | Native runtime, real node | A message sent while the failing turn is held is answered (inside TAE-6) | ENV-1 | Pass | `API-17-19-tae-head.log` | TAE-6 line | — |
| API-19 | UC-009 / AC-010 | Native runtime, real node | TAE-8: compaction pauses; retry pauses again; retry succeeds | ENV-1 | Pass | `API-17-19-tae-head.log` | TAE-8 line | — |
| API-21 | UC-006, UC-007 / AC-006, AC-007 | Real node | The application stops a failed single agent and a failed-then-recovered team | ENV-2 | Pass | `API-10-codex-journey.log` | `stays TERMINATED`, `RUN_TERMINATED is the last thing journalled` | — |
| API-24 | AC-006 / REQ-004 | Real Codex and Claude Code; base control | The text of a single agent's failed turn on fresh runs, HEAD against base; both event orders replayed into the reporters | ENV-2, ENV-3 | Pass | `API-24-single-agent-failure-text.log`, `API-12-codex-status-before-error.log` | `bare status first (as logged)` gives `[null]` at base and HEAD | Pass means: the loss is not caused by this change. It is a real defect (FU-005) |
| API-25 | AC-004 (alternate: the run's program is gone) | Real Codex; base control | On fresh nodes: a turn, kill the app-server at rest, send again | ENV-2 | Fail | `API-25-codex-dead-app-server.log` | HEAD: `"AgentRun is not accepting input."` on 4 of 6 nodes; base: 2 of 6 | See Preliminary Classification |

Cases still to run in this round: API-11, API-20, API-22, API-23, API-26.

How the base controls were built (API-11, API-22, API-24, API-25, API-26): `probes/base-dist.mjs` writes the base `a7fef927d4` versions of the 6 changed runtime files into `dist` and restores them by checksum; `verify` shows that transpiling the HEAD sources the same way gives the built files. The other 3 changed source files need no swap: 2 are new and the base code does not import them, 1 differs in comments only.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: N/A
- Upstream recipient notified: N/A

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/app-runtime/application-tools-after-error.e2e.test.ts` (TAE-6, TAE-7, TAE-8; the scripted model also answers compaction summaries) | Updated | API-17, API-18, API-19, API-22 | N/A |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: N/A

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model providers (OpenAI for Codex, Anthropic for Claude Code, LM Studio) | Local stand-ins that script answers, refusals, usage limits and dropped connections | A real provider cannot be made to fail on request, and no account was used | The error notices and their order come from the real CLIs; the provider's own error bodies are invented |
| Antigravity CLI | The repository's scripted CLI (`tests/fixtures/agy-failure-cli.mjs`) | No account | Real process start, exit and kill; the event forms are the fixture's |
| An installed application | A fixture application with one declared tool, a single agent and a team of two | The public repository holds no private application | — |
