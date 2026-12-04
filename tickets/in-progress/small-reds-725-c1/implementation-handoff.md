# Implementation handoff: autobyteus-725 C1, phase C-2 (the idle-timer owner)

Author: implementation engineer, 2026-12-04.
- Branch `codex/small-reds-725-c1`, fast-forwarded onto `origin/personal` @ `cfd111ac9a` (beta.10's record).
- Classification carried: `Medium` / `High` (DEC-C4); architecture review ARCH-REV-001 Pass. Build approved (SR-010).
- Release: beta soak, not the stable (DEC-C5).

## What changed (product)

| File | Change |
| --- | --- |
| `src/agent-collaboration/execution/task/task-execution-idle-shutdown-schedule.ts` | **The one idle policy.** Public: `start(reference)`, `observeStatus(reference, key, status)`, `observeTaskEnded(reference)`, `dispose()`. `arm` and `cancel` are now private. New `IdleShutdownFireOutcome = "shut_down" \| "not_quiet" \| "not_applicable" \| "failed"`. `onFire` returns it; a throw or rejection is logged and counts as `failed`. Rules are in "The policy" below. Arming still replaces the pending timer. |
| `src/standalone-agent-run-root/services/delegated-run-idle-shutdown.ts` | Maps the run's events: `AGENT_STATUS` → `observeStatus` (key = the run's ID); `BACKGROUND_TASK_UPDATED` not running → `observeTaskEnded`. `watch` → `start`. The fire answers: inactive or disposed → `not_applicable`; no preparation → `not_quiet`; accepted → `shut_down`; refused → `failed` (warned). `runInGate` is now generic (`<T>`), so the gate returns the answer; the root's call site is unchanged. The schedule survives an idle shutdown, and a restored run's watch starts it afresh. |
| `src/agent-team-execution/services/delegated-team-idle-shutdown.ts` | Maps member events (key = the member's run ID) the same way. Starts at construction; the fire is `shutDownIfQuiet()`. |
| `src/agent-team-execution/domain/root-team-run.ts` | `shutDownIfQuiet(): Promise<IdleShutdownFireOutcome>` replaces the ambiguous boolean: stopping or not admitting → `not_applicable`; not prepared → `not_quiet`; terminate accepted → `shut_down`; else `failed`. Its only caller is the Team idle owner (searched `src` and `tests`). |

### The policy

| Signal | Effect |
| --- | --- |
| `start` | Forget the statuses seen, then arm. |
| A status INTO quiet (idle, offline, error) from running, initializing or not yet seen, per key | Arm. |
| Quiet after quiet for the same key | Nothing. |
| Running or initializing | Cancel. |
| A task ended | Arm. |
| Fire → `not_quiet` | Re-arm only when no signal armed or cancelled during the fire. |
| Fire → `shut_down`, `not_applicable` or `failed` | Nothing. |

Vocabulary: code and comments say "delegated run" and "delegated Team run" (AR-004).

## Tests changed

- **Rule tests (Round C's), red first.** The four `it.fails` cases are plain `it` again. On today's code before the change:
  **4 failed / 12 passed**, the four expected (`evidence/unit/IMP-C1-01-rules-red-first.log`).
- **New cases:**
  - rule 3 with a signal during the fire: running keeps the timer cancelled; a quiet change or task end stands, with no
    second timer;
  - `failed` (refused / not accepted);
  - rejected fire, and a closed root gate (agent);
  - `not_applicable` (inactive run, or the Team already stopping);
  - a restored run's watch starts afresh;
  - a disposed schedule ignores a late `not_quiet` answer and every signal.
- The "copy" vocabulary is gone from both rule files.
- `tests/unit/remote-collaboration/remote-child-output-projection.test.ts`: its Team fake answers `"not_quiet"`, not
  `false` (the interface change).
- `tests/e2e/runtime/mixed-task-delegation-approval-and-team.e2e.test.ts` (DEC-C9, SR-011; FU-C1-001): UC-003 reads the
  coordinator's conversation with 688's pattern: `agentRunHistoryPage(agentRunId, root: { kind: "agent_team", runId })
  { conversation: frames }` and `historyEntriesOfFrames`. Before, it used the removed `getTeamMemberRunProjection`.
  Test-only; assertions unchanged. The two message-sender files already use the alias, so FU-C1-001 is corrected and
  nothing goes to D8.

## Validation (all started at a 1-minute load ≤ 40, through the guard runner, one at a time)

| Check | Result | Evidence |
| --- | --- | --- |
| Rule files, owner test, projection test | **30/30 PASS** | `evidence/unit/IMP-C1-02` |
| `pnpm -C autobyteus-server-ts typecheck` | **PASS**: production 0 errors; test files at their per-file baseline. The gate fails any new test-file error, so the touched tests have none. | `evidence/unit/IMP-C1-03` |
| Unit folders `standalone-agent-run-root`, `agent-team-execution`, `agent-collaboration`, `remote-collaboration`, plus `tests/architecture` | **173 files, 1215/1215 PASS** | `evidence/unit/IMP-C1-04` |
| Scripted `task-copy-idle-lifetime` (Agent, Team, Org roots; AGY scripted) | **PASS**, 167 s | `evidence/e2e/IMP-C1-05` |
| 701 Claude gate (`claude-delegated-background-task`) | **PASS**. quiet→offline 60.6 s (grace 60 s; window 58-75 s) | `evidence/live/IMP-C1-07` |
| 701 AGY gate (`agy-delegated-background-task`), run 1 | **FAIL, not C1** (see below) | `evidence/live/IMP-C1-08` |
| 701 AGY gate, rerun | **PASS**. Task end→offline 60.3 s, model `gemini-4-hydrogen-medium` | `evidence/live/IMP-C1-09` |
| 702 `mixed-task-delegation` (Claude) | **2/2 PASS** (UC-001, UC-004); Codex/DeepSeek skipped | `evidence/live/IMP-C1-10` |
| 702 `mixed-task-delegation-approval-and-team` (Claude) | UC-002 **PASS**; UC-003 **FAIL on a removed query**, a base red (FU-C1-001) | `evidence/live/IMP-C1-11` |
| UC-003 rerun after the DEC-C9 fix (Claude, `-t "UC-003"`) | **PASS**, 157 s. The Team idled out as a whole twice: quiet→offline **61.3 s** (members' offline spread 0.8 s), then **60.6 s**. The coordinator woke 4.0 s after the delegator's message; the grandchild's message reached it after 6.1 s. The relay to the delegator was not made; it is recorded, not required. All members ran on `claude_agent_sdk`. | `evidence/live/IMP-C1-12` (+ receipt) |
| Typecheck after the UC-003 edit | **PASS**: production 0; test files at baseline 925 | `evidence/unit/IMP-C1-13` |

- **Observation, not a C1 cause: AGY gate run 1 hung** (`evidence/live/IMP-C1-08`): a follow-up turn never completed,
  and the run was not shut down. The copy went idle with its 180 s daemon running (09:38:47). The follow-up came 75 s later (past
  the 60 s grace), and the copy was not shut down. The follow-up turn started (`running`) but AGY never completed it
  within 180 s; the daemon ended meanwhile (09:41:42).
  - The idle schedule touched the run exactly as the old code did up to then: one not-quiet fire, refused by the
    running-task guard. Its new re-arm was cancelled by the turn's `initializing`, and no fire happened during the
    follow-up turn.
  - Not a product surprise. The rerun passed.
- **The task-end arm is now explicit.** Quiet after quiet no longer re-arms, so the live 60.3 s task end→offline on AGY
  (and the scripted lifetime suite) shows that `observeTaskEnded` keeps AC-004's timing.
- **Observed, not failing:** in 702 UC-001/UC-004, a `TOOL_LIST_UPDATE_APPLY_FAILED … Claude run MCP admission is
  closed` line at the copy's idle shutdown. The suite passed. Whether it also shows on the base is not checked.
- **Not run:** the two-server file (optional; not edited here, per autobyteus-16). Codex/DeepSeek variants of 702
  (Codex needs the user's `~/.codex` login; not needed).
- **Live runs used:** the vault's Anthropic key (api-key mode) and the host AGY login, which added two delegated AGY
  conversations (runs 1 and 2) to the agy history.

## Risks for review

- Earlier shutdown than before where idle-time events used to restart the countdown (accepted in the design's Risks).
- A brand-new key's first quiet status arms (counts as a change into quiet), so a member first seen idle restarts the
  grace period. This never shuts a run down earlier.
