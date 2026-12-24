# Implementation Handoff

**Result of IR-001: `Design Impact`.** Steps 1 to 3 of the design are built and committed. Step 4 (ACP and Grok) is built as designed but fails, because one rule of the design does not match what Grok sends. Step 5 (docs) and the final checks are not done. Nothing is ready for code review.

## The Design Impact

**Rule (design spec, `AcpTurnPrompts` and the file mapping; data contract `prompt_running.startedBy`):** a prompt Grok announces with a `remote-turn-` id is `resent_message`, the prompt it runs for a message that missed the turn. It opens no turn, shows no notice and uses up one expected resent message.

**What Grok does:** it announces its own wake-ups (a background command ended, a goal continues) as `remote-turn-<uuid>` too, in `_x.ai/queue/changed`. Only the later frames carry the real prefix (`task-completed-…`, `notifications-goal-…`). So the designed rule classifies every wake as a resent message: no new turn opens and no note shows.

**Evidence:** `evidence/IMP-DI1-grok-remote-turn-ids.log`.

- A: with the rule, 13 of the 22 replay tests in `acp-grok-turn-replay.test.ts` fail (tests of autobyteus-882 and 884, existing behavior).
- B: with only that line changed back to `"agent"`, all 22 pass.
- C: in this ticket's own probe log `grok-both.log` 52.8, a background command's wake is announced as `remote-turn-f5693c7b…` and ends as `task-completed-…#f5693c7b…`. The six messages that missed a turn (other logs) both start and end as `remote-turn-`.
- D: the committed autobyteus-882 recordings show the same for commands and goals. They also show **empty wakes** that start *and end* as `remote-turn-`, with no note.

**What it means:** the announcement cannot tell a resent message from a wake. The end id can, except for an empty wake. Changing this changes the data contract and the turn rules (DS-007), so it is the design's call. `UC-012`, `UC-009` on Grok and `AC-009` depend on it.

**Options (not built):**

- **A, recommended: decide at the end.** `prompt_running` says only client or agent, as today. `prompt_completed` says whether the end id is `remote-turn-`; `AcpTurnPrompts` counts an expected resent message down on that end. While one is expected, a wake runs inside the turn (as design walk UC-012 already accepts) and ends with its real prefix, so it does not count.
  - Notice: a resent prompt's `queue/changed` sometimes carries `runningText` = the user's message (`review-grok-two-cancel.log` 12.0), and the notice builder turns any text into a system notice. So drop a notice whose text is the `resentText` of the `runs_next` settlement, which `message_settled` would then carry.
  - Residual risk: an empty wake queued ahead of the resent prompt is counted as it. The turn then ends early and the message is answered in a turn Grok opens. Nothing is lost or repeated. It needs a goal's empty wake in the short gap after a turn that missed a message.
- **B: decide by order** (the next non-client prompt after `runs_next` is the resent one). Wrong whenever a wake is queued first, so worse than A.

