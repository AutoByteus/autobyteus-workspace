# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, `design-review-report.md`, round 3 (Pass) | `N/A` | `Design Impact` | `SR-004`, `ARCH-REV-003` | Steps 1 to 3 built; step 4 blocked; returned to the Solution Designer |
| IR-002 | Architecture reviewer, `design-review-report.md`, round 5 (Pass on SR-006) | `IMP-DI1`, `AR-008` | `Initial implementation completed after Design Impact` | `SR-005`, `SR-006`, `ARCH-REV-005` | Implementation complete; to source review |
| IR-003 | Code reviewer, `code-review-report.md`, round 2 (failure origin of API/E2E round 1) | `CR-002`, `CR-001` | `Local Fix` | `CRR-002`, `CRR-001`, `API-REV-001` | Fix complete; to source review |
| IR-004 | Architecture reviewer, `design-review-report.md`, round 7 (Pass on SR-011): step 6, the message box | `N/A` (DEC-009, DEC-011, DEC-012) | `Design change implemented` | `SR-009`, `SR-010`, `SR-011`, `ARCH-REV-007`, `API-REV-002` | Step 6 complete; to source review |
| IR-005 | Architecture reviewer, `design-review-report.md` (ARCH-REV-009 Pass on SR-012, SR-013): step 7, Stop on Antigravity | `CR-003` | `Design change implemented` | `SR-012`, `SR-013`, `ARCH-REV-009`, `CRR-005`, `API-REV-003` | Step 7 complete; to source review |
| IR-006 | Code reviewer, `api-e2e-test-review-report.md` (CRR-007 Fail, test-code review after API/E2E round 4) | `TR-001` | `Local Fix` | `CRR-007`, `CRR-006`, `API-REV-004` | Fix complete; to source review |
| IR-007 | Code reviewer, `code-review-report.md`, round 7 (CRR-008 Fail, source review of IR-006) | `CR-005` | `Local Fix` | `CRR-008`, `CRR-007`, `API-REV-004` | Fix complete; to source review |
| IR-008 | Delivery engineer, `release-deployment-report.md` (DR-001): merge of `origin/personal` | `DR-001` | `Local Fix` | `SR-014`, `CRR-009`, `CRR-010`, `API-REV-005`, `DR-001` | Base merged and checked; to source review |
| IR-009 | Architecture reviewer, `design-review-report.md`, round 10 (ARCH-REV-010 Pass on SR-015), after the source review failed (CRR-011) | `CR-006` | `Design Impact` | `SR-015`, `ARCH-REV-010`, `CRR-011` | SR-015 built; `Design Impact` on its counting rule for a stopped or failed turn; to the Solution Designer |
| IR-010 | Architecture reviewer, `design-review-report.md`, round 11 (ARCH-REV-011 Pass on SR-016) | `CR-006` | `Design change implemented` | `SR-016`, `ARCH-REV-011`, `CRR-011` | Implementation complete; to source review |

## Revision Entries

