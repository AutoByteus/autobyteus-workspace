# Release Request — autobyteus-1020: the next AutoByteus beta, then the Application SDK

- Classification: `Release Requested` (no software change, nothing to design)
- Package: `autobyteus-1020-beta-and-application-sdk`; saved Task autobyteus-1020
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), forwarding Ryan
- Written by: Solution Designer, 2026-12-29. Results go back to `/solution_designer`

## The request

Ryan's words, as forwarded: "Maybe you can send a message to the software engineer team which is working on the phone images, ask it to do the release for beta and also application SDK."

The project task manager's details, with its update after v1.5.22-beta.6 was published from the Linux computer today:

1. The next AutoByteus **beta** after v1.5.22-beta.6, not a stable release, from `origin/personal`, by `RELEASE.md`. It adds autobyteus-1002 and whatever else is merged by then: say what it carries.
2. Then the **Application SDK**, the first release after 0.9.1, with the `translations` field. If the beta is held up, the SDK does not wait for it.

Done when: the beta and the SDK packages are published and checked, and the result gives both version numbers.

## Workspace

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1020-beta-and-application-sdk`
- Branch: `codex/autobyteus-1020-beta-and-application-sdk`, from `origin/personal` `ae0a702392`; target `personal`
- The branch carries only this file and the "Sent" column of autobyteus-1002's `follow-ups.md`

## What I checked (2026-12-29)

- Product changes since v1.5.22-beta.6: only autobyteus-1002 (merge `f4e508abb8`), web app and docs. Its notes: `tickets/done/chat-answer-images-1002/release-notes.md`.
- autobyteus-1001, 1005, 827 and 68 are already in beta.6. Its notes carry 1001's warning: update AutoByteus on the computer and on every node together, or a window cannot read that node's applications. Keep that warning in this beta's notes too: a person may come from an older version.
- Another computer publishes betas as well: fetch the tags right before choosing the number.
- SDK sources changed last in `fabec34e9b`; the only release that has it is v1.5.22-beta.6. By `RELEASE.md` that is the SDK's minimum AutoByteus version, not the new beta. The version script works it out; tell me if it says otherwise.

## Application SDK version: 0.10.0 (decided by the Solution Designer)

A new manifest field is a new capability, as `requiredExtensions` was in 0.7.0. And a type is removed, so a patch number would mislead. No contract version changed (read in the diff; the compatibility table is yours to confirm).

What its notes must say:

- **New:** `translations` in `application.json` gives an application's name and description in other languages, and `release` puts them into the listing entry. AutoByteus 1.5.22-beta.6 is the first that accepts it; an older one refuses a package that declares it.
- **Removed:** the type `ApplicationLaunchIssueCause` and the field `cause` on a launch issue (autobyteus-68). An application that uses them no longer compiles.
- **Changed with AutoByteus 1.5.22-beta.6:** `requireRunnable` checks only what is saved. Whether a runtime can run the agent is reported by the start or the first message.

## Limits

- Release no application; the Linux computer does that afterwards.
- Do not restart or update Ryan's running AutoByteus.
- No stable release.
- If something needs Ryan or gets stuck, tell me at once, so that I can tell the project task manager.

## In the result

Both version numbers, what the beta carries, and the proof that both are published and checked.
