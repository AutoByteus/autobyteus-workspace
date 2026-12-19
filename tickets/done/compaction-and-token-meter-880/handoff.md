# Handoff: Architecture Design Complete (Scope Reduced)

- Package: `compaction-and-token-meter-880`, solution revision SR-007
- Request: autobyteus-880, from `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`). Make long-run native compaction reliable (`post_compaction_target_exceeded`). Its second part, the Token Meter's "Latest prompt", is **removed from this ticket by the user**.
- Classification: `Architecture Design Complete`, task size `Medium`, architectural risk `Low`: one package, existing owners, no stored data or contract change. The earlier `Large` / `High` came mainly from the removed part
- Approval: the user, 2026-12-19, in the conversation: "I don't want to change any of the token stuff and there shouldn't be any migration in this ticket." Recorded as DEC-006. No decision is open.
- Workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/compaction-and-token-meter-880`, branch `codex/autobyteus-880-compaction-and-token-meter`, base `origin/personal` @ `90da83f64`, finalization target `origin/personal`

## What Is Asked Now

1. Remove the token part from the branch, as `design-spec.md`, "Removing The Token Part From The Branch", says. Every file outside `autobyteus-ts/`, the ticket folder and `AgentCompactionLiveFlow.spec.ts` returns to the base revision, dead code included.
2. Do not change D-1 to D-3 or their code.
3. Prove it with the diff named there, rebuild what the worktree generated from the removed schema and contracts (for example the Prisma client), and run the checks of step 3 of the Change Sequence.
4. Update the implementation records and continue by the normal handoff to executable validation of AC-001 to AC-005.

## What Stays Valid

- ARCH-REV-003 and CRR-002 for D-1 to D-3: neither their design nor their code changes.
- The native check results, recorded on code that does not change.

## Constraints

No token change, no migration. No live run edits, private traces, publication, release, live data change, paid provider test or model substitution without separate approval. One beta release after the merge is approved by the user (REQ-009, DEC-005); its notes must not claim a Token Meter fix.

## Open Risks

- R-001: a very long summary can leave the prompt at or above the trigger; bounded by the existing rule after a success.
- U-001: why two cached summary replies were invalid is unknown; REQ-004 makes the next case readable.
- A Team member's "Latest prompt" can still stay old after a compaction (F-004, for the token statistics ticket).

## Documents

`requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md`, `probes/`

## Route

- Rounds 1 to 3 of the architecture review: ARCH-REV-001 and -002 Fail, ARCH-REV-003 Pass (SR-005). Code review: CRR-001 Fail, CRR-002 Pass.
- SR-007: rule for Small or Medium with Low risk → `/implementation_engineer`.
