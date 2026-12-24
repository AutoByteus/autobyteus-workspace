# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (approved, SR-003; SR-008 current, its UC-016 part waits for DEC-009)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-006)
- Supplemental Task Artifacts Reviewed As Context: `probes/`, `evidence/`, `solution-handoff.md`, `follow-ups.md`
- Relevant Solution Revision IDs: SR-003 (requirements), SR-005, SR-006 (design)
- Design Review Report Reviewed As Context: `design-review-report.md`, round 5
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-005 (Pass)
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-003 (IR-002 = the change; IR-001 = Design Impact IMP-DI1)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`
- Current Review Round: 3
- Review Scope: `Targeted Delta Review`. The product change since round 2 is 44 lines in `background-process-manager.ts` and one argument in `run-bash.ts`: the place CR-002 names. No spine, stored shape or shared interface changes. Everything else is carried from round 1, whose code is unchanged
- Trigger: `/implementation_engineer`, IR-003 (Local Fix of CR-002, correction of CR-001)
- Prior Review Round Reviewed: 2 (CRR-002, Fail)
- Latest Authoritative Round: 3
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API-REV-001
- Delivery fields: `N/A`
- Failing Case IDs: `N/A` (round 2: BAM-03, BAM-03Q, J-AB-04)

All paths without a root are in this ticket's folder. `S` is `autobyteus-server-ts/src`, `B` is `S/agent-execution/backends`, `T` is `autobyteus-ts/src`.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Input admission is on every run's path, and three runtimes in two packages change.

## Review Scope

- Changed implementation and behavior reviewed: `git diff ef0fee9692..9d872a16cd`, without `tickets/` (89 files, +2893/-372).
- Files / areas reviewed: every changed source file, read whole or by its changed paths with their callers; all changed tests and fixtures; documentation; the recorded evidence of IMP-08 to IMP-17.
- Round 3: `git diff 5445e6340c..4617f48d45`, product, tests and docs read whole; the handoff, IR-003 and the logs IMP-18 to IMP-27.
- What I ran in round 3: `probes/review-stop-forms.mjs` on the built package: seven ways an agent may write the stop call (`evidence/review-stop-forms.log`); no recorded run compares them. I did not repeat recorded checks.
- What I ran myself in round 1: `configured-skill-on-demand-loading.e2e.test.ts` (4 of 4 pass, at `9d872a16cd`), because the diff changes it and no recorded run contains it; `git merge-tree` with `origin/personal` @ `13324d3376`; sizes, imports and dead-name searches. I did not repeat recorded checks.
- Explicit exclusions: the running app, live providers and WSL.

## Use Cases And Behavior Basis

- Approved requirements basis understood: a message to an agent that waits for a long shell command is read within 6 s in the same turn, and the command keeps running. Codex, Antigravity, DeepSeek Harness and Grok 1 stay as they are.
- Design spec's use cases and production paths verified against the implementation: Yes
- Design review report and round confirmed: Yes, round 5
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none
- Remaining material ambiguity: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Behavior |
| --- | --- | --- | --- |
| UC-001, 002, 003 | Confirmed | One queue for all senders: `AgentRun.claimNextInput` (`S/agent-execution/domain/agent-run.ts:357`) → backend. The watch tries 3 s after the message's arrival, then 1 s after each try ended (`B/shared/unread-message-watch.ts`). Claude: `backgroundTasks(toolUseId)`. Grok 2: `_x.ai/interject`, then `_x.ai/terminal/background`. AutoByteus: `Agent.moveRunningCommandsToBackground` | - |
| UC-004, 005 | Confirmed | AutoByteus: `BackgroundProcessManager.takeOver` registers the command with `kill -- -<pid>` and records one end (`T/tools/terminal/background-process-manager.ts:135`). The end notice names the same stop command. `run_bash` → `takeEndsSince(mark, command)`: a call that names the group waits for the recorded end and returns it. Claude: the CLI's own task, with the text of `runningCommandMovedNote` | - |
| UC-006 | Confirmed | No try before 3 s. The offer to move is withdrawn when the foreground part ends (`T/tools/terminal/command-execution/shell-command-executor.ts`, `withdraw`) | - |
| UC-007 | Confirmed | Claude: `PreToolUse` hook refuses while `movedForUnread`. AutoByteus: `run_bash` returns `not_started` until `messagesTaken()` before the next model request (`T/agent/loop/llm-phase.ts:237`) | - |
| UC-008 | Confirmed | Every open `run_terminal_command` call gets its own request (`B/acp/session/acp-running-turn-delivery.ts:61`) | - |
| UC-009 | Confirmed | Claude and Grok: the message ends with the turn; Grok's resent prompt is cancelled in the stopping turn. AutoByteus: the closed intake refuses it and it starts the next turn. The watch is cleared at Stop on all three | - |
| UC-010 | Confirmed | Antigravity, DeepSeek Harness and Codex never answer `{ settled }`, so the admission walks as before. Grok 1 or an unreadable version gives no `runningTurnMessages` | - |
| UC-011 | Confirmed | Only `Bash`, `run_terminal_command` and `run_bash` are moved | - |
| UC-012 | Confirmed | `AcpTurnPrompts` keeps Grok's prompts in the turn while a message is expected, and uses up only a message settled as `runs_next` (AR-008) | - |
| UC-013 | Confirmed | `waiting_in_turn` frees the claim. The walk skips it in the active turn only and stops at it in any other turn, so the order holds for refusals and Stop | - |
| UC-014 | Confirmed in code | Claude takes the real start from the hook's `duration_ms`; AutoByteus uses the call's start. The card shows the result as given. The app itself is not checked | - |
| UC-015 | Confirmed | `/compact` is refused into a running turn, `acp-agent-session.ts:197` | - |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal Or Event | Entry Surface | Shape | Forward Path | Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-001 to 008, 013, 014 | User / System | User, another agent, or the platform | Tell a working agent something that matters now | Composer, `send_message_to`, notices | Normal | As the use-case table | Read in the turn, command runs on | Requirements; probes; IMP-08 | Supported Normal Scenario | Use |
| SC-2 | UC-009 | User | User | Stop the turn | Stop | Normal | As the use-case table | Turn ends, moved command stays | REQ-008 | Supported Normal Scenario | Use |
| SC-3 | UC-012 | User | User | Message as Grok finishes | Composer | Explicit Edge | `steer_settled` → `remote-turn-` prompt | Answered once, same turn | Seven recordings | Supported Explicit Edge Scenario | Use |
| CT-1 | TESTING.md, "Using the test catalog" | Contract | Implementation Engineer | The plan names every group whose tests the change touches | Handoff | - | API/E2E works from the union of both picks | - | `TESTING.md:172` | Contract | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract | Reality Check | Path / Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | `moveShellCommands` awaits each request in one loop. One refused request would keep the later commands from being moved | SC-1, UC-008 | A user messages Grok while it runs parallel commands. The case needs Grok to refuse the first request, and it does not | None shown | `evidence/grok-mcp.log:25-28`: asked to move an MCP call it cannot move, Grok answers `{"result":{}}` and the call runs on. Every other recorded answer is `{}` too | `Reject` | - | The refusal the case needs is not Grok's behavior. A Grok that answers nothing for 30 s would also not take the message |
| C-02 | A Grok `remote-turn-` announcement gives no note any more; Grok 1's text comes in that announcement | UC-010 | A Grok 1 agent wakes itself | Its own wakes are named `task-completed-…`, which keep their note | Grok 1 replay tests; `grok-build-prompt-signals.test.ts` | `Reject` | - | Preserved behavior holds |
| C-03 | A goal's empty wake between a settlement and the message's prompt ends the turn early | UC-012 | - | The message is answered in the next turn; nothing is lost | SR-006, Risks; `grok_build_runtime.md`, "One known limit" | `Reject` | - | Accepted, recorded design decision |
| C-04 | `takeOver` when the run ended in the same instant opens a log after the folder was removed | SC-1 | Needs the run's end between the move and its next microtask | A leftover temp file | `background-process-manager.ts:135-147` | `Reject` | - | A coincidence nobody produces; the group is still stopped |
| C-06 | A stopped moved command's end is missing from the stop call's result, and a notice starts a second turn | SC-1, UC-005, REQ-005 | The agent stops the outdated command; no coincidence | `run_bash` → `takeEndsSince` → the end is recorded after the call returned → notice | BAM-03, J-AB-04, `evidence/review-stop-end-origin.log` | `Promote` | This ticket | CR-002, resolved in round 3 |
| C-07 | A stop that does not name the group (`pkill`, a variable, a script) can leave the end to a notice, so the agent answers twice | SC-1, UC-005 | The agent has the exact stop command from the call's result, and again from every notice. It must set that aside and find another way | The command stops and its end is told once; the cost is one extra turn | `evidence/review-stop-forms.log`: `pkill -f` 4 of 5 | `Reject` | - | Accepted limit, stated in `terminal_tools.md`. The design promises the end for the command it gives |
| C-08 | A stop the command ignores keeps the call 1 s; so does a call that names `-<pid>` for another purpose | SC-1, UC-005 | An agent stops a program that handles TERM slowly | At most about 1 s more in one call; the task stays listed as running | Same log: 1.08 to 1.10 s, then `kill -9` reports the end | `Reject` | - | Accepted limit. CR-002's point 2 protects calls that do other work, and they do not wait |
| C-09 | The rule reads the text of the agent's command to know that it stops the group | UC-005 | - | A form the text test misses falls back to C-07 | Same log: plain, `-TERM`, quoted, redirected and "stop, then rerun" all give the end in the call, 40 of 40 | `Reject` | - | A design preference without a shown failure. The text only decides whether to wait, never what is reported |
| C-05 | The Test Impact Plan lists three groups as unaffected whose tests the change edits | CT-1 | The plan's author, on every ticket | See CR-001 | See CR-001 | `Promote` | This ticket | CR-001, resolved in round 3 |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | Use-case table; refusals, late results, runtime failure, root shutdown and Stop traced in `agent-run.ts` and the admission state. Round 3: the stop call waits for the recorded end; `handle.completion` cannot reject and `movedEnd` ends by the executor's own deadlines, so the call always returns | None |
| Matches approved supplemental artifacts | 1 | Pass | Frames and order match `evidence/grok-names-*.log`, `claude-hooks-*.log`; `IMP-08` on the real CLI | None |
| Data contract followed | 2 | Pass | `AgentRunBackendInputWaiting`, `RunningCommandMoved`, `CommandNotStarted`, `BackgroundTaskStart.stopCommand?`, `mayBeResentMessage`: each has the writer and reader the design names | None |
| Persisted-data decision followed | 2 | Pass | `Not Affected`; no stored shape changes | None |
| Reusable owned structures | 2 | Pass | One watch, one file of notes, one duration format | None |
| Shared-structure tightness | 2 | Pass | `CommandRunOutcome` and the executor's results are tagged unions without spare fields | None |
| Data-flow spine preserved | 3 | Pass | DS-001 to DS-009 run through the owners the design chose | None |
| Off-spine concern clarity | 3 | Pass | Watch and notes serve their owners | None |
| Task design health assessment preserved | 4 | Pass | `Missing Invariant`; the three small refactors are done | None |
| Ownership boundary | 4 | Pass | The one-dispatch check lives only in `claimNextInput`. The held-back rule has two owners by design (Claude's CLI, the native turn), with the reason in the design's overlap table | None |
| Existing capability reuse | 4 | Pass | `AcpClientConnection.extension`, `BackgroundProcessManager` and the notice are extended | None |
| Repeated coordination ownership | 4 | Pass | Timing only in `UnreadMessageWatch` | None |
| No unjustified duplication | 4 | Pass | `keepAfterForeground` serves both the normal and the moved path | None |
| Empty indirection | 4 | Pass | `ForegroundCommandControl` keeps tools from importing the turn | None |
| Authoritative Boundary Rule | 4 | Pass | The backend moves commands only through `Agent`; sessions do not reach into the watch | None |
| Dependency graph | 5 | Pass | IMP-17: 76 / 220 / 254 reciprocal folder pairs at depth 1, 2, 3, base = candidate, 0 new, exit 0 (only that log was committed after the tested commit). The one "review" line, 430 → 433, is this ticket's three new files joining as their neighbors do. No Forbidden row of the design is used. `claude-command-backgrounding.ts` takes its hooks type from `claude-sdk-client.ts`, the direction its neighbor already uses | None |
| Visible dependencies | 5 | Pass | Constructor inputs; `agentInitialized` is set by the launcher before a session can exist | None |
| Interface clarity | 6 | Pass | One subject each; claims are identified by entry sequence, tool calls by id | None |
| Separation of concerns | 7 | Pass | New concerns have their own files | None |
| File placement | 7 | Pass | As the design's file mapping | None |
| Flat-vs-over-split | 7 | Pass | Eight new source files, each with one owner | None |
| Naming | 8 | Pass | "Unread message", "move to the background" are in `GLOSSARY.md` and used the same way in code | None |
| Patch-on-patch complexity | 9 | Pass | The superseded `startedBy` rule is gone, not wrapped | None |
| Test scenarios clear and requirement-aligned | 11 | Pass | Admission, watch clock, join, Stop, resent message, moved command. Round 3: two cases stop through `run_bash` and read its result, 6 rounds and with a slow process table; both fail on the unfixed source (`IMP-18b`). Two cases hold "no wait" and "ignored stop" | None |
| Fixtures reusable | 11 | Pass | `fake-acp-agent.mjs` can echo a request's parameter; existing scripts do not use the form. `ended-shell-call.ts` is shared by four files | None |
| No stale tests | 11 | Pass | Reads of removed getters are replaced by behavior | None |
| Test Plan And Placement: outside the picked groups | 11 | Pass | The three groups are picked and their four files have decisions (`implementation-handoff.md`, Test Impact Plan) | None |
| Test Plan And Placement: folders and names | 11 | Pass | The added tests sit in `acp-runtime`, `grok-runtime`, `claude-runtime`, `agent-runs`, `ts-tools`; names say what they prove | None |
| Test Plan And Placement: catalog | 11 | Pass | No new folder line needed; the check is OK (IMP-17) | None |
| API/E2E readiness | 11 | Pass | At `c59a10fcf9`: BAM file 11 of 11, terminal and agent tests 354 passed, core unit red only by FU-004 (red on the base). At `8fbe5f2553`: the server files that reach the manager and five `run_bash` E2E files pass. The commit between adds only the `kill -0` exclusion | None |

## Source File Size And Structure Audit (If Applicable)

Non-empty lines, `ef0fee9692` → `9d872a16cd`. Every changed source file is within the limit; the largest change to one file is 106 lines. The files not listed are below 400 lines and passed the same checks. Round 3: `T/tools/terminal/background-process-manager.ts` is now 267 lines.

| Source File | Before | After | `>500` | `>220` Delta | SoC | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S/agent-execution/domain/agent-run.ts` | 481 | 496 | Pass | Pass | Pass | Pass | - | None |
| `B/acp/session/acp-agent-session.ts` | 439 | 495 | Pass | Pass | Pass: sending, watching and moving are in `acp-running-turn-delivery.ts`, turn membership in `acp-turn-prompts.ts` | Pass | - | None |
| `B/claude/session/claude-session.ts` | 499 | 494 | Pass | Pass | Pass | Pass | - | None |
| `S/agent-execution/input/agent-run-input-admission-state.ts` | 486 | 462 | Pass | Pass | Pass | Pass | - | None |
| `T/agent/loop/llm-phase.ts` | 467 | 468 | Pass | Pass | Pass | Pass | - | None |
| `T/agent/loop/tool-phase.ts` | 422 | 423 | Pass | Pass | Pass | Pass | - | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | Grok 1's second `session/prompt` is the standard ACP path of a supported version |
| No legacy old-behavior retention in changed scope | Pass | - |
| Dead code removed in the touched files and modules | Pass | No use of `isSendCancelled`, `isClaimForEntry`, `queuedEntryCount`, `isInterruptRequested`, the two `pendingCount` getters or `setMcpServers?` is left. `activeTurnOrigin` still has a reader (`acp-agent-run-backend.ts:178`) |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, and done in this change
- Why: `agent_execution.md` has the table per runtime and the calls that still hold a message (AC-014). `grok_build_runtime.md`, `terminal_tools.md`, the other runtime pages and `GLOSSARY.md` match the code.
- Files or areas likely affected: `docs/design-cases.md` needs new case numbers at integration (Residual Risks).

