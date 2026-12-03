# API/E2E Coverage Investigation — mixed-delegation-gate-702

## Investigation Meta

- Requirements Doc: `tickets/in-progress/mixed-delegation-gate-702/requirements-doc.md` (SR-002; REQ-001..009, AC-001..012)
- Investigation Notes: `investigation-notes.md`; Solution Revision Record: `solution-revision-record.md` (SR-001, SR-002 / DEC-007)
- Design Spec: `design-spec.md`
- Design Review / Architecture Review: `N/A — not applicable` (direct route, Medium/Low)
- Implementation Handoff: `implementation-handoff.md` (IR-002); Implementation Revision Record: `implementation-revision-record.md`
- Code Review: `N/A — not applicable`
- API/E2E Revision Record: `api-e2e-revision-record.md`; Current API/E2E Revision ID: `API-REV-001`
- Round 1; trigger IR-002; prior investigation: none

## Basis

The rewritten live suite proves the delegated-copy lifecycle under the Collaboration Model (CM-5, CM-7, CM-13) per runtime:
- UC-001: reply, idle shutdown, refused unrelated wake, wake with conversation;
- UC-002: approval wait is work;
- UC-003: a Team copy as a whole, and a grandchild wakes its coordinator;
- UC-004: the delegator's stop stops nothing, and the restored delegator wakes the copy.

It also records a verdict per runtime and corrects the doc. There is no product change: `git diff f50a80e57e c85c60874a -- autobyteus-server-ts/src` is empty.

## Review Findings Before Execution

- **AC-009 (removed assertions):** every removal in the handoff table cites a current rule: CM-1, CM-7, CM-8, the event removed by 461, TESTING.md Rule 12. Each assertion that remains is on the current contract.
- **Assertion strength against the ACs:**
  - AC-002: the window is 58–90 s from the quiet streak's start (`quietStreakStart` takes the first quiet status after the last busy one; later idles only re-arm, so the lower bound is sound).
  - AC-003: `TARGET_AGENT_RUN_NOT_ACTIVE` plus no non-offline status for 5 s.
  - AC-004 and AC-008: `RECALLED <code>`.
  - AC-005: the approval is held for at least grace + 15 s with no `offline`.
  - AC-006: every live member goes offline, at most 5 s apart, within the window.
  - AC-007: the grandchild's token is in the woken coordinator's stored conversation.
  All match.
- **The helper refactor (701's gates):**
  - For an Agent copy the order is unchanged: the delegator's stream connects, then `/ws/run-status`, then the copy is found, its stream connects and it is subscribed.
  - `LiveStatus` gains `agentRunId`, and `copyStatuses` is a filter over `statusesOf`.
  - The AGY gate uses only Agent-copy paths: `copyFrames`, `copyTasks`, `readTaskView`, `sendToCopy`, `copyStatuses`. Those are runtime-independent and run in the 701 Claude gate and in UC-001/UC-004.
  - **Judgement: the AGY gate needs no run.** It would add a conversation to the user's agy history for no path the Claude gate does not exercise.
- **AC-012:** the headers name the gates, commands, cost and credentials. File sizes are 154, 225, 155 and 325 lines. The doc says what the suite proves, which runtimes ran, and why LM Studio did not.
- **QR-002:** the Codex gate refuses `CODEX_HOME` = `~/.codex`. The implementation linked `auth.json` without reading it.

## Reuse Decisions

The code is unchanged since `c85c60874a` (`git diff --name-only c85c60874a HEAD` lists only `tickets/`).

| Implementation check | Decision | Why |
| --- | --- | --- |
| IMP-01 typecheck | Reused | same commit; clear look-for |
| IMP-07 (Codex UC-001, UC-004), IMP-10 (Codex UC-002) | Reused | same code. The Codex-specific part is the runtime adapter, which these greens exercised; the lifecycle rules are server code, rerun here on Claude and AutoByteus. A rerun would spend the user's ChatGPT quota through the host login |
| IMP-14/15/19/20 (mutation reds), IMP-16..18 (M-C finding, DEC-007) | Reused | the gates have not changed since; the diffs are in evidence |
| IMP-02, IMP-06, IMP-12 (Claude), IMP-11, IMP-13 (AutoByteus) | Rerun | one green per case per runtime. 701 showed that a timed live gate's second run can find what the first hid |

## Planned Cases

| Case ID | Criteria | Kind | Steps |
| --- | --- | --- | --- |
| API-01 | 701 gate after the helper change (SR-002) | Live | 701's `claude-delegated-background-task.e2e.test.ts`, `RUN_CLAUDE_E2E=1` |
| API-02 | AC-001..004, AC-008 (Claude) | Live | file 1, `RUN_CLAUDE_E2E=1` |
| API-03 | AC-005, AC-006, AC-007 (Claude) | Live | file 2, `RUN_CLAUDE_E2E=1` |
| API-04 | AC-001..005, AC-008 (AutoByteus) | Live | file 1 and file 2 `-t UC-002`, `RUN_DEEPSEEK_E2E=1` |
| API-R1 | AC-010, AC-012, Codex parts of AC-011 | Reused | as in the table above |
| API-05 | AC-009, AC-012, QR-002 | Review | above, plus a credential scan of the evidence |

Each live run is started only at a 1-minute load of 40 or less (701 DEC-005), one at a time, under `env -i` with the allowlist; there are no wait loops.

## Investigation Decision

- Proceed: `Yes`. Durable coverage changed by API/E2E: `No`. Reroute: `No`.
