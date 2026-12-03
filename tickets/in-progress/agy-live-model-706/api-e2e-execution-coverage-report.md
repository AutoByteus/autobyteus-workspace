# API/E2E Execution Coverage Report — agy-live-model-706

## Round

- Investigation: `api-e2e-coverage-investigation.md`; revision record: `api-e2e-revision-record.md` (`API-REV-001`); progress log: `api-e2e-test-progress.md`.
- Round 1; trigger IR-001 (direct route, Medium/Low). Base merged since the prior round: `No`.
- Evidence: `/Users/normy/autobyteus_org/autobyteus-worktrees/agy-live-model-706/tickets/in-progress/agy-live-model-706/evidence/` (`API-*.log`, `API-summary.log`).

## Routing Classification

- `Medium` / `Low`, `Direct Low-Risk`. Output route on this result: **Fail → `/code_reviewer`** (failure origin).

## Tested Builds And Environments

| Env ID | Commit | Platform | Runtime | Settings |
| --- | --- | --- | --- | --- |
| ENV-1 | `39a8854b53` (code `8323e56037`) | macOS, node 22.21.1, agy 1.5.22 (`agy models` lists no `gemini-3.8*`; it lists `gemini-4-hydrogen-medium`) | vitest; in-process server; real `agy` on the host login (API-03 reads its model list only; API-04 stops before a conversation) | `env -i PATH HOME USER LOGNAME TMPDIR AUTOBYTEUS_TEST_VAULT=…` + gates; runner refuses above a load of 40; loads 11.20–16.07 |

## Cases

| Case ID | Criteria | Command Or Steps | Result | Evidence | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-001, AC-004 | `vitest run tests/unit/e2e-helpers/agy-live-model.test.ts` | Pass | `API-01-unit.log` | `Tests  7 passed (7)` | — |
| API-02 | AC-006 | `RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<fixture> vitest run tests/e2e/runtime/agy-unoffered-model-user-view.e2e.test.ts` | Pass | `API-02-uv-scripted.log` | `Tests  2 passed (2)` | — |
| API-03 | AC-003 | `RUN_AGY_BACKGROUND_E2E=1 AGY_E2E_MODEL=gemini-3.8-flash-high vitest run tests/e2e/runtime/agy-background-task-live.e2e.test.ts` | Pass (the expected red at the preflight) | `API-03-red-retired.log` | `Error: The live AGY model 'gemini-3.8-flash-high' is not offered by the installed agy (offered: gemini-4-carbon-high, …)`; `Tests  3 skipped`; no run created | — |
| API-04 | AC-002, REQ-002 (F-01) | `AGY_LIVE=1 vitest run tests/unit/agent-execution/backends/antigravity/agy-restore-live.test.ts` | **Fail** | `API-04-unit-live-retired.log` | `Error: AGY_MODEL_UNAVAILABLE: gemini-3.8-flash-low` (1.2 s, before any conversation) | a live `agy` path not moved to the shared model |
| API-05 | AC-002, REQ-001 | `git grep` for `gemini-3.8-flash`, `AGY_LIVE`, `AGY_E2E_TOOL_MODEL`, `TPS_LIVE_AGY_` | **Fail** (F-01) | investigation, "Review Findings" | four `AGY_LIVE` unit tests with `gemini-3.8-flash-low`; `agy-image-input-live` reads `AGY_LIVE_MODEL` as a second override | the other remaining hits are scripted, historical or Gemini API, as classified |
| API-R1 | AC-005, AC-007, AC-008, AC-009, AC-010 | IMP-typecheck, IMP-dlc-copy-notes, IMP-green-context-files, IMP-green-background-task, IMP-green-delegated, IMP-base-context-files, IMP-sample-background-task-red | Reused | (handoff) | (handoff) | the code is unchanged since they ran |
| API-06 | AC-005, AC-009, AC-010 (repeat samples) | `agy-context-files-live`, `agy-background-task-live`, 701 `agy-delegated-background-task` | Next Round | — | — | the F-01 fix does not touch them; they run in the round that can pass |

## Failure F-01: four live AGY tests still run on the retired model

- **REQ-002:** "Every suite path that runs the real `agy` uses the constant; no suite hard-codes an AGY model name…". **REQ-001:** override `AGY_E2E_MODEL` only.
- **Observed:**
  - `tests/unit/agent-execution/backends/antigravity/agy-production-live.test.ts` (`:27`, `:77`), `agy-restore-live.test.ts` (`:45`) and `agy-mcp-team-live.test.ts` (`:46`) hard-code `gemini-3.8-flash-low`.
  - `agy-image-input-live.test.ts` (`:67`) uses `process.env["AGY_LIVE_MODEL"] ?? "gemini-3.8-flash-low"`.
  - All four run the real `agy` under `AGY_LIVE=1` (`it.skipIf(process.env.AGY_LIVE !== "1")`), the live check that `docs/modules/antigravity_cli_runtime.md:192` documents.
- **Run (API-04):** `agy-restore-live` with `AGY_LIVE=1` fails at once: `AGY_MODEL_UNAVAILABLE: gemini-3.8-flash-low`. `agy models` offers no 3.8 model.
- **Why it was missed:** the handoff's AC-002 classification files these under "Historical data: … unit tests". They are live paths, not stored data.
- **Suggested fix (for the owner):**
  - Move the four to `AGY_LIVE_MODEL` with `requireOfferedAgyModel()`; with no server, the helper already uses the product's own `agy models` reader.
  - Drop the `AGY_LIVE_MODEL` environment name.
  - List them as live in the handoff's classification.
  - A green `AGY_LIVE=1` run of one of them belongs with the samples.
- **Preliminary classification:** `Local Fix` (test code, this ticket's REQ-002). Owner: implementation engineer, after failure-origin review.

## Acceptance-Criteria Proof

| Criterion | Critical | Proven By | Result |
| --- | --- | --- | --- |
| AC-001 | Yes | API-01, API-05 | Not met while `AGY_LIVE_MODEL` remains a second override name (F-01) |
| AC-002 | Yes | API-04, API-05 | **Not met (F-01)** |
| AC-003 | Yes | API-03 | Proven |
| AC-004 | Yes | API-01, IMP-green-delegated | Proven |
| AC-005, AC-009, AC-010 | Yes | IMP greens (reused) | Reused; repeats are Next Round |
| AC-006 | Yes | API-02, IMP-dlc-copy-notes | Proven |
| AC-007 | Yes | evidence headers | Proven (load bound, `env -i`) |
| AC-008 | Yes | IMP-typecheck | Reused |

## Validation Confidence Scorecard (Mandatory)

| Category | Final |
| --- | --- |
| requirement and AC proof | 70% (AC-002 fails) |
| changed-boundary directness | 90% |
| integration realism | 92% |
| environment fidelity | 93% |
| failure and recovery evidence | 92% |
| user surface | N/A |
| durable regression quality | 75% (four live tests broken on the retired model) |

- Overall: 85.3%. Categories below 90%: yes. Target met: no.

## Broader Validation Decision

- `Not Required` this round. The live samples come in the next round.

## Durable Coverage Changed In The Codebase

- None by API/E2E.

## Temporary Methods And Cleanup

- The runner script `/tmp/api706-run.sh` was removed. API-03 and API-04 created no AGY conversation: both failed before a run.

## Latest Authoritative Result

- Result: **`Fail`**. Failing: API-04, API-05 / AC-002 (and AC-001's single override name).
- Preliminary classification: `Local Fix`. Next recipient: `/code_reviewer`.
- Release only on the founder's word.
