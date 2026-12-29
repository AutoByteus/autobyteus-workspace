# API/E2E Test Progress

Times are UTC. Read this first after any interruption.

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md`, Planned Cases (same case IDs)

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-29 07:48:25 | API-09 | Started |  | phone probe MSP-996-1..5,7 in headless Chrome; engine VM up in the background (bv1aey8f6), image pull running |
| 2026-12-29 07:59:42 | API-09 | Completed | Pass | MSP-996-1..5,7 pass; mutation fails; test committed 44337673cf; evidence API-09-* |
| 2026-12-29 07:59:57 | API-05 | Started |  | computer-desktop-live -t DSK-04 on the test engine |
| 2026-12-29 08:00:22 | API-05 | Completed | Pass | 1 passed; phone list 200, stream 1920x1080; evidence API-05-dsk04.log |
| 2026-12-29 08:00:22 | API-06 | Started |  | computers-panel-probe on the test engine |
| 2026-12-29 08:01:22 | API-06 | Completed | Pass | CP-01..CP-06 pass, container and page removed |
| 2026-12-29 08:01:22 | API-08 | Started |  | fixture routing unit test |
| 2026-12-29 08:01:29 | API-08 | Completed | Pass | routing unit test |
| 2026-12-29 08:01:54 | API-07 | Started |  | fresh clone, SDK verify job, background; engine VM bv1aey8f6 up |
| 2026-12-29 08:07:08 | API-07 | Completed | Pass | 19 steps exit 0; clone removed |
| 2026-12-29 08:08:14 | API-10 | Started |  | journey node biosr879y (control port in stack-info.json), engine bv1aey8f6, emulator bbwu4m6vc; T1/K/T3 created 08:08; android.mjs |
| 2026-12-29 08:11:48 | API-10 | Completed | Pass | card -> View only -> Control -> typed -> signed in -> back, 0 streams; button 48x27 dp |
| 2026-12-29 08:11:48 | API-11 | Started |  | T2 created for control/full screen; T1 and K stay untouched (idle) |
| 2026-12-29 08:12:42 | API-11 | Completed | Pass | list without run B's computer; control, full screen, Android Back three steps, 0 streams |
| 2026-12-29 08:12:42 | API-14 | Started |  | am kill while viewing T2 |
| 2026-12-29 08:19:51 | API-14 | Completed | Pass | am kill + launcher icon: viewer restored with no history, back arrow list -> run; restored full screen too; hardware Back on a restored page leaves to node list (shell behavior, unchanged) |
| 2026-12-29 08:25:34 | API-17 | Completed | Pass | application computer in the phone's viewer, removed by its agent: page says removed, no Try again; not in run A's list |
| 2026-12-29 08:25:34 | API-16 | Completed | Pass | Phone Access off and phone removal close the stream in about 30 ms; next request refused; on again works without pairing |
| 2026-12-29 08:43:52 | API-15 | Completed | Pass | idle removal of an unused temporary computer; card Open: This computer was removed |
| 2026-12-29 08:43:52 | API-13 | Completed | Pass | four running; Start on Shop: desktop's note |
| 2026-12-29 08:43:52 | API-12 | Completed | Pass | idle stop; card to list; Start; Running; still signed in |
