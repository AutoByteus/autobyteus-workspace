# Evidence Decision DEC-005 (SR-003): delivery runs AC-005

- Ticket autobyteus-1018, branch `codex/autobyteus-1018-web-typecheck-memory`, target `personal`. Requirements, design and AC-005 unchanged. This replaces DEC-004 (`handoff-evidence-decision-DEC-004.md`) in one point: who runs it
- **Decided by:** the Solution Designer, within the user's permission for direct Git and `gh` in delivery of this repository (autobyteus-852, 2026-12-15); user informed

## API/E2E

- Do not run AC-005 and do not wait for it. Report it as not tested in your environment, by DEC-005, and judge your result on everything else.
- Hand off by your own rules, and name AC-005 as an open gate before the merge.

## Delivery

1. Take in `personal`, commit everything that goes into the merge, and run the secret check on the final range.
2. Push the ticket branch and run `pnpm release:test --ref codex/autobyteus-1018-web-typecheck-memory` (build only, `publish_release=false`; `RELEASE.md`, Build-only release run). No tag, no release, no switched account, no token read.
3. Record the SHA, run ID and link, the outcome of all five desktop targets, the `[typecheck]` lines of both macOS jobs, and that nothing was published.
4. Merge only after that run passed on the SHA to be merged. A later commit that changes only ticket documents does not need a new run.
5. A typecheck that fails for memory on a runner is a `Design Impact`. For another failure, compare with the latest run on `personal` first.
6. Other teams wait for this merge: start the run as early as steps 1 and 2 allow.
