# Implementation Handoff

**Result of IR-010: `Implementation Complete`. SR-016 is built on SR-015: a Grok 2 turn that took a message is counted with every call whose tokens Grok reports, also when it is stopped or fails after a tool call (`CR-006`). The real-version case that was red is green (60 of 60, `IMP-78`). To source review.**

History: IR-001 returned a `Design Impact` (Grok's `remote-turn-` ids), answered by SR-005 and SR-006. IR-002 completed the runtime part; CRR-001 passed it. IR-003 fixed API/E2E's BAM-03 (CRR-003 Pass). SR-009 to SR-011 designed the message box; IR-004 built it (CRR-004 Pass). API/E2E round 3 found that Antigravity loses a waiting message at Stop (CR-003, CRR-005 and API-REV-003 Fail). SR-012 and SR-013 designed step 7 (ARCH-REV-009 Pass). IR-005 built it (CRR-006 Pass), API/E2E round 4 passed (API-REV-004), and the test-code review after it failed on TR-001 (CRR-007). IR-006 fixed TR-001, and its source review failed on CR-005 (CRR-008): the fix lost a notice that was a message of its own. IR-007 fixed it (CRR-009 Pass), API/E2E passed (API-REV-005), the test-code review passed (CRR-010), and delivery stopped at the base merge (DR-001). IR-008 merged `origin/personal`; its source review failed on CR-006 (CRR-011): Grok names one call too few for a prompt that took a message, and the shown cost doubled. SR-015 designed the correction (ARCH-REV-010 Pass); IR-009 built it and returned a `Design Impact`: the rule was one call short for a stopped or failed turn with a tool call. SR-016 corrected the condition (ARCH-REV-011 Pass), and IR-010 builds it.

## The Design Impact of IR-009 (resolved)

For a stopped or failed prompt, Grok 2.0.25 names its tool rounds, at least 1, and none of the answers a message followed. SR-015's rule took the cut call off in every such prompt, so a prompt with a tool call showed one call too few (`IMP-76`, 6 of 8 measured orders). SR-016 takes it off only in a prompt without a tool call. Built in IR-010.

## Upstream Artifact Package

Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-925-message-to-busy-agent/tickets/in-progress/autobyteus-925-message-to-busy-agent/`

- Upstream review applicability and handoff-rule result: independent architecture review selected (Large, High); Pass, ARCH-REV-011 (on SR-016, score 10, no findings).
- Requirements doc: `requirements-doc.md` (approved baseline SR-015: REQ-012, AC-017, DEC-016, DEC-017, approved within the direction; SR-016 changes DEC-016's wording only. SR-014 adds a beta release after the merge, DEC-015, and changes no software)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md`
- Supplemental task artifacts: `probes/`, `evidence/`, `solution-handoff.md`, `follow-ups.md`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering report: `design-review-report.md` (round 11, Pass on SR-016), after `code-review-report.md` (CRR-011, CR-006). Earlier: `release-deployment-report.md` (DR-001), `code-review-report.md` (CRR-008, CRR-009), `api-e2e-test-review-report.md` (CRR-007), `api-e2e-execution-coverage-report.md`

## Current Implementation Summary

- Implementation cycle: design change for IR-009's `Design Impact` (SR-016)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-010`
- Related solution revision IDs: `SR-015`, `SR-016`
- Related architecture-review revision IDs: `ARCH-REV-010`, `ARCH-REV-011`
- Related code-review / API/E2E / delivery revision IDs: `CRR-011`, `API-REV-005`, `DR-001`
- Triggering finding IDs: `CR-006`

Branch `codex/autobyteus-925-message-to-busy-agent`, started on `origin/personal` @ `3060fe3960`; `5e77d09f71` merged in IR-008.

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
| `277699671a` | IR-006: TR-001; unit cases and one doc paragraph |
| `c03c382bc2` (ticket commits follow it) | **IR-007:** CR-005; two notice cases, one test helper, four docs |
| `569d39421b` (ticket commits follow it) | **IR-008:** merge of `origin/personal` `5e77d09f71` (378 commits) |
| `f1716e09e3` (ticket commits follow it) | **IR-009:** SR-015; the architecture review's ARCH-REV-010 documents and probe (trailing spaces trimmed in two of them) |
| `7039a7c840` (ticket commits follow it) | **IR-010:** SR-016; the architecture review's ARCH-REV-011 documents and probe |

`8b759795cb`, `53ca4096da`, `fb3e8c34fd` and `01f3dca144` are API/E2E's tests. The other commits are ticket documents. The ticket's last own product-code commit is `7039a7c840`.

## What IR-010 Changed

On top of `f1716e09e3`, one condition of the counting rule.

| File (under `autobyteus-server-ts/`) | Change |
| --- | --- |
| `backends/acp/acp-agent-session-profile.ts`, `backends/acp/session/acp-turn-prompts.ts` | `toolCalled` replaces `lastUnfinished`: set by `tool_call`, kept until the prompt ends |
| `backends/grok/grok-build-usage.ts` | One call is taken off only when some were added, the prompt called no tool, and it was stopped or failed. The comment says what Grok's number holds |
| Tests | The 8 orders of `IMP-76` and the two `stop-in-…-command-after-taken` cases in the unit table; one session case with a `tool_call` frame and Stop; the renamed flag in the context literals |
| `docs/modules/grok_build_runtime.md` | Token usage: what Grok's number holds after Stop or an error, and the two rare orders counted one too high |

For the review: the one known exception (a Stop between two tool calls of one unfinished reply, right after a taken message, with no earlier tool call) is not built for and not in the table, as the architecture review asked (DEC-017). `acp-agent-session.ts` is unchanged.

## What IR-009 Changed

Cause, as the code review found it (CR-006): Grok 2.0.25 counts a prompt's calls by tool rounds. A call that a taken message brings after a finished answer has its tokens in the turn's total but is missing from `modelCalls`, and the price step is chosen by tokens per call. Reproduced first on the real server with real Grok 2 (`IMP-72`): two calls of 120,000 tokens showed as one, at the long-context step, at twice the cost.

| File (under `autobyteus-server-ts/`) | Change |
| --- | --- |
| `backends/acp/session/acp-turn-prompts.ts` | The running prompt keeps whether answer text was its last output, and the calls messages brought after an answer. `agentSent` and `callsAfterAnswer` are new; a settled `taken` message counts |
| `backends/acp/session/acp-agent-session.ts` | `agentSent` in `onSessionUpdate`; `effectContext` carries `callsAfterAnswer` |
| `backends/acp/acp-agent-session-profile.ts` (**shared** with DeepSeek Harness, which does not read it) | `AcpCallsAfterAnswer` and the context field |
| `backends/grok/grok-build-usage.ts`, `grok-build-session-profile.ts` | `model_calls_in_total` is Grok's number plus these calls, without one that Stop cut off or that failed. The builder takes the completed prompt (id and stop reason) |
| Tests | New `grok-build-model-call-count.test.ts`; three session cases; the new field in five test files; the IR-008 short-count expectations are gone |
| `docs/modules/grok_build_runtime.md` | Token usage: what Grok's number leaves out, what is added, that a missed message has no usage |

For the review:

- **Nothing about message delivery changed.** `messageSettled` does what it did; a `taken` settlement now also counts.
- **A prompt that has ended counts nothing**, also while it waits for a message to settle (the architecture reviewer's note 1).
- **One accepted error direction**, documented and not built for: a reply with its tool call before its text would be counted one too high (the reviewer's note 3).
- `acp-agent-session.ts` is at 497 of 500 non-empty lines.
- One order was counted one short as built here; IR-010, above, corrects it.

## What IR-008 Changed

The merge of `origin/personal` `5e77d09f71`, commit `569d39421b`. Two files conflicted (the first and third rows). The others are the only other files I edited.

| File | What changed |
| --- | --- |
| `claude/session/claude-session.ts` (4 hunks) | Both sides kept: autobyteus-687's `openProcessStateOf` and billing read from the `system init` frame, after this ticket's `commandBackgrounding.processOpened()`. The base's `cancel_queued` warning is not brought back; it lives in `ClaudeSessionProcess`. 485 non-empty lines |
| `claude/session/claude-open-process-state.ts` (base file) | `capabilitiesChecked` renamed to `startMessageRead`: without the warning it guards only the one billing read |
| `docs/design-cases.md` | The base's Cases 64 to 69 stay; this ticket's 64 to 68 are now 70 to 74, with the one reference among them |
| `tests/e2e/helpers/grok-provider-turns.ts`, `tests/e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts` (both sides changed them) | The usage check expects one model call fewer for each Grok 2 prompt that took a message while it ran; every token is still expected |

No product behavior was decided by the resolution: billing is read once per process as on the base, and commands move as on the ticket.

For the review, the Grok expectation. It is a judgment of mine, and it can be overruled. (It was, by CRR-011: IR-009 corrects the count and the expectations are one call per request again.)

- What happens: Grok 2.0.25's turn total counts the tokens of both requests of such a prompt, and names one model call (`IMP-70`). The server records `modelCalls` as Grok reports it (`grok-build-usage.ts`).
- Why it shows only now: autobyteus-687 (incoming) counts calls from Grok's total, and this ticket is what puts a message into a running prompt. The merged scenarios expected one call per request: 4 of 60 failed.
- What I did: the expectation follows Grok's figure, and the statistics row is `FU-022`. The requirements do not cover call statistics, and correcting a provider's count would be new behavior. If the count must be right in this ticket, that is a design question for the Solution Designer.

## What IR-007 Changed

Cause, as the reviewer found it: IR-006 returned a notice **combined into** a message, but a notice that waits **as** a message has no preface to return. Its `forwarded` fact told the notice service the agent had heard it. Reproduced on the real server for both notices before the fix (`IMP-55`): the reviewer read the tool list path; it did fail.

| File | Change |
| --- | --- |
| `input/agent-run-input-contract.ts` (**shared**) | The `forwarded` lifecycle fact gets the optional `interruptedBeforeDelivery` |
| `input/agent-run-input-admission-state.ts` (**shared**) | One line: the fact carries the dispatch result's flag |
| `skill-update-notices/services/skill-update-notice-service.ts`, `tool-list-updates/services/tool-list-update-service.ts` | `forwarded` with the flag settles as not delivered: the change stays pending |
| Tests | One case per service through a real `AgentRun` (`tests/helpers/stoppable-agent-run.ts`, new); the AGY Stop case also checks what the sender is told |
| Docs | `agent_execution.md`, `skill_update_notices.md`, `tool_list_updates.md`, `antigravity_cli_runtime.md` |

For the review:

- **The fact is still sent, with the flag.** I did not drop `forwarded` for such an input. Every sender keeps the order it knows, so none can be left with a notice in flight (your warning). Only the two services that record what the agent was told read the flag.
- The other readers of the fact need no change: the command registry records forwarded, then the interruption; the unsent-failure observer publishes nothing for an interrupted input; the Model Router's request ends as stopped either way.
- The background task notice service also settles on `forwarded` and does not read the flag: only AutoByteus runs post such notices, and nothing there sets it.
- The conversation gets the notice row twice (the cut-off turn's and the retold one). It did before IR-006 too: 2 rows on `73534c596d` sources as with the fix (`IMP-55`).
- `agent_execution.md`'s list of when a preface is returned had missed IR-006's case; it names it now.

## What IR-006 Changed

Cause, as the reviewer found it: ending the agent waits for the reopening; the turn then starts and is interrupted before its text is written; `startTurn` answered `forwarded: false` for a turn `AgentRun` had already seen start. Reproduced first on `73534c596d` with the reviewer's probe (`IMP-48`).

| Situation on Antigravity | Before | Now |
| --- | --- | --- |
| Terminate run while the conversation reopens (the fence waits, the turn opens, the fence interrupts it) | Error "Provider rejected input after publishing a canonical turn start." | Ends interrupted, no error |
| A Stop between `TURN_STARTED` and the writing of the text | The same error | Ends interrupted, no error; the messages behind follow |
| A release while the program is still opening (member Stop, also by a Team settings save): no turn exists | Error "Antigravity could not accept this message." | Cancelled, no error, like those behind it |
| A failed opening, a failed write, a program exit | Error | Unchanged: error |

| File | Change |
| --- | --- |
| `backends/antigravity/backend/agy-agent-run-backend.ts` | `startTurn`: a Stop or `terminate` before the text is written answers `forwarded: true` with `interruptedBeforeDelivery`; a `terminate` that overtakes the opening answers `CANCELLED_START`. New `terminating` flag, set by `terminate` |
| `input/agent-run-input-contract.ts` (**shared**) | New optional `interruptedBeforeDelivery?: true` on `AgentRunBackendInputDispatchResult`. Only Antigravity sets it |
| `domain/agent-run.ts` (**shared**) | One line: a notice combined into such an input is returned (pending again), not recorded as delivered |
| `tests/.../agy-stop-keeps-the-run.test.ts`; `antigravity_cli_runtime.md` | Cases (now 21); one paragraph |

For the review:

- **Why the shared line.** Without it the fix would mark a platform notice (skill or tool-list update, restart reminder, team change) as delivered although no program received it. The preface port already promises "interrupted before forwarding" is returned.
- **One case ends "cancelled", not "interrupted".** In the release path the program is still opening, so there is no turn to interrupt, and publishing one during `terminate` would break the design's rule that no start publishes a turn any more. It is silent, and `AC-016` lets a member stop end what waits. The missing notice there stays `FU-020`; the claimed message now shares it instead of showing the odd error.
- `design-spec.md` says this message fails with an error, twice: the start-of-turn rule where `ended` came meanwhile, and the walk's row for a Stop followed at once by the exact release. TR-001 replaces that; I did not edit the design.
- `agent-run-input-admission-state.ts` is unchanged: its protocol-violation check stays for a start that really fails.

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
- Evidence and rationale: SR-015 is four small source changes in the ACP session and Grok's profile; it adds one field to the context every ACP profile receives and changes what a price is computed from. Unchanged from before: step 7 changes the lifecycle of an Antigravity run (program, run and queue no longer end together) and what `terminate` promises to the registry and to a Team member's stop. IR-006 and IR-007 each add an optional field to the input contract every runtime uses.
- Selected route: `Code Reviewer`
- Lightweight implementation self-review: `Not Applicable`
- New design impact or escalation trigger: `None` (IR-009's is resolved by SR-016)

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
| UC-009, 010, 016 (Stop on Antigravity, `AC-016`) | Turn ends as interrupted; the waiting messages become turns in order in the same conversation; with nothing waiting the run is idle and the next message works | `AgyAgentRunBackend.interrupt` → `TURN_INTERRUPTED` → `AgentRun` dispatches the next entry → `startTurn` → `openProgram` → the factory's opener (`agy --conversation`) | Built (IR-005): standalone on real `agy` (`IMP-44`); Team member and a teammate's message on scripted `agy` (`IMP-46`). Ending the agent right after Stop shows no error (IR-006; real `agy`, `IMP-53`) |
| UC-010, 011 (no delivery into a running turn) | A message waits for the turn's end, as today; only Stop on Antigravity differs, above | No delivery path into a running turn for Antigravity, DeepSeek Harness, Grok 1; only shell commands are moved | Kept |
| UC-015 | `/compact` waits for a turn of its own | `AcpAgentSession.joinTurn` | Built |
| UC-001, 012 (Grok 2, usage; `REQ-012`, `AC-017`, DS-013) | A turn that took messages counts every call whose tokens Grok reports; the average call chooses the price step | session update and `steer_settled` → `AcpTurnPrompts` → `effectContext.callsAfterAnswer` → `buildGrokBuildTurnUsagePayload` → `model_calls_in_total` → price step, statistics | Built (IR-009, IR-010): real Grok 2.0.25 through the real server (`IMP-72`, `IMP-78`) |
| UC-016 (`REQ-011`, `AC-015`) | The user sends from the box while the agent works; Stop with an empty box | `AgentUserInputTextArea` → `resolveAgentPrimaryAction` → `activeContextStore.send` → `localUserSubmission` | Built (IR-004) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Platform notices (IR-007): the two notice services; `tests/helpers/stoppable-agent-run.ts`
- Antigravity (IR-005): the three sources above; `tests/unit/agent-execution/backends/antigravity/agy-stop-keeps-the-run.test.ts` (new in IR-005; 21 cases with a real `AgentRun` since IR-006); `agy-agent-run-backend-factory.test.ts` (+2 cases: the reopening); `tests/helpers/agy-program-opener-stub.ts` (new)
- Shared admission: `autobyteus-server-ts/src/agent-execution/{domain/agent-run.ts, input/, backends/shared/unread-message-watch.ts}`
- ACP and Grok: `backends/acp/`, `backends/grok/`; Claude: `backends/claude/session/`, `src/runtime-management/claude/client/`
- AutoByteus: `backends/autobyteus/`, `autobyteus-ts/src/{agent/, tools/terminal/, tools/foreground-command-control.ts}`
- Message box (IR-004): `autobyteus-web/{services/runSubmission/, services/agentStreaming/, components/agentInput/, stores/}`
- Docs: `agent_execution.md`, `antigravity_cli_runtime.md`, `grok_build_runtime.md`, `GLOSSARY.md`, `autobyteus-ts/docs/terminal_tools.md`, three web docs

Sizes in non-empty lines (limit 500): `agy-agent-run-backend.ts` 361 (IR-006), `agy-agent-run-backend-factory.ts` 234, `agy-background-task-monitor.ts` 112. The backend stays one file (design guidance 15). Earlier rounds, base → now: `agent-run.ts` 481 → 496, `acp-agent-session.ts` 439 → 497 (IR-009 added 2), `claude-session.ts` 499 → 494 (485 after the IR-008 merge), `agent-run-input-admission-state.ts` 486 → 462.

## Important Assumptions

- `agy --conversation` resumes the stopped conversation, and its tool step numbers go on across programs (seen on agy 1.6.4: 2, 10, 14).
- Grok's `_x.ai/interject`, `_x.ai/terminal/background` and `_x.ai/session/steer_settled` behave as probed on 2.0.25 (RSK-001); every prompt Grok runs for a missed message ends as `remote-turn-`.
- Grok 2 announces a prompt (`_x.ai/queue/changed`) before its first output, and sends the answer text before it settles a message taken after it, as recorded on 2.0.25. The call count reads both.
- The Claude CLI moves a command on the SDK's `backgroundTasks(toolUseId)`; a CLI with background tasks disabled refuses, and the message waits as before.

## Known Risks

Grok's call count (IR-009, IR-010):

- A Stop between two tool calls of one unfinished reply, right after a taken message and with no earlier tool call, counts one too many (DEC-017; named by the architecture review, not measured by me).
- **A later Grok may count the call itself.** The turn would then be counted one too many and could get the lower price step. `grok-build-real-versions.e2e.test.ts` compares the count with the requests the model received, so it fails with such a version (design's risk).
- A message that just misses the turn has no usage from Grok at all, so its tokens are in no statistic (DEC-017, accepted). The accepted rarer count differences are in the design and the Grok document.
- The cases are recorded on a scripted local model. No real Grok account was used.

Seen on the merged tree (IR-008); not changed since:

- Two messages sent on one standalone run's stream without waiting for the first's acknowledgment can be admitted in reverse order (`FU-021`, `IMP-69`). The send path is base code that neither the ticket nor the merge changes, and the message box and an agent's tool calls wait for each send. The requirements promise the order of sending (UC-013, AC-008), so weigh it: the first case of `agy-stop-waiting-messages.e2e.test.ts` sends two messages that way and failed once in 11 runs.

Stop on Antigravity (IR-005):

- A release while the conversation reopens ends the claimed message "cancelled" and says nothing, like the messages behind it (`FU-020`).
- A notice cut off before delivery leaves its row in that turn although the program never got it, and shows it again when it is told (unchanged since before IR-006).
- A Stop that cannot confirm the program's end: `TURN_INTERRUPTED` has already shown the run idle, and the run then turns `ended`, so the shown status stays idle until the next event. Waiting messages end with an error.
- Background tasks stopped by a Stop still read "Stopped: the run ended", though the run lives. The web's wording is unchanged.
- While the conversation reopens (about 2 s on real `agy`) there is no turn yet, so a Stop then does nothing, as during a restore before.
- FU-017 (the program exits by itself) is now reproduced on real `agy`: after a turn failed on a model quota, the program exited, the waiting message failed and the run went offline (`IMP-44b`, twice). Out of scope by DEC-014; I added the evidence to the row.

Earlier rounds, unchanged:

- The stop call waits for the command's end only when it names the group as `-<pid>`; another way of stopping can lead to a second answer from the agent. A command that ignores the signal keeps that call 1 s; so does a call that names `-<pid>` without stopping.
- A goal's empty wake between settling a Grok message as queued and running it is taken for the message (SR-006, accepted).
- `acp-agent-session.ts` has 3 lines left and `agent-run.ts` 4 (IR-006 changed one line, added none).
- Message box: a standalone send the node refuses leaves the box empty, the text stays in the row above the error; a failed Team or Org send puts the text back. A held (mention) send refused for another reason than `COLLABORATOR_ADD_FAILED` shows its error twice, as before (read, not tested). `FU-013` and `FU-014` matter more now that Enter sends while the agent works. No refusal from a real node was provoked.

Not tested by implementation: the app with real runtimes; Antigravity live beyond two standalone journeys (`IMP-44`, `IMP-53`); a live Claude or AutoByteus provider through the built path; WSL.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Behavior Change`
- Reviewed root-cause classification: `Missing Invariant`
- Reviewed refactor decision: `Refactor Needed Now` (three small ones; step 7 splits the opener out of the launch)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: not the assessment; DS-013's counting rule (IR-009), answered by SR-016

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (the monitor's `stopped` flag, the backend's two flags)
- Dead code found elsewhere, added to `follow-ups.md`: none by me (FU-003 is the designer's).
- Shared structures remain tight: `Yes`. IR-006's field sits beside `undeliveredRetryAsStart` in the flat result type and follows its "only with `forwarded: …`" convention; splitting the type into variants would touch every backend.
- Deviations from a design principle: `None`
- IR-006 and IR-007 added no dead code. The result's flag is read by `AgentRun` and the input state, the fact's by the two notice services.
- File size guardrails: `Yes` (sizes above)

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`; no stored shape changed.

## Environment Or Dependency Notes

- macOS 26.7.5 (Darwin 25.6.0), Node v22.23.1, pnpm 10.28.2, agy 1.6.4. Load 7 to 70 from other work. Server test runs need `env -i`: the host application's variables (`AUTO_UPDATE_AGENT_RUNTIMES`) fail one unrelated update-notification file.
- `origin/personal` @ `5e77d09f71` is merged (IR-008). It changes no Antigravity backend file, nor `agent-run.ts`, `input/` or the two notice services' folders.
- The five untracked `dist/` folders in the worktree are build output and are not committed.
- `probes/api-stop-queued-node.mjs` and `send-delivery` `SDD-20`, red before IR-005, are green.
- `delegated-copy-model-change` DCM-729 (`false`, a Grok member) failed twice and then passed in an unchanged run. It is the race recorded as FU-923-01 in `tickets/done/claude-email-unknown-923/follow-ups.md`; step 7 does not reach it.
- Rule conflict: the implementation skill leaves E2E to API/E2E, while `TESTING.md` asks to run the affected callers of a changed behavior in every layer. I ran existing E2E files and browser probes; I updated expectations that stated the old behavior and added no E2E case to the suite. The Team-member check is a probe in this ticket.

## Test Impact Plan

### IR-010 (SR-016: a stopped or failed Grok 2 turn)

Written before the first source edit.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `grok-runtime` | The builder's one condition; the unit table; the real-versions case that is red | 7 |
| `acp-runtime` | The turn prompts keep another flag, for every ACP session | 3 |
| `deepseek-runtime`, `token-usage` | A context literal | 3 |
| `others` | Every ticket | — |

Searched: `git grep` over server `src`, `tests` and `docs` for `lastUnfinished`, `callsAfterAnswer`, `AcpCallsAfterAnswer` and `NO_CALLS_AFTER_ANSWER`: the three source files that hold the rule, the session's one use (unchanged), and six test files.

Each recorded order was put through the new rule before the edit: the 21 cases of `grok-call-count.log` and the 8 of `IMP-76` give the true number. Of the real-versions scenarios only the red one stops a turn that has both a tool call and a taken message; it becomes 3 of 3.

| Test Path Or Case | Group | Decision | Behavior / AC IDs |
| --- | --- | --- | --- |
| `grok-build-model-call-count.test.ts`: the 8 orders of `IMP-76` and the two `stop-in-…-command-after-taken` cases; the renamed flag | grok-runtime | Add, Needs Update | REQ-012, AC-017 |
| `acp-join-running-turn.test.ts`: tool, answer, message taken, Stop, through the session (no session case has a tool call yet) | acp-runtime | Add | AC-017 |
| The five context literals | grok, deepseek, token-usage | Needs Update | — |
| `grok-build-real-versions.e2e.test.ts` | grok-runtime | Still Valid; red before | AC-017 |
| Grok replay files, DeepSeek's scripted provider | acp-runtime, grok, deepseek | Still Valid | preserved |

Run order: `grok-build-real-versions` first, as it is what can disprove the rule; then the unit specs that reach the changed files (`vitest related`), typecheck and the three scripted files. The session, the price path and the calls of a turn that ends normally do not change, so `IMP-72` stands.

Done, with one difference: `vitest related --dir tests/unit` matched no file and ran nothing, so the reach was found by searching the unit, architecture and test-support sources for imports of the ACP, Grok and DeepSeek backends, and those folders ran (`IMP-79`).

### IR-009 (SR-015: the model calls of a Grok 2 turn that took a message)

Written before the first source edit.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `grok-runtime` | Grok's usage builder and profile; the shared e2e helper used only by Grok's tests | 7 |
| `acp-runtime` | Turn prompts, the session, the effect context type | 3 (the context gets a field) |
| `deepseek-runtime` | Its profile receives the context: literal only | 3 |
| `token-usage` | A turn's call count, which the price step and statistics read | — |
| `others` | Every ticket | — |

Searched: `git grep` over server and web tests and `test-support` for `AcpSessionEffectContext` literals (`hasCallUsage`), `buildGrokBuildTurnUsagePayload`, `model_calls_in_total` and `tookMessage|shortNamed|namedCalls`. Readers of the value in production code: `token-cost-calculator.ts` (price step) and `modelCallsOf` (statistics, run records); Grok's builder is the one runtime writer. Both readers want the true number, so neither changes; no web source reads Grok's report.

| Test Path Or Case | Group | Decision | Behavior / AC IDs |
| --- | --- | --- | --- |
| `unit/.../grok/grok-build-model-call-count.test.ts` (new): every recorded order of `grok-call-count.log` and the text-and-tool replies of the architecture review, over `AcpTurnPrompts` and the builder; a prompt that ended counts nothing; the price step at 2 × 120,000 tokens | grok-runtime | Add | REQ-012, AC-017 |
| `unit/.../acp/acp-join-running-turn.test.ts`: the frames of `answer`, `stop-after-taken`, `error-after-taken` through the session | acp-runtime | Add | AC-017 |
| `grok-build-session-profile.test.ts`, `deepseek-harness-session-profile.test.ts`, `token-usage-model-call-fold.test.ts`: context literals. `grok-build-compaction.test.ts` and `grok-build-running-turn-messages.test.ts` hold such a literal too; the design names only the first three | grok, deepseek, token-usage | Needs Update (the new field) | — |
| `e2e/helpers/grok-provider-turns.ts`, `grok-build-real-versions.e2e.test.ts`: `tookMessage`, `shortNamed`, `namedCalls` | grok-runtime | Needs Update: the count is the number of requests again | AC-017 |
| `probes/impl-grok-price-step.e2e.test.ts.txt` (new): real Grok 2, real server, two calls of 120,000 input tokens | grok-runtime | Add (probe), red first | AC-017's words |

AC-017, case by case: a message while the agent writes (unit, probe); during a command, or two answered together (unit, real-versions); several after several answers (unit); a call cut off by Stop or failed (unit, session); a turn without a message (unit, real-versions). Then the whole server `test:unit` and typecheck, because the ACP session is shared; also the two Grok replay files and DeepSeek's scripted provider, which drive that session. Every planned case is done.

### IR-008 (merge of `origin/personal`, DR-001): rerun plan

Written before the merge, from `TESTING.md` "After a base refresh" and delivery's groups.

- Validated before: product code `c03c382bc2`; ticket head `90a490330a`. Merge base `3060fe3960`; base merged: `5e77d09f71`.
- Sets (outside `tickets/`): own 150 files, incoming 772, both 13. Expected conflicts: `claude-session.ts`, `docs/design-cases.md`.
- The lockfile only moves the server's `ws` from development to production dependencies (no version changes). Changed for our tests: `vitest.config.ts` with `tests/setup/no-file-shares.ts`, `tests/e2e/helpers/`, the Prisma schema and migration `20261223120000`.

| Step | What runs | Why |
| --- | --- | --- |
| 1. Cheap gates | Frozen install, builds, server and web `typecheck`, web `codegen:check`, `check:contract-dist`, licensing, artifact hygiene, test catalog, web boundary and localization guards, `git diff --check`, `check:module-cycles` (both modes) | Both sides must still fit |
| 2. Resolved by hand | `claude-session` unit tests; `claude-busy-agent-message-loopback`; incoming usage and billing cases that drive a `ClaudeSession` | The hunks mix the two sides |
| 3. Both sides, and our tests that exercise incoming files | Whole server `test:unit`; our integration files and scripted E2E files; the notice and Stop E2E set of IR-007; our web specs, `vitest related` on the two shared web files; `test:conversation-order`; `grok-build-real-versions` (local model) | The whole unit suite because the shared test bootstrap changed and our change is on every run's path: an import search cannot bound which incoming tests reach it |
| 4. Incoming tests that import our files | The unit ones are in the whole unit run; `deepseek-harness-scripted-provider`, `claude-sdk-selected-model-graphql` E2E; `useTokenUsageWorkspaceScope.spec.ts` | Found by import, two levels through test helpers |
| 5. Schema changed | Migration tests and the startup E2E files | `TESTING.md` step 5 |

Not planned: live-gated files that need a real model or account (the busy-agent message files on LM Studio, Claude and Codex, the long-turn and Grok live files, the Antigravity live ones); the web browser probes (the base's only changes to the two shared web files are in token usage).

The run matched the plan with two differences: `vitest related` stopped before any test (`ERR_LOAD_URL` on the directory `autobyteus-web/graphql`), so the 48 specs that import one of the two shared files ran instead; and two Grok test files were adapted, after which the server typecheck and `grok-build-real-versions` ran again. Results are under Checks Run.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | State |
| --- | --- | --- | --- | --- |
| `grok-provider-turns.ts`, `grok-build-real-versions.e2e.test.ts`: the usage check | grok-runtime | Needs Update: Grok names one call fewer for a prompt that took a message | the incoming usage accounting; `FU-022` | Done, 60 of 60 (`IMP-66`) |
| `agy-stop-waiting-messages.e2e.test.ts`, first case | antigravity-runtime | Still Valid; can fail by `FU-021`. API/E2E's test, not changed | AC-016 | 1 of 11 runs failed (`IMP-69`) |

### IR-007 (CR-005: a waiting notice whose start is cancelled)

Written after the first source edit, not before it.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `skills` | The skill notice service | — |
| `mcp-and-tool-lists` | The tool list notice service | — |
| `agent-runs` | The input state and the lifecycle fact, used by every runtime | 3, 4 |
| `antigravity-runtime` | The only runtime that sets the flag; its Stop case | 4 |
| `others` | Every ticket | — |

Searched: `git grep` over the server tests for `"forwarded"` and `interruptedBeforeDelivery`: 20 files. 12 are unit files (in the whole run, `IMP-59`) and 1 is this round's helper. Of the 5 integration files, 4 ran (the two notice files, `IMP-58`; the AutoByteus append and the Codex rejection-logging files, `IMP-61`) and the Codex backend-factory file is live-gated, not run. Of the 2 E2E files, the Claude streaming-lifecycle one is live-gated, not run, and `remote-delegation-two-server` matches only its HTTP forwarding. Only the Antigravity backend sets the flag, so the two files not run see unchanged facts.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | State |
| --- | --- | --- | --- | --- |
| `skill-update-notice-service.integration.test.ts`: a waiting notice cut off before its text is told again; later ones still go out | skills | Add | AC-016; the notice feature's "a failed delivery keeps the change pending" | Done (`IMP-56`) |
| `tool-list-update-service.integration.test.ts`: the same | mcp-and-tool-lists | Add | the same | Done (`IMP-56`) |
| `agy-stop-keeps-the-run.test.ts`, the Stop-before-text case: also what the sender is told | antigravity-runtime | Needs Update | AC-016 | Done (`IMP-56`) |
| `probes/review-agy-notice-own-input.e2e.test.ts.txt`; mine adds the tool list | skills, mcp-and-tool-lists | Add (probe) | the same | Fail before, pass after (`IMP-55`) |
| `agy-skill-update-notice-transport`, `agy-skill-definition-changes-transport`, `tool-list-reopen-failure`, `agy-stop-waiting-messages`, `agy-interrupt-resend-transport` e2e; `native-skill-notice-history` | several | Still Valid | preserved | Ran (`IMP-58`) |

Because the input state is on every run's path, the whole server `test:unit` and the typecheck run.

### IR-006 (TR-001: ending the agent while the conversation reopens)

Written before the code change.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `antigravity-runtime` | The changed start in the backend | — |
| `agent-runs` | One line of `AgentRun` and one field of the input contract, used by every runtime | 3, 4 |
| `teams`, `orgs`, `collaboration` | A member's release while a start is pending | 4 |
| `claude-runtime`, `codex-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime`, `autobyteus-runtime` | Their input passes the changed `AgentRun` line; none of their backends sets the field | 4 |
| `others` | Every ticket | — |

| Test Path Or Case | Group | Decision | Behavior / AC IDs | State |
| --- | --- | --- | --- | --- |
| `agy-stop-keeps-the-run.test.ts`, "waits for the start's answer when asked …" | antigravity-runtime | Needs Update: the message is cancelled, not failed | AC-016 | Done (`IMP-49`) |
| the same file, "keeps the run stopped when the Stop comes before the text is written" | antigravity-runtime | Needs Update: the message ends interrupted, its notice stays pending | AC-016 | Done (`IMP-49`) |
| the same file, new cases: ending the agent while it reopens; a write or a program that fails still shows its error | antigravity-runtime, agent-runs | Add | AC-016 | Done (`IMP-49`) |
| `probes/review-agy-terminate-message.spec.ts` | agent-runs | Still Valid: it showed the failure before the change | AC-016 | No failure now (`IMP-48`) |
| `agy-stop-waiting-messages.e2e.test.ts`, `agy-interrupt-resend-transport.e2e.test.ts` | antigravity-runtime | Still Valid | AC-016 | Ran, 7 of 7 (`IMP-52`) |
| `AgentRun` notice (preface) and input admission tests | agent-runs | Still Valid | preserved | Ran in the unit suite (`IMP-51`) |

Because `AgentRun` is on every run's path, the whole server `test:unit` and the typecheck run.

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

Each row is the latest run of its check. Every log names its command, commit and environment in its header. Step 7 changes only the three Antigravity sources, so rows of checks that run no Antigravity backend stand. IR-006 changes what happens only when an Antigravity start meets a Stop or `terminate` before its text is written; no other runtime sets the new field, so their runs pass the changed `AgentRun` line with the value they passed before. Earlier rows stand, except server unit, typecheck and build, the Stop E2E files and the guards, rerun below.

IR-010, on `7039a7c840`. SR-016 changes one condition and the flag behind it. `IMP-72` (a turn that ends normally), `IMP-75` (the whole unit suite; the specs that reach the change ran again) and `IMP-76` (Grok alone) stand. Replaced: `IMP-73` by `IMP-78` and `IMP-80`, `IMP-74` by `IMP-80`, `IMP-77` by `IMP-81`.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Result | Evidence / Look For |
| --- | --- | --- | --- | --- | --- |
| IMP-78 | `grok-build-real-versions` | the tree of `7039a7c840` | real Grok 1.x and 2.0.25 through the real server, among them Stop after a taken message | `Pass`: 60 of 60 | `evidence/IMP-78-grok-real-versions.log`; "60 passed (60)" |
| IMP-79 | Unit and architecture specs that reach the changed sources; then the new cases against a copy that does not note a tool call | the tree of `7039a7c840` | the rule and its callers | `Pass`: 75 files, 615 tests; the broken copy fails 11 cases | `evidence/IMP-79-unit-and-mutation.log`; "615 passed", "11 failed \| 43 passed" |
| IMP-80 | Server `typecheck`; two Grok replay files; DeepSeek's scripted provider | the tree of `7039a7c840` | source and tests; the ACP session end to end | `Pass`: production errors 0; 11, 3 and 6 | `evidence/IMP-80-typecheck-and-e2e.log`; "[typecheck] PASS" |
| IMP-81 | `check:contract-dist`, `check:module-cycles` (both modes), licensing, hygiene, test catalog, `git diff --check` | `7039a7c840` | repository guards | `Pass`; the module-cycle "review" line unchanged | `evidence/IMP-81-gates.log`; "no new reciprocal folder pair (exit 0)" |

Not run in IR-010: the whole server unit suite (see `IMP-75` above), live-gated Grok files (they need a real account), the integration suite, the other E2E files, the web app, the packaged app, WSL.

IR-009, on `f1716e09e3`. SR-015 changes the number of model calls of a Grok 2 turn and adds one field to the context of the ACP profiles. Rows of earlier rounds stand, except these, which the rows below replace: typecheck (`IMP-62`), server unit (`IMP-64`), the Grok versions and DeepSeek files of `IMP-66`, the guards (`IMP-63`).

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Result | Evidence / Look For |
| --- | --- | --- | --- | --- | --- |
| IMP-72 | `probes/impl-grok-price-step.e2e.test.ts.txt`: AC-017's price step, real server, real Grok 2.0.25, scripted model | before: product code of `b6740ab908`; after: the tree of `f1716e09e3` | session, builder, price step, summary | `Fail` before, as expected; `Pass` after, with and without a message | `evidence/IMP-72-grok-price-step.log`; 1 call at `long_context_gt_200k` before, 2 at `standard_le_200k` after |
| IMP-73 | Two Grok replay files, DeepSeek's scripted provider, `grok-build-real-versions` | the tree of `f1716e09e3` | the ACP session and Grok's profile end to end | `Pass`: 11, 3 and 6. **`Fail`: real-versions 59 of 60**, the order of the Design Impact | `evidence/IMP-73-e2e-acp-grok.log`; `"modelCallCount"` 3 expected, 2 received |
| IMP-74 | Server `typecheck` | the tree of `f1716e09e3` | source and tests | `Pass` | `evidence/IMP-74-typecheck.log`; "production errors: 0" |
| IMP-75 | Whole server `test:unit` under `env -i` | the tree of `f1716e09e3` | unit and architecture, with the 30 new cases | `Pass`: 12056 passed, 9 skipped | `evidence/IMP-75-server-unit.log`; "1330 passed \| 5 skipped" |
| IMP-76 | `probes/impl-grok-call-count-stopped.mjs`, 8 orders, then the rule replayed as designed and amended | Grok alone | the counting rule | The designed rule is wrong in 6 of 8; the proposal in none | `evidence/IMP-76-grok-stopped-turn-counts.log`; "wrong: 6", "wrong: 0" |
| IMP-77 | `check:contract-dist`, `check:module-cycles` (both modes), licensing, hygiene, test catalog, `git diff --check` | `f1716e09e3` | repository guards | `Pass`; the module-cycle "review" line of `IMP-63`, unchanged | `evidence/IMP-77-gates.log`; "3779 test files in 67 groups … OK" |

Not run in IR-009: live-gated Grok files (they need a real account), the server integration suite, the other E2E files, the web app (no web change), the packaged app, WSL.

IR-008, on the merge commit `569d39421b`. All but `IMP-63` ran on the merged tree before it was committed; only the two Grok test files changed after some of them, as noted.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Result | Evidence / Look For |
| --- | --- | --- | --- | --- | --- |
| IMP-62 | Frozen install, `test:integration:prepare`, server `typecheck` | `569d39421b` | server source, tests, the built packages | `Pass` | `evidence/IMP-62-merge-build-typecheck.log`; "production errors: 0" |
| IMP-63 | `check:contract-dist`, `check:module-cycles` (`--ticket` and integrated, against `origin/personal` `5e77d09f71`), licensing, hygiene, test catalog, web boundary and localization guards, `git diff --check` | `569d39421b` | repository guards | `Pass`. One module-cycle "review" line: three files this ticket added join the server's existing cyclic group (433 → 436), as in `IMP-47`; no new folder pair | `evidence/IMP-63-merge-gates.log`; "no new reciprocal folder pair (exit 0)" |
| IMP-64 | Whole server `test:unit` under `env -i` | `569d39421b` | unit and architecture, among them `claude-session` and the incoming usage and billing cases | `Pass`: 12026 passed, 9 skipped | `evidence/IMP-64-server-unit.log`; "1329 passed \| 5 skipped" |
| IMP-65 | Eight integration files | `569d39421b` | AutoByteus, Codex logging, the two notice services, background-task notices, app-data migrations | `Pass`, 82 of 82 | `evidence/IMP-65-integration.log`; "82 passed (82)" |
| IMP-66 | Scripted end-to-end files, one run each | `569d39421b` | Stop, notices, tool list, Claude busy message, Claude billing, DeepSeek, Grok versions, skills | `Pass` but for one ordering case (`IMP-69`). `grok-build-real-versions`: 56 of 60 before the expectation change, 60 of 60 after | `evidence/IMP-66-e2e-touched.log`; "60 passed (60)" |
| IMP-67 | 27 migration and startup E2E files, one run each | `569d39421b` | the incoming schema and migration with this ticket's server | `Pass`: every file exit 0; cases without their gate or earlier build are skipped | `evidence/IMP-67-e2e-migrations.log` |
| IMP-68 | `pnpm test:conversation-order` | `569d39421b`, and `5e77d09f71` alone | live and stored conversation order | `Fail`, as on the base alone: 8 of 85 on both (the harness cannot map the base's new usage frame; autobyteus-953 `FU-004`). 85 of 85 with that frame left out for one run | `evidence/IMP-68-conversation-order.log`; "85 passed (85)" |
| IMP-69 | The failed ordering case ten more times; then with the first message's check held 200 ms | `569d39421b` | the base's send path | 10 of 10 passed; reversed with the delay | `evidence/IMP-69-send-order.log` |
| IMP-70 | Grok's own usage reports for two scenarios | `569d39421b` | real Grok 2.0.25, scripted model | `modelCalls` one fewer for the prompt that took a message | `evidence/IMP-70-grok-model-calls.log` |
| IMP-71 | Web specs of the ticket, the 48 specs that import a shared file, `typecheck`, `codegen:check` | `569d39421b` | the merged web app's touched parts | `Pass`: 214 and 570 tests; production type errors 0; generated GraphQL current | `evidence/IMP-71-web.log`; "48 passed (48)" |

What stands from before the merge, because the base leaves what each one checks unchanged: `IMP-44` and `IMP-53` (real `agy`; no Antigravity file), `IMP-26` (native `run_bash`; no `autobyteus-ts` agent or tool file), `IMP-08` (real Grok; no ACP session file, in Grok's folder only usage and skill linking), `IMP-31` and `IMP-42` (browser; on the message box's path the base changes only token usage).

- Base merged this round: `Yes`, `origin/personal` `5e77d09f71`; rerun plan above ("IR-008"). Fetched again after the checks: unchanged.
- Not run in IR-008: live-gated files that need a real model or account (busy-agent messages on LM Studio, Claude, Codex, and their Team-member cases; long-turn; Grok live; the Codex and LM Studio factory integration files; Antigravity live), the web browser probes, the whole server integration suite, the whole web suite, the other E2E files, the app window, the packaged app, a real phone, WSL.

IR-007. It changes a lifecycle fact only for an input the Antigravity backend marks `interruptedBeforeDelivery`, and only the two notice services read the mark, so earlier rows stand (`IMP-53` among them: the backend is unchanged). Rerun or new:

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Result | Evidence / Look For |
| --- | --- | --- | --- | --- | --- |
| IMP-55 | The reviewer's probe and mine (skill and tool list), real server and WebSocket, scripted `agy` | before: services and input state as in `a9ce06a6b6`; after: `c03c382bc2` | the whole notice journey of CR-005 | Lost before; told after, for both | `evidence/IMP-55-notice-own-input-real-server.log`; "nextInputToldTheAgent" false, then true |
| IMP-56 | The two new cases and the AGY Stop file, with three parts of the fix removed in turn | `c03c382bc2` | the fact and both services | `Pass`; each removal is caught | `evidence/IMP-56-notice-cases-mutants.log`; "75 passed (75)", then 1, 1 and 3 failed |
| IMP-57 | Server `typecheck` and `build` | tree committed as `c03c382bc2` | source, tests, built server | `Pass` | `evidence/IMP-57-typecheck-build.log`; "[typecheck] PASS" |
| IMP-58 | Five scripted end-to-end files and the two notice integration folders | `c03c382bc2` | notices and Stop on the real server | `Pass`: 68 passed, 1 skipped (GitHub-gated) | `evidence/IMP-58-e2e-notices-and-stop.log`; "8 passed (8)" |
| IMP-59 | Whole server `test:unit` under `env -i` | `c03c382bc2` | server unit and architecture | `Pass` | `evidence/IMP-59-server-unit.log`; "11703 passed \| 9 skipped", no failure |
| IMP-60 | `check:test-catalog`, `check_licensing.py`, `check_repository_artifact_hygiene.py`, `check:module-cycles --ticket`, `git diff --check` | `c03c382bc2` with this round's documents | repository guards | `Pass` | `evidence/IMP-60-guards.log`; "3729 test files in 65 groups … OK", "no new reciprocal folder pair (exit 0)" |
| IMP-61 | Two more integration files that read the forwarded state (AutoByteus append, Codex rejection logging) | `c03c382bc2` | runtimes that never set the flag | `Pass`, 8 of 8 | `evidence/IMP-61-fact-readers-integration.log`; "8 passed (8)" |

IR-006:

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Result | Evidence / Look For |
| --- | --- | --- | --- | --- | --- |
| IMP-48 | The reviewer's probe before and after | `73534c596d`, `277699671a` | real `AgentRun` and backend, Terminate while reopening | Failure reproduced, then none | `evidence/IMP-48-reviewer-probe.log`; before `"kind":"failed"`, after `"failures":[]` |
| IMP-49 | The unit file, then against three broken copies of the fix | sources of `277699671a` | the TR-001 rules and the errors that must stay | `Pass`; each broken copy is caught | `evidence/IMP-49-unit-cases-mutants.log`; "21 passed (21)", then 5, 1 and 2 failed |
| IMP-50 | Server `typecheck` and `build` | tree committed as `277699671a` | source, tests, built server | `Pass` | `evidence/IMP-50-typecheck-build.log`; "[typecheck] PASS", 0 production errors |
| IMP-51 | Whole server `test:unit` under `env -i` | `277699671a` | server unit and architecture | `Pass` | `evidence/IMP-51-server-unit.log`; "11703 passed \| 9 skipped", no failure |
| IMP-52 | The two scripted-AGY E2E files that cover Stop | `277699671a` | Stop, Team member, ended right after Stop, failed reopening, interrupt and resend | `Pass`, 7 of 7 | `evidence/IMP-52-e2e-agy-stop.log`; "7 passed (7)" |
| IMP-53 | `probes/impl-agy-terminate-live.mjs`: TR-001's journey, Terminate 0.1, 0.8 and 1.5 s after Stop, real `agy` 1.6.4 | `277699671a` | built node, real program, real model | `Pass`; all three landed while reopening | `evidence/IMP-53-agy-real-terminate.log`; "RESULT PASS", "no ERROR frame" |
| IMP-54 | `check:test-catalog`, `check_licensing.py`, `check_repository_artifact_hygiene.py`, `check:module-cycles --ticket`, `git diff --check` | `277699671a` with this round's documents | repository guards | `Pass` | `evidence/IMP-54-guards.log`; "3729 test files in 65 groups … OK", "no new reciprocal folder pair (exit 0)" |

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
- Not run before the merge: live provider suites and the live-gated E2E (the Antigravity live suites among them), the whole server integration suite after step 7, the other scripted-AGY E2E files and the browser probes after IR-006, CR-005's notice journey on real `agy`, the whole web suite after `86e523ce7b` (only probe files changed), a member Stop during the reopening on a built node (unit only), the app window, the packaged app, a real phone, WSL.

## Frontend Rendered-Result Check (When Applicable)

- IR-010: `Not Applicable`; no web file changed.
- IR-009: `Not Applicable`; no web file changed. The call count is shown by existing statistics views, checked at the server's GraphQL summary (`IMP-72`), not rendered by me.
- IR-008: `Not Applicable`; the resolution edited no web file. The merged web app was not rendered by me.
- IR-007: `Not Applicable`; no web source changed.
- IR-006: `Not Applicable`; no web source changed. The stream carries no `ERROR` frame for the journey (`IMP-53`), so the red box has nothing to show; not rendered again by me.
- IR-005: `Not Applicable` for new UI; no web product source changed. The rendered behavior at Stop was run in the desktop renderer and the phone page (`IMP-42`); `IMP-42-SDD-20-after-stop.png` shows both waiting messages answered in order, the agent Idle, no error.
- IR-004 (the message box): checked in the desktop renderer (1440×900) and the phone page (390×844) for a standalone agent, a Team member and an Org member: button and Enter states, "Sending", a refused send, the queued tray, "Stopping…" (`IMP-31`). One look to know about, by design: a refused message and its error stand above messages still marked "Queued". Not exercised in the rendered surface: an upload or a skill-tag-only draft while working, compaction recovery, a real provider runtime, a real phone's keyboard, the packaged app.

## Downstream Coverage Hints / Suggested Scenarios

From IR-009 and IR-010: AC-017's journey in the app with a real Grok 2 account: in a long conversation send a message while the agent writes, then read the turn's model calls and cost. Also once with a turn that used a tool, pressing Stop while the agent answers the message. `probes/impl-grok-price-step.e2e.test.ts.txt` runs the first of the two, without Stop, with a scripted model and no account.

From IR-008: if `agy-stop-waiting-messages.e2e.test.ts` is to be steady, its first case should wait for each send's acknowledgment before the next send (`FU-021`; I did not change API/E2E's test). `TESTING.md`'s `conversation-order` check is red on `personal` itself (autobyteus-953 `FU-004`).

`TR-001` to `TR-003` are resolved (CRR-010). `FU-020` stays a follow-up; `CR-004` is resolved. Hints from earlier rounds:

From IR-006: a Team member stopped from the settings panel while its conversation reopens now ends the claimed message silently (`FU-020`'s release path).

- `J4-TERM`: `probes/impl-agy-terminate-live.mjs` is the same journey on a built node without the app, at three delays.
- From IR-007: a skill or tool list change while an Antigravity agent works, Stop, Terminate while it reopens, then "continue": the agent hears the change. On real `agy` not tried.
- A member stopped from the settings panel right after a chat Stop, with a message waiting: unit only so far.

## API / E2E / Executable Coverage Investigation And Execution Still Required

API/E2E passed on `c03c382bc2` (API-REV-005), and delivery's evidence check passed there. It has not run on the merged tree (IR-008), IR-009 or IR-010. What each reaches, and what did not run, is under Checks Run. The checks here are implementation checks, not sign-off.
