# Handoff: autobyteus-1005, five tests that fail on every run

- Result: `Architecture Design Complete`; `task_size=Small`, `architectural_risk=Low`; solution revision SR-003 (design correction after IR-001, IMP-F01)
- Route: direct implementation (`/implementation_engineer`), by the rule for Small or Medium with Low risk. No architecture review was selected, so there are no review documents.
- Request: autobyteus-1005 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, from `/project_task_manager`. "Exactly these five; nothing is added."
- Approval: SR-001 by the Solution Designer within the direction, user informed on 2026-12-29. The Task was read again before this handoff; nothing was added.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1005-five-red-tests`, branch `codex/autobyteus-1005-five-red-tests`, base `origin/personal` `a76b79f826`, finalization target `origin/personal`
- Ticket folder: `tickets/in-progress/autobyteus-1005-five-red-tests/`

## What to build

Six files, D1 to D5 in `design-spec.md`:

1. The team page navigation spec expects `Tools` (AC-001).
2. en and zh-CN descriptions for two settings (AC-002); the texts are in the design spec.
3. A real 503 response with a body in the discovery test (AC-003).
4. LIVE-CF-003 reads the member's own stream; drop `turn`'s dead parameter (AC-004).
5. The live harness binds its database with the existing helper `useMigratedTestDatabase` before it opens its vault, and calls the helper's release function on close (AC-005, AC-006).

1 to 4 are done in `31d9ebd977` and stay as they are. **Left to do: 5.** `evidence/INV-prototype-d5-helper.patch` applies on top of `31d9ebd977` and replaces the direct `repository_prisma` import. Proven with it: preflight 16 of 16 (INV-11), the sharing-node probe and the harness unit tests (INV-12), the full server type gate (INV-13).

FU-003 is dropped: change nothing in the two other mocks. No gate type-checks them and all six tests pass.

Already fixed, no change: `context-file-storage-runtime.e2e` (AC-007), and the `TEST_GRAPHQL_REQUEST_FAILED` error of item 5.

## Constraints

- Real keys only through the test vault, never printed. No check here needs one.
- Do not weaken a check. No release without the user's word.
- Do not commit the untracked `dist/` folders of the two application SDK packages.

## Open risks

- DEC-003: AC-006 uses a test-owned sharing node with invented keys. Unproven: the real test sharing node, which is not running (FU-002).
- AC-004 needs the real `agy` login and uses a little of its quota.

## Not run

The web typecheck, LIVE-CF-001 and 002.

## Expected next

Implementation of item 5 with its own checks, then the team's normal route to API/E2E and delivery. Follow-ups FU-001 and FU-002 are sent by the Solution Designer when the ticket ends.
