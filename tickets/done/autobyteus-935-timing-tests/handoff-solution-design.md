# Handoff — Solution design complete, autobyteus-935

- Result: `Architecture Design Complete`. Package autobyteus-935-timing-tests, SR-001
- task_size **Medium**, architectural_risk **Low** (reasons: design-spec.md)
- Request: Task autobyteus-935, "URGENT: Extensions repository tests fail now and then and can stop any package release;
  make them wait for what they assert", Project project_a1377344-25db-482a-97cc-ecfdb0fb495a, from `/project_task_manager`
  (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`). The founder: "do the urgent tickets immediately".
  **No package release without his word**
- Approval: requirements approved by the Solution Designer within the direction, 2026-12-26; no `Needs user` decision

## In short

Most of these tests looked too early. Three times the program was at fault, each a few lines in its own place: the Computer Engine
can leave a program behind when a start is stopped (macOS), Shared File System can take a cut-off look at a folder for "allowed",
and the Tailscale program can write `status` before `ready`. Repairs for all were tried and are in the patch.

## Workspaces

| Repository | Worktree | Branch | Base → target |
| --- | --- | --- | --- |
| autobyteus-extensions | `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-935-timing-tests` | `codex/autobyteus-935-timing-tests` | `origin/main` `ae4dba9` → `main` |
| autobyteus-tailscale | `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-935-tailscale` (a clone) | same | `main` `00d00b5` → `main` |
| superrepo (ticket documents only) | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-935-timing-tests` | same | `origin/personal` `a7fef927d4` → `personal` |

Both code worktrees are clean at their base. Finalization, by delivery: both code branches to `main`, documents to `personal`.
No version, tag, catalog or release. Both code repositories are public: `gitleaks` before a push.

## Next step

Implement design-spec.md, "Changes", in both repositories. Start:
`git apply /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-935-timing-tests/tickets/in-progress/autobyteus-935-timing-tests/probes/prototype.patch` in the extensions worktree (made on `ae4dba9`); the Go change is two lines swapped.
Then the checks marked "Implementation" in "Verification". Requirements doc, "The tests of AC-001", lists every test.

- Small-delay run: `JITTER_SEED=<n> NODE_OPTIONS="--import /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-935-timing-tests/tickets/in-progress/autobyteus-935-timing-tests/probes/jitter.mjs" node --test "tests/*.test.mjs"`
- Late look: head of `probes/late-look.mjs`. Forced delays: `probes/forced-delays.patch`, `forced-delay-connection-record.patch`

## Open

- Linux not run with the repairs; the first real proof there is API/E2E's (AC-002, AC-003)
- Follow-ups: FU-001 (not urgent), sent by the Solution Designer when the ticket ends

## Route

By the handoff rules (Medium, Low): `/implementation_engineer`, directly, without an independent architecture review.
