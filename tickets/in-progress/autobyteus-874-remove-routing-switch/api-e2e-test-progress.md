# Test progress — autobyteus-874, API-REV-001, 2026-12-18 UTC

|Time|Case|Step|Result|Note|
|---|---|---|---|---|
| 08:12:48 | API-00 | Completed | Reused | IMP-02/04/05/06/07/09/11…16; implementation scoped red/green, gate and fixture receipts reviewed. |
| 08:13:29 | API-01 | Started | - | stored-router-launch scripted Studio launch, undo, archive and Talk in both modes |
| 08:13:44 | API-01 | Completed | Setup | nice invoked ENV assignment as command; no test ran, move assignments after env |
| 08:13:44 | API-01 | Started | - | st1 tests/e2e/model-routing/stored-router-launch.e2e.test.ts |
| 08:13:59 | API-01 | Completed | Pass | st1 |
| 08:14:12 | API-02 | Started | - | mr1 tests/e2e/model-routing/model-routing-delegation.e2e.test.ts |
| 08:15:07 | API-02 | Completed | Pass | mr1 |
| 08:15:22 | API-02 | Started | - | ul1 tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts |
| 08:16:13 | API-02 | Completed | Pass | ul1 |
| 08:16:27 | API-03 | Started | - | f639ef1f22 worktree unsigned build:electron:mac -- --arm64 (includes web typecheck) |
| 08:18:01 | API-03 | Checkpoint | - | Prepared loopback native response and extended Codex fixture outside worktree. |
| 08:18:54 | API-03 | Checkpoint | - | Typecheck passed; renderer generation on worktree. |
| 08:20:55 | API-03 | Checkpoint | - | Package step, DMG and zip; isolated data root created with loopback targets. |
| 08:22:18 | API-03 | Checkpoint | - | DMG block map generated. ZIP compressor still running. |
| 08:22:18 | API-04 | Started | - | Narrow static gates on f639ef1f22 |
| 08:22:24 | API-04 | Completed | Pass | narrow catalog, licensing, hygiene, secrets |
| 08:22:33 | API-04 | Started | - | check:module-cycles --ticket |
| 08:22:39 | API-04 | Completed | Pass | ticket cycles |
| 08:22:56 | API-03 | Completed | Pass | unsigned worktree build |
| 08:23:09 | API-04 | Started | - | server typecheck on f639ef1f22 |
| 08:24:05 | API-04 | Completed | Pass | server typecheck |
| 08:24:13 | API-03 | Started | - | Isolated worktree app via isolated-app start --from-worktree --data-root <owned> |
| 08:25:36 | API-03 | Checkpoint | Setup | Native Claude selected via Settings; controls omit false aria-disabled and Talk uses the existing-run composer. Adjusted driver selectors before first message. |
| 08:26:05 | API-03 | Checkpoint | Pass | AC-1 and AC-4 in Electron, Codex xhigh at both actual turns. Pending return saved. |
| 08:26:52 | API-03 | Completed | Pass | Real app after restart, return, fourth launch. 5 visible turns, one run ID in list and stored frames match. |
| 08:27:33 | API-03 | Completed | Cleanup | isolated-app stop and list confirmed absent, loopback fixture stopped. |
| 08:28:04 | API-REV-001 | Paused | Founder via Solution Designer | Single-run AC-1…7 evidence saved at f639ef1f22 test state, IR-001. API-03 desktop and loopback fixture stopped; no process or test pending. No verdict or delivery handoff. Wait for reviewed switch-first change before resuming; revisit affected app and configuration checks. SR-010 release is for Delivery after merge only. |
