# Handoff Summary: autobyteus-98 (configure-switches-running)

## What was delivered

Saving another runtime or model in an application's **Configure** now switches the application's existing conversations to it. An agent at work is stopped, switched and told to go on. If the new runtime does not start, the conversation stays on the saved launch and Configure names it. A model picked in an application's chat is saved in Configure too.

- `task_size` `Medium`; `architectural_risk` `High`; reviewed route (design, source and test-code reviews passed).
- Source review CRR-007 (10/10); test-code review CRR-008 (no finding); API/E2E API-REV-004 Pass, 94%.
- Product code `edfc3dd529`; last test change `435890c5bf`.

## Integration state

- `origin/personal` `2aeb7975b7` (autobyteus-979, -978, -204) was merged into the ticket branch before API/E2E's last round. Delivery fetched again: nothing newer, so nothing was merged or rerun.
- Delivery's only change outside the ticket folder: one sentence in `autobyteus-server-ts/docs/modules/agent_team_execution.md`.

## Verification record

Judged **sufficient** from the evidence; the criterion table is in `release-deployment-report.md`. No accepted unverified risk (no `DEC-*` exemption). No user check needed.

## What was not tested, or behaves less than one might assume

- A real Codex or Claude **model** reading the notice and the hand-over: the programs were real, the models scripted.
- macOS, Windows and Linux ARM builds.
- An installed release: the upgrade was made from a build of tag `v1.5.22-beta.1`.
- AC-020's roles (working, resting, not selected) were proven in pairs.
- With Claude Code, Configure says "switched" and the chat names a failed start with the next message (`FU-015`).
- In an application not rebuilt with SDK 0.7.1, after a pick in a single agent's chat, later work shows only after the next message or a reload (DEC-015).
- Saving a runtime that can't start leaves the affected conversations stopped (DEC-011, the user's decision).

## Release

- After the merge: an AutoByteus **beta**, then the application **SDK** 0.7.1, with autobyteus-87's additions. **No stable release.**
- `/project_task_manager` was told just before each tag.
- This beta also carries autobyteus-978, whose data migration means an older version does not show the moved application runs; the beta's notes say so.
- **Codex waived for this beta only** (the user, 2026-12-27: "And also waive for codex"): the account has no usage left until 2027-01-02 23:33. The release notes name it as a known gap.
- Merged into `personal` as `d3f1fb284c`.
- **Released:** AutoByteus `v1.5.22-beta.2` (all four workflows succeeded, 30 assets) and application SDK `0.7.1` on npm.
- **Cleaned up:** the ticket worktree and its merged branches, local and remote.

## Follow-ups

`follow-ups.md` (FU-001 to FU-019). Delivery added none. The Solution Designer sends them.

## For the Solution Designer's records

`design-spec.md` and `solution-revision-record.md` name the design case 89; in `docs/design-cases.md` it is 91.
