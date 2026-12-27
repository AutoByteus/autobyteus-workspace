# Handoff: Architecture Design Complete (autobyteus-784, parts B, C, D)

- Package: `autobyteus-784-test-fixes`, current revision SR-003 (answers architecture review round 1, ARCH-REV-001)
- Classification: `Architecture Design Complete`, `task_size=Medium`, `architectural_risk=High`
- Route: `/architecture_reviewer` (rule for High risk)
- Requested by: `/project_task_manager`, run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`; Task autobyteus-784 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`

## Request

The user: "merge the three test tickets into one and work on that one ticket". This package holds the server test BSV (B), the failing browser probes (C) and the phone probe's teardown (D). Part A, the iOS tests, is its own package and is being implemented in another worktree.

Fix the test, not the product, unless the product is at fault. Don't weaken a test, and record what each changed assertion checked before and checks now.

## Result Of The Investigation

- **Two product faults, repaired here.** Someone who reads a run while it is being stopped cuts it off from its viewers, so its last events are lost (B). The model menu's last runtimes hang over the message box when many are unavailable (C).
- **Two product faults, reported only:** FU-001, FU-002.
- Everything else is a test out of date or racing. Each cause is in the notes.

## What Needs Review Most

Round 2: Part B's table row 2, DS-004 with its tests, the shell helper's table and its report, the U03 rows. From round 1:
`design-spec.md`, Part B: the table "Life of a published run" and the walks of UC-001 to UC-003. It is the only High-risk part. The rest is one web component and test code.

## Constraints

- In `mobile-accounts-902-cases.mjs` only the teardown changes.
- No probe uses the user's data, accounts or environment. No release without the user's word.
- autobyteus-783 (not started) touches the same probe folder; changes stay in the files named.
- `DESIGN.md`, `TESTING.md` and `RELEASE.md` are not changed.

## Workspace

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-784-test-fixes`
- Branch: `codex/autobyteus-784-test-fixes`, base `origin/personal` at `86f6cdb73d`, finalization target `origin/personal`
- Dependencies are installed and `autobyteus-application-frontend-sdk` is built. The server's `dist` is from before autobyteus-959: build it again.
- Untracked outputs that must not be committed: `autobyteus-application-*/dist/`, `autobyteus-web/test-results/`

## Approval

Requirements approved by the Solution Designer within the Task's direction at SR-001, and the corrected table "Changed Assertions" with AC-003 at SR-003; user informed.

## Open Risks

- R-1 in the notes: five probes could show a later failure that the first one hid.
- U06 of the composer menus probe needs a Claude sign-in for tests.

## Next Expected Action

Architecture review, round 2: AR-001 to AR-006 and what they touch (`solution-revision-record.md`, SR-003). On a pass, implementation; the implementation engineer is on part A first, and part A keeps its priority.
