# Code Review Report: smooth evaluations (autobyteus-1065)

`S/` is `autobyteus-server-ts/`, `K/` is `agents/agent-package-creator/skills/agent-package-evaluation/` in the repository `autobyteus-agents`.

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`; no source audit and no scorecard
- Code Review Revision Record: `code-review-revision-record.md`; current: `CRR-002`, round 2. Prior round: 1 (`CRR-001`, `Design Impact`)
- Trigger: `/api_e2e_engineer`, `API-REV-001` (Fail), `api-e2e-execution-coverage-report.md`
- Failing case: RT-03. Criterion: AC-008 (REQ-007, UC-005)
- Round 2, trigger: `/solution_designer`, `SR-006` and `SR-007`. Checked: the two revisions, `evidence/solution-design/`, and the evidence for AC-008 on the runtimes `DEC-007` names. No source changed since round 1
- Relevant revisions: `SR-001` to `SR-007`, `IR-001`, `API-REV-001`, `API-REV-002`; architecture review and delivery `N/A`
- Code: `a0a21bff85` (source `f99a05d664`) and `cb108ce` in `autobyteus-agents`

## Routing Classification Review

`Medium` / `Low`, direct route: right for what was built. Unchanged by the answer to CR-001: no source changes.

## Reality Check Of The Failing Case

- Who, and why: an evaluator (or the user's agent) tests a package on Grok, one of the six runtimes the script offers. The tested agent runs a long command, a build or a test. The wait ends first, and he wants to know whether the agent works or is stuck. UC-005 names it; REQ-007 exists because 17 minutes were once lost unnoticed.
- Coincidences: none.
- What the test scripted: only the evaluator that starts the instance. Grok, both scripts and the command were real. `sleep 100` against a wait of 1.5 minutes stands for any command that outlasts the wait.
- Result: real. The test is valid.

## Origin

| Question | Answer | Established |
| --- | --- | --- |
| Is the path the normal one? | Yes: `wait` -> `untilDone` -> `stillRunning` -> the agent's records | Read |
| Does the script do what the design says? | Yes: "the last `tool_call` without a `tool_result`" | Read |
| Why is there no such record? | Grok announces a call without a status (3.50 s) and sends `in_progress` only at its end (63.56 s). The converter takes a call without a status as `pending` and starts its lifecycle at `in_progress` or a terminal status; only `TOOL_EXECUTION_STARTED`, an approval request or an approval writes the record (`S/src/agent-memory/services/runtime-memory-event-accumulator.ts`) | Measured by API/E2E (`RT-03-grok-cli-updates.txt`); code read |
| Is this new in Grok 2.0.31? | No. The repository's recordings of an earlier Grok have the same order: `permission.jsonl` sends `in_progress` right before `completed`, `prompt.jsonl`, `mcp.jsonl` and `mcp2.jsonl` never send it (`S/tests/fixtures/grok-acp/`) | Read |
| Did this ticket cause it? | No. The converter is unchanged, and a unit test fixes its rule ("treats a tool call without status as pending") | Read |

The origin is the design's premise E-14, "a `tool_call` record is written when a tool starts". It was read from the event's name and measured on finished runs, where a late record cannot be seen. It does not hold on Grok. Neither the implementation nor the test is wrong.

Not a missed review: the direct route had none. The recordings named above would have shown it at design time.

## Findings

### CR-001: on Grok, `wait` says "no tool call open" while a command runs

**Closed in round 2 by a decision, not by a change of the software.** `DEC-007` (the user, 2027-01-01, as the Solution Designer and API/E2E record it): evaluations have to work on Claude, Codex and Gemini, not on Grok, and the wrong line on Grok is accepted. AC-008 is proven on those three: `IMP-16-17-join-claude.txt`, `RT-01-codex.txt`, `RT-02-antigravity-command.txt` each name the command and its start time. The late record on Grok is FU-004, with its own Task. The text below is round 1's.

- Protects: AC-008, REQ-007, UC-005.
- Evidence: `evidence/api-e2e/RT-03-grok-command.txt`: `works: no tool call open, last record since 11:09:34 (1 min)`; the record came at 113.32 s, with the result. The line is not only incomplete but wrong: the evaluator is led to think that the agent is stuck.
- Scope: this ticket's criterion fails, so it is not a follow-up. Who owns the fix depends on the way chosen.
- Required action: the Solution Designer decides where the wait learns of an open call, or narrows AC-008.
- Ways, with what I know of each:

| Way | What speaks for and against it |
| --- | --- |
| The script reads the agent's stream | Connecting to `/ws/agent/<run>` gives a snapshot with the frames of the turn that still runs. The announcement is in it at once, as `SEGMENT_START` with the tool, its arguments and `occurred_at`. Tried with the real converter, Grok profile and stream sequence, and a call shaped like Grok's: `run_bash`, `{"command":"sleep 60"}`, the time, and no `TOOL_EXECUTION_STARTED`. No server change, and the script already opens this route to send. Not tried: a real Grok over the real socket, and the agents of a Team, an Org or a delegation |
| The server records the call when it is announced | Every reader of the records gains: today a Grok command shows its end as its start. But the converter is shared with DeepSeek, its rule is deliberate, and a call that waits for an approval is announced too. It is the runtime's functionality, not this ticket's: by `ticket-scope.md` a prerequisite with its own Task, and its risk is not `Low` |
| Narrow AC-008 for Grok | Then the text must still not claim that no call is open |

- If the script's way is chosen, the late record on Grok stays for the other readers; that is then a follow-up for the designer to record.
- Classification: `Design Impact`.

## Round 2: The Cause, Settled By The Solution Designer

`evidence/solution-design/SD-01-grok-start-signal.md`, with real Grok 2.0.31 and the real DeepSeek program:

- Grok never reports that a command has started; its `in_progress` only carries output. By the protocol a missing status means "not started yet", so the deviation is Grok's.
- The shared converter is right, and DeepSeek is not affected.
- Our Grok profile could make up for it when tools run without approval: the command started 0.06 to 0.11 s after its announcement in every run. Calls that Grok does not ask about in approval mode still need an answer. FU-004 says both.

## Other Observations In RT-03

- The second `FAIL`, one scan finding for Grok's own bundled skill file, is FU-003, withdrawn with `DEC-007`.

## Follow-ups

None added. FU-001, FU-002 and FU-004 read: outside this ticket and not urgent, right.

## Classification

`N/A`: no finding is open

## Recommended Recipient

`/delivery_engineer`, which has the package from `API-REV-002` (Pass)

## Latest Authoritative Result

- Review Decision: failure resolved (`CRR-002`, round 2); CR-001 closed by `DEC-007`
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass`; Grok is no longer a required runtime of UC-005
- Score: `N/A`. Test-code review: `Not Applicable`, no durable test changed in `API-REV-001` or `API-REV-002`
- Recommended Recipient: `/delivery_engineer`
