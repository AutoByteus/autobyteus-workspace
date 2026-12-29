# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; code review passed (CRR-002) at `832d608a54`
- Prior round reviewed: `N/A`
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - E2E-06's expected result was wrong. A message written to an Antigravity agent while it still answers is not taken as input of its own: the turn it starts is cut by the switch's stop, and the continued agent reads it in its work journal (design E-10). Diagnosed with a no-switch control, then the case was corrected.
  - REP-06 was added: the stand-in program changed, so the whole `runtime-management` folder ran again on the final test code.
  - J-06 was widened from the two Claude accounts to the accounts of all four vendors (the handoff asks for them).
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/account-usage-switching-979/tickets/in-progress/account-usage-switching-979/evidence/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | source `832d608a54` + this round's test files | macOS 26.7.5, arm64, Node 22.23.1 | Built server (`dist/app.js`) or in-process test server | `env -i`, temporary HOME; stand-in vendor programs; invented accounts; scripted gates only |
| ENV-2 | same | same | Real Codex 0.180.0, Claude Code 2.1.358, Grok 2.0.25, Antigravity 1.6.4 | The agent's program runs under `sandbox-exec`: loopback only, the person's sign-ins unreadable; scripted local model; invented accounts |
| ENV-3 | same | same | AutoByteus runtime, OpenAI `gpt-5.5` | Test vault through its sharing node (read only); invented accounts |
| ENV-4 | `832d608a54` | same | Built server code with the real vendor programs | The person's real accounts, read only, through a temporary copy of the account list |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REP-01 | UC-006; TESTING.md | Both typechecks | `pnpm -C autobyteus-web typecheck`; `pnpm -C autobyteus-server-ts typecheck` | ENV-1 | Pass | `API-REP-01-web-typecheck.log`, `API-REP-01-server-typecheck.log` | `production errors: 0; test-file errors: 84 in 34 files (baseline 84 in 34 files)`; `759 in 261 files (baseline 759 in 261 files)` | Web ran before the test files were written; no web test imports them |
| REP-02 | gates | Whole tree | catalog, hygiene, licensing, module cycles, secrets, on the committed package | ENV-1 | Pass | `API-REP-02-gates.log` | each gate's `exit 0` | The three module-cycle review findings are the implementation's source edges: disposition in `implementation-handoff.md`, upheld by code review (C-4) |
| REP-03 | AC-002, 005 to 008, QR-001 | Unit, typecheck | Reused `IMP-02`, `IMP-09` | — | Pass | — | — | No source change since `7f33774440` (`git diff --name-only 7f33774440 832d608a54` outside `tickets/` is empty); IMP-02's later source changes ran again in IMP-09 |
| REP-04 | AC-003 to 006, 008 | Built server, account switch | Reused `IMP-10` | — | Pass | — | — | Same source; REP-06 ran these files again |
| REP-05 | UC-006; AC-008 | Consumers of the list tool, the restart and the journal | `vitest run` of model-routing delegation, delegation runtime choice, two-server delegation, both usage-limit switch files, Agent Tools MCP routes, internal agents, `mcp-and-tool-lists`, `tool-management`, `mcp`, both work-journal folders, with the scripted gates | ENV-1 | Pass | `API-REP-05-consumers.log` | `Test Files 24 passed \| 3 skipped (27)`, `Tests 176 passed \| 25 skipped (201)` | Skipped: live and separately gated cases |
| REP-06 | AC-003 to 006, 008 | The whole account-runtime folder on the final test code | `vitest run tests/e2e/runtime/runtime-management tests/e2e/update-notifications/agent-runtime-update-notifications.e2e.test.ts` | ENV-1 | Pass | `API-REP-06-runtime-management.log` | `Test Files 17 passed \| 2 skipped (19)`, `Tests 113 passed \| 18 skipped (131)` | Skipped: 12 live-provider, 6 Docker |
| REP-07 | AC-005 (a failure named late) | Built server, Claude asking agent at the limit | Reused: the code reviewer's run for CRR-002 | — | Pass | `CRR-002-claude-asking-agent-at-limit.txt` | the agent was continued | Run on `832d608a54`; DEC-006: no further work on this path |
| E2E-01 | UC-003; AC-004 | A Team member switches | `runtime-account-switch-by-agent-members.e2e.test.ts` | ENV-1 | Pass | `API-E2E-01-07-final.log` | `a member of a Team switches` ✓ | The other member is continued while it answers; no notice for the asker |
| E2E-02 | UC-003; AC-004 | An Org agent switches | same file | ENV-1 | Pass | `API-E2E-01-07-final.log` | `a member of an Org switches` ✓ | |
| E2E-03 | UC-003; AC-003, 004 | A manager with a delegated agent at work | same file | ENV-1 | Pass | `API-E2E-01-07-final.log` | `a manager switches while its delegated agent works` ✓ | The delegate is continued; its report wakes the manager on the new account |
| E2E-04 | UC-003; AC-005 | One minute on a real clock | `runtime-account-switch-by-agent-timing.e2e.test.ts` | ENV-1 | Pass | `API-E2E-01-07-final.log` | `979-EVIDENCE the asking agent was continued after ms 60459` | Still running at 45 s; one notice |
| E2E-05 | UC-003; AC-005 | A background command at turn end (Antigravity) | same file | ENV-1 | Pass | `API-E2E-01-07-final.log` | `an agent whose background command still runs` ✓ | macOS only |
| E2E-06 | UC-003; REQ-005 | A message written while the agent still answers (Antigravity) | same file | ENV-1 | Pass | `API-E2E-01-07-final.log`, `API-E2E-01-07-first-run.log`, `API-E2E-06-mid-answer-diagnosis.log` | `journal holds question two true`; control: `program heard after release [["default","question two no switch"]]` | See the deviation above and Residual risks |
| E2E-07 | UC-002; AC-007 | Tool catalog | `runtime-account-switch-by-agent.e2e.test.ts`, with its three earlier cases | ENV-1 | Pass | `API-E2E-01-07-final.log` | `Tests 10 passed (10)` across the three files | |
| J-01 | UC-001 to 003; AC-001, 004 | Real Codex | An agent with both tools lists, switches its own runtime, answers, is written to again; a message is sent while the last answer is written | ENV-2 | Pass | `API-J-01-04-real-programs.log` | `requests so far list switch answer text+mid`; `program starts for the next message added added` | Codex declares AutoByteus's tools as a namespace loaded on demand |
| J-02 | same | Real Claude Code | same | ENV-2 | Pass | same | `tools offered to the model ... mcp__autobyteus_agent_tools__switch_agent_runtime_account`; `text+mid`; next start `added` | |
| J-03 | same | Real Grok | same, without the mid-answer message | ENV-2 | Pass | same | `requests so far list switch answer`; next start `added` | Grok calls them through `CallMcpTool` |
| J-04 | same | Real Antigravity | same, without the mid-answer message | ENV-2 | Pass | same | `requests own:list own:switch own:answer added:text` | Calls through `call_mcp_tool` |
| J-05 | UC-001, 002; AC-001, REQ-004 | A real model reading the tools | Asked in plain words what is left on every account and to change nothing; then asked to switch Codex to the account with most left | ENV-3 | Pass | `API-J-05-live-model.log` | `tool calls [... list_available_agent_runtimes]` with no switch; `4% remaining`, `88% remaining`; `Switched Codex to the account with the most remaining limit` | |
| J-06 | UC-001; AC-001, QR-001 | The real accounts of all four vendors | The tool's by-account answer for each runtime; emails and organizations masked | ENV-4 | Pass | `API-J-06-real-accounts-read.txt` | `SUMMARY claude_agent_sdk accounts 2 distinct emails 2 limits per account 2,2`; one account each for Codex, Grok, Antigravity; `the real account list unchanged: yes` | 1.5 to 6.2 s per runtime |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | BY-AGENT (list case), J-01 to J-05, J-06 | Proven | A live agent on the real accounts was not run as one piece: it would send the person's account emails to the test vault's model provider. The real accounts (J-06) and a real model (J-05) are each proven. |
| AC-002 | No | REP-03 | Proven | |
| AC-003 | Yes | BY-AGENT (listing and switch case), E2E-03, REP-04, REP-06 | Proven | A switch of the person's real accounts is not permitted: only the user can check it. |
| AC-004 | Yes | BY-AGENT, E2E-01, E2E-02, J-01 to J-04 | Proven | |
| AC-005 | Yes | E2E-04, E2E-05, BY-AGENT (turn fails at the limit, Codex), REP-07 (Claude), REP-03 | Proven | |
| AC-006 | Yes | REP-03, BY-AGENT (one refusal on the built server) | Proven | |
| AC-007 | No | REP-03, E2E-07, J-01 to J-04 | Proven | |
| AC-008 | Yes | BY-AGENT (agent without the switch), REP-03, REP-05, REP-06 | Proven | |

