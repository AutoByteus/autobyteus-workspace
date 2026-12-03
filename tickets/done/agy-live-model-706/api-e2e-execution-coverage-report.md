# API/E2E Execution Coverage Report — agy-live-model-706

## Latest Round (API-REV-002, round 2) — authoritative

- Trigger: IR-002, the Local Fix for CRR-001 CR-001, plus autobyteus-716 and autobyteus-717 placed in this branch (SR-004, SR-005). SR-006/DEC-009 makes `agy-restore-live`'s last step the reproduction of product defect autobyteus-718.
- Code: `d6cfc028fa`, `541993d75e`, `f3300473c8`, `c2e01a1a5b`, `8f14c009f1`, `a683b7be84`, `5d93e52c86`; documents `e1233274a7`. No product source change.
- Routing: Medium / Low, direct. Successful-output route: `/delivery_engineer`. Test-code review: `Not Required — direct low-risk route`.
- Base merged since the prior round: `No`.
- Evidence: `evidence/API-04r2-*`, `API-06a-*`, `API-06b-*`, `API-06c-*` (with `-receipts/`), `API-summary.log`. Every live run started at a load of 40 or less (refusals are logged).

**Review of IR-002 (no assertion changed):**
- The four `AGY_LIVE=1` tests take `AGY_LIVE_MODEL`, with `requireOfferedAgyModel()` in `beforeAll` (the product's `agy models` reader). `agy-image-input-live`'s `AGY_LIVE_MODEL` environment read is gone.
- 716 releases the run's Agent Tools session after each stop and after the expected failed restore, as the run manager does.
- 717:
  - the image counts as opened under `view_file` or the CLI's own alias `read_file`;
  - the evidence path is now a temp or `AGY_LIVE_EVIDENCE_DIR` folder;
  - `agy-mcp-team-live` installs a process `SendMessageToDispatcher`. The stub router and tree back only the not-found fallback (`send-message-to-dispatcher.ts:96-120`), so the marker still travels the real MCP `send_message_to` to the member's own `deliver`.
- **AC-002 regrep:** every remaining `gemini-3.8-flash` hit in a live-named file runs the fixture CLI: `projects/project-task-{comments,parts}-live`, `runtime-switch-members-live`, `search-memory-default-tool-live`, `sandbox-live`. The other hits are the Gemini API suites (FU-001). No `AGY_LIVE_MODEL` environment read remains.

| Case ID | Criteria | Command | Env | Result | Evidence | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| API-04 (round 2) | AC-002, AC-011 (716); 718 reproduction | `AGY_LIVE=1 vitest run tests/unit/agent-execution/backends/antigravity/agy-restore-live.test.ts` | load 33.25 | Expected red at the 718 step | `API-04r2-restore-live.log` | `expected [Function] to throw error matching /AGY_CONVERSATION_ID_CONFLICT\|AGY_STARTUP_TIMEOUT/ but got 'AGY_STREAM_BEFORE_INIT'` at `:99` (the line marked for autobyteus-718) | Every earlier step of the test passes, including the restore that 716's release fixed (round 1's `already active` is gone). The red is autobyteus-718's by DEC-009 |
| API-06a | AC-005, AC-009 | `RUN_AGY_CONTEXT_FILES_E2E=1 … agy-context-files-live.e2e.test.ts` | load 37.71 → 43.43 | Pass | `API-06a-context-files.log` | `Tests  3 passed (3)` (LIVE-CF-001..003) | repeat after IMP-green-context-files |
| API-06b | AC-005, AC-010 | `RUN_AGY_BACKGROUND_E2E=1 … agy-background-task-live.e2e.test.ts` | load 13.37 → 35.81 | Pass | `API-06b-background-task.log` | `Tests  3 passed (3)`: SCN-001, SCN-002 (342.6 s), Stop | repeat after IMP-green-background-task |
| API-06c | AC-004, AC-005 | `RUN_AGY_BACKGROUND_E2E=1 RUN_CLAUDE_E2E=1 … agy-delegated-background-task.e2e.test.ts` | load 35.81 → 27.65 | Pass | `API-06c-701-gate.log`, `-receipts/` | `copyRuntimeKind antigravity_cli`, `agyModel gemini-4-hydrogen-medium`, `launchToTaskEndMs` 184635, `taskEndToOfflineMs` 60181, pid `10003` throughout, `ALIVE` | the copy goes through `expectAgyLaunch` |
| API-R2 | AC-003 (four tests' preflight), AC-008, CR-001 greens, 717 greens | IMP-unit-live-red, IMP-typecheck-ir002, IMP-unit-live-production-green, IMP-717-image-input-green, IMP-unit-live-mcp-team-green | — | Reused | (handoff) | — | ran on the final code of each file |
| API-01..03 (round 1) | AC-001, AC-003, AC-006 | — | — | Reused (still hold) | round 1 | — | the helper and the user-view suite are unchanged since |

**Acceptance (round 2):**
- AC-001, AC-002: Proven (one override; every live path on the shared model).
- AC-003, AC-004, AC-006, AC-007, AC-008: Proven.
- AC-005, AC-009, AC-010: Proven, each sample green twice.
- AC-011: 716 proven (the restore steps pass); the last step is autobyteus-718's, per DEC-009.
- AC-012: 717 proven (reused greens).

**Scorecard (final):**

| Category | Score |
| --- | --- |
| requirement proof | 95% |
| boundary directness | 95% |
| realism | 95% |
| environment | 95% |
| failure and recovery | 93% |
| user surface | N/A |
| durable regression | 93% (`agy-restore-live` stays red until 718) |

The average is **94.3%**. No category is below 90%, and every critical criterion is proven or owned by the product Task by decision.

**Broader validation:** `Not Required`. **Durable coverage changed by API/E2E:** none.

**Cleanup:** the runner scripts were removed. The live runs added about seven conversations to the user's agy history (REQ-006 accepts this).

**Latest Authoritative Result: `Pass`.** Next recipient: `/delivery_engineer`. The known red is `agy-restore-live:99` until autobyteus-718. Release only on the founder's word.

---

## Round 1 (API-REV-001) — superseded, kept for the record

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
