# Handoff Summary: The Windows desktop app starts again (autobyteus-790)

## State

**Delivered into `personal`, not released.** No release was asked for and the release guide does not make one the default
(`release-deployment-report.md` › Release Decision). Merge commit and push state: `release-deployment-report.md` ›
Repository Finalization. A release of the fix is available and recommended (below): the founder decides.

- `task_size` Small, `architectural_risk` Low, route `Direct Low-Risk` (no architecture review, no code review; API/E2E
  `Pass`, API-REV-001, 95%).
- Ticket branch `codex/autobyteus-790-windows-start-failure`, base `origin/personal` `de5fcf8d3b` (unchanged at delivery:
  nothing merged in, no rerun plan). Ticket folder archived at `tickets/done/autobyteus-790-windows-start-failure/`;
  `tickets/in-progress/` paths in earlier records were true when written.

## What The Change Does

Since 1.5.9 (2026-10-28) the Windows desktop app did not start. The embedded server announced its IPC readiness with a
250 ms limit right before its synchronous database migrations; on Windows the pipe confirms the write only after the
timers that fell due during the migrations, so the server judged its IPC broken, cancelled its own start-up and exited 1
without a reason. Fix, in `autobyteus-server-ts/src/shutdown/server-process-shutdown.ts` only:

- The readiness send has no time limit; only a send error fails the transport, and it is logged once
  (`Shutdown IPC readiness failed: <error>`).
- A stop that arrives while the confirmation is still missing waits for it at most 250 ms, then ends with exit 1 and
  `failed`, as before (still bounded).
- Wire literals, start-up order and the shell are unchanged. Tests: the AC-001 unit test reproduces the Windows ordering
  on any OS (red on the base, green with the fix), AC-003 unit cases, and a new durable E2E
  (`tests/e2e/shutdown/embedded-ipc-shutdown.e2e.test.ts`) that starts the built server exactly as the Windows shell does.
  One paragraph of `autobyteus-server-ts/docs/modules/agent_execution.md` states the rule (`docs-sync-report.md`).

## Verification

Evidence judged **sufficient** (table in `release-deployment-report.md` › Verification). I opened the files behind every
critical criterion. The affected platform itself is proven: the build of the exact commit (`aa15f2f287`, build-only run
48838638682, all five builds green) was installed on fresh Windows Server 2025 x64 runners, and

- fresh data, two starts: both listen and pass the health check, both quits are `complete` with exit 0;
- with the IPC timing hook, the confirmations came after 5355 ms and 980 ms, both later than the old 250 ms limit, so the
  base code would have exited 1 on both starts; no timer fired;
- the user's path: published 1.5.15 exits 1; the fixed build installed over it starts on the same data folder (`.env`
  and database hashes unchanged by the install, no first-run initialization, `No pending migrations to apply.`), passes
  the health check, quits with exit 0;
- no `Shutdown IPC` line in any log (the design's escalation trigger did not fire).

Repository checks: the new E2E passes and its closed-channel case fails on the base (red check done); the whole server
unit suite 9243 passed; both typechecks at baseline; web guards pass; shell specs pass.

## Accepted Risks And Not Tested

- No `DEC-*` row accepts an unverified criterion.
- **The user's own machine:** only he can confirm, after a release reaches him (DEC-003). The runner reproduces his
  failure line for line (RUN-2) and the fixed build starts there, but it is Windows Server, not his Windows.
- Whole `test:integration` and whole server E2E not run, by the founder's decision to API/E2E; delivery rechecked the
  reason (docs sync report › Deviations): only the built server's start constructs the shutdown owner, and only the
  Windows shell starts it with an IPC channel.
- The window itself was not looked at on Windows (logs only: `running` status, health check, quit by window close).

## Open After This Ticket

- **Release (DEC-003), the founder's call.** Recommendation from the requirements doc, unchanged by the evidence: a
  **stable** patch release (the next stable number the release guide gives). Only a stable release reaches him: his app
  follows the stable channel, so a beta never does, and the in-app updater cannot help a user whose app does not
  start (read from v1.5.15 code, not run). He reinstalls: download the new version from the website or the GitHub release
  and install it over 1.5.15; his data stays (proven in the upgrade run). A release goes through a release request to the
  delivery engineer; release notes are written then (`RELEASE.md`: stable notes come from the ticket's
  `release-notes.md`).
- **Website (DEC-004), the founder's call, information only.** The website's Windows download is the newest stable
  release's installer (1.5.15 today), which does not start on any Windows machine, and likewise every Windows download
  since 1.5.9. A note is the website repository's, until the fixed stable is out.
- `follow-ups.md`: FU-001 (urgent, already sent to the PM on 2026-12-11), FU-002, FU-003 (new, from API/E2E: once the
  server stopped answering health checks for about 18 s on a Windows runner, not the shutdown change) are the Solution
  Designer's to send when the ticket leaves the team.
- **Cleanup the Solution Designer owns (CLN-001):** the throwaway branch `diag/autobyteus-790-windows-start` (diag commit
  `320e2712c9`) on origin, its runs 48830628625, 48831179244, 48832397311, 48833898422, 48842821394, and the build-only
  run 48838638682 of the ticket branch, with their uploaded artifacts.