"BY-AGENT" is `runtime-account-switch-by-agent.e2e.test.ts`, whose three earlier cases ran with E2E-07. QR-002: its cases assert that the server's output holds no account email; committed evidence holds only invented addresses and masked ones. QR-003 (provider terms read again before a release) is delivery's.

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 92 | 96 | E2E-01 to 07, J-01 to J-06, REP-03 to 07 | A real switch of real accounts | The user's first switch |
| Changed-boundary execution directness | 92 | 97 | Built server and real Agent Tools MCP; real programs | None material | — |
| Cross-boundary integration realism and mock gap | 75 | 93 | J-01 to J-06 | Real programs ran on a scripted model; the real model ran on the AutoByteus runtime only; no vendor saw a real switch | A Claude or Codex agent on its real model, at the user's |
| Environment, configuration, identity, and fixture fidelity | 80 | 95 | J-06 (real accounts), ENV-2 | Codex, Grok, Antigravity have one real account each | A second account of each |
| Failure, edge-case, lifecycle, and recovery evidence | 94 | 95 | E2E-04 to 06, REP-03, REP-07 | A mid-answer message on a queuing runtime relies on the agent reading its journal | — |
| User-surface, browser, and desktop-shell confidence | N/A | N/A | No web, phone or desktop code changed | — | — |
| Durable regression coverage quality and relevance | 95 | 95 | E2E-01 to 07 | macOS-only cases for Antigravity | — |

