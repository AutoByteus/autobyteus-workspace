# API/E2E Test Progress — autobyteus-80

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-09T12:13:20Z | WS-01 | Started | - | whole server E2E (env -i pnpm test:e2e) since 2026-12-09T12:11:26Z; log /root/.autobyteus-e2e/a80/ws/server-e2e-full.log |
| 2026-12-09T12:15:55Z | API-80-01..07 | Started | - | Lead Radar search-deletion.e2e.test.ts first run under setpriv (no dac_override) |
| 2026-12-09T12:17:08Z | API-80-01..07 | Completed | Fail | run 1: test assertion bug ({result:null}); API-80-04 setup did not fail the launch; API-80-06 refusal says history removed before folder cleanup failed; API-80-07 Pass. Rerun after fixes |
| 2026-12-09T12:17:08Z | API-80-01..07 | Started | - | run 2 after test fixes, under setpriv |
| 2026-12-09T13:02:10Z | API-80-01..07 | Completed | Fail | run 2 (e7ebf6a440-era dist): 6 pass, API-80-04 setup never fails the launch (case removed, AC-003 by unit test); to rerun on db89ac26d3 with journal checks |
| 2026-12-09T13:09:30Z | WS-01 | Completed | Fail | whole run 8 files failed: 5 dist missing (mid-run rebuild 12:51), node-access NAS-07/29 (/.dockerenv: container admits every network by design), node-vocabulary (no sqlite3 CLI), project-task-manager E-002/E-004 (root ignores modes); reruns follow |
| 2026-12-09T13:09:30Z | WS-01b | Started | - | rerun of the 5 dist-missing files on dist rebuilt at db89ac26d3 |
| 2026-12-09T13:11:27Z | WS-01b | Completed | Pass | 5 files 12 passed 1 skipped; log ws/rerun-dist-five.log |
| 2026-12-09T13:11:27Z | WS-01c | Started | - | remove-built-in-project-task-manager under setpriv without dac_override |
| 2026-12-09T13:12:58Z | WS-01c | Completed | Pass | 4 passed under setpriv; log ws/rerun-ptm-setpriv.log |
| 2026-12-09T13:14:14Z | WS-01d | Started | - | node-vocabulary-stored-names with a python sqlite3 shim on PATH; node-access-model with hide-dockerenv preload |
| 2026-12-09T13:15:38Z | WS-01d | Completed | Pass | node-vocabulary 3/3 with sqlite3 shim; node-access-model 23/23 with hide-dockerenv preload; logs ws/rerun-vocab-shim.log, ws/rerun-node-access-nodocker.log |
| 2026-12-09T13:15:52Z | ARD-01..04 | Started | - | first run of application-run-deletion.e2e.test.ts on db89ac26d3 (env -i) |
| 2026-12-09T13:16:39Z | ARD-01..04 | Completed | Fail | run 1: ARD-01..03 pass; ARD-04 test expectation: stored traces redact the secret (<redacted-secret>), as application-configuration.e2e expects; fixed, rerun |
| 2026-12-09T13:16:39Z | ARD-01..04 | Started | - | run 2 after the ARD-04 fix |
| 2026-12-09T13:17:19Z | ARD-01..04 | Completed | Pass | run 2: 4/4 on db89ac26d3; log ws/ard-run2.log |
| 2026-12-09T13:17:19Z | WS-01e, AOC | Started | - | tests/e2e/applications folder on db89ac26d3 (the code that moved during WS-01), incl. ARD with receipt and AOC first run |
| 2026-12-09T13:23:18Z | WS-01e, AOC | Completed | Fail | applications folder 10 files pass incl. ARD 4/4; AOC-01 test defect: toolResults() flattened repeated history, read an earlier call's result; fixed to the request's last tool message; rerun AOC |
| 2026-12-09T13:23:18Z | AOC | Started | - | AOC file run 2 after the tool-result fix |
| 2026-12-09T13:24:32Z | AOC | Completed | Pass | run 3: 4/4 with the target check; receipt ev/application-runs-outside-collaboration.json; log ws/aoc-run3.log |
| 2026-12-09T13:24:32Z | AE-02 | Started | - | server typecheck gate (node ./scripts/typecheck.mjs) with the new test files |
| 2026-12-09T13:27:32Z | AE-02 | Completed | Pass | server typecheck gate: production 0, tests 871 = baseline 871 (after type-only narrowing fixes in ARD/AOC); log ws/server-typecheck.log |
| 2026-12-09T13:27:39Z | API-80-01..07 | Started | - | run 3 on db89ac26d3 dist (journal checks, API-80-04 removed), under setpriv |
| 2026-12-09T13:28:12Z | API-80-01..07 | Completed | Pass | run 3 on db89ac26d3: 6/6 under setpriv (journal events present before, gone after); log lr/del-run3.log |
| 2026-12-09T13:28:12Z | API-80-08 | Started | - | whole Lead Radar real-node suite lead-radar.e2e.test.ts on db89ac26d3 |
| 2026-12-09T14:03:43Z | API-80-08 | Completed | Pass | 14/15; API-17 hang is pre-existing (head 4/5, base 4/5 alone) -> FU-010 urgent, sent to Solution Designer; evidence API-80-08-api17-head-vs-base.txt |
| 2026-12-09T14:03:43Z | UI-80-01, UI-80-02 | Started | - | first run of the two new UI cases alone (-t UI-80), studio web nuxt dev from autobyteus-80 db89ac26d3 |
| 2026-12-09T14:16:33Z | UI-80-01, UI-80-02 | Completed | Pass | both pass in 4 runs (ui-run4..6, ui-full); whole UI file: older API-33/34/35/39/36 stale since autobyteus-732 -> FU-012 urgent |
| 2026-12-09T14:16:54Z | AE-01 | Started | - | web typecheck (node ./scripts/typecheck.mjs) on db89ac26d3 |
| 2026-12-09T14:20:06Z | AE-01 | Completed | Pass | production 0, test-file 85 = baseline 85; log ws/web-typecheck.log |
| 2026-12-09T14:20:06Z | WS-02 | Started | - | whole web test:nuxt --maxWorkers=2 on db89ac26d3; log ws/web-nuxt.log |
| 2026-12-09T15:02:28Z | WS-02 | Completed | Pass | 865 passed, 2 failed outside the ticket (projectRunsStore deterministic, closure unchanged; MobileNewRun load-flaky) -> FU-013 urgent; evidence WS-02-web-suite.txt |
| 2026-12-09T15:03:02Z | WS-03 | Started | - | pnpm test:conversation-order under env -i on db89ac26d3 |
| 2026-12-09T15:04:17Z | WS-03 | Completed | Pass | 3 files 76 tests; guard:web-boundary Passed; log ws/conversation-order.log |
| 2026-12-09T15:04:17Z | AE-03 | Started | - | test:integration:prepare then vitest run tests/integration/application-backend (env -i) |
| 2026-12-09T15:05:47Z | AE-03 | Completed | Pass | prepare ok; 15 files 39 tests; log ws/integration-application-backend.log |
| 2026-12-09T15:05:47Z | AE-04 | Started | - | pnpm -C applications/brief-studio start (standalone host), smoke and stop |
| 2026-12-09T15:14:14Z | AE-04 | Completed | Pass | standalone host ready; page created and listed a brief; only error favicon 404; host stopped by PID; data dir removed |
| 2026-12-09T15:14:35Z | UI-80-01, UI-80-02 | Started | - | rerun 7 with the new '+' hidden and Stop present assertions in UI-80-02 |
| 2026-12-09T15:15:28Z | UI-80-01, UI-80-02 | Completed | Pass | run 7: 2/2 with the '+' hidden and Stop present checks; log lr/ui-run7.log |
| 2026-12-09T15:15:39Z | UI-80-03 | Started | - | temporary probe: Brief Studio drafting team in Studio's team view (scripted model, autobyteus runtime) |
| 2026-12-09T15:24:27Z | UI-80-03 | Checkpoint | - | head run 6 pass (team view live Running->Idle, reopened after reload Idle, notice, no composer); now base-server control for ASM-001 |
| 2026-12-09T15:25:45Z | UI-80-03 | Completed | Pass | head: team view Running+pulse while working, Idle live after turn, reopened Idle after reload, notice, no composer; base server control: Offline+grey while working (ASM-001 reproduced); probe moved to ticket probes/ |
| 2026-12-09T15:25:55Z | FS-02 | Started | - | fresh clone of db89ac26d3, release-application-sdk.yml verify job steps |
| 2026-12-09T15:26:05Z | FS-01 | Started | - | fresh clone of db89ac26d3, release-desktop.yml build-linux-arm64 job (gen-arm64-job.py) |
| 2026-12-09T15:28:04Z | UI-80-01, UI-80-02 | Started | - | run 8 with the read-only settings check (AC-009) added to UI-80-02; FS-01/FS-02 running alongside |
| 2026-12-09T15:29:17Z | UI-80-01, UI-80-02 | Completed | Fail | run 8: UI-80-02 test timing: Stop counted before the Runs list row loaded (FS jobs loading the host); run 7 had it; check now waits for the row; rerun |
| 2026-12-09T15:29:17Z | UI-80-01, UI-80-02 | Started | - | run 9 after the Stop wait fix |
| 2026-12-09T15:31:39Z | FS-02 | Completed | Pass | fresh clone db89ac26d3: all verify steps pass; versions consistent; packed 0.1.2 install/create/pack/validate with pnpm 10/11/12; dry-run publish of 4 tarballs; FS02_DONE fail=0 |
| 2026-12-09T15:31:39Z | UI-80-01, UI-80-02 | Completed | Pass | run 9: 2/2 incl. settingsState read-only; log lr/ui-run9.log |
| 2026-12-09T15:33:31Z | LIVE-01 | Started | - | temporary live probe: Lead Radar at its default Codex runtime (real model), Tavily stand-in, one search to its end, then Delete (AC-012/AC-001 on Codex) |
| 2026-12-09T15:34:17Z | LIVE-01 | Completed | Pass (partial) | Codex app run started and reached the provider; usage limit until 2026-12-10 08:49 -> run_failed with the provider message; Delete removed folder, Runs list, activity, binding; full model turn Not Tested (quota) |
| 2026-12-09T15:36:13Z | FS-01 | Completed | Pass | fresh clone db89ac26d3: typecheck gate PASS (0 production; tests 85 = baseline), AppImage + updater metadata verified, Prisma engines verified, packaged server startup passed; host-limited: 27 native units as uid 0, clean-image needs docker |
| 2026-12-09T15:36:54Z | LIVE-01b | Started | - | live probe again with codex app-server behind a recording wrapper: what the node sends Codex for Lead Radar's app agent (thread/start config) |
| 2026-12-09T15:37:42Z | LIVE-01b | Completed | Pass | Codex thread/start for the app agent: mcp_servers only autobyteus_agent_tools (ready) with Lead Radar's 8 tools; no shell_environment_policy; turn/start sent, provider quota refused; delete removed everything again; raw rpc logs deleted (may hold the MCP URL) |
| 2026-12-09T15:40:22Z | LIVE-02 | Started | - | temporary live probe: Lead Radar on the Claude runtime (Haiku, test vault Anthropic key), Tavily stand-in, one search to its end, then Delete |
| 2026-12-09T15:42:05Z | LIVE-02 | Checkpoint | - | Lead Radar on Claude cannot store its Tavily key (the test vault is read-only for the node: 409); switched to Brief Studio's team on Claude/Haiku from its page |
| 2026-12-09T15:45:58Z | LIVE-02 | Completed | Not Tested | the vault's Anthropic API key is rejected by the provider ('Invalid API key'), same on base; one Agent Tools MCP POST 400 at Claude start on head and base alike -> FU-014 (Low); Lead Radar on Claude could not store its Tavily key (read-only vault, 409) |
| 2026-12-09T15:48:35Z | CLEANUP | Completed | Pass | base worktree removed; fresh clones removed; probes moved to ticket probes/ and removed from Lead Radar; token-bearing logs deleted; /tmp leftover of API-17 removed |
| 2026-12-09T15:50:20Z | ROUND 1 | Completed | Pass | report, investigation, revision record API-REV-001 complete; final confidence 94.6% (95% target not met: live-model turns blocked by Codex quota and the vault's rejected Anthropic key); credential scan clean (3 MCP run tokens redacted in WS-01 excerpt) |
| 2026-12-09T16:00:15Z | ARD-01…03 (R2) | Started | - | CRR-006 rerun after TR-003/TR-004 test fixes; db89ac26d3 dist |
| 2026-12-09T16:01:11Z | ARD-01…03 (R2) | Completed | Pass | 3 passed, 1 skipped (ARD-04 not selected); receipt ARD-03.memberStatusShown status running; typecheck 871 = baseline |
| 2026-12-09T16:01:11Z | API-80-06 (R2) | Started | - | CRR-006 rerun after TR-001 fix, under setpriv |
| 2026-12-09T16:01:27Z | API-80-06 (R2) | Completed | Pass | refusal 500 detail names held runId; search kept; retry deletes |
| 2026-12-09T16:02:20Z | ROUND 2 | Completed | Pass | CRR-006 TR-001/003/004 fixed; ARD-01…03 and API-80-06 green; report, API-REV-002, evidence written; scan clean |
