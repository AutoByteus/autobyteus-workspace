# Handoff: Architecture Design Complete (autobyteus-784, part A)

- Package: `autobyteus-784-ios-release-tests`, current revision SR-002
- Classification: `Architecture Design Complete`, `task_size=Medium`, `architectural_risk=Low`
- Route: direct to `/implementation_engineer` (rule for Small or Medium with Low risk). Independent architecture review was not selected. Implementation checks and API/E2E validation apply.
- Requested by: `/project_task_manager`, run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`; Task autobyteus-784 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`

## Request

The user: "merge the three test tickets into one and work on that one ticket". Part A comes first because the iOS tests block releases, and is delivered on its own. Parts B and C are a second package that the Solution Designer is still preparing in another worktree; do not touch it.

## What Is Wrong

Tests in `release-ios.yml` go red on GitHub's Macs although the app is right: 10 of 33 jobs. The machine is overloaded, the simulator is still starting when the first tests run, several limits are too short, one test server answers too early, and XCTest sometimes can't end the previous app. No fault in the app was found.

## What To Build

`design-spec.md`, Target File Mapping. In short: boot first; one 60 s limit for what must happen; the test server reads the whole request; the added-computer test follows the existing debug switch; a UI test that XCTest never got started runs once more, and nothing else does.

## Constraints

- Do not weaken a test. The record of changed assertions says what each checked before and checks now.
- The app's 3 s stay for users. New switches exist in debug builds only.
- No release and no upload. `publish_app_store_connect` stays `false`.
- Use your own simulator device. One heavy run at a time on this Mac.
- `DESIGN.md`, `TESTING.md` and `RELEASE.md` are not changed.

## Workspace

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-784-ios-release-tests`
- Branch: `codex/autobyteus-784-ios-release-tests`, base `origin/personal` at `402992cdf6`, finalization target `origin/personal`
- Dependencies are not installed there yet; `autobyteus-ios/scripts/prepare-demo-web.sh --build` needs them.

## Approval

Requirements approved by the Solution Designer within the Task's direction at SR-001, user informed.

## Open Risks

- GitHub may give no Mac for the runs of AC-001 (FU-001, sent to the requester). A job that was never picked up is started again and does not count.
- The second launch message of F-4 did not reproduce locally; it gets the same handling.

## Next Expected Action

Implement, prove AC-003 to AC-008 locally, then hand on by your own rules. API/E2E owns the five runs of AC-001.