### IR-001 — Initial implementation; Grok's `remote-turn-` rule does not hold

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, round 3.
- Triggering finding IDs: `N/A`
- Classification: `Design Impact`
- Prior authoritative result: `N/A`
- Current authoritative result: not implementation-complete. See "The Design Impact" in `implementation-handoff.md`.
- Related solution revision IDs: `SR-003`, `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review / API/E2E / delivery revision IDs: `N/A`
- Why this revision is recorded: initial baseline. Building step 4 showed that Grok announces its own wake-ups with the same `remote-turn-` prefix the design reads as a resent message.
- Approved behavior or requirement IDs affected by the finding: `UC-012`, `UC-009` (Grok), `REQ-007`, `AC-009`; the existing Grok self-started turns (autobyteus-882, 884).
- Implementation delta: shared admission and watch; native and Claude command moves; ACP delivery and Grok profile as work in progress.
- Changed files or areas: commits `eafb854c66`, `1dd9f87b4b`, `9e0aa1e199`, `154fdaca48`, `cb8285c01a` on top of `ef0fee9692`.
- Local validation and result: steps 1 to 3 pass their focused tests; at `cb8285c01a` 13 of 22 Grok replay tests fail and 9 test-file type errors wait for the design (`evidence/IMP-DI1-grok-remote-turn-ids.log`).
- Next recipient or routing: Solution Designer.
- Remaining limitations or risks: step 4 tests, docs (step 5) and all final checks are open. No live, app or WSL check.

### IR-002 — Grok end rule of SR-006, documentation and final checks

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, round 5 (Pass on SR-006).
- Triggering finding IDs: `IMP-DI1` (answered by SR-005), `AR-008` (answered by SR-006).
- Classification: completion of the initial implementation.
- Prior authoritative result: `Design Impact` (IR-001).
- Current authoritative result: implementation complete. See `implementation-handoff.md`.
- Related solution revision IDs: `SR-003`, `SR-005`, `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-004`, `ARCH-REV-005`
- Related code-review / API/E2E / delivery revision IDs: `N/A`
- Why this revision is recorded: the rule that blocked step 4 changed, and step 4, step 5 and the final checks are now done.
- Approved behavior or requirement IDs affected: `REQ-007`, `AC-009`, `UC-012`, `UC-009` on Grok; the self-started turns of autobyteus-882 and 884 are preserved.
- Implementation delta:
  - `prompt_running` says only whether Grok or the client started the prompt; `prompt_completed` carries `mayBeResentMessage` for a `remote-turn-` end.
  - `AcpTurnPrompts` keeps every prompt Grok starts in the turn while it expects a message, and counts a message settled as run-next down on such an end.
  - A `remote-turn-` queue announcement gives no note.
  - Documentation of step 5.
- Changed files or areas: commits `85252b39df`, `b56858ce7e`, `674ce66e19`, `d6b036befd`.
- Local validation and result: the final checks `IMP-09` to `IMP-17` and the real-CLI probe `IMP-08` pass, apart from one core unit case that is red on the base (`FU-004`). Three timing failures were the machine sleeping and one E2E setup failure was a vault shared between two files (`FU-005`); those cases pass when the machine stays awake and the files run apart. Details in `implementation-handoff.md`, "Checks Run".
- Module-cycle disposition: the check passes (no new reciprocal folder pair) with one "review" line: the existing server cyclic group grows from 430 to 433 files. The three are this ticket's new files (`acp-running-turn-delivery.ts`, `claude-command-backgrounding.ts`, `grok-build-running-turn-messages.ts`), which join as their neighbors do. The design review predicted the two ACP and Grok files (432); the third is Claude's, added the same way. No new break.
- Next recipient or routing: Code Reviewer.
- Remaining limitations or risks: no app, live Claude or AutoByteus, or WSL check; see "Known Risks" in the handoff.

### IR-003 — The call that stops a moved command reports its end

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, round 2 (failure origin of API/E2E round 1, `api-e2e-execution-coverage-report.md`).
- Triggering finding IDs: `CR-002` (High; case `BAM-03`, also `BAM-03Q`, `J-AB-04`), `CR-001` (Low, from round 1).
- Classification: `Local Fix`
- Prior authoritative result: CRR-001 Pass on IR-002; then API/E2E Fail (API-REV-001) and CRR-002 Fail.
- Current authoritative result: fix complete. See `implementation-handoff.md`.
- Related solution revision IDs: `N/A` (no design change)
- Related architecture-review revision IDs: `N/A`
- Related code-review / API/E2E / delivery revision IDs: `CRR-001`, `CRR-002`, `API-REV-001`
- Why this revision is recorded: on AutoByteus the stop call usually lacked the command's end, and a notice started a second turn.
- Cause: the design promised the end in the stop call; the collection waited only for a process already gone, and a moved command's shell usually still exists then. My test stopped the command from outside and never read a `run_bash` result, so it could not see this.
- Approved behavior or requirement IDs affected: `UC-005`, `REQ-005`.
- Implementation delta:
  - `takeEndsSince(mark, command)` waits for a moved command's end when the call names its process group (not as a `kill -0` probe) or its shell has exited: at most 1 s for the exit, then the executor's own deadlines.
  - Four new cases in `moved-command.test.ts`. Two stop the command through `run_bash` and read its result (repeated; one with a process-table read slower than 300 ms). Two call the manager: a call that leaves the command running does not wait, and a stop the command ignores returns with no end.
  - `terminal_tools.md` says what the stop call reports and when it cannot.
  - CR-001: the Test Impact Plan now picks `skills`, `server-lifecycle` and `runtime-management` and lists their four files.
- Changed files or areas: commits `8fbe5f2553`, `c59a10fcf9` (`autobyteus-ts/src/tools/terminal/`, its tests and doc).
- Local validation and result: reproduced first (`IMP-18`: 2 of 30, BAM-03 fails); after the fix the probe with the command gives 30 of 30, the BAM file 11 of 11, and the checks the change reaches pass apart from FU-004 (`IMP-22` to `IMP-27`).
- Next recipient or routing: Code Reviewer; API/E2E runs again after it.
- Remaining limitations or risks: a stop that does not name the group (`pkill`, a variable) can still leave the end to a notice; see "Known Risks" in the handoff. WSL not tested.

### IR-004 — The message box sends to a working agent

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, round 7 (Pass on SR-011, commit `5dd55bd5b6`).
- Triggering finding IDs: `N/A`. API/E2E round 2 (`API-REV-002`) was blocked only on the message box (`DEC-009`).
- Classification: implementation of a design change (plan step 6).
- Prior authoritative result: CRR-003 Pass on IR-003; API-REV-002 passed everything but the message box.
- Current authoritative result: step 6 complete. See `implementation-handoff.md`.
- Related solution revision IDs: `SR-009`, `SR-010`, `SR-011`
- Related architecture-review revision IDs: `ARCH-REV-007`
- Related code-review / API/E2E / delivery revision IDs: `CRR-003`, `API-REV-002`
- Why this revision is recorded: the app offered only Stop while an agent worked, so the user could not send to it.
- Approved behavior or requirement IDs affected: `UC-016`, `REQ-011`, `AC-015`.
- Implementation delta (`autobyteus-web` only):
  - While an agent works the button is Stop only with nothing to send; Enter only sends.
  - "Sending" ends once the node has a message for a running agent.
  - A failed or refused send shows the message and its error as rows of their own (`showFailedSend`); a running agent keeps its status, tray and task count.
  - A Stop asks only whether the run is running.
  - Three web documents.
- Changed files or areas: commit `e9437ab056` (seven source files, eight spec files, two browser probe cases, three documents); `86e523ce7b` (one more spec that stated the old rule, found by the whole suite).
- Local validation and result: see "Checks Run" (`IMP-28` onward) and "Frontend Rendered-Result Check" in the handoff. The new tests failed on the unchanged source (17 of 199) and pass with it; the architecture reviewer's refusal probe reproduced before the change. Conversation order, both typechecks, the message box check on desktop and phone, and the Stop and send browser probes pass. The whole web suite had one other failure, a settings catalog key missing since before the base (`FU-015`).
- Next recipient or routing: Code Reviewer.
- Remaining limitations or risks: see "Known Risks" in the handoff.

### IR-005 — On Antigravity a Stop ends the turn and the program, not the run

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md` (ARCH-REV-009 Pass on
  SR-012 and SR-013, commit `b86232e357`).
