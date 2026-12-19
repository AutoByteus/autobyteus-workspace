# Handoff: Architecture Design Complete

- Package: `compaction-and-token-meter-880`, solution revision SR-005 (round 3, after ARCH-REV-002)
- Request: autobyteus-880, from `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`). Make long-run native compaction reliable (`post_compaction_target_exceeded`), and make the Token Meter's "Latest prompt" update after a compaction.
- Classification: `Architecture Design Complete`, task size `Large`, architectural risk `High` (new stored column, required field in two strict stream contracts, changed acceptance rule for an agent's history)
- Approval: requirements SR-001 approved by the Solution Designer within the direction, user informed; REQ-001 changed by the user in SR-004, 2026-12-19. No decision is open.
- Workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/compaction-and-token-meter-880`, branch `codex/autobyteus-880-compaction-and-token-meter`, base `origin/personal` @ `90da83f64`, finalization target `origin/personal`

## Result

- **Compaction, cause (reproduced):** the planner fills recent history up to an internal goal minus a fixed 8,192-token reserve. A longer summary passes the goal by a few thousand tokens, and the validator rejects everything, although the result is less than half of the trigger. Decision (the user's, SR-004): the summary has no size limit; a result is rejected for its size only when the context does not get smaller. The growth wait is kept, and the failure text names the next attempt.
- **Meter, cause (reproduced):** since Team members have their own stream, each usage event arrives twice, but one seen-set serves both projections. When the member's stream is first, the Team card keeps the old value. Decision: one seen-set per stream; "compacted since the latest reading" becomes a stored fact of the usage record; the summaries a page uses are read again after a reconnect, by the projection each stream feeds.

## Checked And Not Checked

- Run: both probes; a trial of D-1 (with the stricter limit of SR-002) and D-4, then reverted: native 4 files / 37 tests and web 5 files / 31 tests passed.
- Not run: typecheck, full suites, server tests, the compaction fact (D-5) and the reconnect read (D-6), the running app. The real refresh time is AC-008's.

## Constraints

No live run edits, private traces, publication, release, live data change, paid provider test or model substitution without separate approval. One beta release after the merge is approved by the user (REQ-009, DEC-005). The Task's screenshots are private and are not copied here.

## Open Risks

- R-001: a very long summary can leave the prompt at or above the trigger; bounded by the existing rule after a success.
- U-001: why two cached summary replies were invalid is unknown; REQ-004 makes the next case readable.

## Documents

`requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md` (F-001 and F-002, not urgent, not sent), `probes/`; `docs/design-cases.md` Case 61.

## Route

- Round 1: ARCH-REV-001, Fail (`Design Impact`), AR-001 to AR-003; resolved in SR-003 (`solution-revision-record.md`).
- Round 2: ARCH-REV-002 on SR-003, Fail (`Design Impact`), AR-004 and AR-005; resolved in SR-005. SR-004 (the user's change to REQ-001 and D-1) is not reviewed yet.
- Rule: Large or High → `/architecture_reviewer`. Next: independent architecture review, round 3.
