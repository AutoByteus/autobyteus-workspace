# Solution Handoff: autobyteus-925-message-to-busy-agent

## Current: round 11, one condition of the counting rule (`SR-016`) -> `/architecture_reviewer`

- **Result:** `Architecture Design Complete`, `SR-016`, `Large` / `High`, unchanged. Only one condition of SR-015 changes.
- **Why:** the implementer found the rule one call short when a prompt with a tool call is stopped or fails after it took a message (IR-009, `evidence/IMP-76-grok-stopped-turn-counts.log`). Grok then names its tool rounds, at least 1, and not the finished answer.
- **The rule now:** after Stop or an error, one call is taken off only when the prompt has called no tool. `toolCalled` replaces `lastUnfinished`.
- **Proven:** right in my 21 cases, two of them new (Stop during a command after the message), and in the implementer's 8.
- **To review:** in `design-spec.md` the places that name `SR-016`, and Guidance 18 to 20. Everything else of round 10 stands.
- **After a Pass:** `/implementation_engineer` changes the condition, the unit table and the sentence in `grok_build_runtime.md`. SR-015 is otherwise built (`f1716e09e3`); the one failing run of `grok-build-real-versions.e2e.test.ts` expects the right count.
- Ryan's word of the same day still holds: small things without an easy fix are left.

## Before: round 10, the number of calls of a Grok 2 turn (`SR-015`) -> `/architecture_reviewer`

- **Result:** `Architecture Design Complete`, `SR-015`, `Large` / `High`, unchanged. The part itself is small.
- **Why:** the base merge (IR-008) brought a price rule that divides a turn's tokens by its number of calls. When a Grok 2 turn takes a message after a finished answer (REQ-007), Grok names one call too few, and the shown cost can double (CR-006). The merge itself is right and stays.
- **Decision (DEC-016, mine, within the direction):** correct the count from the order of Grok's own frames. Tokens, the price rule, the records and the statistics do not change.
- **The change:** `AcpTurnPrompts` notes the calls a message brings after answer text; Grok's usage builder adds them. Four source files, one doc, and the two Grok test files that now expect the wrong count.
- **Proven:** the rule gives the true count for all 22 prompts with usage in 19 cases on real Grok 2.0.25, `evidence/grok-call-count.log`. No product code was run.
- **Accepted (DEC-017):** a message that just misses the turn has no usage, because Grok reports none.
- **To review:** REQ-012, AC-017, DEC-016 and DEC-017 in `requirements-doc.md`; in `design-spec.md` every place that names `SR-015` or DS-013, and Guidance 18 to 20.
- **Look closely at:**
  1. The rule reads the order of three frames. Is there a real case the 19 do not cover?
  2. The split: the session states what happened, Grok's builder knows what its number leaves out.
  3. The case that a later Grok counts the call itself (Risks).
- **After a Pass:** `/implementation_engineer` builds it on the merged branch (`59f14dc98c` and this commit). API/E2E has not yet run on the merged tree at all; its plan also needs FU-021's test to wait for each acknowledgment.
- **Release:** the beta of DEC-015 stays as it is.

## Before: a beta release is part of this ticket (`SR-014`) -> `/delivery_engineer`

- **Ryan's word**, 2026-12-25, in the Solution Designer's conversation: "For this ticket we need a new release, beta release. Can you write this in the requirement and then send a message to the delivery engineer."
- **What:** one beta release after this ticket is merged into `personal`, by `RELEASE.md`, with the next free beta number. It contains everything `personal` holds then. No stable release.
- **When:** not before the merge conflict of DR-001 is resolved, the rerun plan has passed and the ticket is finalized. The request changes no gate and no order.
- **Replaces:** every "No release without Ryan's word" in this ticket's documents, and "Decision: No release" in `release-deployment-report.md`. This is his word, for the beta only.
- **Receipt:** `Delivery Completed` then names the version, its tag, the published artifacts and the checks of the release guide.
- **Software:** no change. Two sentences of `design-spec.md` now say what the code does since IR-006, as delivery noted.

