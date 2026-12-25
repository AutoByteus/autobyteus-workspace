# Implementation Handoff

**Result of IR-004: step 6, the message box, is implemented.** While an agent works the box now takes a message: with something to send the button is Send and Enter sends without stopping the turn; with an empty box the button is Stop. Ready for source review. Nothing is pushed, merged or released.

History: IR-001 returned a `Design Impact` (Grok's `remote-turn-` ids), answered by SR-005 and SR-006. IR-002 completed the runtime part; CRR-001 passed it. API/E2E round 1 failed on BAM-03; IR-003 fixed it (CRR-003 Pass). API/E2E round 2 passed everything but the message box (API-REV-002). SR-009 to SR-011 designed the box (ARCH-REV-007 Pass).

## Upstream Artifact Package

Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-925-message-to-busy-agent/tickets/in-progress/autobyteus-925-message-to-busy-agent/`

- Upstream review applicability and handoff-rule result: independent architecture review selected (Large, High); Pass, ARCH-REV-007 (on SR-011, score 10).
- Requirements doc: `requirements-doc.md` (approved baseline SR-011; the message box approved by Ryan, DEC-009)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md`
- Supplemental task artifacts: `probes/`, `evidence/`, `solution-handoff.md`, `follow-ups.md`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering report: `design-review-report.md` (round 7). Earlier rounds: `code-review-report.md`, `api-e2e-execution-coverage-report.md`

## Current Implementation Summary

- Implementation cycle: `Design change implementation` (plan step 6)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-004`
- Related solution revision IDs: `SR-009`, `SR-010`, `SR-011` (the message box); `SR-003`, `SR-005`, `SR-006` (the runtime part)
- Related architecture-review revision IDs: `ARCH-REV-007`
- Related code-review / API/E2E / delivery revision IDs: `CRR-003`, `API-REV-002`
- Triggering finding IDs: `N/A`

Branch `codex/autobyteus-925-message-to-busy-agent`, base `origin/personal` @ `3060fe3960`, not merged since.

| Commit | Content |
| --- | --- |
| `eafb854c66` | Refactor: the input entry's types and pending view move to their own file |
| `1dd9f87b4b` | Step 1: a message waiting in a running turn no longer blocks the next one |
| `9e0aa1e199` | Step 2: native `run_bash` moves to the background on a message |
| `154fdaca48` | Step 3: Claude `Bash` moves to the background on a message |
| `cb8285c01a`, `85252b39df`, `b56858ce7e` | Step 4: messages into a running ACP turn, Grok's profile, the SR-006 end rule |
| `674ce66e19` | The built Grok path against the real Grok 2.0.25 CLI (evidence and probe) |
| `d6b036befd` | Step 5: documentation |
| `8fbe5f2553`, `c59a10fcf9` | CR-002 (IR-003) |
| `e9437ab056` | **Step 6 (IR-004):** the message box sends to a working agent; also the architecture review's round 7 documents |
| `86e523ce7b` | IR-004: one more existing test that stated the old rule |

`8b759795cb`, `53ca4096da` and `fb3e8c34fd` are API/E2E's tests. The other commits are ticket documents. The last product-code commit is `e9437ab056`.

## What IR-004 Changed

All in `autobyteus-web`; the runtime part is unchanged. `W` below is `autobyteus-web`.

| File | Change (design Ownership Map) |
| --- | --- |
| `services/runSubmission/agentPrimaryAction.ts` | Running returns only for a pending Stop and for "nothing to send"; the rest falls through to the existing rules |
| `components/agentInput/AgentUserInputTextArea.vue` | Enter only sends |
| `services/runSubmission/localUserSubmission.ts` | Acceptance ends "sending" for a Running agent; a failed send keeps a Running agent's status |
| `services/agentStreaming/pendingTray.ts` | New `showFailedSend` |
| `services/agentStreaming/agentStreamMessageProjector.ts` | A refused send goes to `showFailedSend`, not to the run's error handler |
| `stores/agentTeamRunStore.ts` | Passes `failedStatus: Error` instead of setting it itself |
| `stores/activeContextStore.ts` | A Stop asks only whether the run is Running |

One ordering choice to look at: `failLocalSubmission` moves the message to the rows **before** it applies `failedStatus`, because that cleanup drops the tray entries the node listed as waiting. The other order would lose such a message from the view.

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: three runtimes in two packages, a concurrency and lifecycle change in input admission, and now the composer of every run kind. Step 6 is small by itself and changes neither value.
- Selected route: `Code Reviewer`
- Lightweight implementation self-review: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Outcome | Implemented production path | Result |
| --- | --- | --- | --- |
| UC-001, 002, 003, 013 (shared) | Read in the same turn, in order, whoever sent it | `domain/agent-run.ts` → `input/agent-run-input-admission-state.ts` (`waiting_in_turn`) → backend; `backends/shared/unread-message-watch.ts` (3 s, then every 1 s) | Built |
| UC-001, 005, 006, 014 (Claude) | Command moves after 3 s; the result says it still runs | `claude/session/claude-command-backgrounding.ts` → SDK `backgroundTasks(toolUseId)`; hooks, registry, turn tracker | Built |
| UC-001, 005, 006, 014 (AutoByteus) | Same; the call that stops the command reports its end (`REQ-005`) | `backends/autobyteus/` → `agent/turn-foreground-commands.ts` → `tools/terminal/` (hand-over to `BackgroundProcessManager`; `takeEndsSince`) | Built; CR-002 fixed |
| UC-001, 008, 012, 013 (Grok 2+) | Interjection, move of every running command, settlement | `backends/acp/session/acp-running-turn-delivery.ts`, `acp-agent-session.ts`, `acp-turn-prompts.ts`; `backends/grok/` | Built; `IMP-08` for a single command and for missed messages, parallel commands only replayed |
| UC-004, 005 | The agent keeps or stops the command | The moved command is a background task; its result carries the stop command | Built (Claude, AutoByteus); Grok uses its own background tasks |
| UC-007 | The next command of the step is not started while the message is unread | Claude: pre-tool hook. AutoByteus: `run_bash` returns `not_started` | Built |
| UC-009 (Stop) | Turn ends; unread message ends with it (Claude, Grok) or starts the next turn (AutoByteus) | Shared admission; per backend | Built |
| UC-010, 011 | As today | No delivery path added for Antigravity, DeepSeek Harness, Grok 1; only shell commands are moved | Kept |
| UC-015 | `/compact` waits for a turn of its own | `AcpAgentSession.joinTurn` | Built |
| UC-016 (`REQ-011`, `AC-015`) | The user sends from the box while the agent works; Stop with an empty box | `AgentUserInputTextArea` → `resolveAgentPrimaryAction` → `activeContextStore.send` → the run kind's send → `localUserSubmission` | Built (IR-004) |

API/E2E's live and end-to-end results for round 1 are in its report; this table does not repeat them.

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Shared admission: `autobyteus-server-ts/src/agent-execution/{domain/agent-run.ts, input/, backends/shared/unread-message-watch.ts}`
- ACP and Grok: `backends/acp/`, `backends/grok/`
- Claude: `backends/claude/session/`, `src/runtime-management/claude/client/`
- AutoByteus: `backends/autobyteus/`, `autobyteus-ts/src/{agent/, tools/terminal/, tools/foreground-command-control.ts}`
- CR-002: `autobyteus-ts/src/tools/terminal/{background-process-manager.ts, tools/run-bash.ts}`, `tests/unit/tools/terminal/moved-command.test.ts`, `docs/terminal_tools.md`
- Docs: `autobyteus-server-ts/docs/modules/agent_execution.md` ("When A Busy Agent Reads A Message"), `grok_build_runtime.md`, `GLOSSARY.md`, `autobyteus-ts/docs/terminal_tools.md`
- Message box: the files of "What IR-004 Changed"; docs `W/docs/{agent_execution_architecture.md, agent_integration_minimal_bridge.md, chat.md}`
- Shared test fixture changed: `autobyteus-server-ts/tests/fixtures/grok-acp/fake-acp-agent.mjs` can echo a parameter of the client's request; existing scripts read as before.

Sizes in non-empty lines (limit 500), base → now: `background-process-manager.ts` 186 → 267, `run-bash.ts` 84 → 111, `agent-run.ts` 481 → 496, `acp-agent-session.ts` 439 → 495, `claude-session.ts` 499 → 494, `agent-run-input-admission-state.ts` 486 → 462, `llm-phase.ts` 467 → 468, `tool-phase.ts` 422 → 423.

## Important Assumptions

- Grok's `_x.ai/interject`, `_x.ai/terminal/background` and `_x.ai/session/steer_settled` behave as probed on 2.0.25 (RSK-001).
- Every prompt Grok runs for a missed message ends as `remote-turn-`.
- The Claude CLI moves a command on the SDK's `backgroundTasks(toolUseId)`; a CLI with background tasks disabled refuses, and the message waits as before.

## Known Risks

- **Limit of the CR-002 fix:** the stop call waits for the end only when its command names the group as `-<pid>`, as the note's `stopCommand` does. A stop by another way (`pkill`, `killall`, a group held in a variable, a script) can still leave the end to a notice, and the agent then answers a second time, unless the shell has already exited when the call returns.
- A command that the signal does not end (`trap '' TERM`) keeps the stop call 1 s and reports no end there; its later end arrives as a notice.
- A call that names `-<pid>` of a running moved command without stopping it, other than a `kill -0` probe, waits up to 1 s.
- Not tested by implementation: the app with real runtimes, a live Claude or AutoByteus provider through the built path, WSL, Antigravity live.
- Known limit accepted by the design (SR-006): a goal's empty wake between settling a Grok message as queued and running it is taken for the message.
- `acp-agent-session.ts` has 5 lines left and `agent-run.ts` 4.
- **Message box, refused or failed send:** a standalone send the node refuses leaves the box empty; the text is in the row above the error and is not put back (as the design says). A Team or Org send that fails puts the text back, as before, so the button is then Send.
- A held (mention) send refused for another reason than `COLLABORATOR_ADD_FAILED` shows its error twice, as before (read from the code, not tested).
- Enter that confirms an input method's choice (`FU-013`) and a peer node's run that marks no pending send (`FU-014`) now matter more, because Enter sends while the agent works. Both are recorded follow-ups, not changed here.
- No refusal from a real node was provoked: the tests and `IMP-31` build it on the page's side, in each stream's own shape (standalone and Org: `AGENT_COMMAND_ACK`; Team: `ERROR`).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Behavior Change`
- Reviewed root-cause classification: `Missing Invariant`
- Reviewed refactor decision: `Refactor Needed Now` (three small ones)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: none by me (FU-003 is the designer's).
- Shared structures remain tight: `Yes`
- Deviations from a design principle: `None`
- File size guardrails: `Yes` (sizes above)

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`; no stored shape changed.

## Environment Or Dependency Notes

- macOS 26.7.5 (Darwin 25.6.0), Node v22.23.1, pnpm 10.28.2. The browser probes of IR-004 used Playwright's `chrome-headless-shell` as `--browser-executable`; load was 20 to 45 from other work. On battery the machine sleeps during long runs; run them under `caffeinate -i`.
- `origin/personal` is now at `1ef51a4a18` (2026-12-25), 333 commits past the base. Not merged. A trial merge (`git merge-tree`) of `e9437ab056` conflicts in two files:
  - `claude-session.ts`: autobyteus-687 moved the open-process state to `openProcessStateOf` and records billing on the `system init` frame. Keep that, keep this ticket's `this.commandBackgrounding.processOpened()` before it, and do not bring back the `cancel_queued` warning there: this ticket moved it to `ClaudeSessionProcess`.
  - `docs/design-cases.md`: Cases 64 and 65 need new numbers.
  - The web files it changed (`activeContextStore.ts`, the projector, `chat.md`, the architecture document) merge cleanly, away from IR-004's changes.
- The five untracked `dist/` folders in the worktree are API/E2E's build output and are not committed.
- Rule conflict: the implementation skill leaves E2E to API/E2E, while `TESTING.md` asks to run the affected callers of a changed behavior in every layer. I ran existing E2E files that need no provider credentials. In IR-004 I changed the steps of two existing browser probe cases that stated the old rule; I added no E2E case.

## Test Impact Plan

### IR-004 (the message box)

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `composer` | The box's button rule, Enter, local submission | 3 |
| `streaming` | The refused acknowledgement and the tray | 4 |
| `agent-runs`, `teams`, `orgs` | Each run kind's send and Stop through `activeContextStore` and their stores | 3, 4 |
| `phone`, `conversation-view`, `collaboration`, `run-history`, `app-runtime` | The same component, rows and run status; kind 4 names them | 4 |
| `web-shell` | Web guards | — |
| `others` | Every ticket | — |

No server or `autobyteus-ts` file changes in IR-004, so their groups are not reached. All web groups ran as the whole web suite (`IMP-28`).

Search (changed owners and behavior): `git grep` for `Stop generation`, "running interrupt", `interruptGeneration`, `failLocalSubmission` and `resolveAgentPrimaryAction` over tests, browser probes and docs. My first pass missed `agentInputStateHandler.spec.ts`, which asserts the rule; the whole suite found it (`IMP-28`).

| Test Path Or Case (`W/`) | Group | Decision | Behavior / AC IDs | State |
| --- | --- | --- | --- | --- |
| `services/runSubmission/__tests__/agentPrimaryAction.spec.ts` | composer | Replace (the old Running case) with the table of eight | REQ-011 | Done |
| `components/agentInput/__tests__/AgentUserInputTextArea.spec.ts` | composer | Replace ("Enter interrupts"); Needs Update (compaction recovery: a send empties the box) | AC-015 | Done |
| `services/runSubmission/__tests__/localUserSubmission.spec.ts` | composer | Add | AC-015 | Done |
| `services/agentStreaming/__tests__/agentStreamMessageProjector.spec.ts` | streaming | Add (from the review's refusal probe) | AC-015 | Done |
| `services/agentStreaming/__tests__/AgentStreamingService.spec.ts` | streaming | Needs Update (fixture lacks the tray) | — | Done |
| `stores/__tests__/agent-runs/activeContextStore.spec.ts` | agent-runs | Add (Stop with a draft) | AC-015 | Done |
| `stores/__tests__/teams/agentTeamRunStore.spec.ts` | teams | Add | AC-015 | Done |
| `services/agentOrgExecution/__tests__/agentOrgComposerSubmission.spec.ts` | orgs | Add | AC-015 | Done |
| `services/agentStreaming/handlers/__tests__/agentInputStateHandler.spec.ts` | streaming | Needs Update: recovery offers Stop with an empty box, Send with a draft | REQ-011 | Done (`IMP-28b`) |
| `test-support/conversation-order/` | streaming, conversation-view | Still Valid; own vitest config, so not in the web suite | — | Ran (`IMP-29`) |
| `tests/e2e/phone/mobile-dictation-cases.mjs` (`MSP-848-1`) | phone | Needs Update: a draft while working shows Send | REQ-011 | Ran, Pass (`IMP-32`) |
| `tests/e2e/orgs/desktop-org-composer-cases.mjs` (`MSP-684-1`) | orgs | Needs Update: wait for the turn's end before typing | REQ-011 | Ran, Pass (`IMP-32`) |
| `tests/e2e/composer/{stop-generation, send-delivery}-probe.mjs` | composer | Still Valid | REQ-011, preserved Stop and not-delivered paths | Ran, Pass (`IMP-33`) |
| `tests/e2e/phone/{mobile-stop-generation, mobile-send-delivery}-cases.mjs` (`MSP-80` to `88`) | phone | Still Valid | REQ-011, preserved Stop and not-delivered paths | Ran, Pass (`IMP-34`) |
| Other browser probes that press Stop (live reconnect, runtime switch, context file size, Team status) | others | Still Valid: they press Stop only with an empty box (read) | REQ-011 | Not run |

### Runtime part (IR-002, IR-003)

Picked groups (from `TEST-CATALOG.md`):

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `agent-runs` | Input admission, `AgentRun`, backend input contract, the shared watch in `backends/shared` | 3, 4 |
| `claude-runtime` | Claude's move, hooks, registry, tracker, session | 2 of 7 (shared fake SDK) |
| `acp-runtime` | Messages join a running turn, turn prompts, converter | 4, 7 (ACP harness) |
| `grok-runtime` | Grok's running-turn messages and prompt signals | 4 |
| `autobyteus-runtime` | Append now waits in the turn; watch | 4 |
| `background-tasks` | A moved command is a task; `stopCommand` in the notice; the stop call reports the end | 3 |
| `ts-agent` | Turn's foreground commands, agent facade, request boundary | — |
| `ts-tools` | `run_bash` results, executor, process manager, notes | 3 |
| `ts-other` | Public exports of `autobyteus-ts` | — |
| `skills` | The answer of `dispatchUserInput` changed (CR-001) | — |
| `server-lifecycle` | The result of `BackgroundProcessManager.run` changed (CR-001) | 9 |
| `runtime-management` | New options of the Claude client (CR-001) | — |
| `codex-runtime`, `antigravity-runtime`, `deepseek-runtime` | Behavior must stay; they share `AgentRun`, admission and (DeepSeek) the ACP layer | 4 |
| `teams`, `orgs`, `collaboration`, `streaming`, `run-history`, `app-runtime`, `phone`, `conversation-view` | Turn membership and stop. Proved by their server unit and integration tests, which build on `AgentRun`, plus `test:conversation-order` | 4 |
| `others` | Every ticket | — |

Because `AgentRun` and its admission are on every run's path, IR-002 ran the whole server `test:unit` and `test:integration` instead of a file list, and the `autobyteus-ts` unit tests in full.

Unaffected areas: nothing stored, routed, rendered or built changes in `agent-definitions`, `agent-packages`, `agent-tools`, `mcp-and-tool-lists`, `memory`, `memory-sync`, `work-journal`, `context-files`, `user-files`, `file-explorer`, `workspaces`, `terminal` (the interactive terminal, not `run_bash`), `projects`, `app-catalog`, `app-config`, `app-pages`, `app-sdks`, `computers`, `node-access`, `remote-access`, `remote-collaboration`, `extensions`, `llm-providers`, `settings`, `updates`, `migrations`, `ios-app`, `android-app`, `desktop-shell`, `web-shell`, `message-gateway`, `ts-llm`, `ts-memory`, `stream-contracts`, `build-release`, `composer`, `compaction`, `token-usage`, `run-settings`, `runtime-switch`, `restart-resume`, and the web specs of `conversation-view`.

Search (names removed, renamed or with a new owner): `git grep` over tests and `test-support` for `startedByAgent`, `isSendCancelled`, `queuedEntryCount`, `pendingCount`, `ShellCommandExecutor`, `BackgroundProcessManager`, `dispatchUserInput` and `AutoByteusAgentRunBackend`. For CR-002, `takeEndsSince` has one production caller (`run-bash.ts`) and is called by `background-process-manager.test.ts`.

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | State |
| --- | --- | --- | --- | --- |
| `agent-run-input-admission-state.test.ts`, `agent-run.test.ts` (waiting-message cases) | agent-runs | Needs Update, Add | AC-008, AC-010 | Done |
| `backends/shared/agent-runs/unread-message-watch.test.ts` | agent-runs | Add | QR-001, AC-005 | Done |
| `autobyteus-agent-run-backend.test.ts`, `autobyteus-active-turn-append.integration.test.ts` | autobyteus-runtime | Needs Update, Add | AC-001, AC-008 | Done |
| Claude registry, tracker, session, client and `claude-command-backgrounding.test.ts` | claude-runtime | Needs Update, Add | AC-001, 005, 006, 010, 011 | Done |
| `autobyteus-ts` terminal and agent tests, notice test | ts-tools, ts-agent, background-tasks | Needs Update, Add | AC-001, 003, 004, 006, QR-002 | Done |
| `moved-command.test.ts`, four cases: two stop the command through `run_bash` and read its result (6 repeated rounds; a process-table read slower than 300 ms); two call the manager (a call that leaves it running does not wait; a stop the command ignores) | ts-tools | Add (CR-002) | REQ-005 | Done |
| `background-process-manager.test.ts` | ts-tools | Needs Update (the new argument) | REQ-005 | Done |
| `acp-join-running-turn.test.ts`, `acp-running-turn-delivery.test.ts`, `acp-turn-prompts.test.ts`, factory test, harness | acp-runtime | Needs Update, Add | AC-007, 009, 010, 012, 013 | Done |
| `grok-build-running-turn-messages.test.ts`, `grok-build-prompt-signals.test.ts`, `grok-build-session-profile.test.ts` | grok-runtime | Needs Update, Add | AC-007, 009, 012 | Done |
| `acp-grok-turn-replay.test.ts` | grok-runtime | Needs Update (only `joinTurn` is now awaited) | AC-009, AC-012 | Done |
| `e2e/runtime/skills/configured-skill-on-demand-loading.e2e.test.ts` | skills | Needs Update | AC-012 | Ran (`IMP-24`, 4 of 4) |
| `unit/compositions/native-command-shutdown.test.ts` | server-lifecycle | Needs Update | AC-012 | Ran (`IMP-11`, `IMP-22`) |
| `unit/runtime-management/claude/client/claude-sdk-client.test.ts`, `claude-sdk-streaming-session.test.ts` | runtime-management | Needs Update | AC-001 | Ran (`IMP-11`) |
| `autobyteus-agent-run-backend-factory.lmstudio.integration.test.ts`, `codex-agent-run-backend-factory.integration.test.ts`, `agy-mcp-team-live.test.ts` | their runtime groups | Needs Update (how the send result is read) | AC-012 | Not run: live-gated; the typecheck covers the change (`IMP-30`) |
| Codex, Antigravity, DeepSeek, Team, Org, collaboration tests | their groups | Still Valid | AC-012 | Ran in the whole suites |
| `autobyteus-busy-agent-message.e2e.test.ts` (API/E2E's) | autobyteus-runtime | Still Valid | REQ-005, AC-003 | Ran (`IMP-26`, 11 of 11) |
| The E2E files of `IMP-16` | grok-runtime, background-tasks, autobyteus-runtime, claude-runtime, agent-runs | Still Valid | AC-010, AC-012 | Ran (`IMP-16`; the `run_bash` ones again in `IMP-24`) |

## Checks Run

Each row is the latest run of its check. Every log has its command, commit and environment in its header. `c59a10fcf9` changes one function body that runs only while a moved command exists, so checks that never move a command were not repeated after it. `e9437ab056` changes `autobyteus-web` only, so the runtime rows stand; the web typecheck, guards and suite are `IMP-28` onward.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Result | Evidence / Look For |
| --- | --- | --- | --- | --- | --- |
| IMP-28 | `NUXT_TEST=true pnpm exec vitest run --maxWorkers=2` in `autobyteus-web` | `e9437ab056` | every web spec | `Fail`: 2 cases. One stated the old rule (updated, `IMP-28b`); one fails for a catalog key the base already lacks (the case's inputs are identical at the base; not run on a base checkout; `FU-015`, urgent) | `evidence/IMP-28-web-suite.log`; "2 failed \| 7577 passed \| 1 skipped (7580)" |
| IMP-28b | The updated spec | `e9437ab056` plus the edit, committed as `86e523ce7b` | that spec | `Pass` | `evidence/IMP-28b-web-fixed-spec.log`; "3 passed (3)" |
| IMP-29 | `pnpm test:conversation-order` under `env -i` | `e9437ab056` plus that test edit | live and stored conversation order through the web projector | `Pass` | `evidence/IMP-29-conversation-order.log`; "85 passed (85)" |
| IMP-30 | `pnpm -C autobyteus-web typecheck`; `pnpm -C autobyteus-server-ts typecheck` | `86e523ce7b` | web and server source and tests | `Pass` | `evidence/IMP-30-typechecks.log`; production errors 0; tests 85/35 and 773/265, both at baseline |
| IMP-31 | `probes/impl-message-box-check.mjs`: AC-015's journey, desktop and phone | `86e523ce7b` | the message box against a built node, AutoByteus, scripted model | `Pass`, 4 of 4 | `evidence/IMP-31-message-box/IMP-31-check.log` and screenshots; "cases: MB-01 Pass, MB-02 Pass, MB-03 Pass, MB-04 Pass" |
| IMP-32 | `test:e2e:mobile-shell --cases=MSP-848-1,MSP-684-1` | `86e523ce7b` | the two updated browser cases | `Pass` | `evidence/IMP-32-browser-cases.log`; "mobile-shell probe: Pass" |
| IMP-33 | `test:e2e:stop-generation`; `test:e2e:send-delivery` | `86e523ce7b` | Stop and message delivery in the desktop renderer | `Pass`, 9 of 9 and 17 of 17 | `evidence/IMP-33-stop-and-send-probes.log`; "result Pass" twice |
| IMP-34 | `test:e2e:mobile-shell --cases=MSP-80,…,MSP-88`, in two runs (the application restarted during the first) | `86e523ce7b` | Stop and message delivery on the phone | `Pass`, 9 of 9 | `evidence/IMP-34-phone-stop-and-send.log`; "mobile-shell probe: Pass" |
| IMP-35 | `check:test-catalog`; `check_licensing.py`; `check_repository_artifact_hygiene.py`; `check:module-cycles --ticket`; `guard:web-boundary`, `guard:localization-boundary`, `icons:check`; `git diff --check` | `4c709c4855` | repository and web guards | `Pass` | `evidence/IMP-35-guards.log`; "result: no new reciprocal folder pair (exit 0)", one "review" line (below) |
| IMP-18 | Before the fix: build, the reviewer's probe, BAM-03 | `5445e6340c` | the defect | `Fail`, as expected | `evidence/IMP-18-stop-end-before-fix.log`; end in the stop call 2 of 30; BAM-03 fails |
| IMP-18b | The new stop cases on the unfixed `tools/terminal` source | `5445e6340c` with the new tests | that the tests catch the defect | `Fail`, as expected | `evidence/IMP-18b-new-tests-on-unfixed-source.log`; "2 failed \| 11 passed (13)" |
| IMP-26 (probe) | `probes/impl-stop-end-after-fix.mjs`: the reviewer's probe, passing the stop command as `run_bash` does | `c59a10fcf9` | stop and collection, 2 × 30 runs | `Pass` | `evidence/IMP-26-after-probe-exclusion.log`; "endInStopCall":30 twice, 28 shells alive at the first |
| IMP-26 (terminal, agent) | `autobyteus-ts` `tests/unit/tools/terminal`, `tests/integration/{agent,tools/terminal,tools/mcp}` under `env -i`, without the Ollama flow | `c59a10fcf9` | terminal tools, agent loop, MCP client | `Pass` | same log; "354 passed \| 27 skipped (381)" |
| IMP-26 (core unit) | `pnpm -C autobyteus-ts exec vitest run tests/unit --maxWorkers=2` | `c59a10fcf9` | the whole core unit suite | `Fail`: 1 case, red on the base too (FU-004) | same log; "1 failed \| 2559 passed (2560)"; the base comparison is `IMP-13b-ts-unit-discovery-base.log` |
| IMP-26 (BAM file) | `autobyteus-busy-agent-message.e2e.test.ts` under `env -i`, `RUN_NATIVE_BUSY_MESSAGE_E2E=1` | `c59a10fcf9` | the built server, AutoByteus, moved commands | `Pass` | same log; "11 passed (11)", BAM-03 included |
| IMP-22 | The 12 server unit and integration files that build the real manager or terminal tools, under `env -i` | `8fbe5f2553` | server callers of `run_bash` and the manager | `Pass` | `evidence/IMP-22-server-run-bash-tests.log`; "48 passed \| 4 skipped (52)" |
| IMP-23 | `pnpm -C autobyteus-server-ts build`, then `pnpm test:conversation-order` under `env -i` | `8fbe5f2553` | built server; conversation order | `Pass`; the build stands, the conversation-order run is replaced by `IMP-29` | `evidence/IMP-23-build-conversation-order.log`; "85 passed (85)" |
| IMP-24 | Five E2E files, one vitest run each, under `env -i` with their gates | `8fbe5f2553` | background tasks and notices, status count, notice identity, Stop-now, skills | `Pass` | `evidence/IMP-24-e2e-run-bash.log`; 9, 4, 3, 2 and 4 passed; 3 live-gated skipped |
| IMP-11 | `pnpm -C autobyteus-server-ts test:unit --maxWorkers=2` | `d6b036befd` | the whole server unit and architecture suite | `Pass`; stands, its files that reach the manager ran again in `IMP-22` | `evidence/IMP-11-server-test-unit.log`; "11680 passed \| 9 skipped (11689)" |
| IMP-12 | `test:integration:prepare`, then `test:integration` | `d3f7f54987` | the whole server integration suite | `Pass` after the failed file ran alone; stands, likewise | `evidence/IMP-12-server-integration.log`, `IMP-12b-…watcher-alone.log` (the failure was the machine sleeping) |
| IMP-16 | E2E files that need no credentials: Grok replay and compaction, tool search, Claude interrupt, Claude monitor | `0e8a43c18e` | paths that move no command | `Pass`; stands | `evidence/IMP-16-e2e-no-credentials.log`, `IMP-16b` to `IMP-16d` |
| IMP-08 | The built ACP session against the real Grok 2.0.25 CLI with a scripted local model | `b56858ce7e` | the whole Grok path | `Pass`; stands | `evidence/IMP-08-grok-real-cli.log`; 4 of 4 |

- `IMP-19`, `IMP-19b`, `IMP-20` and `IMP-21` ran the same checks on `8fbe5f2553` and are replaced by `IMP-26`. In `IMP-19` the reviewer's unchanged probe shows 9 of 30 on the first line: it calls `takeEndsSince(mark)` without the command, which the fix needs, so it measures only shells that have already exited. I did not edit the reviewer's file.
- Module-cycle disposition (unchanged by this fix): the "review" line says the existing server cyclic group grows from 430 to 433 files. The three are this ticket's new files (`acp-running-turn-delivery.ts`, `claude-command-backgrounding.ts`, `grok-build-running-turn-messages.ts`), which join as their neighbors do. The design review predicted the two ACP and Grok files; the third is Claude's, added the same way. No new break.
- Base merged this round: `No`
- Not run: live provider suites and every live-gated E2E, the packaged app, a real phone, WSL. IR-004 ran no server or `autobyteus-ts` suite (no file of theirs changed). The other browser probes were not run.

## Frontend Rendered-Result Check (When Applicable)

- Surfaces: the run view's composer in the desktop renderer (`nuxt dev`, headless Chrome, 1440×900) and in the production phone bundle at `/mobile` (390×844, paired through Phone Access). Both against this worktree's built node with a scripted model that runs a real shell command (native AutoByteus). Script: `probes/impl-message-box-check.mjs` (`IMP-31`).
- Exercised for a standalone agent, a Team member and an Org member on desktop, and a standalone agent on the phone:
  - While the command runs: empty box shows Stop; a draft shows Send; Enter sends and the button sends; the box empties and shows Stop again; no Stop is sent; Enter on the empty box does nothing.
  - "Sending" ended within 0.3 s of each send.
  - A refused send: the command still shows as running; the message stands above its error. Standalone: the box stays empty, Stop. Team and Org: the text is back, Send; emptied, Stop.
  - Both messages reached the running turn; the tray emptied.
  - "Stopping…": typed text stays and Enter sends nothing; the turn stops; the text can then be sent.
- One look to know about (design, not changed): when a send is refused while earlier messages still wait, the refused message and its error stand **above** those marked "Queued", because waiting messages show after the rows. `evidence/IMP-31-message-box/MB-01-refused-after-two-waiting.png`.
- Layout, button colours and the disabled "Stopping…" spinner look as before; no new visual element.
- Not exercised in the rendered surface: an upload in progress or a skill-tag-only draft while working (unit tests), compaction recovery, a real provider runtime, a real phone's keyboard, the packaged app.

## Downstream Coverage Hints / Suggested Scenarios

- AC-015 in the real app on desktop and phone, for a standalone agent, a Team member and an Org member: `probes/impl-message-box-check.mjs` is a starting point (native runtime, scripted model). Keep its order: a waiting message moves a running command after 3 s, so a check that wants the command still running must not have one waiting.
- A refusal from a real node: my check and the unit tests make the refused answer on the page's side; no scripted runtime refuses a send.
- A real runtime that moves or keeps a command while the box sends (Claude, Grok): the check used AutoByteus only.
- The runtime part's plan from API-REV-002 is unchanged.

## API / E2E / Executable Coverage Investigation And Execution Still Required

API/E2E runs again after source review. The checks here are implementation checks, not sign-off.
