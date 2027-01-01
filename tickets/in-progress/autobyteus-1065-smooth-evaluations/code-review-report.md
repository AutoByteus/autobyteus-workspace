# Code Review Report: smooth evaluations (autobyteus-1065)

`S/` is `autobyteus-server-ts/`, `K/` is `agents/agent-package-creator/skills/agent-package-evaluation/` in the repository `autobyteus-agents`.

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`; no source audit and no scorecard
- Code Review Revision Record: `code-review-revision-record.md`; current: `CRR-001`. Prior round: none (direct route, no earlier code review)
- Trigger: `/api_e2e_engineer`, `API-REV-001` (Fail), `api-e2e-execution-coverage-report.md`
- Failing case: RT-03. Criterion: AC-008 (REQ-007, UC-005)
- Relevant revisions: `SR-001` to `SR-005`, `IR-001`, `API-REV-001`; architecture review and delivery `N/A`
- Code: `a0a21bff85` (source `f99a05d664`) and `cb108ce` in `autobyteus-agents`

## Routing Classification Review

`Medium` / `Low`, direct route: right for what was built. It must be judged again if the answer to CR-001 changes the server (below).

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

## Other Observations In RT-03

- The second `FAIL`, one scan finding for Grok's own bundled skill file, is FU-003. A follow-up is right: the rule for paths outside the own folders is the old one, and UC-006 keeps the "findings as now". AC-009 says "no findings" for a clean run, so the designer may want to say there what counts as clean on Grok.
- DeepSeek shares the converter. Whether its CLI also reports `in_progress` late is unknown; the recordings have none of it.

## Follow-ups

None added. FU-002 and FU-003 read: outside this ticket and not urgent, right.

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Latest Authoritative Result

- Review Decision: `Fail` confirmed (`CRR-001`, round 1)
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass` (UC-005 as written)
- Score: `N/A`
- Recommended Recipient: `/solution_designer`
- Notes: all other criteria stay proven as API/E2E recorded them. After the fix: source review of the change, then RT-03 again, with the scripts on every runtime the fix touches
