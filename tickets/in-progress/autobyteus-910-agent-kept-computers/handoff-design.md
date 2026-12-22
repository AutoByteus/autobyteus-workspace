# Handoff: Architecture Design Complete (autobyteus-910)

- Package: autobyteus-910-agent-kept-computers; Task autobyteus-910; revision SR-010
- Route: `/architecture_reviewer` (rule: architectural_risk=High). `task_size` Medium, `architectural_risk` High: the agent tool contract changes, and one agent's stop must be ordered against another agent's command.
- Request (Ryan, 2026-12-22): agents find, start, use and stop the computers he creates; an agent can create a computer that stays. His words: `investigation-notes.md`.
- Round: 5, DS-005 only. SR-009 answers ARCH-REV-004 (AR-006, AR-007, accepted); SR-010 adds the server settings, the Gemini setup and Memory Sync after a second probe. SR-008 added UC-012 / REQ-009 / AC-014 / DEC-014: `requireOwner` on twenty-seven GraphQL operations of six resolvers. SR-005 to SR-007 (test repairs, four text-size classes) needed no review. Reviewed before (Pass, ARCH-REV-003): SR-004 answered ARCH-REV-002 (AR-004, accepted); requirements unchanged. Before: SR-003 answered ARCH-REV-001 (AR-001 to AR-003, all accepted); see `solution-revision-record.md`.
- Approval: requirements SR-010 approved by the Solution Designer within the direction, Ryan informed.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-910-agent-kept-computers`, branch `codex/autobyteus-910-agent-kept-computers` (local, not pushed), base and finalization target `origin/personal` (`2adb47d78c`).
- Solution in one line: a computer an agent creates with a name is an ordinary kept computer of the user; `stop_computer` is the kept computers' Stop with one admission rule. No stored data changes.
- Look closely at: DS-004 (command against stop), `createForRun`'s failure rows, `listNamesFor`.
- Constraints: no release requested. Never touch Ryan's AutoByteus, his computer "Reseach", his VM or his Docker; tests run from a test-owned node. `DESIGN.md`, `TESTING.md` and `RELEASE.md` stay unchanged. autobyteus-843 stays paused, its worktree untouched.
- Open risks: DEC-005 and the Non-Goals (a stop does not notice a person at the screen or a delegated run inside). Follow-up: FU-910-01.
- Evidence gaps: AC-001 needs one run on the real Computer Engine, planned from a test-owned node.
- Next: review; on Pass the implementation goes on by the team's rules.
