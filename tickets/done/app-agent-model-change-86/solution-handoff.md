# Solution Handoff: autobyteus-86, SR-001

- Result: `Architecture Design Complete`; `task_size=Small`, `architectural_risk=Low`
- Package: `app-agent-model-change-86`; ticket folder `tickets/in-progress/app-agent-model-change-86`
- Worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-86-app-agent-model-change`
- Branch: `codex/autobyteus-86-app-agent-model-change`; base `origin/personal` at `8fe116875f`; finalization target `origin/personal`
- Requested by: `/project_task_manager` (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805`), for the user

## The request

The user changed an application agent's model in Configure; the chat and the run still show the old one. Is it a bug? If it is, fix it without waiting for him, through a beta.

## The answer and the fix

The model used is right: Configure sets what new conversations start with, and an existing one keeps its own until it is switched in its chat (autobyteus-844). Reproduced. Configure's text misleads, and that is the fault to fix: one sentence, always at the top of its agents and teams, on the application page, in the entered application and on the phone, in English and Chinese. It replaces the "new work" note there; the note stays for the application's own Settings.

## Approval

Requirements approved at SR-001 by the Solution Designer within the user's direction. DEC-004 (Configure switching existing conversations) is put to the user and is **not** part of this ticket.

## Constraints

- Test-owned instances and invented data only. Do not touch the user's running AutoByteus.
- The repository is public: no private application's name or picture, commit messages included.
- Repository `AGENTS.md`, `DESIGN.md`, `TESTING.md`, `RELEASE.md` apply. No git configuration is changed: commit with `git -c user.name=… -c user.email=…@localhost`.
- After validation: merge into `origin/personal` (newest first, overlap checked), then release a **beta** as `RELEASE.md` says; the user has decided this. The Project Task Manager is told afterwards. Clean up.
- autobyteus-68 is not part of this and is not approved to start.

## State of the evidence

- Run on the base: the reproduction only. Not run yet: unit tests, typechecks, guards, the phone's page, two different runtimes, a real provider.
- The worktree has its dependencies and a server build, with untracked `*/dist/` folders not to be committed.
- Scratch folder of the investigation: `/home/ryan-ai/hdd_drive/autobyteus_org/scratch-86` and two logs beside it. The Solution Designer removes them.

## Follow-ups

FU-001 to FU-003 in `follow-ups.md`, none urgent.

## Next

Implementation builds the design and checks it, rendered pages included, then passes it on by its own rules.
