# Handoff: Architecture Design Complete (autobyteus-910)

- Package: autobyteus-910-agent-kept-computers; Task autobyteus-910; revision SR-012
- Route: `/architecture_reviewer` (rule: architectural_risk=High). `task_size` Medium, `architectural_risk` High: the agent tool contract changes, and one agent's stop must be ordered against another agent's command.
- Request (Ryan, 2026-12-22): agents find, start, use and stop the computers he creates; an agent can create a computer that stays. His words: `investigation-notes.md`.
- Round: none needed. SR-011 takes the phone's owner check (SR-008 to SR-010, ARCH-REV-004 and ARCH-REV-005) out of this ticket on Ryan's word. The design is the one ARCH-REV-003 passed, plus the test repairs of SR-005 to SR-007.
- Approval: requirements SR-011 approved by the Solution Designer within the direction, Ryan informed.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-910-agent-kept-computers`, branch `codex/autobyteus-910-agent-kept-computers` (local, not pushed), base and finalization target `origin/personal` (`2adb47d78c`).
- Solution in one line: a computer an agent creates with a name is an ordinary kept computer of the user; `stop_computer` is the kept computers' Stop with one admission rule. No stored data changes.
- Look closely at: DS-004 (command against stop), `createForRun`'s failure rows, `listNamesFor`.
- Release: a beta after the merge, by `RELEASE.md` (DEC-016, Ryan); no stable release.
- Constraints: Never touch Ryan's AutoByteus, his computer "Reseach", his VM or his Docker; tests run from a test-owned node. `DESIGN.md`, `TESTING.md` and `RELEASE.md` stay unchanged. autobyteus-843 stays paused, its worktree untouched.
- Open risks: DEC-005 and the Non-Goals (a stop does not notice a person at the screen or a delegated run inside). Follow-up: FU-910-01.
- Evidence gaps: AC-001 needs one run on the real Computer Engine, planned from a test-owned node.
- Next: review; on Pass the implementation goes on by the team's rules.
