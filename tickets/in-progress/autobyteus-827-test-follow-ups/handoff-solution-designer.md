# Handoff: autobyteus-827, five failing tests

- From: Solution Designer (`solution_designer_94d5f02818b84c0fa44c54f15a3ca37f`), 2026-12-29
- To: Implementation Engineer (direct: `task_size=Medium`, `architectural_risk=Low`)
- Result: `Architecture Design Complete`, SR-002
- Requested by: `/project_task_manager` (`project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), Task autobyteus-827 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`

## The request

Five failing tests, "exactly these five. Nothing is added" (the user's scope cut, 2026-12-29). Done when the five pass, or one is shown to be a product fault and reported; merged into `personal`, verified and cleaned up.

## What to build

| Item | Decision |
| --- | --- |
| 1. Story §5.1, step S19 | A product fault and a test fault. Product: a message to a Team that is stopping waits for the stop, then the Team starts again (D-1, D-3); an Org stays as it is (D-2). Test: S19 waits until node B's Team has stopped (D-4) |
| 2. `test:native-input-history` | Take that part of the 912 patch; remove two stale mocks (D-5) |
| 3. `test:e2e:mobile-demo` | Excuse one exact quoted sentence and two true short screens (D-6) |
| 4. Message box MB-06 | The check used an outdated Chromium 145: use the installed Chrome, refuse one older than 147 (D-7). The box is not changed |
| 5. Migration order | Already repaired on `personal` (2435819d10). Run the tests once (D-8) |

`design-spec.md` has the files, the code shapes, the tests and the order of work.

## Documents

In `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-827-test-follow-ups/tickets/in-progress/autobyteus-827-test-follow-ups/`:
`requirements-doc.md` (approved by the Solution Designer within the direction, user informed), `design-spec.md`, `investigation-notes.md`, `solution-revision-record.md`, `follow-ups.md` (FU-001, not urgent), `probes/`, `evidence/`.

The 912 patch: `/Users/normy/.autobyteus/server-data/projects/project_a1377344-25db-482a-97cc-ecfdb0fb495a/tasks/project_task_b83c1d88-ee2c-4039-b9a6-1a3e5e050ea8/context/ctx_9a110359b730__baseline-fixes-not-in-912.patch` (only `test-support/native-input-history/`; checked on current code, INV-25).

## Workspace

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-827-test-follow-ups`, branch `codex/autobyteus-827-test-follow-ups`, base `origin/personal` at `f547dadce7`, target `personal`.
- Only the ticket folder is committed. Installed and built (server `dist` is from `1b88350f44`: rebuild before a check that starts the built server).
- Untracked `*/dist/` of four SDK packages and `autobyteus-web/test-results/` come from my builds and checks: do not commit them.

## Constraints

- Checks that start a server run in a clean environment (`probes/check.sh` does it); one heavy run at a time.
- Do not weaken a check to make it pass. Real keys only through the test vault. TESTING.md changes only with the user's agreement. No release without his word.
- A new failure is a follow-up unless it has the same cause as one of the five.

## Evidence and open points

- The fault was reproduced, and D-1 to D-3 were tried and undone (INV-11, INV-15 to INV-17); items 2 and 4 were tried too (INV-25, INV-26, INV-44).
- With a slow stop, S19 fails here with the text seen on Linux (INV-14): `ANTIGRAVITY_CLI_COMMAND=probes/slow-stop-agy.sh`, about 13 minutes. That run must pass at the end.
- Not run: the story on the Linux computer (RSK-001); Chromium 148 itself (ASM-001).

## Next

Implement, check and hand off by your rules.

Route: `/implementation_engineer` (rule: Architecture Design Complete, Medium, Low). No independent architecture review.
