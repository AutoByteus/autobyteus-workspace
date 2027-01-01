# API/E2E Test Progress: autobyteus-1049

| Time (UTC) | Case | State | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-31 06:58:47 | BLD-01 | Started |  | release:test run 52919485170 on 192aacc1e5 |
| 2026-12-31 07:08:40 | PRB-01 | Started |  | harness a7d39092bd pushed |
| 2026-12-31 07:08:40 | WIN-01 | Started |  | same push |
| 2026-12-31 07:08:40 | TST-01 | Started |  | same push |
| 2026-12-31 07:12:48 | PRB-01 | Completed | Passed | run 52921088351: UAC on, admins elevate silently, standard user gets consent prompt, C: 27.6 GB, D: 147 GB, Chinese-path WSL import ok |
| 2026-12-31 07:12:48 | WIN-01 | Completed | Passed | run 52921088351: released 1.5.21 -> 1.5.22 deleted disk and downloads (control) |
| 2026-12-31 07:14:05 | TST-01 | Completed | Harness error | run 52921088351: 149 app tests and 21 installer-spec tests passed; 1 suite (electronLaunchProfile, unchanged by the ticket) did not load, my job order; rerun |
| 2026-12-31 07:14:05 | PRB-02 | Started |  | run 52921724129 |
| 2026-12-31 07:14:05 | WIN-03-D | Started |  | run 52921724129 |
| 2026-12-31 07:14:05 | WIN-03-C | Started |  | run 52921724129 |
| 2026-12-31 07:14:05 | WIN-03-running | Started |  | run 52921724129 |
| 2026-12-31 07:14:05 | WIN-03-stopped | Started |  | run 52921724129 |
| 2026-12-31 07:14:05 | WIN-04 | Started |  | run 52921724129 |
| 2026-12-31 07:14:05 | WIN-07 | Started |  | run 52921724129 |
| 2026-12-31 07:14:05 | WIN-08 | Started |  | run 52921724129 |
| 2026-12-31 07:14:05 | WIN-11 | Started |  | run 52921724129 |
| 2026-12-31 07:14:05 | WIN-12 | Started |  | run 52921724129 |
| 2026-12-31 07:14:05 | WIN-13-user | Started |  | run 52921724129 |
| 2026-12-31 07:14:05 | WIN-14 | Started |  | run 52921724129 |
| 2026-12-31 07:22:27 | PRB-02 | Completed | Passed | run 52921724129: second admin has an ordinary token and elevates silently; standard user gets a prompt |
| 2026-12-31 07:22:27 | WIN-03-D | Completed | Passed | run 52921724129: 48/48 |
| 2026-12-31 07:22:27 | WIN-03-running | Completed | Passed | run 52921724129: 17/17 |
| 2026-12-31 07:22:27 | WIN-03-stopped | Completed | Passed | run 52921724129: 16/16 |
| 2026-12-31 07:22:27 | WIN-08 | Completed | Passed | run 52921724129: 18/18; after Cancel the old entry has no uninstall command until a completed run |
| 2026-12-31 07:22:27 | WIN-13-user | Completed | Passed | run 52921724129: 31/31; ended 9.5 s in, copy unfinished |
| 2026-12-31 07:22:27 | WIN-03-C | Completed | Failed | run 52921724129: 43/48; the silent new install after uninstall crashed (exit -1073741819); cause open |
| 2026-12-31 07:22:27 | WIN-04 | Completed | Harness error | run 52921724129: shortcut reader mangled Chinese; silent /D= cut at space (also released 1.5.21); rerun |
| 2026-12-31 07:22:27 | WIN-07 | Completed | Harness error | run 52921724129: default-button reader; 45/46 else passed; rerun |
| 2026-12-31 07:22:27 | WIN-11 | Completed | Harness error | run 52921724129: used silent /D= with a space; rerun through the pages |
| 2026-12-31 07:22:27 | WIN-12 | Completed | Harness error | run 52921724129: my check forbade the held old files that may stay; rerun |
| 2026-12-31 07:22:27 | WIN-14 | Completed | Harness error | run 52921724129: old 1.5.21 silent /D= cut at the space; rerun through the pages |
| 2026-12-31 07:22:27 | PRB-03 | Completed | Passed | run 52922558184: a click on No gives 'The operation was canceled by the user' |
| 2026-12-31 07:22:27 | WIN-16-new | Started |  | run 52922558184 |
| 2026-12-31 07:22:27 | WIN-16-released | Started |  | run 52922558184 |
| 2026-12-31 07:22:27 | WIN-03-C | Started |  | run 52922558184 |
| 2026-12-31 07:22:27 | WIN-04 | Started |  | run 52922558184 |
| 2026-12-31 07:22:27 | WIN-07 | Started |  | run 52922558184 |
| 2026-12-31 07:22:27 | WIN-11 | Started |  | run 52922558184 |
| 2026-12-31 07:22:27 | WIN-12 | Started |  | run 52922558184 |
| 2026-12-31 07:22:27 | WIN-14 | Started |  | run 52922558184 |
| 2026-12-31 07:22:27 | WIN-05-chinese | Started |  | run 52922558184 |
| 2026-12-31 07:22:27 | WIN-05-droot | Started |  | run 52922558184 |
| 2026-12-31 07:22:27 | WIN-05-progfiles | Started |  | run 52922558184 |
| 2026-12-31 07:22:27 | WIN-05-proposed | Started |  | run 52922558184 |
| 2026-12-31 07:22:27 | WIN-02-D | Started |  | run 52922558184 |
| 2026-12-31 07:22:27 | WIN-02-C | Started |  | run 52922558184 |
| 2026-12-31 07:22:27 | TST-01 | Started |  | run 52922558184 |
| 2026-12-31 07:50:15 | BLD-01 | Completed | Passed | run 52919485170: every build job succeeded, sign and publish skipped |
| 2026-12-31 07:50:15 | TST-01 | Completed | Passed | run 52922558184: 154 app tests passed, 1 failed (also fails on base, FU-1049-05); 21 installer-spec tests passed |
| 2026-12-31 07:50:15 | TST-02 | Completed | Passed | run 52924166230: the same single test fails on base commit f942368f1d |
| 2026-12-31 07:50:15 | REV-01 | Completed | Passed | packaging doc has layout and advice; release text given to delivery, release-notes.md not yet written |
| 2026-12-31 07:50:15 | WIN-03-C | Completed | Passed | run 52922558184: 48/48 on the rerun |
| 2026-12-31 07:50:15 | WIN-04 | Completed | Passed | run 52922558184: 75/75 |
| 2026-12-31 07:50:15 | WIN-07 | Completed | Passed | run 52922558184: 46/46 |
| 2026-12-31 07:50:15 | WIN-12 | Completed | Passed | run 52922558184: 13/13 |
| 2026-12-31 07:50:15 | WIN-14 | Completed | Passed | run 52922558184: 18/18 |
| 2026-12-31 07:50:15 | WIN-05-chinese | Completed | Passed | run 52922558184: 13/13; rerun 52925293768: 13/13 |
| 2026-12-31 07:50:15 | WIN-05-droot | Completed | Passed | run 52922558184: 13/13 |
| 2026-12-31 07:50:15 | WIN-05-progfiles | Completed | Passed | run 52922558184: 13/13; rerun 52925293768: 13/13 |
| 2026-12-31 07:50:15 | WIN-05-proposed | Completed | Passed | run 52922558184: 13/13 |
| 2026-12-31 07:50:15 | WIN-09-granted | Completed | Passed | run 52924166230: 34/34 |
| 2026-12-31 07:50:15 | WIN-10-byhand | Completed | Passed | run 52924166230: 12/12 |
| 2026-12-31 07:50:15 | WIN-10-elsewhere | Completed | Passed | run 52924166230: 5/5 |
| 2026-12-31 07:50:15 | WIN-10-both | Completed | Passed | run 52924166230: 18/18, includes WIN-15 |
| 2026-12-31 07:50:15 | WIN-15 | Completed | Passed | run 52924166230: inside WIN-10-both |
| 2026-12-31 07:50:15 | WIN-11 | Completed | Passed | run 52924166230: 34/34 |
| 2026-12-31 07:50:15 | WIN-13-machine | Completed | Passed | run 52924166230: 31/31 |
| 2026-12-31 07:50:15 | WIN-16-new | Completed | Passed | run 52922558184: 2 of 40 silent installs crashed (System.dll) |
| 2026-12-31 07:50:15 | WIN-16-released | Completed | Passed | run 52922558184: 1 of 40 crashed the same way (released 1.5.22) |
| 2026-12-31 07:50:15 | WIN-02-D | Completed | Failed | run 52922558184: 30/35; only the last reinstall failed, installer start crash, old harness did not retry; rerun |
| 2026-12-31 07:50:15 | WIN-02-D | Started |  | run on harness 851d919 |
| 2026-12-31 07:50:15 | WIN-09-refused | Started |  | run on harness 851d919 |
| 2026-12-31 07:54:53 | WIN-02-C | Completed | Passed | run 52922558184: 36/36 |
| 2026-12-31 07:54:53 | WIN-09-refused | Completed | Passed | run 52926396413: 10/10 with a real click on No |
| 2026-12-31 08:14:33 | WIN-02-D | Completed | Passed | run 52926396413: 35/35 |
| 2026-12-31 08:22:56 | WIN-09-asked | Started |  | first attempt 52927185868 cancelled after 17 min; rerun 52929570999 |
| 2026-12-31 08:22:56 | WIN-09-asked | Completed | Passed | run 52929570999: 36/36, Yes clicked at both updates |