- Triggering finding IDs: `CR-003` (`J3-STOPQ-AGY`, `J3-STOPQ-NODE`, `SDD-20`: a message that waits is lost at Stop).
- Classification: implementation of a design change (plan step 7).
- Prior authoritative result: CRR-005 Fail and API-REV-003 Fail on IR-004.
- Current authoritative result: step 7 complete. See `implementation-handoff.md`.
- Related solution revision IDs: `SR-012`, `SR-013`
- Related architecture-review revision IDs: `ARCH-REV-009`
- Related code-review / API/E2E / delivery revision IDs: `CRR-004`, `CRR-005`, `API-REV-003`
- Why this revision is recorded: Stop ended the run object with its queue in it.
- Approved behavior or requirement IDs affected: `REQ-008`, `REQ-010`, `UC-009`, `UC-010` on Antigravity, `AC-016`.
- Implementation delta (`autobyteus-server-ts/src/agent-execution/backends/antigravity/`):
  - `backend/agy-agent-run-backend.ts`: the states `running`, `stopped`, `opening`, `ended` replace two flags. A Stop
    closes the turn before `TURN_INTERRUPTED` is delivered and leaves the run `stopped`; the next turn opens the
    conversation again after the old program's proven end. A failed opening ends the run. `terminate` waits for a
    pending start and is accepted only when no program is left. Messages of an earlier program are ignored.
  - `backend/agy-agent-run-backend-factory.ts`: the program's start and its checks are one `openProgram`, used by the
    launch and by the backend's opener; a reopening signs in on the run's account.
  - `stream/agy-background-task-monitor.ts`: `stopAll` no longer makes the monitor inert.
  - Docs: `antigravity_cli_runtime.md` (new section), `agent_execution.md`.
- Changed files or areas: commit `3c7e207605` (three source files; a new unit file of real-`AgentRun` cases, a test
  helper, updates to eight unit files and one e2e header; four web probe files; two docs; the architecture review's
  ARCH-REV-009 documents), and the commit after it (one e2e expectation: a notice queued behind a stopped turn now
  starts the next turn by itself; the real-`agy` and Team-member probes and this package).
