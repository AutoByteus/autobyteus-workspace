# Implementation Handoff

**Result of IR-005: step 7, Stop on Antigravity, is implemented.** A Stop now ends the turn and the `agy` program, not the run. A waiting message starts the next turn by itself: the run opens the same conversation in a new program. This answers CR-003. Ready for source review. Nothing is pushed, merged or released.

History: IR-001 returned a `Design Impact` (Grok's `remote-turn-` ids), answered by SR-005 and SR-006. IR-002 completed the runtime part; CRR-001 passed it. IR-003 fixed API/E2E's BAM-03 (CRR-003 Pass). SR-009 to SR-011 designed the message box; IR-004 built it (CRR-004 Pass). API/E2E round 3 found that Antigravity loses a waiting message at Stop (CR-003, CRR-005 and API-REV-003 Fail). SR-012 and SR-013 designed step 7 (ARCH-REV-009 Pass).

## Upstream Artifact Package

Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-925-message-to-busy-agent/tickets/in-progress/autobyteus-925-message-to-busy-agent/`

- Upstream review applicability and handoff-rule result: independent architecture review selected (Large, High); Pass, ARCH-REV-009 (on SR-012 and SR-013, score 10).
- Requirements doc: `requirements-doc.md` (approved baseline SR-013; AC-016 and the Antigravity wording approved within the direction, DEC-013)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md`
- Supplemental task artifacts: `probes/`, `evidence/`, `solution-handoff.md`, `follow-ups.md`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering report: `design-review-report.md` (round 9). Earlier: `code-review-report.md`, `api-e2e-execution-coverage-report.md`

## Current Implementation Summary

- Implementation cycle: `Design change implementation` (plan step 7)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-005`
- Related solution revision IDs: `SR-012`, `SR-013`
- Related architecture-review revision IDs: `ARCH-REV-009`
- Related code-review / API/E2E / delivery revision IDs: `CRR-004`, `CRR-005`, `API-REV-003`
- Triggering finding IDs: `CR-003`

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
| `e9437ab056`, `86e523ce7b` | Step 6 (IR-004): the message box |
| `3c7e207605` | **Step 7 (IR-005):** Stop on Antigravity; unit cases, web probe updates, docs; the architecture review's ARCH-REV-009 documents |
| `755e444c2a` (ticket commits follow it) | IR-005: one e2e expectation (queued notice), two probes, evidence, this package |

`8b759795cb`, `53ca4096da` and `fb3e8c34fd` are API/E2E's tests. The other commits are ticket documents. The last product-code commit is `3c7e207605`.

## What IR-005 Changed

Sources under `autobyteus-server-ts/src/agent-execution/backends/antigravity/`.

| File | Change |
| --- | --- |
| `backend/agy-agent-run-backend.ts` | Four states (`running`, `stopped`, `opening`, `ended`) replace two flags. New `AgyProgramOpener` contract |
| `backend/agy-agent-run-backend-factory.ts` | The program's start and its checks are one `openProgram`, used by the launch and by the opener. A reopening signs in on the run's account |
| `stream/agy-background-task-monitor.ts` | `stopAll` no longer makes the monitor inert: the next program's tasks are tracked |
| docs `antigravity_cli_runtime.md`, `agent_execution.md` | New section "Stop ends the turn and the program, not the run"; what a waiting message does at Stop |

The design's six points that are easy to get wrong, and where they are in the backend:

1. The state is set to `stopped` and the turn is closed before `TURN_INTERRUPTED` is delivered (`interrupt`, `closeTurn`).
2. The last program is kept until its end is proven, also in `ended`; an accepted `terminate` means none is left (`openProgram`, `terminate`).
3. `terminate` waits for the dispatch's own promise, not only the opening (`pendingStart`).
4. `terminate` during a turn still publishes `TURN_INTERRUPTED` and leaves the run `ended`.
5. A Stop between `TURN_STARTED` and the writing of the text leaves the run `stopped` (the `catch` of `startTurn`).
6. A failed reopening shows only the known reasons; any other failure shows the fixed sentence (`endAfterFailedOpening`).

One thing to look at, not named in the design: a platform notice queued behind a stopped turn (skill or tool-list update) now starts the next turn by itself, as any waiting message does. `agy-skill-update-notice-transport.e2e.test.ts` stated the old behavior and is changed. I read this as the notice feature's AC-001 ("as an agent message would") and REQ-010.

The reopened program uses the run's Agent Tools session as before: `replaceForRun` keeps the session and token, and a tool call succeeded in the reopened real program (`IMP-44`).

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: step 7 changes the lifecycle of an Antigravity run (program, run and queue no longer end together) and what `terminate` promises to the registry and to a Team member's stop.
- Selected route: `Code Reviewer`
- Lightweight implementation self-review: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Outcome | Implemented production path | Result |
| --- | --- | --- | --- |
| UC-001, 002, 003, 013 (shared) | Read in the same turn, in order, whoever sent it | `domain/agent-run.ts` → `input/agent-run-input-admission-state.ts` (`waiting_in_turn`) → backend; `backends/shared/unread-message-watch.ts` (3 s, then every 1 s) | Built |
| UC-001, 005, 006, 014 (Claude) | Command moves after 3 s; the result says it still runs | `claude/session/claude-command-backgrounding.ts` → SDK `backgroundTasks(toolUseId)`; hooks, registry, turn tracker | Built |
| UC-001, 005, 006, 014 (AutoByteus) | Same; the call that stops the command reports its end (`REQ-005`) | `backends/autobyteus/` → `agent/turn-foreground-commands.ts` → `tools/terminal/` | Built; CR-002 fixed |
| UC-001, 008, 012, 013 (Grok 2+) | Interjection, move of every running command, settlement | `backends/acp/session/acp-running-turn-delivery.ts`, `acp-agent-session.ts`, `acp-turn-prompts.ts`; `backends/grok/` | Built; `IMP-08` for a single command and missed messages, parallel commands only replayed |
| UC-004, 005 | The agent keeps or stops the command | The moved command is a background task; its result carries the stop command | Built (Claude, AutoByteus); Grok uses its own background tasks |
| UC-007 | The next command of the step is not started while the message is unread | Claude: pre-tool hook. AutoByteus: `run_bash` returns `not_started` | Built |
| UC-009 (Stop; Claude, Grok, AutoByteus) | Turn ends; unread message ends with it (Claude, Grok) or starts the next turn (AutoByteus) | Shared admission; per backend | Built |
| UC-009, 010, 016 (Stop on Antigravity, `AC-016`) | Turn ends as interrupted; the waiting messages become turns in order in the same conversation; with nothing waiting the run is idle and the next message works | `AgyAgentRunBackend.interrupt` → `TURN_INTERRUPTED` → `AgentRun` dispatches the next entry → `startTurn` → `openProgram` → the factory's opener (`agy --conversation`) | Built (IR-005): standalone on real `agy` (`IMP-44`); Team member and a teammate's message on scripted `agy` (`IMP-46`) |
| UC-010, 011 (no delivery into a running turn) | A message waits for the turn's end, as today; only Stop on Antigravity differs, above | No delivery path into a running turn for Antigravity, DeepSeek Harness, Grok 1; only shell commands are moved | Kept |
| UC-015 | `/compact` waits for a turn of its own | `AcpAgentSession.joinTurn` | Built |
| UC-016 (`REQ-011`, `AC-015`) | The user sends from the box while the agent works; Stop with an empty box | `AgentUserInputTextArea` → `resolveAgentPrimaryAction` → `activeContextStore.send` → `localUserSubmission` | Built (IR-004) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Antigravity (IR-005): the three sources above; `tests/unit/agent-execution/backends/antigravity/agy-stop-keeps-the-run.test.ts` (new, 17 cases with a real `AgentRun`); `agy-agent-run-backend-factory.test.ts` (+2 cases: the reopening); `tests/helpers/agy-program-opener-stub.ts` (new)
- Shared admission: `autobyteus-server-ts/src/agent-execution/{domain/agent-run.ts, input/, backends/shared/unread-message-watch.ts}`
- ACP and Grok: `backends/acp/`, `backends/grok/`; Claude: `backends/claude/session/`, `src/runtime-management/claude/client/`
- AutoByteus: `backends/autobyteus/`, `autobyteus-ts/src/{agent/, tools/terminal/, tools/foreground-command-control.ts}`
- Message box (IR-004): `autobyteus-web/{services/runSubmission/, services/agentStreaming/, components/agentInput/, stores/}`
- Docs: `agent_execution.md`, `antigravity_cli_runtime.md`, `grok_build_runtime.md`, `GLOSSARY.md`, `autobyteus-ts/docs/terminal_tools.md`, three web docs

Sizes in non-empty lines (limit 500), IR-005 files: `agy-agent-run-backend.ts` 342, `agy-agent-run-backend-factory.ts` 234, `agy-background-task-monitor.ts` 112. The backend stays one file (design guidance 15). Earlier rounds, base → now: `agent-run.ts` 481 → 496, `acp-agent-session.ts` 439 → 495, `claude-session.ts` 499 → 494, `agent-run-input-admission-state.ts` 486 → 462.

## Important Assumptions

- `agy --conversation` resumes the stopped conversation, and its tool step numbers go on across programs (seen on agy 1.6.4: 2, 10, 14).
- Grok's `_x.ai/interject`, `_x.ai/terminal/background` and `_x.ai/session/steer_settled` behave as probed on 2.0.25 (RSK-001); every prompt Grok runs for a missed message ends as `remote-turn-`.
- The Claude CLI moves a command on the SDK's `backgroundTasks(toolUseId)`; a CLI with background tasks disabled refuses, and the message waits as before.

## Known Risks

Stop on Antigravity (IR-005):

- A Stop in the few milliseconds between `TURN_STARTED` and the writing of the text: that one message ends as failed with AgentRun's "Provider rejected input after publishing a canonical turn start.", as before. The run and the messages behind it now survive.
- A Stop that cannot confirm the program's end: `TURN_INTERRUPTED` has already shown the run idle, and the run then turns `ended`, so the shown status stays idle until the next event. Waiting messages end with an error.
- Background tasks stopped by a Stop still read "Stopped: the run ended", though the run lives. The web's wording is unchanged.
- While the conversation reopens (about 2 s on real `agy`) there is no turn yet, so a Stop then does nothing, as during a restore before.
- FU-017 (the program exits by itself) is now reproduced on real `agy`: after a turn failed on a model quota, the program exited, the waiting message failed and the run went offline (`IMP-44b`, twice). Out of scope by DEC-014; I added the evidence to the row.

Earlier rounds, unchanged:

- The stop call waits for the command's end only when it names the group as `-<pid>`; another way of stopping can lead to a second answer from the agent. A command that ignores the signal keeps that call 1 s; so does a call that names `-<pid>` without stopping.
- A goal's empty wake between settling a Grok message as queued and running it is taken for the message (SR-006, accepted).
- `acp-agent-session.ts` has 5 lines left and `agent-run.ts` 4.
- Message box: a standalone send the node refuses leaves the box empty, the text stays in the row above the error; a failed Team or Org send puts the text back. A held (mention) send refused for another reason than `COLLABORATOR_ADD_FAILED` shows its error twice, as before (read, not tested). `FU-013` and `FU-014` matter more now that Enter sends while the agent works. No refusal from a real node was provoked.

Not tested by implementation: the app with real runtimes; Antigravity live beyond one standalone journey; a live Claude or AutoByteus provider through the built path; WSL.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Behavior Change`
- Reviewed root-cause classification: `Missing Invariant`
- Reviewed refactor decision: `Refactor Needed Now` (three small ones; step 7 splits the opener out of the launch)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (the monitor's `stopped` flag, the backend's two flags)
- Dead code found elsewhere, added to `follow-ups.md`: none by me (FU-003 is the designer's).
- Shared structures remain tight: `Yes`
- Deviations from a design principle: `None`
- File size guardrails: `Yes` (sizes above)

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`; no stored shape changed.

## Environment Or Dependency Notes

- macOS 26.7.5 (Darwin 25.6.0), Node v22.23.1, pnpm 10.28.2, agy 1.6.4. Load 7 to 70 from other work. Server test runs need `env -i`: the host application's variables (`AUTO_UPDATE_AGENT_RUNTIMES`) fail one unrelated update-notification file.
- `origin/personal` is at `f0dc55a149` (fetched 2026-12-25), 355 commits past the base. Not merged. It changes no Antigravity backend file. A trial merge (`git merge-tree`) of `3c7e207605` conflicts in two files, as before:
  - `claude-session.ts`: autobyteus-687 moved the open-process state to `openProcessStateOf` and records billing on the `system init` frame. Keep that, keep this ticket's `this.commandBackgrounding.processOpened()` before it, and do not bring back the `cancel_queued` warning there: this ticket moved it to `ClaudeSessionProcess`.
  - `docs/design-cases.md`: Cases 64 and 65 need new numbers.
- The five untracked `dist/` folders in the worktree are build output and are not committed.
- `probes/api-stop-queued-node.mjs` and `send-delivery` `SDD-20`, red before IR-005, are green.
- `delegated-copy-model-change` DCM-729 (`false`, a Grok member) failed twice and then passed in an unchanged run. It is the race recorded as FU-923-01 in `tickets/done/claude-email-unknown-923/follow-ups.md`; step 7 does not reach it.
- Rule conflict: the implementation skill leaves E2E to API/E2E, while `TESTING.md` asks to run the affected callers of a changed behavior in every layer. I ran existing E2E files and browser probes; I updated expectations that stated the old behavior and added no E2E case to the suite. The Team-member check is a probe in this ticket.

## Test Impact Plan

### IR-005 (Stop on Antigravity, plan step 7)

Picked groups, written before the first code change:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `antigravity-runtime` | The changed code: backend, opener, task monitor | — |
| `agent-runs` | A Stop no longer ends the run: queue, release, stop-nothing | 3, 4 |
| `background-tasks` | The monitor tracks again after a Stop | 3 |
| `teams`, `orgs`, `collaboration`, `remote-collaboration` | Member Stop and exact release | 4 |
| `composer`, `phone` | Browser probes that press Stop on the scripted AGY | 3 |
| `streaming`, `run-history`, `app-runtime`, `conversation-view` | Status and turns at Stop | 4 |
| `runtime-management` | An account or relay is read again at a reopening | — |
| `others` | Every ticket | — |

Searched: `git grep` over `S/tests` and `W/tests` for `INTERRUPT_GENERATION`, `interrupt(`, "offline" and the constructions of `AgyAgentRunBackend`. (`S/` = `autobyteus-server-ts`, `W/` = `autobyteus-web`.)

| Test Path Or Case | Group | Decision | Behavior / AC IDs | State |
| --- | --- | --- | --- | --- |
| `S/tests/unit/.../antigravity/agy-stop-keeps-the-run.test.ts` | antigravity-runtime, agent-runs | Add | AC-016 | Done (`IMP-38`) |
| `.../agy-background-task-monitor.test.ts` ("ignores later tracking") | antigravity-runtime, background-tasks | Needs Update | REQ-008 | Done |
| `.../agy-native-argument-lifecycle.test.ts` (run inactive after interrupt) | antigravity-runtime | Needs Update | REQ-008 | Done |
| `.../agy-turn-lifecycle.test.ts` and the other direct constructions (7 in 6 files) | several | Needs Update (the new constructor argument only) | — | Done |
| `.../agy-agent-run-backend-factory.test.ts` | antigravity-runtime | Still Valid; Add the reopening (capsule, model, conversation, account; lost conversation) | AC-016 | Done |
| `S/tests/e2e/runtime/antigravity-runtime/agy-interrupt-resend-transport.e2e.test.ts` | antigravity-runtime | Still Valid (same checks) | AC-016 | Ran, 3 of 3 |
| `.../agy-skill-update-notice-transport.e2e.test.ts` | antigravity-runtime | Needs Update: a queued notice starts the next turn | REQ-008, REQ-010 | Done, 2 of 2 |
| `S/tests/e2e/agent-run/stop-nothing-to-stop.e2e.test.ts` | agent-runs | Still Valid; header corrected | REQ-008 | Ran, 2 of 2 |
| The other scripted-AGY e2e that press Stop or start, restore and switch runs | several | Still Valid | — | Ran (`IMP-41`) |
| `W/tests/e2e/composer/send-delivery-probe.mjs` `SDD-06`, `SDD-11` | composer | Needs Update: a run is taken offline by a Terminate now | REQ-011 | Done, Pass |
| `send-delivery` `SDD-20`; `probes/api-stop-queued-node.mjs` | composer | Still Valid, red before | AC-016 | Green |
| `W/tests/e2e/composer/stop-generation-probe.mjs`, `phone/mobile-{stop-generation,send-delivery}-cases.mjs` (`MSP-80` to `88`) | composer, phone | Still Valid; headers corrected | REQ-011 | Ran, Pass (`IMP-42`) |

Unaffected: nothing changes in `autobyteus-ts`, in `W` product source, in stored data, or in another runtime's backend. The whole server `test:unit` ran (`IMP-39`).

### IR-004 (the message box)

Picked groups: `composer`, `streaming`, `agent-runs`, `teams`, `orgs`, `phone`, `conversation-view`, `collaboration`, `run-history`, `app-runtime`, `web-shell`, `others`. All web groups ran as the whole web suite (`IMP-28`). Every planned case is done; the per-case table is in the handoff at `42fcf0b2d6`.

### Runtime part (IR-002, IR-003)

Picked groups: `agent-runs`, `claude-runtime`, `acp-runtime`, `grok-runtime`, `autobyteus-runtime`, `background-tasks`, `ts-agent`, `ts-tools`, `ts-other`, `skills`, `server-lifecycle`, `runtime-management`, `codex-runtime`, `antigravity-runtime`, `deepseek-runtime`, `teams`, `orgs`, `collaboration`, `streaming`, `run-history`, `app-runtime`, `phone`, `conversation-view`, `others`. The whole server `test:unit` and `test:integration` and the `autobyteus-ts` unit tests ran. Not run, live-gated: `autobyteus-agent-run-backend-factory.lmstudio`, `codex-agent-run-backend-factory` and `agy-mcp-team-live` (only how they read the send result changed; the typecheck covers it). The per-case table is in the handoff at `42fcf0b2d6`.

## Checks Run

Each row is the latest run of its check. Every log names its command, commit and environment in its header. Step 7 changes only the three Antigravity sources, so rows of checks that run no Antigravity backend stand.

IR-005:

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Result | Evidence / Look For |
| --- | --- | --- | --- | --- | --- |
| IMP-36 | `probes/api-stop-queued-node.mjs` before the change | `b86232e357` | CR-003 | `Fail`, as expected | `evidence/IMP-36-stop-queued-before.log`; "RESULT waiting message LOST" |
| IMP-37 | The same probe after the change | `3c7e207605` | built node, scripted `agy`, Stop with a waiting message | `Pass` | `evidence/IMP-37-stop-queued-after.log`; "RESULT waiting message kept" |
| IMP-38 | The new unit file against the backend and seven broken copies of it | sources of `3c7e207605` | the state rules | `Pass`; each broken copy is caught | `evidence/IMP-38-unit-and-mutations.log`; "17 passed (17)", M1 to M7 "exit 1" |
| IMP-39 | Whole server `test:unit` under `env -i`; then the one failed file again | tree committed as `3c7e207605` | server unit and architecture | `Pass` after the rerun: the one failure was the new helper not yet tracked | `evidence/IMP-39-server-unit.log`; "1 failed \| 11698 passed \| 9 skipped", then "2 passed (2)" |
| IMP-40 | Server `typecheck` and `build` | tree committed as `3c7e207605` | source, tests, built server | `Pass` | `evidence/IMP-40-typecheck-build.log`; "[typecheck] PASS" |
| IMP-41 | 25 scripted-AGY and caller E2E files, one run each, under `env -i` | `3c7e207605` with the notice expectation | Stop, start, restore, switch, delegation | `Pass`; `delegated-copy-model-change` on its third run (FU-923-01) | `evidence/IMP-41-e2e-scripted-agy.log`; interrupt-resend "3 passed (3)" |
| IMP-42 | `test:e2e:send-delivery`, `test:e2e:stop-generation`, `mobile-shell --cases=MSP-80…88` | `3c7e207605` | the desktop renderer and the phone page at Stop | `Pass`: 20 of 20, 9 of 9, 9 of 9 | `evidence/IMP-42-browser-probes.log`, `IMP-42-SDD-20-after-stop.png` |
| IMP-43 | `pnpm test:conversation-order` under `env -i` | `3c7e207605` | live and stored conversation order | `Pass` | `evidence/IMP-43-conversation-order.log`; "85 passed (85)" |
| IMP-44 | `probes/impl-agy-stop-live.mjs`: AC-016's journey on real `agy` 1.6.4, standalone agent | `3c7e207605` | built node, real program, real model | `Pass` | `evidence/IMP-44-agy-real.log`; "RESULT PASS" |
| IMP-44b | The same, when the model's quota ran out | `3c7e207605` | the program's own exit (FU-017) | Not a result for step 7 | `evidence/IMP-44b-agy-real-quota-exit.log`; "Individual quota reached" |
| IMP-45 | The integration files that build a run manager or name Antigravity; the definitions live-refresh E2E file | `3c7e207605` with the notice expectation | run manager, Team tools, tool-list updates, definition refresh | `Pass`: 25, 22 and 10 | `evidence/IMP-45-integration-and-definitions-e2e.log` |
| IMP-46 | `probes/impl-agy-stop-team.spec.ts`: a Team member with the user's and a teammate's message waiting, then Stop | sources of `3c7e207605` | built Team, scripted `agy` | `Pass` | `evidence/IMP-46-agy-team-member-stop.log`; "RESULT kept" |
| IMP-47 | `check:test-catalog`, `check_repository_artifact_hygiene.py`, `check_licensing.py`, `check:module-cycles --ticket`, `git diff --check` | `a828e73a85` and the fix of one blank line after it | repository guards | `Pass`; one module-cycle "review" line, unchanged since IR-003 (the three earlier ticket files join the server's cyclic group, 430 → 433; no Antigravity file) | `evidence/IMP-47-guards.log`; "3728 test files in 65 groups … OK", "no new reciprocal folder pair (exit 0)" |

Earlier rounds, still standing:

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Result | Evidence / Look For |
| --- | --- | --- | --- | --- | --- |
| IMP-28, 28b | Whole `autobyteus-web` suite; the one updated spec | `e9437ab056`, `86e523ce7b` | every web spec (no web source changed since) | `Fail`: 1 case for a catalog key the base also lacks (`FU-015`) | `evidence/IMP-28-web-suite.log`; "2 failed \| 7577 passed", `IMP-28b` "3 passed (3)" |
| IMP-30 | Web `typecheck` | `86e523ce7b` | web source and tests | `Pass` | `evidence/IMP-30-typechecks.log`; the server half is replaced by `IMP-40` |
| IMP-31 | `probes/impl-message-box-check.mjs`: AC-015, desktop and phone | `86e523ce7b` | the message box | `Pass`, 4 of 4 | `evidence/IMP-31-message-box/IMP-31-check.log` |
| IMP-32 | `mobile-shell --cases=MSP-848-1,MSP-684-1` | `86e523ce7b` | two updated browser cases | `Pass` | `evidence/IMP-32-browser-cases.log` |
| IMP-26 | CR-002: probe, terminal and agent tests, core unit suite, BAM file | `c59a10fcf9` | moved commands | `Pass`; core unit 1 case red on the base too (FU-004) | `evidence/IMP-26-after-probe-exclusion.log`; "11 passed (11)" |
| IMP-22, 24 | Server callers of `run_bash`; five E2E files | `8fbe5f2553` | `run_bash`, notices, Stop-now, skills | `Pass` | `evidence/IMP-22-server-run-bash-tests.log`, `IMP-24-e2e-run-bash.log` |
| IMP-12 | Whole server integration suite | `d3f7f54987` | integration | `Pass` after the failed file ran alone | `evidence/IMP-12-server-integration.log`, `IMP-12b…` |
| IMP-16 | E2E files that need no credentials | `0e8a43c18e` | paths that move no command | `Pass` | `evidence/IMP-16-e2e-no-credentials.log`, `16b` to `16d` |
| IMP-08 | The built ACP session against real Grok 2.0.25 with a scripted model | `b56858ce7e` | the Grok path | `Pass`, 4 of 4 | `evidence/IMP-08-grok-real-cli.log` |
| IMP-18, 18b | CR-002 before the fix | `5445e6340c` | the defect | `Fail`, as expected | `evidence/IMP-18-stop-end-before-fix.log`, `IMP-18b…` |

- `IMP-11` is replaced by `IMP-39`, `IMP-29` by `IMP-43`, `IMP-33` and `IMP-34` by `IMP-42`.
- Base merged this round: `No`
- Not run: live provider suites and the live-gated E2E (the Antigravity live suites among them), the whole server integration suite after step 7, the whole web suite after `86e523ce7b` (only probe files changed), the packaged app, a real phone, WSL.

## Frontend Rendered-Result Check (When Applicable)

- IR-005: `Not Applicable` for new UI; no web product source changed. The rendered behavior at Stop was run in the desktop renderer and the phone page (`IMP-42`); `IMP-42-SDD-20-after-stop.png` shows both waiting messages answered in order, the agent Idle, no error.
- IR-004 (the message box): checked in the desktop renderer (1440×900) and the phone page (390×844) for a standalone agent, a Team member and an Org member: button and Enter states, "Sending", a refused send, the queued tray, "Stopping…" (`IMP-31`). One look to know about, by design: a refused message and its error stand above messages still marked "Queued". Not exercised in the rendered surface: an upload or a skill-tag-only draft while working, compaction recovery, a real provider runtime, a real phone's keyboard, the packaged app.

## Downstream Coverage Hints / Suggested Scenarios

- `J3-STOPQ-AGY` in the real app: a standalone agent and a Team member on real Antigravity, two waiting messages, Stop. `probes/impl-agy-stop-live.mjs` is a starting point; its model is `AGY_LIVE_MODEL` (default `gemini-4-hydrogen-low`), and the model's quota can end a run (FU-017), which is not this change.
- A Team member on real `agy`: I ran it on scripted `agy` only.
- Saving new Team settings right after a Stop, with a message waiting; Terminate or app quit while the conversation reopens.
- A reopening that fails (signed out, conversation gone): the message shows the reason and the run goes offline.
- A skill or tool-list notice queued behind a Stop.
- The message box in the real app (AC-015) and the runtime part: unchanged since API-REV-003.

## API / E2E / Executable Coverage Investigation And Execution Still Required

API/E2E runs again after source review. The checks here are implementation checks, not sign-off.
