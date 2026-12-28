# Solution Handoff: configure-switches-running-98

- Result: `Architecture Design Complete`, SR-017 (answers ARCH-REV-014; SR-016: the platform's standard switch and nothing beside it, no way back to the old runtime, no stored switch); for architecture review round 15, on the difference to SR-016 (`34f1d0601a`)
- Task: autobyteus-98 in Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`, from `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`), for the user
- Request (the user): after he changes runtime or model in an application's Configure, its existing agents and agent teams do a runtime switch and continue their conversations; and a model picked in a chat is saved in Configure too
- Requirements: `Approved` by the user, 2026-12-26; DEC-001 and DEC-011 anew 2026-12-27 (requirements, "Approved by and reference", his words)
- Task size `Medium`, architectural risk `High` (live runs stopped and replaced while turns and inputs arrive, changed REST answer, changed effect of a pick on the binding)
- Worktree: `autobyteus-98-configure-switches-running`, branch `codex/autobyteus-98-configure-switches-running`, base `origin/personal` `a7fef927d4`, target `origin/personal`. Nothing pushed. Implementation, reviews and API/E2E round 1 are committed (`e7e55ee211`), with `origin/personal` and autobyteus-97 in it
- Evidence state: the premise of step 2 was run by the Implementation Engineer (`evidence/IMP-01-unspoken-conversation.md`); the rest was read. SR-006 decides what that run showed: a single agent's conversation nobody has spoken in starts plainly, in `restoreStarted`, for every standalone run (DEC-013, DS-002). SR-007: the Model Router's request counts as conversation
- Order: autobyteus-97 and autobyteus-87 are merged and in the branch. Built and reviewed: SR-013 (`342f52c95c`)
- Open risks: design, Risks; above all live runs stopped in the middle of work and set going again
- Follow-ups: `follow-ups.md`; FU-004 is sent, the others are not urgent
- Blockers: none

## Constraints

- The repository is public: no private application's name, text or picture. Test-owned instances and invented data; the user's running AutoByteus is not touched; test data on the HDD.
- Real provider keys only as `AGENTS.md` says; this ticket needs none (scripted runtimes).
- After the merge an AutoByteus beta (`RELEASE.md`). The SDK changes too: 0.7.1 after a beta that carries it (requirements, Delivery Conditions).
- **Releases** (Project Task Manager, 2026-12-27; his release hold of 2026-12-26 is over): after the merge an AutoByteus beta, then the application SDK (planned 0.7.1, with autobyteus-87's additions) as `RELEASE.md` says. No stable. Tell `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`) just before each tag, so that two releases do not collide; go on unless he says that one is in progress.
- No hold is in force: v1.5.22-beta.1 is tagged (`097c173c09`, Project Task Manager, 2026-12-27). This ticket may be merged, with the newest `origin/personal` taken in first.

## Expected next

Architecture review of SR-017's difference. The implementation of SR-014 and SR-015 is under way and was told not to build the way back and to remove the stored switch; then source review, API/E2E (round 2 was stopped, `api-e2e-execution-coverage-report.md` says what still counts) and delivery by the team's rules. The present state of the branch is not to be merged.

## Documents

In `autobyteus-98-configure-switches-running/tickets/in-progress/configure-switches-running-98/`: `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md`. Supplements: none.

## Route

Rule "Architecture Design Complete with task_size=Large or architectural_risk=High" → `/architecture_reviewer`

SR-016, 2026-12-27: `Architecture Design Complete`, High risk, sent to `/architecture_reviewer` (round 14): Fail, AR-017 to AR-020.

SR-017, 2026-12-27: `Architecture Design Complete`, High risk, sent to `/architecture_reviewer` (round 15).

## Receipt (2026-12-27)

`Terminal`. Checked by the Solution Designer: the merge `d3f1fb284c`, the release commit `dae3383076`, the SDK merge `5de16f128b` and the records `f32754d0d8` are in `origin/personal`; the tags `v1.5.22-beta.2` and `application-sdk-v0.7.1` name the release commit and the SDK merge; the beta is published as a pre-release with 30 assets; contracts, frontend and backend SDK are `0.7.1`, `latest`, on npm; worktree and branches are gone. All 20 current criteria are proven (`release-deployment-report.md`). Codex was waived in the smoke check by the user, for this beta only. The open follow-ups went to `/project_task_manager` with the result. No rule matches a finished ticket.
