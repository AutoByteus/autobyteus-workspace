# Investigation Notes

## Investigation Meta

- Package: `test-maintenance-546` (Project Task `autobyteus-546`, delegated by `/project_task_manager`)
- Worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/test-maintenance-546`, `codex/test-maintenance-546`
- Base: `origin/personal` @ `0fdf69b620` (fetched 2026-11-30); finalization target `origin/personal`
- Current solution revision: `SR-001`
- Authorities read: skill `SKILL.md`, `references/requirements-engineering.md`, `references/ticket-scope.md`; project `DESIGN.md`, `TESTING.md` (install order, gates, Rule 9); my lessons (L1–L5).
- Setup: `pnpm install --frozen-lockfile`, `prebuild`, `test:integration:prepare` (exit 0); `nuxi prepare` for the web specs; `pnpm -C autobyteus-server-ts build` for the restart-reminder suite. Logs: `evidence/SD-verify/`.

## Verification of every item against `0fdf69b620` (2026-11-30)

| Item | Check | Result | Status |
| --- | --- | --- | --- |
| 500 FU-09 `available-agent-runtimes-graphql` (AAR-01..04) | ran the file | 6/6 pass | **Already fixed** — drop |
| 500 FU-09 `configured-skill-on-demand-loading` | ran | 4/4 pass | **Already fixed** — drop |
| 500 FU-09 `project-task-boundaries` | ran | 18/18 pass | **Already fixed** — drop |
| 500 FU-09 `terminal-websocket-lifecycle` | ran | 4/4 pass | **Already fixed** — drop |
| 500 FU-12 `collaboration-prompt-wording` CPW-P1..P3 | ran with `RUN_AGY_FAILURE_E2E=1` + `agy-failure-cli.mjs` | 14/14 pass (649 removed the section) | **Already fixed** — drop |
| 500 FU-12 `agent-semantic-memory` SM-03..07, SM-10 | ran gated | 10/10 pass | **Already fixed** — drop |
| 500 FU-12 `request-origin-and-phone-routes` | ran | 1 failed / 10 passed: the allowed-host case now fails on a configured name, `studio-node.company.example:8000` → 403 (expected 200), `:386` — a **different symptom** from the 416-list count of 2026-11-18 | **Open** (cause unknown: test or product; Rule 9) |
| 500 FU-13 OT-2 | ran gated | OT-2 passes (500 made it exclude `memory/episodic/`); **OT-1 now fails**: a writer's own file names `ot_manager_…` where `ot_delivery_org_…` is expected (`:196`) — not in the Task | OT-2 **already fixed**; **OT-1 new, open** |
| 500 FU-13 decision | `src/agent-episodic-catalog/services/episodic-catalog.ts:115-121` | `stop()` still drops a pending refresh; the start pass rebuilds by design | Decision DEC-002 |
| 500 FU-13 other fingerprints | `standalone-unreadable-tree-containment.e2e.test.ts:43,121,156` | fingerprints all of `memory/` without excluding `episodic/` (passes now, same race as OT-2) | **Open** |
| 500 FU-14 watcher | `tests/unit/agent-package-definitions/agent-package-folder-watcher.test.ts` | no shared load probe/limit, no root-only guard | **Open** |
| (1) test-only GraphQL fields | `agent-run.ts:258`, `agent-run-collaboration.ts:51`; 55 test/probe files; no product caller (only `generated/graphql.ts`) | still present | **Open** (largest) |
| (2) stale web probes | `delegated-copies-large-hub-probe.mjs` (10 hits), `delegated-team-default-collapse-probe.mjs` (4) | still read the removed shapes | **Open** |
| (3) screenshot bound | `browser-screenshot-capture.electron.spec.ts:45` `CAPTURE_BOUND_MS = 2_500` | 7/7 pass at today's load (AC-005 378 ms); the flake is load-only | **Open** |
| (4) iOS icon slots | `AppIcon.appiconset/Contents.json`: iPad 20/29/40/76 @1x; target iOS 17.0 (`project.yml:13`) | still there | **Open** |
| (5) file-preview probe | `event-monitor-file-preview-probe.mjs:129` (vm without `require`), `:144` (`root.taskExecutions`) | still there | **Open** |
| (6) TESTING.md names | no mention of `os-file-event-probe.ts` or `SERVER_UNDER_FSEVENTS_LOAD_TEST_TIMEOUT_MS` (defined `tests/helpers/os-latency-under-load.ts:33`) | missing | **Open** |
| (7) Team stream ACK | `agent-team-stream-handler.ts:182-215`: no ACK for an accepted SEND_MESSAGE; summary recorded after the post; the Org stream sends `AGENT_COMMAND_ACK` (`agent-org-stream-handler.ts:31`); the web `restoreByMemberMessage` no longer exists (541 rewrote the send path: `agentStreamSendAdmissions.ts`) | server part open; web part to re-trace | **Open** (product, small) |
| (8) startup migration files | the 12 named files exist; none uses `faithful-upgrade-ledger` (3 of 16 files do) | not migrated | **Open** |
| (9) `agy-tps-cli.mjs` | `:18` `tools: []` | still empty | **Open** |
| (10) RR-10 | built server, `RUN_RESTART_REMINDER_E2E=1` | RR-10 fails: reminders shown after their input, test expects before (`:735`); 7 pass, 4 skipped | **Open** |
| (11) Codex zero-turn renewal | needs a live Codex run | not reproduced yet | **Open** (reproduce first) |
| (12) SIR-002 | 500 already changed it (`310ba45351`, `cbdf02f15a`, `696acc408c`): the improver session names the server-helper run, the 280 rule | code follows the rule; probe not run (needs a packaged build) | **Likely fixed** — confirm by one run |
| (13) IP-03, RSW-01, WEB-002 | probes exist; need a packaged build | not run | **Open** (run first; may pass) |
| (14) pairing page spec | `mobile-root-shell.spec.ts:88` asserts the node's name; ran | 2/2 pass | **Already fixed** — drop |
| (15) idle lifetime under load | gated, live-like | not run | **Open** (run under load) |
| (16) CM-E2E-2 | `collaboration-model-contract.e2e.test.ts:283-286` expects "you can't delegate to yourself"; ran gated | 3/3 pass | **Already fixed** — drop |
| (17) phone probe IDs | `mobile-shell-probe.mjs:285-305` guard; no duplicates today; IDs still `MSP-nn` | scheme open | **Open** |
| (18) Codex restart probes | `tests/e2e/restart-resume/running-runs-external-runtimes.e2e.test.ts` holds RUN-X-CODEX-TERM/KILL | not run | **Open** (live, last) |

## Assumptions, Unknowns, Risks

| ID | Type | Description | Resolution |
| --- | --- | --- | --- |
| UNK-001 | Unknown | Cause of the request-origin 403 and of OT-1 (test drift or product defect) | Round 1 finds it before changing anything (Rule 9); a product defect is reported before the product changes |
| RSK-001 | Risk | Load-only flakes (3, FU-14, 15) cannot be reproduced at today's load | Run them under synthetic load (TESTING.md) |
