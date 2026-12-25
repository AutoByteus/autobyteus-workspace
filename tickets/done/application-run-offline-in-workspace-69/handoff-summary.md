# Handoff Summary: autobyteus-69

## What Changes For The User

An application's agent or Team, opened in the workspace, stays **Running** while it works and keeps receiving messages. Before, it switched to **Offline** after a few seconds. The same holds for a user's own agent run that six newer runs pushed out of the Workspaces list.

## Change

- The run list's 5 s refresh (`reconcileDiscoveredActiveRuns`) acts only on the runs and Teams the list holds. Any other open run keeps its status and stream.
- Production: three files in `autobyteus-web/stores`. No server, stream, contract or stored-data change.
- Tests: one new spec, one spec case rewritten, one new browser probe (`test:e2e:unlisted-open-run`), one query added to a test fixture.
- Docs: `autobyteus-web/docs/agent_execution_architecture.md`, `applications.md`, design case 70.

## Classification And Route

`task_size=Small`, `architectural_risk=Low`, direct route. Architecture review, source review and test-code review: `N/A — not applicable`.

## Delivery State

- Merged into `origin/personal` as `e59e4462f6`; released as **`v1.5.21-beta.10`** (`7dfee81983`).
- Published: desktop (macOS, Linux, Windows), Android APK, server Docker image and packages. The iOS TestFlight upload failed on GitHub runner drops; the user judged that it does not affect the release.
- To get the fix: update to `v1.5.21-beta.10` with **Settings > Updates > Receive beta updates** on. An iPhone shows the screens of its node, so it gets the fix with the node.
- Verified from the evidence; no user check needed.
- Ticket worktree and local branches removed.

## Known Limits

- After a lost connection, an open run that the list does not hold shows its last status until its stream retries: at most 30 s after the node is back (27.6 s measured). The design accepts this.
- An unlisted run keeps its connection after it ended, until the page is loaded again (accepted in the design).
- Not run: the packaged desktop app and a real provider runtime. The change is renderer store code and does not depend on the runtime.

## Follow-ups

`follow-ups.md`: FU-001, FU-002, FU-005 (not urgent; FU-005 added by API/E2E); FU-003, FU-004 (urgent, sent to the Project Task Manager on 2026-12-25). Delivery added none.
