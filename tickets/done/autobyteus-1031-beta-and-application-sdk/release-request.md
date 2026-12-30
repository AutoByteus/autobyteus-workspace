# Release Request — autobyteus-1031: the next AutoByteus beta, then the Application SDK

- Classification: `Release Requested` (no software change, nothing to design)
- Package: `autobyteus-1031-beta-and-application-sdk`; saved Task autobyteus-1031
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), forwarding the user
- Written by: Solution Designer, 2026-12-29. Results go back to `/solution_designer`

## The request

The user, 2026-12-29, asked "Should I release it now, as a new AutoByteus beta and then a new application SDK?": "yes release now".

1. The next AutoByteus **beta** after v1.5.22-beta.7, not a stable release, from `origin/personal`, by `RELEASE.md`. Take in whatever is on `origin/personal` at that moment and say what the beta carries.
2. Then the next **Application SDK** after 0.10.0, carrying autobyteus-1003 and autobyteus-1029. Its minimum AutoByteus is the new beta, in the compatibility table and in the devkit.

Done when: the beta with all its files and the SDK packages are published and checked, and the result gives both version numbers, any removed or changed public types, and what the beta carries.

## Workspace

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1031-beta-and-application-sdk`
- Branch: `codex/autobyteus-1031-beta-and-application-sdk`, from `origin/personal` `f32d3d37a1`; target `personal`
- The branch carries only this file, not committed yet

## What the beta carries (read on 2026-12-29 at `f32d3d37a1`)

Product merges since v1.5.22-beta.7:

| Task | Merge | What it changes |
| --- | --- | --- |
| autobyteus-1003 | `9911672d62` | AutoByteus tells an application's page the language it is shown in, at the start and at each switch |
| autobyteus-1029 | `bc15fc0a92` | The SDK's agent chat, computer viewer and startup screen show English or Simplified Chinese. An application gets this when it is rebuilt with the new SDK |
| autobyteus-158 | `aa3842d330` | A refused save of an Agent Team or AgentOrg leaves no folder behind, and names the broken file and the reason |
| autobyteus-152 | `86363510b6` | Unused server code removed; no change for users |

- Handoff summaries are in `tickets/done/`: `autobyteus-1003-application-page-language`, `autobyteus-1029-sdk-parts-language`, `refused-definition-saves`, `dead-exports-sweep-4`.
- Keep the "What you need to do" warnings of beta.7 that still apply (`tickets/done/autobyteus-1020-beta-and-application-sdk/release-notes.md`): a person may come from an older version.
- Known limits worth a line: the sentence shown when an agent's runtime was switched stays English (1029 FU-001). Folders left by earlier refused saves are not removed (158).
- Another computer publishes betas as well: fetch the tags right before choosing the number. If `origin/personal` has moved, add what came in.

## Application SDK version: 0.11.0 (decided by the Solution Designer)

New capabilities, so a new minor, as 0.10.0 was. No contract version constant changes in the diff since `application-sdk-v0.10.0` (the language message is additive within iframe contract "4"), so I expect the table row to be manifest 5, frontend SDK 7, backend definition 7, backend bundle 1. Yours to confirm.

Minimum: autobyteus-1029 is the last change to the SDK packages' `src`, and no released AutoByteus has it, so the version script should pick the new beta. That is why the beta comes first here. Tell me if the script says otherwise.

### Public types (read from the source diff; confirm against the built `.d.ts` files)

**Removed: none found.** The names that disappeared (`AgentChatPresenters`, `defaultErrorDescription`) were internal and not exported from any package entry.

**Added:**

- Frontend SDK: type `ApplicationLanguage`
- `/agent-chat`: type `AgentChatTexts`
- Contracts: `APPLICATION_IFRAME_LANGUAGE_EVENT`, `ApplicationLanguagePayload`, `ApplicationLanguageEnvelope`, `isApplicationLanguageEnvelope`, `createApplicationLanguageEnvelope`

**Changed:**

- The context given to `onBootstrapped` has a new required field `language`.
- `AgentChatHandle` has a new required method `setTexts`.
- `AgentChatOptions` and the computer viewer's options have a new optional `language`.

The two required additions affect only code that builds these objects itself, such as a test's stand-in.

**Behaviour to name in the notes:** the chat calls `describeStep` and `describeError` again each time it draws, so they should only compute words. The `message` given to `describeError` can now be in Chinese when the SDK itself wrote it.

### Notes for application developers

- Rebuild to get the translated parts.
- On a language switch, give the chat its own texts again with `chat.setTexts(…)`.
- An application in English only should give the chat and the viewer a fixed `language`. Otherwise those parts turn Chinese for a user whose AutoByteus is in Chinese.
- An application with its own language setting passes that as `language`.
- Guide: `docs/custom-application-development.md`, "Your page in the user's language". Its "Versions" line names no SDK version yet; with the table row, say which version brings `language`.

## Limits

- Release no application; the Linux computer does that.
- Do not restart or update the user's running AutoByteus.
- No stable release.
- GitHub has often had no Mac runner today (autobyteus-969): rerun the failed jobs, and tell me if it keeps failing.
- If something needs the user or gets stuck, tell me at once, so that I can tell the project task manager.

## In the result

Both version numbers, what the beta carries, the removed or changed public types, and the proof that all files of the beta and the four SDK packages are published and checked.
