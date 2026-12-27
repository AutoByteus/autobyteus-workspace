# Solution Handoff: configure-switches-running-98

- Result: `Architecture Design Complete`, SR-012 (autobyteus-87 is merged: the waiting switch names the agent run, and starts after the application's return from an update); for architecture review round 10, on the difference to SR-011 (`2e10b76185`)
- Task: autobyteus-98 in Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`, from `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`), for the user
- Request (the user): after he changes runtime or model in an application's Configure, its existing agents and agent teams do a runtime switch and continue their conversations; and a model picked in a chat is saved in Configure too
- Requirements: `Approved` by the user, 2026-12-26 (requirements, "Approved by and reference")
- Task size `Medium`, architectural risk `High` (new stored record, live runs replaced while turns and inputs arrive, changed REST answer, changed effect of a pick on the binding)
- Worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-98-configure-switches-running`, branch `codex/autobyteus-98-configure-switches-running`, base `origin/personal` `a7fef927d4`, target `origin/personal`. Nothing pushed. Implementation, reviews and API/E2E round 1 are committed (`e7e55ee211`), with `origin/personal` and autobyteus-97 in it
- Evidence state: the premise of step 2 was run by the Implementation Engineer (`evidence/IMP-01-unspoken-conversation.md`); the rest was read. SR-006 decides what that run showed: a single agent's conversation nobody has spoken in starts plainly, in `restoreStarted`, for every standalone run (DEC-013, DS-002). SR-007: the Model Router's request counts as conversation
- Order: autobyteus-97 and autobyteus-87 are merged. 97 is in the branch; `origin/personal` `802029f87b` with 87 is to be taken in by the implementation (design, Change Sequence 8 and Guidance)
- Open risks: design, Risks; above all the merge with autobyteus-87 (26 files on both sides, 6 conflicts)
- Follow-ups: `follow-ups.md`; FU-004 is sent, the others are not urgent
- Blockers: none

## Constraints

- The repository is public: no private application's name, text or picture. Test-owned instances and invented data; the user's running AutoByteus is not touched; test data on the HDD.
- Real provider keys only as `AGENTS.md` says; this ticket needs none (scripted runtimes).
- After the merge an AutoByteus beta (`RELEASE.md`). The SDK changes too: 0.7.1 after a beta that carries it (requirements, Delivery Conditions).
- **Release hold** (Project Task Manager, 2026-12-26, until he lifts it): no beta or stable from `origin/personal` without asking `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`) first. autobyteus-961 must be released together with the new Computer Engine. The merge hold of 2026-12-26 is over (v1.5.21-beta.16, `0398aec419`): this ticket may be merged, with the newest `origin/personal`, which now has autobyteus-961, taken in first.

## Expected next

Architecture review of SR-012's difference; then its implementation with CR-004 to CR-006 (in progress), code review again, API/E2E and delivery by the team's rules.

## Documents

In `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-98-configure-switches-running/tickets/in-progress/configure-switches-running-98/`: `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md`. Supplements: none.

## Route

Rule "Architecture Design Complete with task_size=Large or architectural_risk=High" → `/architecture_reviewer`