- Overall post-repository confidence: 88%
- Overall final confidence: 95%
- Calculation method: average of the six applicable categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks:
  - No switch of real accounts has been made through the agent. It is the page's Switch underneath.
  - On a runtime that takes nothing into a running turn (Antigravity; Grok when its session does not accept it), a message written while the asking agent still answers starts a turn that is cut at once. It shows in the chat and is in the work journal the continued agent is told to read; no real model was observed answering it from there. Claude Code and Codex took such a message into the running turn (J-01, J-02).
  - Not checked: Windows, Linux, Intel Macs; the node-installs container test (needs Docker; installs are untouched).

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Live API`, `CLI`, `Lifecycle`
- Confidence gap or residual risk it addresses, and the expected gain: stand-ins cannot show that real programs offer the two tools and pass the results back, that a real model uses them as told, or what the real vendors answer for the person's accounts.
- Browser validation needed, and why or why not: No; no web code changed.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/runtime/runtime-management/runtime-account-switch-by-agent-members.e2e.test.ts` | Added | E2E-01 to 03 | |
| `autobyteus-server-ts/tests/e2e/runtime/runtime-management/runtime-account-switch-by-agent-timing.e2e.test.ts` | Added | E2E-04 to 06 | |
| `autobyteus-server-ts/tests/e2e/helpers/runtime-account-switch-by-agent.ts` | Added | E2E-01 to 07 | |
| `autobyteus-server-ts/tests/e2e/runtime/runtime-management/runtime-account-switch-by-agent.e2e.test.ts` | Updated: shared parts moved to the helper; one tool-catalog case | E2E-07 | |
| `autobyteus-server-ts/tests/fixtures/agent-runtimes-fake-cli.mjs` | Updated: an Antigravity `held` turn; a log of each Antigravity run's tool server | E2E-05, 06 | |

- Added or updated paths attached for proportional test-code review: `Yes`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Vendor programs (built-server cases) | Stand-in program | Deterministic accounts, limits and turns | Covered by J-01 to J-04 |
| Vendor models (J-01 to J-04) | Scripted local model | No paid inference, nothing leaves the machine | What a real model decides: J-05, on one runtime |
| Vendor accounts (all but J-06) | Invented accounts | Real ones may only be read | A real switch is untried |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Probe test files `zz-probe-*` in the server's test folder | Yes | Removed; sources kept in `evidence/probes/` | Removed |
| Test vault sharing node (port 29780) | Yes (started with the documented script) | Stopped by its process ID | Stopped |
| Temporary data folders for J-06 | Yes | Removed | Removed |
| `dist/` folders built by `test:integration:prepare` and the server build | Yes | Removed after the gates | See `API-REP-02-gates.log` |
| The user's real accounts and account list | No | Read only; checksum before and after | Unchanged |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: only the user can check a switch of the real accounts (part of AC-003)
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional test-code review)
- Notes: for delivery, name commit `ba051d7d96` (FU-002) as the code review asks.
