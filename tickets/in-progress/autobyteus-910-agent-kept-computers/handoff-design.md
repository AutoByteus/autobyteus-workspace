# Handoff: Architecture Design Complete (autobyteus-910)

- Package: autobyteus-910-agent-kept-computers; Task autobyteus-910; revision SR-013
- Route: `/architecture_reviewer` (rule: architectural_risk=High). `task_size` Medium, `architectural_risk` High: the agent tool contract changes, and one agent's stop must be ordered against another agent's command.
- Request (Ryan, 2026-12-22): agents find, start, use and stop the computers he creates; an agent can create a computer that stays. His words: `investigation-notes.md`.
- Round: SR-013, answers CR-002 (CRR-002, High): a login made just before a stop was lost. New: DS-006, `KeptComputers.stop` closes Chromium over DevTools before `docker stop`. Please review DS-006 and what it touches; the rest is the design ARCH-REV-003 passed and CRR-001 confirmed in code.
- Approval: requirements SR-013; DEC-017 is Ryan's word, the rest approved by the Solution Designer within the direction, Ryan informed.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-910-agent-kept-computers`, branch `codex/autobyteus-910-agent-kept-computers` (local, not pushed), base and finalization target `origin/personal` (`2adb47d78c`).
- Solution in one line: a computer an agent creates with a name is an ordinary kept computer of the user; `stop_computer` is the kept computers' Stop with one admission rule. No stored data changes.
- Look closely at: DS-006, its place inside `engine.whenRunning`, the 10 s limit, and that the stop goes on when the browser does not answer. Measured on both images: `evidence/DES-01-close-browser-before-stop/`.
- Release: a beta after the merge, by `RELEASE.md` (DEC-016, Ryan); no stable release.
- Constraints: Never touch Ryan's AutoByteus, his computer "Reseach", his VM or his Docker; tests run from a test-owned node. `DESIGN.md`, `TESTING.md` and `RELEASE.md` stay unchanged. autobyteus-843 stays paused, its worktree untouched.
- Open risks: DEC-005 and the Non-Goals (a stop does not notice a person at the screen or a delegated run inside; the engine's own stops do not close the browser). Follow-ups: FU-910-01, FU-910-11.
- Evidence gaps: AC-001 failed on the real Computer Engine at `1f3d5ce406`; it needs MKC-01 to MKC-04 again after DS-006 is built.
- Next: review; on Pass the Implementation Engineer builds step 5 of the sequence, with CR-001. Then source review, and API/E2E runs MKC-01 to MKC-04 again.
