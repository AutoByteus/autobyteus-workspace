# Release request: stable v1.5.23

- Result: `Release Requested`
- Requested by: the user, 2026-12-31, directly to the Solution Designer: "lets release a stable version immediately in this ticket. now we are running the beta. but its okay now. lets release a stable. because many users are suffering from the tool"
- His word for the stable release is given. Nobody asks him again. It replaces his earlier wish for a separate ticket (FU-004 of autobyteus-1047); `/project_task_manager` is told, so that no second stable release starts
- Package: `stable-release-v1.5.23-1047`, part of Task autobyteus-1047
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/stable-release-v1.5.23-1047`, branch `codex/stable-release-v1.5.23-1047`, base `origin/personal` at `929d43181d`. Finalization target: `personal`

## What to release

- Kind: stable. Version: 1.5.23, the next patch after 1.5.22, as `RELEASE.md` sets it
- Content: what is in `v1.5.23-beta.1`. At `929d43181d`, `personal` differs from that tag only in documents of autobyteus-1047. If something else has reached `personal` when you start, release what the beta has shown to work: don't take in unproven product changes without telling me
- Nothing is to be designed or changed in the software

## Why it is urgent

Until 1.5.22 every agent has `request_user_action`, and agents ask people too many questions. From this version an agent has it only when it, or its Team, lists it. The user runs the beta and is content with it.

## Release notes

Start from `tickets/done/autobyteus-1047-closed-request-card/release-notes.md` (the beta's). They must keep, for a reader who comes from 1.5.22:

1. Agents, existing ones too, no longer have `request_user_action` after the update until it is added to the agent or its Team; then start a new chat.
2. The Windows texts of autobyteus-1049: update before uninstalling, don't install an older version over this one, pin again. This is the first stable version with that fix.
3. The line for updates from before 1.5.14.

## Evidence that exists

`tickets/done/autobyteus-1047-closed-request-card/release-deployment-report.md`: the beta's checks, smoke run, signed-in Grok check and publication, on the same product code. `RELEASE.md` says which checks a stable tag needs anew and which can be reused; follow it, also for what comes after a stable release (download mirror, "Latest", `:latest`).

## Expected

The stable release published and verified as `RELEASE.md` says, documents archived, the user's checkout brought up to date with his local changes kept, worktree and branch removed, and `Delivery Completed` to me.
