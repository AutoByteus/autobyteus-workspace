# autobyteus-729 — Round 1 result (SR-001): what each stop does

- Package: `team-member-stop-729`; Task autobyteus-729; requested by `/project_task_manager` for the founder.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729`, branch `codex/autobyteus-729-team-member-stop`, base `origin/personal` 130b3056fa. Nothing committed or pushed; no release.
- Status: requirements **Ready for Approval**; one decision for the founder (DEC-004). Design not started (one result per round).
- Background tasks: none running (the build finished; both reproduction runs ended and removed their temp data; no leftover processes).

## The answer, in plain words

The app has two different stops, and neither one has a hidden cascade on the node.

1. **The Stop button in the message box** (where Send is): it stops **only the member you are looking at**, and only its current turn. Reproduced on a three-member Team with all three working: after Stop on member a, b and c kept working and the Team kept running, both live and in the stored statuses. Same on beta.8 (the code is the same there; read, not run).
2. **The red square in Settings** (phone: ⋮ → Settings; desktop: the Settings panel): it stops **the whole Team**, all members. That was decided earlier on purpose (458 and 522: the Team has to be stopped before a member's model can be changed). The problem is the wording and placement. With a member open, the red square sits right next to the **member's** name. On the phone its only label is "Stop run", and you can't see even that because there's no tooltip on a phone. One tap, no confirmation. This is the most likely thing he pressed. Reproduced: all members offline and the Team terminated.
3. **A second way to see "the whole Team stopped"**: on an AGY Team, Stop in the message box also ends that member's AGY process, so the member turns grey. If the other members haven't started yet (as in his screenshot), every dot turns grey, the Team's dot included, although the Team still runs. Reproduced on AGY; on Codex the member turns green (idle) and the Team stays green.
4. The run lists (phone and desktop) offer no stop on a member row; the Team row's stop on the desktop says "Terminate team".

## What I propose (within the Task's direction, decided by me)

- **REQ-002:** the Settings stop, when a member is open, shows its meaning in visible text with the Team's name, "Stop job application team", on its own line rather than beside the member's name. Phone and desktop, still one tap (his 458 decision kept). For a plain agent run, nothing changes.
- **REQ-004:** extend the stop probe with a three-member Team: all three working, Stop on one member (not the coordinator), and prove the other two keep working.
- **No change** to the message box's Stop (it is already right) and none to the node's stop operations. No rule file changes (DESIGN.md, TESTING.md, RELEASE.md, GLOSSARY.md).

## The one question for the founder (DEC-004)

On an AGY Team, after he stops one member, every dot can turn grey, so the Team looks stopped although it still runs. Should this ticket fix that?

- (a) No, leave it as it is.
- (b) **Recommended:** a running Team never shows grey. When no member is working it shows green (idle, waiting), the same as a running agent. That makes the Team's dot mean grey = stopped, green = running and waiting, blue = working, on every runtime. It is one rule on the node, and it also covers a running Team before its first message, which shows grey today.
- (c) After a Stop, an AGY member shows green instead of grey. This changes how AGY stops (its process would have to restart itself on the next message); it is deeper and AGY-only.

Optional, only if he remembers: which stop he pressed (the message box or Settings), and whether his job application team runs on AGY. The fix does not depend on it. I did not read his run.

## Evidence

- `investigation-notes.md`: the Source Log, the Runtime findings table (R1–R3 on AGY and Codex), and what was read vs run.
- `evidence/repro/team-member-stop-repro.mjs` (`node <it> --worktree <repo> --out <dir> --runtime antigravity_cli|codex_app_server`, under `env -i`, after `pnpm -C autobyteus-server-ts prepare:source && build`); results `evidence/repro/evidence-antigravity_cli.json`, `evidence-codex_app_server.json`.
- `requirements-doc.md` (REQ-001…005, AC-001…007, DEC-001…004), `solution-revision-record.md` (SR-001).

## Merge freeze (the PM, 2026-12-04, after this result)

origin/personal is frozen for beta v1.5.15-beta.9, which is cut from its head and does not include 729. When the founder answers DEC-004: write the design, but merge nothing into personal until the PM says the release is done, and start no heavy run during the release smoke window.

## Route

Handoff rules checked 2026-12-04: no rule matches a result waiting for approval (they route a completed design, an evidence decision, a release request or a receipt gap). The result returns to the delegating PM (`/project_task_manager`, run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), with the founder's question. Follow-ups: none (no `follow-ups.md`). The ticket documents are uncommitted in the worktree (no commit was asked for); the next round commits them with the design.
