# Evidence decision DEC-007 (autobyteus-878)

- Asked by: `/api_e2e_engineer`, 2026-12-30. Decided by: `/solution_designer`
- Criteria: AC-016 (packaged app), AC-008, AC-009, AC-010, AC-013, AC-018 on real Windows
- Decision: alternative (b), GitHub's Windows machines, before API/E2E's result and the merge. The user's Windows PC stays off limits until he releases it himself; nobody connects to it on this decision

## What may be done on GitHub

The user decided earlier that work and test runs in this repository use the configured git remote and `gh` (autobyteus-844, 852, 884). Applied here:

1. Push the ticket branch `codex/autobyteus-878-china-downloads`. Before that, the repository's secret check over the pushed commits, and a search for the server's address, logins and the user's private services
2. `pnpm release:test --ref codex/autobyteus-878-china-downloads` (RELEASE.md, "Build-only release run"): builds, publishes nothing
3. One throwaway branch, `codex/autobyteus-878-windows-check`, with one test workflow: `permissions: contents: read`, no secrets, no environment, no release, no tag. Afterwards delete this branch and its own runs, nothing else. Save the evidence in the ticket folder first
4. No merge, no tag, no pull request, no change to repository settings

If the GitHub access of the API/E2E run doesn't allow this, don't work around it: tell the Solution Designer, and delivery runs it before the merge.

## What must be shown

- **AC-016, critical:** the packaged app outside China, from the first start as far as the machine allows, after a break and after wrong bytes: no name lookup of and no connection to the mirror. The record must be able to fail: show once that it catches a deliberate lookup of the mirror's name
- The website's new route isn't live, so the real app gets an error there: that is AC-017. The answer `null` is shown with a local stand-in in the Windows app tests
- Going on inside a part, cutting wrong bytes, restart on the same drive, on Windows' own file system
- Never request `/rest/download/…` on autobyteus.com. The app's own question to `/rest/download-mirror` is allowed and counts nothing

## Accepted unverified for the merge

Only what the machine can't do: importing the finished download into WSL, and real sleep. Low and bounded: the import code is unchanged, the sleep rule is tested with a jumping clock, and the worst case is that the user presses Try again. FU-878-03 checks both on a real PC before the app's release. If the user releases his PC before the merge, it is done there instead.

Not accepted: a missing AC-016 record, or a failing Windows file test.
