# API/E2E Execution Coverage Report — mixed-delegation-gate-702

## Round

- Coverage investigation: `tickets/in-progress/mixed-delegation-gate-702/api-e2e-coverage-investigation.md`
- Revision record: `api-e2e-revision-record.md`, `API-REV-001`; progress log: `api-e2e-test-progress.md`
- Round and trigger: round 1; IR-002 (direct route, Medium/Low)
- Base merged since the prior round: `No`
- Deviations from the plan: none. Three runs were deferred by the load bound and then ran in order.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/mixed-delegation-gate-702/tickets/in-progress/mixed-delegation-gate-702/evidence/` (`API-*.log`, `API-*-receipts/`, `API-summary.log`)

## Routing Classification

- Task size `Medium`, architectural risk `Low`, input route `Direct Low-Risk`, successful-output route `Delivery`.
- Test-code review: `Not Required — direct low-risk route`.

## Tested Builds And Environments

| Env ID | Commit | Platform | Runtime | Settings |
| --- | --- | --- | --- | --- |
| ENV-1 | `221d91f2ed` (code `c85c60874a`; only `tickets/` changed since) | macOS Darwin 25.5.0, node 22.21.1 | in-process Studio server; the delegator is Claude haiku (api-key mode, test vault, throwaway `CLAUDE_CONFIG_DIR`); copies on Claude haiku and on AutoByteus with DeepSeek `deepseek-v4-flash` (test vault) | `env -i PATH HOME USER LOGNAME TMPDIR AUTOBYTEUS_TEST_VAULT=$HOME/.autobyteus-test/vault` + gate + `MIXED_DELEGATION_E2E_EVIDENCE_DIR`/`DELEGATED_BACKGROUND_E2E_EVIDENCE_DIR`; the runner refuses above a 1-minute load of 40 (701 DEC-005), with `uptime` before and after in each log header |

## Cases

| Case ID | Criteria | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | 701 AC-001, AC-004, AC-005 after the helper change (SR-002) | `RUN_CLAUDE_E2E=1 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/runtime/claude-delegated-background-task.e2e.test.ts --no-watch` | ENV-1, load 34.90 → 36.51 | Pass | `API-01-701-claude-gate.log`, `-receipts/` | `Tests  1 passed (1)`; `"outcome": "report"`, `"idleToOutcomeMs": 90517`, `"quietToOfflineMs": 60609`, marker `done` | AGY gate not run: see Notes below |
| API-02 | AC-001..AC-004, AC-008 (Claude) | `RUN_CLAUDE_E2E=1 … mixed-task-delegation.e2e.test.ts` | ENV-1, load 36.51 → 61.04 | Pass | `API-02-file1-claude.log`, `-receipts/` | `Tests  2 passed \| 4 skipped (6)`. UC-001: `quietToOfflineMs` 60500, `wokenByUnrelated: []`, refusal `TOOL_EXECUTION_FAILED` with `TARGET_AGENT_RUN_NOT_ACTIVE`, `RECALLED RECALL_CLAUDE_…` 3.5 s after the delegator's send. UC-004: `changedByStop: []`, `quietToOfflineMs` 60502, woken 5.3 s | — |
| API-03 | AC-005, AC-006, AC-007 (Claude) | `RUN_CLAUDE_E2E=1 … mixed-task-delegation-approval-and-team.e2e.test.ts` | ENV-1, load 27.07 → 33.86 (refused at 61 earlier) | Pass | `API-03-file2-claude.log`, `-receipts/` | `Tests  2 passed \| 2 skipped (4)`. UC-002: `approvalTool: Write`, `heldMs` 75139, `statusesWhileWaiting: []`, reply 983 ms after approval. UC-003: first `quietToOfflineMs` 61037 / spread 499, second 60499 / 0; `RECALLED RECALL_TEAM_…`; grandchild message in the coordinator's conversation after 5075 ms; `coordinatorWoke` `initializing@2710` | — |
| API-04a | AC-001..AC-004, AC-008 (AutoByteus) | `RUN_DEEPSEEK_E2E=1 … mixed-task-delegation.e2e.test.ts` | ENV-1, load 33.86 → 13.89 | Pass | `API-04a-file1-autobyteus.log`, `-receipts/` | `2 passed \| 4 skipped`; `copyRuntimeKind autobyteus`, `deepseek-v4-flash`; UC-001 60017 ms, refused, woken 2.6 s with the recall code; UC-004 `changedByStop: []`, 60016 ms, woken 4.4 s | — |
| API-04b | AC-005 (AutoByteus) | `RUN_DEEPSEEK_E2E=1 … mixed-task-delegation-approval-and-team.e2e.test.ts -t UC-002` | ENV-1, load 13.89 → 13.85 | Pass | `API-04b-file2-uc002-autobyteus.log`, `-receipts/` | `1 passed \| 3 skipped`; `approvalTool: search_tools`, `heldMs` 75078, `statusesWhileWaiting: []`, `copyLaunchAutoExecuteTools: false` | — |
| API-R1 | AC-001..005, AC-008 (Codex); AC-010; typecheck (AC-012) | IMP-07, IMP-10 (Codex); IMP-14, IMP-15, IMP-19, IMP-20 (mutation reds); IMP-16..18 (M-C finding, DEC-007); IMP-01 | — | Reused | (handoff) | (handoff) | These still hold: the code is unchanged since `c85c60874a` (`git diff --name-only c85c60874a HEAD` lists only `tickets/`). A Codex rerun would use the user's ChatGPT quota through the host login; the rules under test are server code, rerun here on two runtimes |
| API-05 | AC-009, AC-012, QR-002 | review | — | Pass | investigation, "Review Findings" | AC-009 table reasoned; assertions match AC-002..008; file sizes 154/225/155/325; doc correct; Codex gate refuses `~/.codex`; credential scan of `evidence/API-*` empty | — |

Notes:
- **701's AGY gate (SR-002 asks for a judgement): no run needed.**
  - For an Agent copy the helper's order is unchanged (delegator connected, then `/ws/run-status`, the copy found, its stream connected, then subscribed).
  - The AGY gate uses only Agent-copy paths (`copyFrames`, `copyTasks`, `readTaskView`, `sendToCopy`, `copyStatuses`). Those are runtime-independent and were exercised here by API-01 and UC-001/UC-004 on two runtimes.
  - A run would add a conversation to the user's agy history for no path left unexercised.

## Acceptance-Criteria Proof

| Criterion | Critical | Proven By | Result |
| --- | --- | --- | --- |
| AC-001 | Yes | every live case (the helper checks the tree row, the delegator and the runtime) | Proven |
| AC-002, AC-003, AC-004 | Yes | API-02, API-04a; IMP-07 (Codex) | Proven on Claude and AutoByteus (two greens each); Codex reused |
| AC-005 | Yes | API-03, API-04b; IMP-10 (Codex) | Proven |
| AC-006, AC-007 | Yes | API-03 (+ IMP-06) | Proven on Claude (the only runtime, by design) |
| AC-008 | Yes | API-02, API-04a; IMP-07 | Proven |
| AC-009 | Yes | API-05 | Proven |
| AC-010 | Yes | API-R1 (M-A, M-B, M-D, M-E red; UC-002 per DEC-007) | Reused |
| AC-011 (verdict) | Yes | all of the above | Claude, Codex, AutoByteus (DeepSeek): **works**. LM Studio: not run (DEC-002: needs the owner's OK to load `qwen3.6-35b-a3b` just in time and unload it after) |
| AC-012 | Yes | API-05, IMP-01 | Proven |

## Validation Confidence Scorecard (Mandatory)

| Category | Final | Supports / Residual |
| --- | --- | --- |
| requirement and AC proof | 95% | every AC proven; Codex reused (one green per case) |
| changed-boundary directness | 95% | the live suite on two runtimes plus the 701 gate |
| integration realism | 95% | real CLIs, real server, real idle shutdown, approvals, Team copy |
| environment fidelity | 95% | load bound kept; vault; no user config touched |
| failure and recovery evidence | 92% | mutation reds reused; UC-002's ability to fail rests on DEC-007 (base red by reading and the `offline` read) |
| user surface | N/A | no UI |
| durable regression quality | 93% | model-compliance dependence (exact calls), noted in the handoff's Known Risks |

- Overall: **94.2%** (simple average of the six applicable scores). No category is below 90%, and every critical criterion is proven. The 95% target is missed by the reused Codex and mutation evidence.

## Broader Validation Decision (Mandatory)

- `Not Required`: the suite is the live system validation.

## Durable Coverage Changed In The Codebase

- None by API/E2E.

## Temporary Methods And Cleanup

| Item | Result |
| --- | --- |
| temp data roots, runs, definitions | removed by each file's `afterAll` and the helper's `close` |
| runner scripts `/tmp/api702-*.sh` | removed |

## Latest Authoritative Result

- Result: `Pass`
- Not proven or accepted as unverified risk: none. LM Studio is "not run" per DEC-002 (AC-011 names it).
- Evidence decisions requested: None
- Next recipient: `/delivery_engineer`
- Notes: FU-001 (not urgent) is in `follow-ups.md`. Release only on the founder's word.