## Before: round 9, the proven end of a program (`SR-013`) -> `/architecture_reviewer`

- **Result:** `Architecture Design Complete`, `SR-013`, `Large` / `High`, unchanged. AR-011, AR-012 and AR-013 are accepted as you wrote them.
- **AR-011:** the Ownership Map row of `AgyAgentRunBackend` separates what the run can do from the program it started, which is kept until its end is proven. Terminate has your order for each state. One detail added: it waits for the answer of the start itself, so `AgentRun` settles the message before it closes.
- **AR-012:** the order at Stop, the fence and a Stop before the text are in the same row and in the walk.
- **AR-013:** both edges are in the dependency table.
- **Your point 3:** a failed reopening shows its reason when the opener knows it; anything else keeps today's fixed text, because it can hold the program's stderr.
- **To review:** the places in `design-spec.md` that name `SR-013`, the row of `AgyAgentRunBackend`, and Guidance 16. Nothing was executed by me.
- The next section still holds, also what follows your Pass.

## Before: round 8, Stop on Antigravity (`SR-012`) -> `/architecture_reviewer`

- **Result:** `Architecture Design Complete`, `SR-012`, `Large` / `High`, unchanged.
- **Why:** API/E2E round 3 and the code review (CR-003): on Antigravity a waiting message is lost when the user presses Stop. Everything else of the ticket is built and proven (AC-001 to AC-015).
- **Decision (DEC-013, mine, within the direction):** it starts the next turn, as on AutoByteus and DeepSeek Harness.
- **The change:** Stop ends the turn and the program, not the run. `AgyAgentRunBackend` opens the same conversation in a new program for its next turn; the factory's launch gives it one opener for start, restore and reopening; the task monitor works on after a Stop. Three source files, two docs. The queue, `AgentRun`, the other runtimes and the web app do not change.
- **To review:** REQ-008, REQ-010, AC-016, DEC-013 and DEC-014 in `requirements-doc.md`; in `design-spec.md` every place that names `SR-012` or DS-012, and Guidance 15 to 17.
- **Look closely at:**
  1. The order at Stop: the turn is closed before `TURN_INTERRUPTED` is delivered, because that delivery offers the next message.
  2. The start waits for the end of the old program; terminate during the opening.
  3. A Stop with nothing waiting now leaves the agent idle instead of offline, and a lost conversation or sign-in then shows at the next message as an error first, not as a hand-over (Design Walk).
  4. DEC-014: a program that dies by itself stays as it is (FU-017).
- **Checks run by me:** none executed.
- **After your Pass:** implementation of step 7, code review, an API/E2E round for AC-016 and what it touches (`SDD-20`, `J3-STOPQ-AGY`, interrupt and resend, background tasks after a Stop, Team member), then delivery. No release without Ryan's word.

## Before: round 7, the refused message (`SR-011`) -> `/architecture_reviewer`

- **Result:** `Architecture Design Complete`, `SR-011`, `Large` / `High`, unchanged. Both findings are accepted.
- **AR-009:** a send the node refuses is shown like every other failed send: the message leaves the tray and becomes a row, and its error follows as a finished agent message of its own. The turn's cards and block are not touched. One function, `showFailedSend` in `pendingTray.ts`, for `failLocalSubmission` and the projector, for every status.
- **Not taken:** the `diagnostic` form. With it the refused message would stay in the tray, and the user would wait for a working agent to read it. Your probe already shows the chosen form ("failed locally").
- **AR-010:** AC-015, Guidance 13 and the walk now say Send while the text is back in the box and Stop once it is empty.
- **Also:** FU-014 (peer run, second Enter); the phone dictation probe is named in Guidance 13.
- **To review:** the places in `design-spec.md` that name `SR-011` or `showFailedSend`. Seven web source files now instead of five. Nothing was executed by me.
- Everything in the next section still holds, also what follows your Pass.

## Before: the message box (`SR-010`) -> `/architecture_reviewer`

