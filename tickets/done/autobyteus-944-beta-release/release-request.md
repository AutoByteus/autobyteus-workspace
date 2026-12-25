# Release Request: beta with autobyteus-944

- Classification: `Release Requested`. No change to the software.
- Requested by: the user, 2026-12-24, in the Solution Designer's conversation.
- The user's words: "Please update the requirements sent to the delivery engineer to the beta release." This followed the Solution Designer's offer that the delivery engineer would publish a beta he can try on his own two computers.
- Kind: beta. The user gave no version; the release guide's numbering decides (`v1.5.21-beta.3` was the next one when this was written). A stable release is not approved.
- Include: `origin/personal` as it is. At `5f1a68f423`, the only software change since `v1.5.21-beta.2` is the merge of autobyteus-944 (`6d361c38d9`). If something else is merged before the tag, tell the Solution Designer.
- Release notes: `tickets/done/autobyteus-944-pair-over-local-network/release-notes.md`. Its section "What you need to do" is a user action, so the guide's "Beta notes with a user action" applies.
- Workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-944-beta-release`, branch `codex/autobyteus-944-beta-release`, base and target `origin/personal` `5f1a68f423`.
- Constraints: the project's `RELEASE.md`, all its checks before tagging. The user's own nodes and computers are not changed; he installs the beta himself. His addresses, account and machine names stay out of the repository and the notes.
- Open risks: autobyteus-944 has not been tried with real Tailscale, on macOS or Windows, or on the user's own computers. The beta is how he checks that.
- Expected result: the published beta, with its version, tag, artifacts and the guide's checks in the release report, returned to the Solution Designer.
