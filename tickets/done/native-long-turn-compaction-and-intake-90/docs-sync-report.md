# Docs Sync Report

## Scope

- Ticket: `autobyteus-90`, `native-long-turn-compaction-and-intake-90` (native long-turn compaction and in-turn intake), `task_size` `Large`, `architectural_risk` `High`, reviewed route (architecture review, code review, API/E2E, test-code review)
- Trigger: `/code_reviewer` hand-off after CRR-005 (test-code review Pass), HEAD `55e8e97a78`
- Bootstrap base reference: `3c3c1dc497`; base merged before delivery (merge-base): `0d5ff8db68`
- Integrated base reference used for docs sync: `origin/personal` `526161cb80` (merged into the ticket branch as `479c19d9c0`, after the checkpoint commit `8fbf75e9b1`)
- Post-integration verification reference: the rerun plan in `release-deployment-report.md` (Initial Delivery Integration Refresh), logs `evidence/DEL-*`

## Why Docs Were Updated

- Summary: the ticket changes how the native runtime's turn takes input and compacts. Compaction now runs before every model request of a turn. A failed compaction holds a turn only when the next request cannot be sent without it. A provider size refusal is compacted and sent again once. A message offered during a running turn is taken in at the turn's next model request. Upstream stages had already updated the memory design and the server docs, which the code reviewer checked against the code. Delivery found two more long-lived docs that still stated the old rules and corrected them against the code.
- Why this should live in long-lived project docs: the loop doc and the web execution doc are where the runtime's turn scheduling and the recovery-block rules are explained to readers of the core library and the web client. Left unchanged, they would tell the next engineer that a failed after-answer compaction blocks the next turn, which DEC-010 removed, and that every failed compaction holds its turn, which DEC-004 removed.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `autobyteus-ts/docs/agent_memory_design.md` | Authority for the compaction boundary, intake, failure policy and size refusal | No change (updated upstream in `5b95529d66`, `7a6f74f053`) | §3 Request Boundary, Input Offered To A Running Turn; §4; §8.2. Read against `llm-phase.ts`, `agent-turn-runner.ts`: matches |
| `autobyteus-ts/docs/agent_runtime_loop_and_interrupt.md` | Describes turn scheduling, the runner's outcome switch and `LlmPhase`, all of which the ticket changed; not in the design's doc list | Updated (delivery) | See Docs Updated |
| `autobyteus-server-ts/docs/modules/agent_execution.md` | Native backend's `activeTurnAppend`, dispatch | No change (updated upstream) | `append_to_active_turn` and capability text match `autobyteus-agent-run-backend.ts` |
| `autobyteus-server-ts/docs/modules/agent_memory.md` | Server view of compaction failure and the `heldTurnId` block | No change (updated upstream) | Lines 281-291 match the failure policy |
| `autobyteus-server-ts/docs/modules/skill_update_notices.md` | Busy-run delivery per runtime | No change (updated upstream) | Native AutoByteus now listed with "inside the current turn" |
| `autobyteus-server-ts/docs/design/agent_websocket_streaming_protocol.md` | `AGENT_INPUT_STATE` and recovery frames | No change | Documents no field of the renamed block (`position` → `heldTurnId`) |
| `autobyteus-web/docs/agent_execution_architecture.md` | Web client's compaction-recovery section | Updated (delivery) | See Docs Updated |
| `autobyteus-server-ts/docs/modules/tool_list_updates.md` | `on_next_turn` matches in a search | No change | `on_next_turn` there is the tool-list update kind of Codex/Grok, unrelated |
| `DESIGN.md` | Project design rules | No change | No rule about compaction scheduling or input admission; the ticket adds none |
| `TESTING.md` | Contract-package row and "Forcing compaction early" | No change (updated upstream: the dependent contract suites, presentation → collaboration-stream → team-stream) | The row was followed in this delivery's rerun plan (steps 03-06) |
| `RELEASE.md` | Finalization rules | No change | The ticket changes no release input; the tracked contract `dist/` exception is already documented |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-ts/docs/agent_runtime_loop_and_interrupt.md` | Correction + new paragraph | Turn Scheduling: a new paragraph on input offered to a running turn (`Agent.appendToActiveTurn` → the turn's `TurnInputIntake`, taken at the next model request after any compaction, `taken`/`refused` once, a refused input starts the next turn). The failure paragraph now says what holds a turn (only a request that cannot be sent without compaction, `heldTurnId`), that a failure before a fitting request or after the final answer does not block the next turn, and that `cannot_fit` ends the turn. Runner outcomes: the `size_refused` handler (one resend after a requested hard-cap compaction; otherwise the turn ends). `LlmPhase`: compaction at the request boundary before every model request, then the waiting inputs | The old text said that an after-answer failure "gates the next turn" and described compaction only "before parent dispatch". The code (`agent-turn-runner.ts` lines 61-97, `llm-phase.ts` lines 226, 279-280, 387-394, `agent-event-scheduler.ts` without the admission policy) no longer does either |
| `autobyteus-web/docs/agent_execution_architecture.md` | Correction | Compaction-recovery bullet: the backend holds a turn (`heldTurnId`) only when its next request cannot be sent without compaction; a failure before a fitting request or after visible final output is a diagnostic and does not block the next turn | It said "A failure after visible final output gates the next turn" (DEC-010 removed that block) |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Request-boundary compaction | Compaction runs before every model request of a native turn; the summary precedes inputs taken at that boundary | `design-spec.md`, `requirements-doc.md` REQ-001, REQ-002, REQ-010 | `agent_memory_design.md` §3 (upstream), `agent_runtime_loop_and_interrupt.md` (delivery) |
| In-turn intake | `TurnInputIntake` offers: pending → taken/refused once; refused inputs start the next turn | REQ-008, REQ-009, DEC-011 | `agent_memory_design.md` §3 (upstream), `agent_runtime_loop_and_interrupt.md` (delivery), server `agent_execution.md` (upstream) |
| Failure policy | Hold only at the hard cap; no next-turn block; fresh numbers on every attempt; `cannot_fit` ends the turn | DEC-004, DEC-007, DEC-010, REQ-006, REQ-007 | `agent_memory_design.md` §3-4 (upstream), server `agent_memory.md` (upstream), loop and web docs (delivery) |
| Size refusal | Classified provider refusal → one compaction + resend; otherwise `LLM_CONTEXT_WINDOW_EXCEEDED` | REQ-003, DEC-005 | `agent_memory_design.md` §8.2 (upstream), `agent_runtime_loop_and_interrupt.md` (delivery) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Next-turn compaction block (`next_turn`, the scheduler's `CompactionRetryTurnAdmissionPolicy` gate on `turn_start`) | No block after a final answer; the next turn's first request compacts again | `agent_memory_design.md` §4; loop doc failure paragraph; web doc recovery bullet |
| Recovery block field `position` | `heldTurnId` (no alias) | server `agent_memory.md`; presentation contracts |
| Frozen planning budget of a failed operation | Every attempt planned from the current context and latest observation | `agent_memory_design.md` §3 |
| Native `activeTurnAppend: unsupported` | `supported` (intake at the next model request) | server `agent_execution.md`, `skill_update_notices.md` |

## Delivery Continuation

- Result: `Pass` (the docs match the code on `479c19d9c0`)
- Next delivery action (DR-002): archive the ticket and finalize into `personal`, with no release (RELEASE.md default; no release was asked).
- DR-002 recheck after the ESC-001 fix (IR-004, `a3afdbeb06`): the fix changes only how raw-trace IDs are built (`createRawTraceId()`, `rt_<ms>_<uuid>`). `git grep` of the docs finds no description of the ID shape. The one `rt_<ms>` mention, `autobyteus-server-ts/tests/app-data-migrations/message-sender-marks/fixtures/README.md`, describes old stored fixture data and stays true. No further doc change.
- Notes: both delivery edits are Markdown only. No test reads these files (`git grep` over `*.ts`, `*.mjs`, `*.py`, `*.js` finds them only in older tickets' evidence scripts), so the rerun plan's results stand for the final tree.
