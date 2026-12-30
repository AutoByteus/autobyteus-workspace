# Evidence Decision DEC-004 (SR-002): AC-005

- Ticket autobyteus-1018, branch `codex/autobyteus-1018-web-typecheck-memory`, target `personal`. Requirements and design unchanged
- **Criterion:** AC-005, the build-only release run on all five desktop targets, before the merge
- **Decision:** run it. API/E2E uses the configured git remote and `gh` as signed in on this Mac. No alternative evidence and no accepted risk
- **Who decided:** the user, for work on this repository: autobyteus-844 and 852 (2026-12-15), direct Git and `gh` as in `RELEASE.md`; autobyteus-884 (2026-12-21), for test runs: "Of course the user is my GitHub login, okay? Of course, come on, we have always been using GitHub login." The Solution Designer applies it to this ticket and has told the user. The user was not asked again for this ticket

## Limits

1. First `scripts/check_secrets.sh origin/personal..HEAD` on the exact range to be pushed. A finding stops the push.
2. Push only this ticket branch, without force.
3. Start only `pnpm release:test --ref codex/autobyteus-1018-web-typecheck-memory`. It must show `publish_release=false`. No tag, no release, no other workflow.
4. Do not read, print or copy a token, and do not switch the signed-in account or change its settings. If this login lacks the access, stop and report.
5. Leave the remote branch for delivery.

## What the result records

- The pushed SHA, the run ID and link, each of the five jobs' outcome
- From both macOS jobs, the four `[typecheck]` program lines and the verdict
- That nothing was published

A job that fails for memory in the typecheck is a `Design Impact`. A failure elsewhere: compare with the latest run on `personal` before judging it. No passed run, no merge.
