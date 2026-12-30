# Handoff: autobyteus-926, Architecture Design Complete

- Package: `autobyteus-926-episodic-memory-prompt`, `SR-002`
- Request: the user wants the system prompt to tell an agent where its episodic memory is, as it does for semantic memory. Project Task `autobyteus-926`, delegated by `/project_task_manager`.
- Approval: the user approved the exact text and its place on 2026-12-30 (requirements doc, Document Status). The words are fixed.
- Classification: `task_size=Medium`, `architectural_risk=Low`. Route: implementation directly, no architecture review.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-926-episodic-memory-prompt`, branch `codex/autobyteus-926-episodic-memory-prompt`, base and finalization target `origin/personal` (`9ed7d842ee`)
- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-926-episodic-memory-prompt/tickets/in-progress/autobyteus-926-episodic-memory-prompt`
- Use cases: UC-001 (the agent has a catalog: section present), UC-002 (none yet: prompt unchanged)
- What to build: `design-spec.md`, File Mapping, Interfaces and Tests.
- Not in scope: wider file access, catalog content, `search_memory`, a release, project rule files.
- Risks: tests that call the composer directly need the new required field, and the typecheck does not report them.
- Open questions, blockers, follow-ups: none.
- Next: implement with its own checks, then hand on by your rules.