## Additional Material Premise Validation (When Required)

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 | `Confirmed` | A failed resent prompt fails the turn once: `AcpTurnPrompts.promptEnded`, `acp-join-running-turn.test.ts:187`, and the recording `evidence/grok-names-error.log` |

New or reclassified premises: None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | - |
| 2 | `Data Contract And Data-Model Tightness` | 10 | - |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | - |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | - |
| 5 | `Dependency Graph And Direction` | 10 | - |
| 6 | `API / Interface / Query / Command Clarity` | 10 | - |
| 7 | `Separation Of Concerns And File Placement` | 10 | - |
| 8 | `Naming Quality And Local Readability` | 10 | - |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | - |
| 10 | `Cleanup Completeness` | 10 | - |
| 11 | `Tests And API/E2E Readiness` | 10 | - |

Overall: `10.0` / 10. Categories 1 and 11 rise because CR-002 and CR-001 are resolved, verified in the current code and handoff; the others are carried from CRR-001.

## Findings

No open finding.

### Resolved in round 3

- **CR-002** (was High, category 1): on AutoByteus the end of a stopped moved command was missing from the stop call. Its four points hold:
  1. The stop call has the end and nothing is left for a notice: 20 of 20 with the note's command (`evidence/review-stop-forms.log`), 30 of 30 in `IMP-26`, and BAM-03 passes.
  2. Other calls do not wait while a moved command runs: the "no wait" case covers `echo`, `tail`, `kill -0` and a longer pid.
  3. The end no longer depends on the 300 ms limit; a case delays the process table by 700 ms.
  4. The tests stop the command through `run_bash` and read its result.
