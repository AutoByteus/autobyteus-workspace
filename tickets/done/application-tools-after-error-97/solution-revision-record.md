# Solution Revision Record (autobyteus-97)

| Revision | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Project Task autobyteus-97 | N/A | N/A | Approved | REQ-001 to REQ-006 | Baseline, approved within the direction |
| SR-002 | Design | SR-001 | N/A | N/A | Ready | UC-001 to UC-008 | Design complete; Medium / High |
| SR-003 | Design | ARCH-REV-001 (Fail, Design Impact) | AR-001, AR-002 | Ready (failed review) | Ready | UC-003, UC-005, UC-006; REQ-004 | Each member turn told once; document list completed |
| SR-004 | Mixed | CRR-001 (Fail, Design Impact) | CR-001 | Ready (implemented, failed code review) | Approved / Ready | UC-009 (preserved), REQ-002, REQ-004, AC-010, DEC-005, DEC-006 | An error that names no effect and a paused compaction are failures |
| SR-005 | Mixed | ARCH-REV-003 (Fail, Design Impact) | AR-003, AR-004 | Approved / Ready (failed review) | Approved / Ready | UC-010 (new), REQ-003, REQ-004, AC-010, AC-011, DEC-006, FU-003 | A native turn ended by an internal error is a failed turn, corrected at its sender |

## SR-001 — requirements baseline (2026-12-26)

- Initial baseline from the Task and the investigation. The Task's reading of the cause is confirmed for teams; the single agent has a fault of its own (after a real failure it is never observed again).
- Approval: Solution Designer within the direction, user informed in the conversation. No `Needs user` decision.
- Intended behavior changed: `Yes` (new baseline). Remaining gaps: none.

## SR-002 — design (2026-12-26)

- One owner for what a run's agents say about the run, used by both observers; the tool gate admits `FAILED`.
- The rules were run in a thrown-away prototype: the reproduction passes; only the tests that assert the old behavior fail.
- Approval impact: none. Classification: Medium, High (admission of tool calls and the run lifecycle told to applications).
- Next action: independent architecture review.

## SR-003 — each member turn is told once (2026-12-26)

- Trigger: ARCH-REV-001, Design Impact. Both findings pass the reality check: Codex sends several errors for one failed turn in normal use; a late classification is a supported event order.
- AR-001: the team reporter remembers the member's told turns (32). A terminal `ERROR` or a repeated `TURN_FAILED` of a told turn tells nothing; an `ERROR` without a turn is told as before. Changed: "Team reporter: what is a failure", Ownership Map, Design Walk, tests to have. The reviewer's probe passes with this rule (9 of 9).
- AR-002: `application_orchestration.md:343-346` named in the change inventory.
- Added: `docs/design-cases.md` Case 80.
- Intended behavior changed: `No`; approval of SR-001 stands. Classification unchanged: Medium / High.
- Next action: architecture re-review.

## SR-004 — a member's failure is told also when its error names no effect (2026-12-26)

- Trigger: CRR-001, `Design Impact`, CR-001. Reality check passed: a program that dies and a session that cannot be opened again happen by themselves.
- CR-001: the team table read the three values of an error's effect as two. Only `diagnostic` is mended; no effect is a failure.
- The reviewer's question on the paused compaction: SR-003 had dropped it without saying so. It is told, as before this ticket and as for a single agent (DEC-005).
- Found while reading all senders: a native turn stopped by an internal error is not told for a team any more, as for a single agent; left on purpose (DEC-006, FU-003).
- Requirements: REQ-002 and REQ-004 say what "mended" and "real" mean; UC-009 and AC-010 name what the base already did. Approved by the Solution Designer within the direction ("An error a runtime mends by itself is no failure"), user informed in the conversation. Intended behavior changed: `No`; the preserved behavior is now named.
- Changed in the design: team table, Terminology, Ownership Map, walks, inventory, tests to have. Added: `docs/design-cases.md` Case 81.
- The rules were run (R-7 to R-9). Classification unchanged: Medium / High.
- Next action: architecture re-review, then implementation of the delta on the branch at `27a851b1e5`.

## SR-005 — a native turn that an internal error ends is a failed turn (2026-12-26)

- Trigger: ARCH-REV-003, `Design Impact`. Reality check passed: a memory file that cannot be written happens by itself, and the agent then answers nobody.
- AR-003: DEC-006 rested on a path I had read, not run. Decided again: the runtime sends this error as the end of its turn (one value, `agent-turn-runner.ts:162`). The team's table does not change. New UC-010 and AC-011; the Scope Guardrail names this one exception.
- AR-004: the order of a paused compaction's events corrected; its test runs the real native agent.
- Checked nearby: a Stop that cannot be recorded leaves the agent stuck too. It did so before this ticket and sends no error at all: new FU-003, in place of the old one, which this revision solves.
- Approval: Solution Designer within the direction ("An application run that is live keeps its application tools after an error"), user informed in the conversation. Intended behavior changed: `Yes`, for UC-010: a single agent is told as well, and the agent goes on.
- Run with the really built runtime (R-10 to R-12); the runtime's and the server's tests pass with the value. Added: `docs/design-cases.md` Case 82. Classification unchanged: Medium / High.
- Next action: architecture re-review, then implementation of SR-004 and SR-005 together on the branch.