A fact A rests on that is not proven beyond the recordings: every resent prompt ends as `remote-turn-` (6 of 6 in this ticket's Grok 2.0.25 probes).

## Upstream Artifact Package

Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-925-message-to-busy-agent/tickets/in-progress/autobyteus-925-message-to-busy-agent/`

- Upstream review applicability and handoff-rule result: independent architecture review selected (Large, High); Pass, ARCH-REV-003.
- Requirements doc: `requirements-doc.md` (approved at SR-003)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md` (SR-004)
- Supplemental task artifacts: `probes/`, `evidence/`, `solution-handoff.md`, `follow-ups.md`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: `N/A`

## Current Implementation Summary

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-003`, `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review / API/E2E / delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

Branch `codex/autobyteus-925-message-to-busy-agent`, base `origin/personal` @ `3060fe3960`, not merged since. Commits on top of `ef0fee9692`:

| Commit | Content |
| --- | --- |
| `32f6653e93` | Architecture review round 3 documents, as found |
| `eafb854c66` | Refactor: the input entry's types and pending view move to their own file |
| `1dd9f87b4b` | Step 1: a message waiting in a running turn no longer blocks the next one (`waiting_in_turn`, `UnreadMessageWatch`, AutoByteus backend) |
| `9e0aa1e199` | Step 2: native `run_bash` moves to the background on a message |
| `154fdaca48` | Step 3: Claude `Bash` moves to the background on a message |
| `cb8285c01a` | Step 4, **work in progress**: ACP delivery into a running turn and Grok's profile, with the flawed rule |

The worktree also holds `dist/` of the two application SDK packages from setup, untracked. They are not to be committed.

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: three runtimes in two packages; concurrency and lifecycle change; partly non-public Grok contracts, now with one of them misread.
- Selected route: `Solution Designer`
- Lightweight implementation self-review: `Not Applicable`
- New design impact or escalation trigger: the Design Impact above. Under the design's rule a wake opens no turn. A wake that runs while a resent message is expected is counted as it, so the turn ends before the message's own prompt, which then opens no turn either.

## Reviewed Behavior Implementation Trace

| UC ID | Outcome | Implemented production path | Result |
| --- | --- | --- | --- |
| UC-001, 002, 003, 013 (shared) | Read in the same turn, in order | `agent-run.ts`, `agent-run-input-admission-state.ts`, `backends/shared/unread-message-watch.ts` | Built |
| UC-001 to 008, 014 (AutoByteus) | Command moves after 3 s; agent decides | `autobyteus-ts` `tools/terminal/`, `agent/`; `backends/autobyteus/` | Built |
| UC-001 to 008, 014 (Claude) | Same | `backends/claude/session/claude-command-backgrounding.ts`, session, registry, tracker; `runtime-management/claude/client/` | Built |
| UC-001, 007, 008, 012 (Grok) | Interjection, move, settlement | `backends/acp/session/acp-running-turn-delivery.ts`, `acp-agent-session.ts`, `acp-turn-prompts.ts`, `backends/grok/` | **Blocked** by the Design Impact |
| UC-009 (Stop) | Turn ends; per runtime as REQ-008 | Shared, AutoByteus, Claude paths | Built; Grok part blocked |
| UC-010, 011 | As today | No delivery path added | Kept for AutoByteus, Claude, Codex; ACP runtimes not yet proven |
| UC-015 | `/compact` waits on Grok | `AcpAgentSession.joinTurn` | Built, unproven |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

See the commit table. Sizes (non-empty lines, limit 500): `agent-run.ts` 496, `agent-run-input-admission-state.ts` 462, `claude-session.ts` 494 (was 499), `acp-agent-session.ts` 496.

## Important Assumptions

- Grok's `_x.ai/interject`, `_x.ai/terminal/background` and `_x.ai/session/steer_settled` behave as in the probes (RSK-001).

## Known Risks

- Not tested: the full app, a live provider, WSL, Antigravity.
- AR-007 (Low, open): one sentence in the removal plan and FU-003 names the wrong doc for `Agent.postInterAgentMessage`. No code effect.
- `acp-agent-session.ts` has 4 lines left; option A adds little, but any more needs a move to another file.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Behavior Change`
- Reviewed root-cause classification: `Missing Invariant`
- Reviewed refactor decision: `Refactor Needed Now` (three small ones)
- Implementation matched the reviewed assessment: `Yes` for the refactors and structure; the Grok id rule is wrong
- If challenged, routed as `Design Impact`: `Yes`

## Legacy / Compatibility Removal Check

State at `cb8285c01a`; to be confirmed when step 4 is finished.

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` for steps 1 to 3 and the listed `startedByAgent` in source
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Deviations from a design principle: `None`
- File size guardrails: `Yes` (sizes above)

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`; no stored shape changed.

## Environment Or Dependency Notes

- Dependencies are installed in the worktree; `autobyteus-ts` `dist` was built after step 2 (the server imports it).
- macOS 26.7.5 (Darwin 25.6.0), Node v22.23.1, pnpm 10.28.2.

## Test Impact Plan

Picked groups (from `TEST-CATALOG.md`):

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `agent-runs` | Input admission, `AgentRun`, backend input contract, the shared watch in `backends/shared` | 3, 4 |
| `claude-runtime` | Claude's move, hooks, registry, tracker, session | 2 of 7 (shared fake SDK) |
| `acp-runtime` | Messages join a running turn, turn prompts, converter | 4, 7 (ACP harness) |
| `grok-runtime` | Grok's running-turn messages and `startedBy` | 4 |
| `autobyteus-runtime` | Append now waits in the turn; watch | 4 |
| `background-tasks` | A moved command is a task; `stopCommand` in the notice | 3 |
| `ts-agent` | Turn's foreground commands, agent facade, request boundary | — |
| `ts-tools` | `run_bash` results, executor, process manager, notes | 3 |
| `ts-other` | Public exports of `autobyteus-ts` | — |
| `codex-runtime`, `antigravity-runtime`, `deepseek-runtime` | Behavior must stay; they share `AgentRun`, admission and (DeepSeek) the ACP layer | 4 |
| `teams`, `orgs`, `collaboration`, `streaming`, `run-history`, `app-runtime`, `phone`, `conversation-view` | Turn membership and stop. Proved by their server unit and integration tests, which build on `AgentRun`, plus `test:conversation-order` | 4 |
| `others` | Every ticket | — |

Because `AgentRun` and its admission are on every run's path, the whole server `test:unit` and `test:integration` are run instead of a file list, and `autobyteus-ts` unit tests in full.

Unaffected areas:

- Nothing stored, routed, rendered or built changes: `agent-definitions`, `agent-packages`, `agent-tools`, `mcp-and-tool-lists`, `skills`, `memory`, `memory-sync`, `work-journal`, `context-files`, `user-files`, `file-explorer`, `workspaces`, `terminal` (the interactive terminal, not `run_bash`), `projects`, `app-catalog`, `app-config`, `app-pages`, `app-sdks`, `computers`, `node-access`, `remote-access`, `remote-collaboration`, `extensions`, `llm-providers`, `settings`, `updates`, `migrations`, `server-lifecycle`, `ios-app`, `android-app`, `desktop-shell`, `web-shell`, `message-gateway`, `ts-llm`, `ts-memory`, `stream-contracts`, `build-release`, `composer`, `compaction`, `token-usage`, `run-settings`, `runtime-management`, `runtime-switch`, `restart-resume`, `conversation-view` web specs (the web app shows results and tasks as given).

Search:

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `startedByAgent` | `git grep -n startedByAgent -- '*/tests/*' test-support` | `grok-build-prompt-signals.test.ts`, `grok-build-session-profile.test.ts` (the memory e2e hit is another word) |
| `isSendCancelled` | same with the name | `claude-turn-tracker.test.ts` |
| `queuedEntryCount` | same | `agent-run-input-admission-state.test.ts` |
| `pendingCount` (registry) | same | `claude-background-task-registry.test.ts`, `claude-turn-tracker.test.ts` |
| `isClaimForEntry`, `isInterruptRequested`, `setMcpServers`, `capabilitiesChecked` | same | none |
| `ShellCommandExecutor`, `BackgroundProcessManager` | `git grep -l` | `shell-command-executor.test.ts`, `run-bash.test.ts`, `background-process-manager.test.ts`, `call-output-lifetime.test.ts`, `native-command-process-scope.test.ts`, `run-bash-wrapper.test.ts`, `terminal-tools.test.ts`, server `autobyteus-background-tasks.test.ts`, `native-command-shutdown.test.ts`, `agent-run-background-task-status.test.ts`, `background-task-notice-service.integration.test.ts` |
| `dispatchUserInput`, `AutoByteusAgentRunBackend` | `git grep -l` over server tests and `test-support` | 41 files; the typecheck decides which read the result's fields |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | State |
| --- | --- | --- | --- | --- |
| `agent-run-input-admission-state.test.ts`, `agent-run.test.ts` (waiting-message cases) | agent-runs | Needs Update, Add | AC-008, AC-010 | Done |
| `backends/shared/agent-runs/unread-message-watch.test.ts` | agent-runs | Add | QR-001, AC-005 | Done |
| `autobyteus-agent-run-backend.test.ts`, `autobyteus-active-turn-append.integration.test.ts` | autobyteus-runtime | Needs Update, Add | AC-001, AC-008 | Done |
| Claude registry, tracker, session, client and `claude-command-backgrounding.test.ts` | claude-runtime | Needs Update, Add | AC-001, 005, 006, 010, 011 | Done |
| `autobyteus-ts` terminal and agent tests, `moved-command.test.ts`, notice test | ts-tools, ts-agent, background-tasks | Needs Update, Add | AC-001, 003, 004, 006, QR-002 | Done |
| `acp-grok-turn-replay.test.ts` | grok-runtime | Needs Update | AC-009, AC-012 | `joinTurn` now awaited; 13 fail (Design Impact) |
| `acp-turn-prompts.test.ts`, `acp-agent-session.test.ts`, harness | acp-runtime | Needs Update, Add | AC-007, 009, 010, 012 | Open: waits for the design |
| `grok-build-prompt-signals.test.ts`, `grok-build-session-profile.test.ts` | grok-runtime | Needs Update, Add | AC-009, AC-012 | Open: waits for the design |
| Codex, Antigravity, DeepSeek, Team, Org, collaboration tests | their groups | Still Valid | AC-012 | Final run open |

## Checks Run

Results of steps 1 to 3 were observed in the session and **no log was saved**. They are development checks; the final round reruns and saves evidence before code review.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Result | Evidence / Look For |
| --- | --- | --- | --- | --- | --- |
| IMP-01 | Server unit: input admission, `AgentRun`, watch, AutoByteus backend | tree committed as `1dd9f87b4b` | shared admission | `Pass` | none saved; 88, then 63 and 64 tests |
| IMP-02 | `autobyteus-ts` `tests/unit/tools tests/unit/agent`; terminal; moved-command; server append, notice, AutoByteus backends and shutdown | tree committed as `9e0aa1e199` | native move | `Pass` | none saved; 1090, 149, 9, 4, 7, 120 tests |
| IMP-03 | Claude backend and client unit folders; non-live Claude integration and e2e | tree committed as `154fdaca48` | Claude move | `Pass` | none saved; 387 tests (39 files); 9 passed, 30 skipped (live) |
| IMP-04 | `pnpm check:test-catalog` | tree committed as `154fdaca48` | catalog | `Pass` | none saved; 3722 files, 65 groups |
| IMP-05 | `pnpm typecheck` in `autobyteus-server-ts` | `cb8285c01a` | server | `Fail` | none saved; production 0; tests 782 vs baseline 773, all 9 new in `acp-turn-prompts.test.ts` |
| IMP-DI1 | Grok replay tests, with and without the rule | `cb8285c01a` | ACP turn rules, Grok signals | `Fail` (with rule) | `evidence/IMP-DI1-grok-remote-turn-ids.log`; "13 failed \| 19 passed (32)", then "22 passed (22)" |

- Base merged this round: `No`
- Not run: step 4's own tests (not written), whole server `test:unit` and `test:integration`, `autobyteus-ts` full unit suite, module cycles, licensing and hygiene checks, `test:conversation-order`, any live or app check.

## Frontend Rendered-Result Check (When Applicable)

Not Applicable: no frontend file changes.

## Downstream Coverage Hints / Suggested Scenarios

- For the revised design: replay one wake and one resent message in the same turn (both announced as `remote-turn-`), since a user can send a message while a background command ends.

## API / E2E / Executable Coverage Investigation And Execution Still Required

All of it; the change is not yet implementation-complete.
