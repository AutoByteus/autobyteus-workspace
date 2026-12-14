# API/E2E Test Progress — autobyteus-840 part 1

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md`, Planned Cases

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-14 08:53:46 | API-840-03 | Completed | Pass | evidence/API-840-03-electron-ipc.log; ran before this log was opened |
| 2026-12-14 08:53:47 | API-840-04 | Completed | Pass | reused IMP-07 and IMP-02 |
| 2026-12-14 08:53:47 | API-840-05 | Completed | Pass | reused IMP-02/03/04/05/06/08 |
| 2026-12-14 08:55:26 | API-840-01 | Started |  | founder approved the PC test; safe run (600 s, cancelled) with API-840-02 |
| 2026-12-14 08:56:00 | API-840-01 | Completed | Pass | evidence/API-840-01-real-pc-shutdown.log: beta.2 exit 203, fix accepted |
| 2026-12-14 08:56:00 | API-840-02 | Completed | Pass | same file: real refusal 1190 kept RESTART_PENDING with Windows' text |
| 2026-12-14 08:56:09 | API-840-06 | Started |  | real restart from the fixed code; then watch sign-in, RunOnce reopen, setup |
| 2026-12-14 08:58:26 | API-840-06 | Completed | Pass | restart 09:56:11, sign-in 09:56:42, AutoByteus reopened 09:57:03 and is downloading |
| 2026-12-14 11:21:59 | API-840-07 | Started |  | Desktop build-only run 49274491169 on 51c036ad56 (branch e2e/840-parts-2-4-build) |
| 2026-12-14 11:21:59 | API-840-08 | Started |  | Server Docker build-only run 49274497012 on 51c036ad56 |
| 2026-12-14 11:50:50 | API-840-08 | Completed | Pass | run 49274497012 success; evidence/API-840-07-build-runs.log |
| 2026-12-14 11:50:50 | API-840-09 | Completed | Pass | layer in the built installer = checkout layer, id 76c7a5d9..; evidence/API-840-09-layer-in-installer.log |
| 2026-12-14 11:50:50 | API-840-07 | Started |  | checkpoint: build-wsl (installer ran in the image build, archive check passed), build-windows, Linux jobs success; macOS jobs still running |
| 2026-12-14 11:55:18 | API-840-07 | Completed | Pass | all build jobs success; evidence/API-840-07-build-runs.log |
| 2026-12-14 12:03:04 | API-840-10 | Completed | Pass | installed on first start, unchanged on the next two; files match; 26/27 data files same, 27th is the running-runs list; evidence/API-840-10-* |
| 2026-12-14 12:03:04 | API-840-11 | Started |  | checkpoint: mirrored mode three starts 1, 1, 2 s (before 134 s); NAT start still to do |
| 2026-12-14 12:03:04 | API-840-12 | Started |  | checkpoint: per-user silent update Pass (no window, reopened in 17 s); by-hand pages and all-users still to do |
| 2026-12-14 12:04:37 | API-840-11 | Completed | Pass | desktop 0-2 s after the X server: mirrored 4 starts, NAT 1; before 134 s |
| 2026-12-14 12:05:30 | API-840-14 | Completed | Pass | 50/50 on bash 5.2, coreutils 9.4; evidence/API-840-14-wsl-tests-on-linux.log |
| 2026-12-14 12:17:41 | API-840-12 | Started |  | checkpoint: all users, founder clicked Yes: prompt 13:16:40, reopened 13:17:00 with --updated, not elevated, no installer window. The No case is still open (his choice). |
| 2026-12-14 12:20:24 | API-840-12 | Completed | Pass | per-user silent; all users Yes: silent, reopened unelevated; all users No: nothing changed, app stays closed until opened; by hand shows pages |
| 2026-12-14 12:26:20 | API-840-13 | Completed | Pass | reused IMP-16, -18, -23, -24, -25 (source unchanged since bbc6d242a3) |
| 2026-12-14 12:26:20 | API-840-15 | Completed | Pass | Restart now on released beta.3, pressed by the founder; evidence/API-840-15-* |
