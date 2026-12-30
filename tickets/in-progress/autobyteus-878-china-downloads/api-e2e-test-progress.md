# API/E2E Test Progress: autobyteus-878

Times are UTC. Only rows are added.

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-30 10:43:24 | BLD-01 | Started |  | build-only Desktop Release run 52733338964 on pushed branch codex/autobyteus-878-china-downloads (11b3663f9b) |
| 2026-12-30 10:52:06 | WIN-01/WIN-02 | Checkpoint |  | harness committed 847f8f1c6e on local branch codex/autobyteus-878-windows-check (worktree autobyteus-worktrees/ab878-windows-check), not pushed yet; push after BLD-01's Windows job finishes (background wait bvpiz3ris) |
| 2026-12-30 10:55:25 | WIN-01/WIN-02 | Started |  | throwaway branch pushed (847f8f1c6e); GitHub run of ab878-windows-check.yml |
| 2026-12-30 10:58:51 | CHN-01 | Completed | Pass | evidence/CHN-01-*; containers ab878-github/mirror/web and network ab878-net still up |
| 2026-12-30 10:58:51 | SCAN-01 | Checkpoint |  | website client files and source scanned; installer app.asar next, after the Windows run |
| 2026-12-30 11:00:32 | WIN-01 | Completed | Pass | evidence/WIN-01-windows-app-tests.log (6 files passed on windows-2025) |
| 2026-12-30 11:00:47 | CHN-01 | Checkpoint |  | containers, network, images and scratch folder removed |
| 2026-12-30 11:00:47 | SCAN-01 | Completed | Pass | evidence/SCAN-01-mirror-address.log |
| 2026-12-30 11:01:31 | BLD-01 | Checkpoint |  | attempt 1: Windows, Linux x64/arm64 and WSL passed; macOS jobs not acquired by a GitHub runner (capacity); failed jobs rerun |
| 2026-12-30 12:28:10 | BLD-01 | Completed | Pass | Windows x64, Linux x64, Linux arm64, WSL archive passed; both macOS jobs got no GitHub runner in two attempts (not built here) |
| 2026-12-30 12:28:10 | WIN-02 | Checkpoint |  | run 52735181752: app failed its first PowerShell check after 31 s (unchanged code), driver hung to the job limit; fixed (10e6b29941), rerun 52749858581, background wait bnvtw0jop |
| 2026-12-30 12:43:59 | WIN-02 | Completed | Pass | run 52749858581: 8 checks ok, setup finished; evidence/WIN-02-* |
| 2026-12-30 12:51:17 | PROBE-01 | Completed | Pass | (ran 12:28 in run 52749858581; row added late) the app's PowerShell call: 24.7/17.3/17.3 s with its reduced environment, 0.2 s with the full one; evidence/WIN-02-powershell-timing.log |
| 2026-12-30 12:51:17 | BLD-02 | Completed | Not Tested | both macOS jobs got no GitHub runner in two attempts; evidence/BLD-01-build-run.log |
| 2026-12-30 12:51:17 | WIN-02 | Checkpoint | Pass | evidence saved and committed; throwaway branch, its two runs, its worktree and its one cache deleted; scratch folders removed |
| 2026-12-30 15:03:27 | CHN-02 | Started |  | private engine at /tmp/ab878r2.wiNeVJ (restarted after the app update); up.sh, then legs.sh |
| 2026-12-30 15:06:58 | CHN-02 | Completed | Pass | joined run under www.niuzhirui.tech; evidence/CHN-02-* |
| 2026-12-30 15:06:58 | CHN-03 | Started |  | mirror switched off, then removed |
| 2026-12-30 15:09:16 | CHN-03 | Completed | Pass | both states, second run with GitHub slowed; evidence/CHN-03-* |
| 2026-12-30 15:09:31 | SCAN-02 | Started |  |  |
| 2026-12-30 15:09:33 | SCAN-02 | Completed | Pass | evidence/SCAN-02-address-in-source.log |
| 2026-12-30 15:09:33 | WEB-01 | Started |  | test image in the private engine, then the four layers with no network |
| 2026-12-30 15:13:00 | WEB-01 | Completed | Pass | typecheck, unit 34 files, build, built 11 files, all exit 0 with no network; evidence/WEB-01-website-suites.log |
