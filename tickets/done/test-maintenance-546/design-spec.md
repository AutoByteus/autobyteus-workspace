# Design Spec — Round A (test-only and probe items)

## Solution And Approval Basis

- Package: `test-maintenance-546` (Project Task `autobyteus-546`), Round A of three (DEC-001)
- Worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/test-maintenance-546`, `codex/test-maintenance-546`; base `origin/personal` @ `0fdf69b620`; finalization target `origin/personal`. Dependencies installed, `prebuild`, `test:integration:prepare`, `nuxi prepare` and the server `build` already done in this worktree (2026-11-30).
- Approved requirements: `requirements-doc.md` SR-001 (within the direction, user informed)
- Solution revision: `SR-002`
- Authorities read: skill `references/architecture-design.md`, `references/design-principles.md`; project `DESIGN.md` (rule 11: tests follow the code), `TESTING.md` (Rule 9: find the cause; the file-watching rule; gates and fixtures).

## Current-State Read

See `investigation-notes.md` § Verification: 9 items already fixed (dropped), 1 likely fixed (12), the rest open, plus two new failures (request-origin 403, OT-1).

## Task Size And Architectural Risk (Mandatory)

- `task_size`: `Medium` — many test, probe and fixture files across server, web and iOS assets; no product module by design.
- `architectural_risk`: `Low` — tests, probes, fixtures, an asset catalog and TESTING.md; no production code unless a round finds a defect, which then stops and is reported first (DEC-004).
- Escalation trigger: any production change (other than none) → report `Design Impact` to the Solution Designer before making it.

## Data Contract

`Not Affected` (no stored or exchanged product shape changes; test fixtures only).

## Work Items (Round A)

| # | Item | Files | What to do | Done when |
| --- | --- | --- | --- | --- |
| A1 | request-origin 403 (FU-500-12, new symptom) | `tests/e2e/remote-access/request-origin-and-phone-routes.e2e.test.ts:114,376-386` and the node's allowed-host owner | Find why the configured name (`AUTOBYTEUS_SERVER_HOST=http://studio-node.company.example…`) is now refused: the test's setup vs. the current owner of the allowed-host list (git log of that owner since 2026-11-18). Test drift → fix the test; product defect → stop and report | 11/11 |
| A2 | OT-1 (new) | `tests/e2e/run-history/open-task-tree-upgrade-startup.e2e.test.ts:196` | Find why a writer's own file names the Manager's run instead of the delivery Org's (autobyteus-29's Org runs as containers is the first suspect). Fix by cause; a defect → report first | OT-1..3 pass gated |
| A3 | Derived episodic catalog (FU-500-13, DEC-002) | `standalone-unreadable-tree-containment.e2e.test.ts:43-156`; TESTING.md | Exclude `memory/episodic/` from its fingerprint as OT-2 does (`open-task-tree-upgrade-startup.e2e.test.ts:252-254`); add one rule to TESTING.md: `memory/episodic/` is derived (rebuilt at start; a pending refresh is dropped at stop); suites that fingerprint `memory/` leave it out | Both pass; rule present |
| A4 | Watcher under load and as root (FU-500-14) | `tests/unit/agent-package-definitions/agent-package-folder-watcher.test.ts`, `package-auto-refresh` AC-012, the chmod-based UNAVAILABLE/catch-up/EACCES cases, `studio-server-http-contract` 403 | Use the shared `os-file-event-probe.ts` labels and `SERVER_UNDER_FSEVENTS_LOAD_TEST_TIMEOUT_MS` for the rename waits; skip the chmod-based cases for uid 0 with a stated reason (`process.getuid?.() === 0`) | Pass at idle and under synthetic load (or labelled); skipped as root with reason |
| A5 | Screenshot bound (3) | `autobyteus-web/electron/browser/__tests__/browser-screenshot-capture.electron.spec.ts:45` | Measure the capture call itself (not window setup), or widen with the measured reason; prefer measuring | Passes under synthetic load |
| A6 | TESTING.md names (6) | TESTING.md "File watching on a busy Mac" | Name `tests/helpers/os-file-event-probe.ts` and `SERVER_UNDER_FSEVENTS_LOAD_TEST_TIMEOUT_MS` (`os-latency-under-load.ts:33`) | Text present |
| A7 | iOS icon slots (4) | `autobyteus-ios/AutoByteusMobile/Assets.xcassets/AppIcon.appiconset/Contents.json` and its generator | Trim to iOS 17 slots (or one 1024 universal icon) via `ios-icon:build`; keep `ios-icon:check` and the contract check green | Both checks green |
| A8 | `agy-tps-cli.mjs` tools (9) | `autobyteus-server-ts/tests/fixtures/agy-tps-cli.mjs:18` | `init.tools` = the eight registry names, as `agy-failure-cli.mjs` | No `AGY_CAPSULE_TOOL_NOT_IN_REGISTRY` from it |
| A9 | RR-10 / RR-11 (10) | `tests/e2e/restart-resume/restart-reminder-built-server.e2e.test.ts:717-737` and RR-11 | Expected order: each reminder right AFTER its input (628 D-2, `orderPrefaceNoticesAfterTheirInput` in `raw-trace-to-historical-replay-events.ts`); check RR-11 the same way (needs `RESTART_REMINDER_BASE_SERVER_DIR`; if not built, record the skip and its reason) | RR-10 passes; RR-11 passes or skip recorded |
| A10 | Startup migration files to the ledger (8) | the 12 files in `tests/e2e/app-data-migrations/` | Per the TESTING.md rule (`99a45cc1a0`): use `faithful-upgrade-ledger.ts`, or record in the file why an empty ledger models that release | All 12 pass |
| A11 | Phone probe IDs (17) | `autobyteus-web/tests/e2e/mobile-shell-probe.mjs:285-305` and the `*-cases.mjs` modules; TESTING.md | New cases use a per-ticket ID (`MSP-<ticket>-<n>`); widen the guard's pattern to those IDs; keep refusing duplicates; existing IDs stay; rule in TESTING.md | Guard refuses a planted duplicate of each form |
| A12 | Stale probes (2) | `delegated-copies-large-hub-probe.mjs`, `delegated-team-default-collapse-probe.mjs` | Read the current `runTree(kind, runId)`; or retire a probe its newer cases cover (say which); run them including 565's L-012 | Run to a result |
| A13 | File-preview probe (5) | `event-monitor-file-preview-probe.mjs:129,144` | Load the fixture through the `~/` modules; build the delegated Team copy as a tree row; stop the isolated instance on every exit path | N-001..N-009 run; a forced crash leaves no instance |
| A14 | Confirm SIR-002 (12) | `skill-improvement-removal-cases.mjs` | Run it once; if it passes, drop; if not, follow the 280 rule (helper runs kept) | Result recorded |
| A15 | Browser probes IP-03, RSW-01, WEB-002 (13) | `internal-agents-probe.mjs`, `runtime-switch-probe.mjs`, `github-skill-sources-probe.mjs` | Run first; for each still failing, find why (Rule 9); fix the probe, or report a product defect first | Result per case |

## Removal Plan

Retired probes (A12) only if covered; name the covering case.

## Guidance For Implementation

- Isolated data only (temp HOME / app data dirs); never the founder's `~/.autobyteus`.
- Synthetic load for A4/A5 as TESTING.md describes; record the load.
- No process, temp file or instance left behind.
- Rounds B (item 1) and C (items 7, 11, 15, 18) are designed later in this ticket (SR-003+), on their own branches.
