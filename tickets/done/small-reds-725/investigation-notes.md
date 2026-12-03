# Investigation Notes — small-reds-725

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/small-reds-725`, branch `codex/small-reds-725`, base `origin/personal` @ `4a8c53c0f4` (2026-12-03 16:35; the PM's `534e234b95` + 75 commits); target `origin/personal`.
- Authorities read (this conversation): requirements-engineering, ticket-scope, finding-the-cause, handoff, architecture-design, design-principles, `DESIGN.md`, `TESTING.md`.

## Source Log (Round A)

| Item | Source | Finding | How |
| --- | --- | --- | --- |
| A1 | `evidence/source/219-impl-round-2/*.log` (copied from 219's worktree) | RC-12 timeout "remote Team shut down after the idle grace period" (with and without 219 round 2); base `8b912c1ee4`: RC-13 "standalone delegator woken: expected [] to have a length of 1"; machine load 12-80 | Copied |
| A1 | `tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts:3286-3366` | RC-12: wake the coordinator, start a 90 s background step on the checker, the remote run's idle shutdown (bound GRACE+120 s), both members held past the grace, then the Team stopped within BUSY+GRACE+120 s; GRACE 60 s (`:159`); header: about 5 minutes; RC-12 named load-sensitive in 677 FU-004 and 685 | Read |
| A1 | `src/agent-team-execution/services/delegated-team-idle-shutdown.ts` | The Team schedule arms on any member's idle/offline/error and on a background task's end, cancels on running/initializing, and asks the root `shutDownIfQuiet()` (all-or-nothing) | Read |
| A1 | 701, 702 | Local Agent copies and a local Team copy (no background task) idle out live; a Team copy whose coordinator holds a step: scripted `task-copy-idle-lifetime`; a Team whose NON-coordinator member holds a task: no local proof found | Read |
| A2 | `tests/e2e/credential-proxy/github-credential-proxy-runtime-shells.e2e.test.ts:365-404` | The Team cell opens `/ws/agent-team/<id>` and sends both members' first messages on `open`, without waiting for `CONNECTED` (the rule since autobyteus-461; the same stale read 706 fixed in `agy-context-files-live` LIVE-CF-003) | Read (hypothesis) |
| A2 | `tests/fixtures/agy-shell-env-probe-cli.mjs:15-18` | The probe writes to `<AGY_SHELL_PROBE_DIR>/<basename(dirname(cwd))>`: the run memory folder's name, assumed to be the member's run ID | Read (second hypothesis for a member's capsule path) |
| A2 | `evidence/source/219-api-e2e/{base,r2}-github-fake.log`, `github-fake*.sh` | Base `8b912c1ee4`: 2 failed (the Team cells), 5 passed, 6 skipped | Copied |
| A3 | `evidence/source/688-FU-006-rsm-org-cases.txt`, `FU-006-rsm-org-cases.log` | RSM-02/03/07 "Cannot read properties of undefined (reading 'agentRunId')"; RSM-01/05 "Timed out waiting for agent-team turn end"; Org file holds `units` (`/direct` agent, `/crew` agent_team) since 1c77d18f56 | Copied |
| A3 | `git log origin/personal` | 688 Part B not merged at 16:40 | Read |
| — | `uptime` 16:35 | 72.24 / 63.63 / 50.96 | Measured |