- **Result:** `Architecture Design Complete`, `SR-010`. `task_size=Large`, `architectural_risk=High` for the whole solution, unchanged; the added part alone is small and of low risk. Route: independent architecture review, round 6.
- **Why:** API/E2E found that the app's message box offers only Stop while an agent works, so the user cannot send to it. Ryan answered DEC-009 on 2026-12-25: the box sends into the running turn; stopping stays its own action.
- **To review:** only the added part, UC-016 / REQ-011 / AC-015, DEC-009 and DEC-012. In `design-spec.md`: every place that names `SR-010`, UC-016, DS-010 or DS-011, and Guidance 12 and 13. The runtime part is as you passed it in round 5; it is built, source-reviewed (CRR-003) and passed API/E2E round 2, which is Blocked on this part only.
- **The change:** `autobyteus-web` only, five source files and three docs. Something typed: Send, and Enter sends. Empty box: Stop, by the button only. No server, stored-data or protocol change.
- **Look closely at:**
  1. `acceptLocalSubmission` ends "sending" for a running agent. Without it a Team or Org member takes one message and then blocks the box until its status changes.
  2. `failLocalSubmission` keeps the status of a running agent, and the Team store's own status call goes.
  3. `interruptGeneration` asks only for Running.
  4. Enter never stops (DEC-012), as in the chat of applications.
- **Checks run by me:** none executed; code, tests and API/E2E's records read.
- **After your Pass:** implementation of step 6; code review, also of API/E2E's test changes `fb3e8c34fd`, `8b759795cb`, `53ca4096da`; an API/E2E round for AC-015 (which completes AC-001 and AC-003) and what the change touches; delivery. The branch is 274 commits behind `origin/personal` (fetched 2026-12-25); of these web files only `stores/activeContextStore.ts` changed there, in another part.
- **Open risks:** ASM-001, RSK-001. **Follow-up added:** FU-013. No release without Ryan's word.

## Earlier: Evidence Decision DEC-011 (`SR-009`) -> `/api_e2e_engineer`

- **Criteria:** AC-001 and AC-003, the part "the user sends" from the app's message box.
- **Decision:** alternative 2, with this reading of the two criteria:
  1. *What the agent does with the user's message:* the same message over the app's own connection, in the real app, is accepted as proof (J-CL-02, J-CL-04, J-CX-01, J-CX-04, J-GK-01, J-GK-03, J-AB-01; J-AB-04 after its recheck).
  2. *Sending it from the message box:* stays required and Not Proven. It is not an accepted risk.
- **Who decided:** Solution Designer, `requirements-doc.md` DEC-011. No approval of Ryan was needed, because nothing is dropped. DEC-009 itself is his and is open.
- **Result of round 2:** finish every other check. If they all pass, the round is `Blocked` on one user prerequisite, DEC-009, and does not go to delivery. Nothing has to wait in a loop: record the result and stop.
- **After Ryan's answer:** on yes, the solution gets a part in `autobyteus-web` and only AC-015 and what that change touches need a new round. On no, the Solution Designer revises the criteria and says what then counts as passed.
- **Context:** requirements approved at SR-003 (wording SR-008) except UC-016 / REQ-011 / AC-015; design unchanged at SR-006, `Large` / `High`. Worktree, branch, base and target as under "Where". No release without Ryan's word.

## Earlier: the design handoff of `SR-006`

- Result: `Architecture Design Complete`, `SR-006` (one sentence of the Grok rule corrected for AR-008; the rest of SR-005 was confirmed in ARCH-REV-004)
- Classification: `task_size=Large`, `architectural_risk=High` (evidence: `design-spec.md`, Task Size And Architectural Risk)
- Route: independent architecture review, round 5 -> `/architecture_reviewer`
- Original request: Task autobyteus-925 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, from `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`). Ryan wants a message to a busy agent read at once in the same turn; the agent, not the app, decides about its running command.
- Goal: verified in the app with a real long command on every runtime that can; merged into `personal`; cleaned up. **No release without Ryan's word.**

