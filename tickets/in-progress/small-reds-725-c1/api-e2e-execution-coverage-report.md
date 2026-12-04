# API/E2E Execution Coverage Report — autobyteus-725 C1, phase C-2 (small-reds-725-c1)

## Round

- Investigation: `api-e2e-coverage-investigation.md`; record: `api-e2e-revision-record.md` (`API-REV-001`); progress: `api-e2e-test-progress.md`.
- Round 1; commit `10ac5c086b` on `cfd111ac9a`. Base merged since the prior round: `No`.
- Evidence: `/Users/normy/autobyteus_org/autobyteus-worktrees/small-reds-725-c1/tickets/in-progress/small-reds-725-c1/evidence/api/` (`API-*.log`, `-receipts/`, `API-summary.log`; files over 500 KB gzipped). The implementation's evidence is in `unit/`, `e2e/` and `live/`.

## Routing Classification

- `Medium` / `High` (DEC-C4); architecture review ARCH-REV-001 and code review CRR-001 passed. Output on Pass: `/code_reviewer` for proportional test-code review. API/E2E changed no test code; the implementation's test changes were in CRR-001's scope.

## Tested Builds And Environments

| Env ID | Commit | Platform | Runtime | Settings |
| --- | --- | --- | --- | --- |
| ENV-1 | `10ac5c086b` (`dist` at 10:34, no newer `src`, holds `observeTaskEnded`) | macOS, node 22 | vitest in-process; built servers for the two-server file (scripted AGY); live Claude haiku (vault, api-key, throwaway config) | `env -i` allowlist + gates; evidence dirs; runner bound 40 for live and scripted (701 DEC-005); the two-server file started at 31.09 (see API-05 Notes) |

## Cases

| Case ID | Criteria | Command | Env / Load | Result | Evidence | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | REQ-C1 rules, owner | `vitest run` the two `*-idle-shutdown-rules.test.ts` + `delegated-run-idle-shutdown.test.ts` | 30.23 | Pass | `API-01-idle-units.log` | `Tests  29 passed (29)` | no `it.fails` left (grep) |
| API-02 | REQ-C1 / AC-004 timing; Agent, Team, Org roots | `RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<fixture> vitest run tests/e2e/projects/task-copy-idle-lifetime.e2e.test.ts` (throwaway HOME) | 30.45 | Pass | `API-02-idle-lifetime.log`, `-receipts/` | `1 passed`; quiet copies 60025 / 60029 / 60037 ms; Agent-copy task end → offline 60135 / 60134 / 60131 ms; Team-copy 60122 / 60127 / 60134 ms; DONE stop 188–204 ms | the explicit task-end arm keeps "one grace period after the task's end" on agents and Teams |
| API-03 | live agent (701) | `RUN_CLAUDE_E2E=1 … claude-delegated-background-task.e2e.test.ts` | 32.12 | Pass | `API-03-claude-gate.log`, `-receipts/` | `outcome report`, `idleToOutcomeMs` 90487, `quietToOfflineMs` 60572, marker `done` | — |
| API-04 | live Team copy (702 UC-003) | `RUN_CLAUDE_E2E=1 … mixed-task-delegation-approval-and-team.e2e.test.ts -t UC-003` | 27.31 | Pass | `API-04-uc003-team.log`, `-receipts/` | first idle-out `quietToOfflineMs` 61042, spread 524 ms; second 60629, spread 0; woken 4.2 s; grandchild 5.1 s | — |
| API-05 | REQ-C2 (RC-12) and regression of the remote idle path | `RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<fixture> vitest run tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts` (after `test:integration:prepare`) | start 31.09, 5-minute average 27–31, end 16.30 | Pass | `API-05-two-server.log`, `-receipts/` (all servers' logs, receipt), `API-05a-integration-prepare.log` | `Tests  61 passed (61)`; `✓ RC-12 … 151610ms`; RC-25, RC-13 green | Started in the (20, 40] band, as the design's Validation Plan asks ("under load, the run that failed before is expected to pass with rule 3"); DEC-C8 never reached that band. Earlier refused at 26.33 and 40.56 under the ≤ 20 bound. The schedule logs no re-arms, so rule 3 firing is not observed directly: evidence for the candidate, not proof |
| API-R1 | typecheck, unit folders, 701 AGY gate, 702 file 1 | IMP-C1-03, -04, -09, -10, -13 | — | Reused | (handoff) | typecheck at baseline; 1215/1215; AGY task end → offline 60.3 s; 702 2/2 | same commit |

## Acceptance-Criteria Proof

| Criterion | Critical | Proven By | Result |
| --- | --- | --- | --- |
| REQ-C1 (one idle policy: quiet after quiet does not re-arm; task end arms; not-quiet fire re-arms) | Yes | API-01, API-02, API-03, API-04, API-R1 | Proven |
| AC-004 (one grace period after a task's end) on agents and Teams | Yes | API-02 (60.1 s on all three roots), API-R1 (AGY 60.3 s) | Proven |
| REQ-C2 (RC-12) | Yes (evidence) | API-05 | RC-12 green at moderate load, where it failed before: evidence for rule 3, not proof (DEC-C8) |
| Remote idle path, no regression | Yes | API-05 | Proven (61/61) |

## Validation Confidence Scorecard (Mandatory)

| Category | Final |
| --- | --- |
| requirement proof | 95% |
| boundary directness | 95% |
| realism | 95% |
| environment | 94% |
| failure and recovery | 92% (rule 3's firing not observed; one RC-12 run under load) |
| user surface | N/A |
| durable regression | 94% |

- Overall: **94.2%**. No category is below 90%, and every critical criterion is proven or recorded as decided evidence. A beta soak follows (DEC-C5).

## Broader Validation Decision

- `Not Required` beyond the above: unit, scripted, live and two-server runs cover the changed boundary on agents, Teams, local and remote.

## Durable Coverage Changed In The Codebase

- None by API/E2E.

## Cleanup

- The runner and throwaway HOMEs were removed. The `test:integration:prepare` outputs (`applications/brief-studio/dist`) are untracked build output.

## Latest Authoritative Result

- Result: `Pass`. Next: `/code_reviewer` (proportional test-code review; High risk). Release: beta soak only, on the founder's word.