- **CR-001** (was Low, category 11): the plan now picks `skills`, `server-lifecycle` and `runtime-management` and decides on their four files. It also lists three live-gated files that were not run.

## Follow-ups

- Follow-ups this review added: None

## Classification

`N/A`, the review passes. Failure origin of round 2: see `CRR-002` in the revision record.

## Recommended Recipient

`/api_e2e_engineer`

## Residual Risks

- Not run by anyone: WSL and live Antigravity. By the code, the fix also covers a moved command on WSL: it waits for the shell's exit as the executor reports it, not for a host pid. My round 2 text said the opposite. A `run_in_background` task on WSL keeps its old limit.
- The accepted limits C-07 and C-08.
- `design-spec.md:578` still describes the first mechanism ("watches the shell's pid"). Its promise holds; `terminal_tools.md` has the current rule.
- The user's send from the message box waits for DEC-009.
- Grok's extension methods are not a public contract (RSK-001). Only 2.0.25 was run.
- `acp-agent-session.ts` (495) and `agent-run.ts` (496) have room for about five lines. The next addition to either needs its own file.
- Merge with `origin/personal` @ `480382a1bb` (trial): conflicts only in `docs/design-cases.md`. The ticket's cases 64, 65 and 66 need new numbers.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`, round 3 (`Targeted Delta Review`)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall `10.0` / 10; no category below 10
- Failure Origin: `N/A`
- Recommended Recipient: `/api_e2e_engineer`
- Notes: `task_size=Large`, `architectural_risk=High`, unchanged. DEC-009 (UC-016) stays with the Solution Designer.
