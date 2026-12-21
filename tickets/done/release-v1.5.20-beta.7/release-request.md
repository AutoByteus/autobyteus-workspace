# Release request: new beta, expected v1.5.20-beta.7

- Classification: `Release Requested`, from the Solution Designer, 2026-12-21. No change to the software.
- Requested by: the founder, in the Solution Designer's conversation, 2026-12-21: "Okay. Yeah, please release a new beta. We need it." This followed the offer to release a beta once the live switch test passes, containing 729 and 888.
- Kind: beta. He named no version; `python3 scripts/release_versions.py next-beta` printed 1.5.20-beta.7.
- Condition, met: the live switch test passed (one Team member, real logins: Codex, Antigravity, Grok, Claude, Codex again after a restart). Evidence: commit d63b4a6f35, local branch `docs/testing-cli-logins`, worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/testing-cli-logins`.

## Workspace

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/release-v1.5.20-beta.7`, branch `codex/release-v1.5.20-beta.7`, base `origin/personal` a14b56fc00. Nothing committed; this file is untracked.
- Target: `origin/personal`, by RELEASE.md's steps for a release request.

## What goes in

`origin/personal` since v1.5.20-beta.6. At a14b56fc00 its merges are 729 (3f083dcd42) and 888 (5d9ba16204), plus records.

- 729: the web and the node must be updated together, because the Team save operation was renamed (729 handoff summary). Judge whether the beta notes need this as a user action.
- If personal has other merges by the time of tagging, name them in the result.

## What stays out

- The Project Task Manager's definition (`autobyteus-agents`, now autobyteus-891).
- `docs/testing-cli-logins` (b01987bde5, d63b4a6f35): TESTING.md is a rule file and the founder has not said yes to its merge.
- No stable release, no rollout or restart of the founder's own nodes or apps, no data operation.

## Known before the tag

- `node-access-boundaries.test.ts` was red on the base (NAS-83…89, FU-729-15) and was reported to the Project Task Manager. Judge it by RELEASE.md's gates.
- RELEASE.md's gates apply in full: signed-in skill checks (with the Grok quota check), signing readiness, dictation and the others. This request waives none. A runtime that cannot run needs the founder's own waiver.

## Expected result

The published beta with its tag, artifacts and the guide's checks in the release report, returned to the Solution Designer.
