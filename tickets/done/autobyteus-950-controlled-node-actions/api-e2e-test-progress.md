# API/E2E Test Progress — autobyteus-950

Read this first whenever the run is picked up again. Rows are only added. Times are UTC.

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md`, Planned Cases
- Scratch (not committed): `/private/tmp/a950`

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-25 18:57:34 | E-01 | Started |  | writing the AC-011 test in composables/__tests__/computers/useControlledComputerNodes.spec.ts |
| 2026-12-25 18:58:46 | E-01 | Completed | Pass | evidence/api-e2e/E-01-computer-add-announces-nothing.log; fails with the fault put in; source restored |
| 2026-12-25 18:59:42 | J-01 | Started |  | old release copies (studio-mac=a, workshop-pc=b): pair by address + accept, then Add node with code; then update to HEAD build |
| 2026-12-25 19:09:30 | J-01 | Completed | Pass | evidence/api-e2e/J-01-upgrade.log and three png; a (new) and b (new) still running on ports 60699/60749, now both own and paired |
| 2026-12-25 19:12:00 | J-06 | Completed | Pass | evidence/api-e2e/J-06-unpair-pair-remove.log, 3 png; FU-005 added (naming after Unpair, same on base) |
| 2026-12-25 19:12:00 | J-02 | Started |  | pair by address from a to b + accept, then Add node with code; a/b/c running new build |
| 2026-12-25 19:13:01 | J-02 | Completed | Pass | evidence/api-e2e/J-02-pair-then-add-by-code.log, 4 png; b now controlled+paired again |
| 2026-12-25 19:13:01 | J-05 | Started |  | c (lab-pc): pair by request+accept, refusals now; expired code (made 19:09 UTC, file private/c-expiring-code) and good code after 19:40 UTC |
| 2026-12-25 19:14:30 | P-01 | Completed | Pass | the waiting row also stays on the installed release (d/e, stopped and removed): older than this change, FU-006; evidence/api-e2e/J-05-waiting-row-on-the-installed-release.log and png |
| 2026-12-25 19:16:38 | J-03 | Started |  | AC-002 both directions on an unpaired controlled node (b): b asks a, a accepts (J-03); then a asks b, b accepts (J-04) |
| 2026-12-25 19:18:43 | J-03 | Completed | Pass | /private/tmp/a950/out/J-03.log (to copy): b asked, a accepted; row Open, Remove, version, Paired; own/own |
| 2026-12-25 19:18:43 | J-04 | Started |  | a removes b, asks by address, adds it by code, accepts in b's window opened from a |
| 2026-12-25 19:19:27 | J-07 | Started |  | b (workshop-pc) stopped as a computer that is off; on a: Unpair and Remove |
| 2026-12-25 19:22:35 | J-07 | Completed | Pass | evidence/api-e2e/J-07-node-off.log and 6 png; b is stopped, removed from a; b still holds a record of a |
| 2026-12-25 19:22:57 | J-08 | Started |  | b started again; a adds it, pairs; b revokes a; Unpair and Remove on the needs-connecting row |
| 2026-12-25 19:26:32 | J-08 | Completed | Pass | evidence/api-e2e/J-08-access-revoked.log and 5 png; the Remove result dialog's words are wrong but older (P-02, FU-007) |
| 2026-12-25 19:26:32 | P-02 | Completed | Pass | same dialog on the installed release; FU-007, FU-008; d/e stopped |
| 2026-12-25 19:27:20 | J-09 | Started |  | a adds b as workshop-pc and pairs it; c is paired only; widths, en/zh, keyboard, the other node window |
| 2026-12-25 19:28:20 | J-09 | Completed | Pass | evidence/api-e2e/J-09-widths-languages-keyboard.log and 14 png; matches VIS-02, 05, 44 by eye |
| 2026-12-25 19:28:51 | E-04 | Started |  | cycles and catalog gates pass; web typecheck running in the background; b stopped |
| 2026-12-25 19:30:02 | E-02 | Started |  | remote-nodes-page-probe at HEAD, output in /private/tmp/a950/probe-rn |
| 2026-12-25 19:30:27 | E-04 | Completed | Pass | evidence/api-e2e/E-04-repository-gates.log |
| 2026-12-25 19:31:00 | C-01 | Started |  | instance f (desk-mac, scratch HOME /private/tmp/a950/home), own computer engine download |
| 2026-12-25 19:36:52 | E-02 | Completed | Pass | evidence/api-e2e/E-02-remote-nodes-page-probe.log |
| 2026-12-25 19:41:04 | J-05 | Completed | Pass | evidence/api-e2e/J-05-control-from-the-row.log and 3 png; lab-pc now controlled and paired by the localhost code |
| 2026-12-25 19:43:27 | C-01 | Checkpoint |  | engine installed; creating computer Books With AutoByteus, then typing on the Nodes page until the app adds it |
| 2026-12-25 19:54:34 | E-03 | Started |  | nodes-docker-address-probe on instance f's own engine (shim /tmp/a950/e03-bin/docker), output /private/tmp/a950/probe-dk |
| 2026-12-25 19:59:36 | E-03 | Completed | Pass (with scratch credential flag) | As committed: Fail at ND-01, pre-existing (FU-009). With the flag: ND-01..ND-05 pass |
| 2026-12-25 20:03:07 | C-01 | Completed | Pass | paired, not paired, stopped, deleted; AC-011 in the app; evidence/api-e2e/C-01-computer-made-here.log and 4 png |
| 2026-12-25 20:03:07 | J-04 | Completed | Pass | recorded late: the run finished before J-07 started; evidence/api-e2e/J-04.log and J-04-app-asked-node-accepted.png |
| 2026-12-25 20:06:20 | J-09 | Checkpoint |  | accessibility snapshot added (dot labels, column labels, button names); evidence/api-e2e/J-09-accessibility-tree.log |
