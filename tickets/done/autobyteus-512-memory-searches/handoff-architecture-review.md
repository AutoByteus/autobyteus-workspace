# Handoff: architecture review of autobyteus-512 (one search for semantic and episodic memory), SR-005

- Outcome: Architecture Design Complete, SR-005. Task size `Medium`, architectural risk `High` (every agent on every runtime; one agent's notes become findable by every other).
- Task: autobyteus-512, FU-004 only, from `/project_task_manager` (`project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) for Ryan, who is in my conversation himself.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-512-memory-searches`, branch `codex/autobyteus-512-memory-searches`, base and finalization target `origin/personal` @ `4f85e08da4`. Upstream has moved; the merge is delivery's.
- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-512-memory-searches/tickets/in-progress/autobyteus-512-memory-searches`
- State: SR-004 is built on this branch and passed code review (CRR-001, CRR-002) and API/E2E (API-REV-001). Implementation, code review and delivery hold until this review's result. Nothing is merged.

## What changed since your Pass (ARCH-REV-002)

Ryan changed the intended behavior: the semantic group now searches **every agent's** documents and the global ones, ordered by match, and each result names its **`owner`** ("Name (Team)", or "Everyone (shared by all agents)") in place of `scope: own | global`. The episodic group, `memory_type`, sections, snippets, headings and coverage states are unchanged.

Start at `design-spec.md` § What SR-005 changes in the code, then § 2 (the `owner` rule), Identities, DS-002, Dependency Rules.

## Approval

Ryan, 2026-12-22, quoted in `requirements-doc.md` § Document Status. He lifted the Task's "no expanding access" for semantic documents. The privacy rule (#497) and the other follow-ups stay parked.

## Please look at

1. `MemoryOwners`: lookup by ID through `getAgentDefinitionById`; the list of definitions only for a shortened folder name, because the list leaves out an Org's agents; the ID when the definition is gone or unreadable.
2. The new edge from `memory-search` to `AgentDefinitionService` (no import cycle, O-3), and the removal of `asking-agent.ts` with its edge to `AgentRunManager`.
3. One embedding collection for all folders, with item IDs from the memory folder.
4. The description (`tool-description.txt`). With another agent's fitting lesson in the result, the earlier wording left the earlier journal closed in 3 of 5 runs; the new one opened it in 8 of 8 (EXP-04 to EXP-06).

## Limits

- The description was tested on one article scenario, one model, with a stub. AC-007 asks for a live run with another agent's fitting lesson in the memory.
- An agent's own document can be pushed down by others' (first three: 14 of 20 questions instead of 17). Accepted by Ryan.
- How useful other agents' lessons are in real work was not measured.
- No release and no live changes without Ryan's word.

## Route after a Pass

To `/implementation_engineer`, who changes the existing code; then code review and API/E2E of the changed half as usual.
