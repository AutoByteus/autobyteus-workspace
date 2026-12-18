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
| 08:42:19 | API-REV-001 | Resumed | - | IR-002/SR-011/012, Small Low direct; reuse part 1 except affected switch status and controls. |
| 08:42:57 | API-05 | Completed | Reused | IR-002 log excerpts and source reviewed; no changes since 49c13cb66d except docs. |
| 08:42:57 | API-08 | Started | - | Identify exact public beta.1 artifact for isolated comparison. |
| 08:43:36 | API-06 | Started | - | mr2 tests/e2e/model-routing/model-routing-delegation.e2e.test.ts |
| 08:43:53 | API-08 | Checkpoint | Pass | GitHub beta.1 macos arm64 downloaded, SHA256 matches release, isolation marker present |
| 08:43:58 | API-06 | Completed | Pass | mr2 |
| 08:44:10 | API-06 | Started | - | rc2 tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts |
| 08:44:12 | API-06 | Completed | Inspect | rc2 |
| 08:46:42 | API-06 | Checkpoint | Setup | RC: missing Brief Studio package before tests; finish integration-test-prerequisites after IR-002 build |
| 08:46:46 | API-06 | Started | - | rc2 tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts |
| 08:47:08 | API-06 | Completed | Pass | rc2 |
| 08:47:17 | API-06 | Started | - | ul2 tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts |
| 08:47:31 | API-06 | Completed | Pass | ul2 |
| 08:47:42 | API-06 | Started | - | ul3 tests/e2e/run-events/874-unconfigured.e2e.test.ts |
| 08:47:50 | API-06 | Completed | Pass | ul3 |
| 08:48:05 | API-07 | Started | - | worktree rebuild IR-002 |
| 08:51:53 | API-09 | Started | - | narrow, serial metadata checks during packaging |
| 08:52:02 | API-09 | Completed | Pass | metadata checks |
| 08:53:06 | API-09 | Started | - | ticket cycles |
| 08:53:11 | API-09 | Completed | Pass | cycle check |
| 08:53:51 | API-07 | Completed | Pass | unsigned worktree build |
| 08:54:00 | API-09 | Started | - | server typecheck |
| 08:54:50 | API-09 | Completed | Pass | typecheck |
| 08:54:55 | API-07 | Started | - | fresh real worktree Settings |
| 08:55:04 | API-07 | Checkpoint | Pass | fresh, Decisions, Chinese reload |
| 08:55:17 | API-07 | Checkpoint | Pass | restart and repeat |
| 08:55:36 | API-07 | Checkpoint | Inspect | 13 s lookup deadline elapsed on searching all runtimes; inspect renderer |
| 08:56:23 | API-07 | Checkpoint | Fail | F-874-01 AC-10 fresh Codex save ENOENT on missing router workspace |
| 08:56:56 | API-07 | Checkpoint | Fail | F-874-02 AC-9a approval visible true,false,false,true; data retained. Initial launch success only after mkdir. |
| 08:57:13 | API-08 | Started | - | unset-none |
| 08:57:47 | API-08 | Completed | Inspect | unset-none old |
| 08:58:02 | API-08 | Checkpoint | Setup | beta renderer initial chat won navigation; wait for Settings control |
| 08:58:02 | API-08 | Started | - | unset-none |
| 08:58:31 | API-08 | Completed | Pass | unset-none |
| 08:58:31 | API-08 | Started | - | unset-model |
| 08:59:00 | API-08 | Completed | Pass | unset-model |
| 08:59:00 | API-08 | Started | - | true-none |
| 08:59:28 | API-08 | Completed | Pass | true-none |
| 08:59:28 | API-08 | Started | - | true-model |
| 08:59:56 | API-08 | Completed | Pass | true-model |
| 08:59:56 | API-08 | Started | - | false-none |
| 09:00:24 | API-08 | Completed | Pass | false-none |
| 09:00:24 | API-08 | Started | - | false-model |
| 09:00:52 | API-08 | Completed | Pass | false-model |
| 09:00:52 | API-08 | Started | - | garbled-none |
| 09:01:19 | API-08 | Completed | Pass | garbled-none |
| 09:01:19 | API-08 | Started | - | garbled-model |
| 09:01:47 | API-08 | Completed | Pass | garbled-model |
| 09:01:56 | API-07 | Started | - | fresh Codex selection old |
| 09:02:02 | API-07 | Completed | Reproduced | reproold |
| 09:02:02 | API-07 | Started | - | fresh Codex selection new |
| 09:02:16 | API-07 | Completed | Reproduced | repronew |
| 09:02:41 | API-07 | Completed | Fail | AC-10 and AC-9a, both observed on released beta too. All owned instances stopped. |
| 09:02:41 | API-REV-001 | Completed | Fail | 81.4%, F-874-01 and F-874-02. No delivery. |
| 09:15:06 | API-REV-002 | Started | - | IR-003 SR-013, CRR-001. Recheck both failures first. |
| 09:15:13 | API-07 | Started | - | worktree rebuild IR-003 |
| 09:21:02 | API-07 | Completed | Pass | unsigned worktree build |
| 09:21:09 | API-09 | Started | - | catalog and whitespace |
| 09:21:11 | API-09 | Completed | Pass | catalog, whitespace |
| 09:21:14 | API-07 | Started | - | codex3 save |
| 09:21:25 | API-07 | Checkpoint | Pass | codex3 first pass |
| 09:21:49 | API-07 | Completed | Pass | codex3 save restart |
| 09:21:49 | API-07 | Started | - | empty3 no-launch |
| 09:21:53 | API-07 | Checkpoint | Pass | empty3 first pass |
| 09:22:17 | API-07 | Completed | Pass | empty3 no-launch restart-empty |
| 09:22:25 | API-07 | Started | - | agy3 agy |
| 09:22:40 | API-07 | Completed | Pass | agy3 agy  |
| 09:22:40 | API-07 | Started | - | claude3 claude |
| 09:22:55 | API-07 | Completed | Pass | claude3 claude  |
| 09:22:55 | API-07 | Started | - | grok3 grok |
| 09:23:24 | API-07 | Checkpoint | Inspect | grok3 grok |
| 09:23:59 | API-07 | Checkpoint | Setup | Grok 4.7 has two rows with same model id. Driver picked AutoByteus instead of Grok Build. Scope by runtime label and repeat on clean root. |
| 09:23:59 | API-07 | Started | - | grok4 grok |
| 09:24:36 | API-07 | Completed | Pass | grok4 grok  |
| 09:24:36 | API-07 | Started | - | dsh4 dsh |
| 09:24:52 | API-07 | Completed | Pass | dsh4 dsh  |
| 09:24:52 | API-07 | Started | - | native4 native |
| 09:25:07 | API-07 | Completed | Pass | native4 native  |
| 09:25:17 | API-06 | Started | - | rc3 tests/e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts |
| 09:25:42 | API-06 | Completed | Pass | rc3 |
| 09:25:42 | API-06 | Started | - | mr3 tests/e2e/model-routing/model-routing-delegation.e2e.test.ts |
| 09:26:00 | API-06 | Completed | Pass | mr3 |
| 09:26:00 | API-06 | Started | - | ul4 tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts |
| 09:26:14 | API-06 | Completed | Pass | ul4 |
| 09:26:14 | API-06 | Started | - | ul5 tests/e2e/run-events/874-unconfigured.e2e.test.ts |
| 09:26:22 | API-06 | Completed | Pass | ul5 |
| 09:26:29 | API-08 | Started | - | false-model IR-003 |
| 09:26:44 | API-08 | Completed | Pass | false-model IR-003 |
| 09:26:44 | API-08 | Started | - | true-none IR-003 |
| 09:26:57 | API-08 | Completed | Pass | true-none IR-003 |
| 09:26:57 | API-08 | Started | - | false-none IR-003 |
| 09:27:11 | API-08 | Completed | Pass | false-none IR-003 |
| 09:27:11 | API-08 | Started | - | unset-none IR-003 |
| 09:27:26 | API-08 | Completed | Pass | unset-none IR-003 |
| 09:27:26 | API-08 | Started | - | unset-model IR-003 |
| 09:27:40 | API-08 | Completed | Pass | unset-model IR-003 |
| 09:27:40 | API-08 | Started | - | true-model IR-003 |
| 09:27:53 | API-08 | Completed | Pass | true-model IR-003 |
| 09:27:53 | API-08 | Started | - | garbled-none IR-003 |
| 09:28:07 | API-08 | Completed | Pass | garbled-none IR-003 |
| 09:28:07 | API-08 | Started | - | garbled-model IR-003 |
| 09:28:21 | API-08 | Completed | Pass | garbled-model IR-003 |
| 09:28:30 | API-09 | Started | - | server typecheck |
| 09:29:22 | API-09 | Completed | Pass | typecheck |
| 09:29:32 | API-09 | Started | - | final gates |
| 09:29:41 | API-09 | Completed | Pass | gates including cycle dispositions |
| 09:30:10 | API-REV-002 | Completed | Pass | 97%; F-874-01/02 resolved, eligible for direct Delivery incl AC-8 |