- Local validation and result: see "Checks Run" (`IMP-36` onward) in the handoff. The reproduction turned from `LOST`
  to `kept`; seven deliberately broken variants of the backend are each caught by the new unit file; the journey
  passed on real `agy` for a standalone agent and on scripted `agy` for a Team member and a teammate's message.
- Next recipient or routing: Code Reviewer; API/E2E runs again after it.
- Remaining limitations or risks: see "Known Risks" in the handoff.

### IR-006 — Ending the agent while the conversation reopens shows no error

- Triggering role, report path, and round: code reviewer, `api-e2e-test-review-report.md`, CRR-007.
- Triggering finding IDs: `TR-001` (recorded by API/E2E as `FU-019`, overruled by the review).
- Classification: `Local Fix`.
- Prior authoritative result: CRR-007 Fail on IR-005 (CRR-006 source review and API-REV-004 had passed).
- Current authoritative result: fix complete. See `implementation-handoff.md`.
- Related solution revision IDs: `N/A`
- Related architecture-review revision IDs: `N/A`
- Related code-review / API/E2E / delivery revision IDs: `CRR-006`, `CRR-007`, `API-REV-004`
- Why this revision is recorded: a waiting message whose start the user cancelled showed an internal protocol error.
- Approved behavior or requirement IDs affected: `AC-016`, `UC-009` on Antigravity.
- Implementation delta: `agy-agent-run-backend.ts` answers a start cancelled by Stop or `terminate` as forwarded and
  `interruptedBeforeDelivery`, or as cancelled when no turn was published; a new optional field in the shared
  `agent-run-input-contract.ts`; one line of the shared `agent-run.ts` returns a combined notice.
- Changed files or areas: commit `277699671a` (three source files, the unit file of Stop cases, one doc), and ticket
  documents after it (evidence, the real-`agy` Terminate probe, this package).
- Local validation and result: `IMP-48` to `IMP-54` in the handoff.
- Next recipient or routing: Code Reviewer; then API/E2E with `TR-002` and `TR-003`.
- Remaining limitations or risks: a release during the reopening ends the message "cancelled" without a notice
  (`FU-020`).

### IR-007 — A notice cut off before delivery stays pending

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, round 7 (CRR-008).
- Triggering finding IDs: `CR-005`.
- Classification: `Local Fix`.
- Prior authoritative result: CRR-008 Fail on IR-006 (TR-001 resolved).
- Current authoritative result: fix complete. See `implementation-handoff.md`.
- Related solution revision IDs: `N/A`
- Related architecture-review revision IDs: `N/A`
- Related code-review / API/E2E / delivery revision IDs: `CRR-007`, `CRR-008`, `API-REV-004`
- Why this revision is recorded: IR-006 made a skill or tool list notice that waited as its own message count as told
  although the program never got it.
- Approved behavior or requirement IDs affected: the notice feature's "a failed delivery keeps the change pending";
  `AC-016` (TR-001 stays fixed).
- Implementation delta: the `forwarded` lifecycle fact carries `interruptedBeforeDelivery`
  (`agent-run-input-contract.ts`, one line of `agent-run-input-admission-state.ts`); the skill and tool list notice
  services keep the change pending when it does.
- Changed files or areas: commit `c03c382bc2` (four source files, three test files, one new test helper, four docs),
  and ticket documents after it (evidence, one probe, this package).
- Local validation and result: `IMP-55` to `IMP-61` in the handoff.
- Next recipient or routing: Code Reviewer; then API/E2E with `TR-002` and `TR-003`.
- Remaining limitations or risks: the cut-off turn keeps its notice row, so the conversation shows the notice twice, as
  before IR-006. Not tried on real `agy`.

### IR-008 — Merge of `origin/personal` `5e77d09f71`

- Triggering role, report path, and round: delivery engineer, `release-deployment-report.md` (DR-001).
- Triggering finding IDs: `DR-001`.
- Classification: `Local Fix`.
- Prior authoritative result: CRR-009 Pass, API-REV-005 Pass, CRR-010 Pass on `c03c382bc2`; delivery blocked at the
  base merge.
- Current authoritative result: base merged and the rerun plan run. See `implementation-handoff.md`, "What IR-008
  Changed" and "Checks Run".
- Related solution revision IDs: `SR-014` (the beta release after the merge; it changes no software).
- Related architecture-review revision IDs: `N/A`
- Related code-review / API/E2E / delivery revision IDs: `CRR-009`, `CRR-010`, `API-REV-005`, `DR-001`
- Why this revision is recorded: 378 base commits met this ticket in two conflicting files and in Grok's usage
  accounting.