## Where

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-925-message-to-busy-agent`
- Branch: `codex/autobyteus-925-message-to-busy-agent`, base `origin/personal` @ `3060fe3960571960ca11cdd7a35c0d3f3a362fa5`; finalization target `origin/personal`
- Ticket folder: `tickets/in-progress/autobyteus-925-message-to-busy-agent/` in the worktree. Steps 1 to 3 of the implementation are committed (shared admission, AutoByteus, Claude); step 4 (ACP and Grok) is committed as work in progress and waits for this revision.

## Approval

Requirements approved at `SR-003` by the Solution Designer within the direction, Ryan informed (2026-12-24). Changed since `SR-001`: what Stop does with an unread message on AutoByteus (REQ-008, UC-009, AC-010, DEC-007), and AC-008 is stricter. No supplements that define behavior. The direction asks for no user approval of the design.

## The solution in short

When a message has waited 3 seconds unread, the running shell commands are moved to the background, and again every second until it is read. One shared watch holds that rule; Claude, Grok (version 2 or later) and AutoByteus each supply their own way to move a command and to say that the message was read. One text tells the agent what still runs and how to stop it. The next command of the same step is held back until the message is read. On AutoByteus every waiting message now reaches the turn at once, so one model request takes them all. Codex already does it. Antigravity, DeepSeek Harness and Grok 1 stay as today and are named.

## What changed in SR-005

- **Wrong rule:** a prompt that Grok announces as `remote-turn-…` was to be a resent message. Grok announces its own wake-ups with the same name, so they would have opened no turn and shown no note.
- **New rule:** the start says only "client or agent", as today. While the turn expects a message, a prompt Grok starts runs in this turn. Its end tells what it was: with a real wake name it uses up nothing; ending as `remote-turn-` (`mayBeResentMessage`) it uses up one message settled as `runs_next`, and none when there is none; an undecided message stays expected (SR-006, AR-008). A `remote-turn-` announcement gives no notice.
- **Evidence:** seven cases on the real Grok 2.0.25 with a scripted model, `evidence/grok-names-*.log`, `probes/grok-prompt-names.mjs`.
- **Accepted rare case:** a goal's empty wake between a settled message and its prompt; see Risks in `design-spec.md`.

## The finding of round 2

AR-006: `queuedEntryCount`, `isInterruptRequested` and `pendingCount` are in the Removal Plan. `processState` stays because unit and live tests check the CLI process through it. My own search over every changed file added `setMcpServers?` to the plan and FU-003 to the follow-ups. Both suggestions are taken over.

## The findings of round 1

| Finding | Answer | Where in `design-spec.md` |
| --- | --- | --- |
| AR-001 | A message that waits in the AutoByteus turn frees the claim (`waiting_in_turn`); owner: the input admission | DS-009, Ownership Map, Interface Boundary Mapping, Guidance 11, Design Walk (UC-013 rows) |
| AR-002 | The resent prompt's own end signal decides, failure included | Ownership Map (`AcpTurnPrompts`), DS-007, Design Walk |
| AR-003 | `skill_update_notices.md` added | File mapping, docs row |
| AR-004 | Bytes to the log, text to the result | Data Contract (`MovedShellCall`), Guidance 1 |
| AR-005 | `onMovable` in the terminal layer; only `run_bash` uses the turn's contract | Dependency Rules, Interface Boundary Mapping |
| Suggestions | Taken over | Ownership Map (`ClaudeCommandBackgrounding`), Overlap Check |

## Look closely at

1. The rule in `AcpTurnPrompts` (Ownership Map, DS-007) against `grok-names-*.log`.
2. The accepted rare case, and why the exact alternative is worse.

## Evidence and open points

- What was probed against the real programs, with results: `investigation-notes.md`, Runtime, Probe, Or Reproduction Findings; logs in `evidence/`, scripts in `probes/`. The probes ran the CLIs directly, not the full app (RSK-002).
- Not probed: Antigravity (needs Ryan's sign-in, ASM-001); WSL.
- Accepted risk: Grok's methods are not a public contract (RSK-001).
- Prerequisites: none. Follow-ups: FU-001 to FU-003 in `follow-ups.md`, not sent yet.

## Expected next

Architecture review, round 5, of the corrected Grok turn rule against `requirements-doc.md` and `design-spec.md`.