- Approved behavior or requirement IDs affected: none by the resolution. Two findings from the merged tree are
  follow-ups: `FU-021` (order of two sends made at once, base code) and `FU-022` (Grok's model-call count for a
  request that took a message).
- Implementation delta: `claude-session.ts` (4 hunks, both sides kept), `claude-open-process-state.ts`
  (`capabilitiesChecked` → `startMessageRead`), `docs/design-cases.md` (this ticket's cases are now 70 to 74). Tests:
  the Grok provider-turns helper and `grok-build-real-versions` expect Grok's call count.
- Changed files or areas: the merge commit and the ticket documents after it.
- Local validation and result: `IMP-62` to `IMP-70` and the web checks in the handoff.
- Next recipient or routing: Code Reviewer.
- Remaining limitations or risks: live-gated files and browser probes not run; `conversation-order` is red on the base
  alone (autobyteus-953 `FU-004`); the first case of `agy-stop-waiting-messages` can fail by `FU-021`.

### IR-009 — A Grok 2 turn that took a message is counted and priced right

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, round 10 (ARCH-REV-010
  Pass on SR-015). SR-015 answers the code review's CRR-011, `code-review-report.md`, round 9.
- Triggering finding IDs: `CR-006` (High). `FU-022` is the same case.
- Classification: `Design Impact`.
- Prior authoritative result: IR-008, source review Fail (CRR-011) on `CR-006`.
- Current authoritative result: not implementation-complete. The design as written is built; its counting rule is one
  call short when a turn is stopped or fails after a tool call and a taken message. See `implementation-handoff.md`,
  "The Design Impact (IR-009)".
- Related solution revision IDs: `SR-015`
- Related architecture-review revision IDs: `ARCH-REV-010`
- Related code-review / API/E2E / delivery revision IDs: `CRR-011`
- Why this revision is recorded: Grok's turn total names one model call too few when a taken message brings a call
  after a finished answer, and the price step is chosen by the average call.
- Approved behavior or requirement IDs affected: `REQ-012`, `AC-017`, `DEC-016`, `DEC-017`.
- Implementation delta: the running prompt keeps its last output and the calls messages brought after an answer;
  the session passes them in the effect context; Grok's builder adds them to `modelCalls`. The IR-008 short-count
  expectations of two E2E test files are removed.
- Changed files or areas: `backends/acp/` (turn prompts, session, profile types), `backends/grok/` (usage, profile),
  their tests, `grok_build_runtime.md`. Commit `f1716e09e3`.
- Local validation and result: `IMP-72` to `IMP-77`; all pass but one real-version case (`IMP-73`). The reviewer's
  probe files and reports of ARCH-REV-010 are committed with this round.
- Next recipient or routing: Solution Designer.
- Remaining limitations or risks: the open order above; a later Grok that counts the call itself would be counted one
  too high (the real-versions test fails then); a missed message has no usage (DEC-017); no real Grok account was used.

### IR-010 — A stopped or failed Grok 2 turn is counted right after a tool call

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, round 11 (ARCH-REV-011
  Pass on SR-016). SR-016 answers IR-009's `Design Impact`.
- Triggering finding IDs: `CR-006`.
- Classification: `Design change implemented`.
- Prior authoritative result: IR-009, `Design Impact`.
- Current authoritative result: implementation complete. See `implementation-handoff.md`, "What IR-010 Changed" and
  "Checks Run".
- Related solution revision IDs: `SR-016`
- Related architecture-review revision IDs: `ARCH-REV-011`
- Related code-review / API/E2E / delivery revision IDs: `CRR-011`
- Why this revision is recorded: the counting rule's condition for a stopped or failed turn changed.
- Approved behavior or requirement IDs affected: `REQ-012`, `AC-017`, `DEC-016`, `DEC-017`.
- Implementation delta: the running prompt notes that it called a tool; one added call is taken off only in a stopped or
  failed prompt that called none.
- Changed files or areas: `backends/acp/` (turn prompts, profile types), `backends/grok/grok-build-usage.ts`, their
  tests, `grok_build_runtime.md`. Commit `7039a7c840`.
- Local validation and result: `IMP-78` to `IMP-81`, all pass; real-versions 60 of 60.
- Next recipient or routing: Code Reviewer.
- Remaining limitations or risks: two rare orders are counted one too high (DEC-017); a later Grok that counts the call
  itself would be counted one too high (the real-versions test fails then); a missed message has no usage (DEC-017); no
  real Grok account was used.
