# API/E2E Test Progress: autobyteus-782

| Time | Case | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-23 10:50:13 | API-01 | Started |  | fresh-start Linux build (server Docker release path) from a clean clone of 40e3d50efb |
| 2026-12-23 10:54:44 | API-01 | Completed | exit 0 | see /private/tmp/782e-mine/build-linux.log |
| 2026-12-23 10:55:21 | API-01 | Completed | Pass | evidence/API-01-linux-fresh-build.txt |
| 2026-12-23 10:55:21 | API-03 | Started | - | Docker suite with the new data folder case, run with API-04 |
| 2026-12-23 10:58:17 | API-03 | Completed | Pass | evidence/API-03-docker-suite.log; fails without the rule |
| 2026-12-23 10:58:17 | API-04 | Completed | Pass | 4/4 NAS-98 cases on my own build |
| 2026-12-23 10:58:17 | API-13 | Started | - | a refused request's path in the node log (AC-006, QR-001) |
| 2026-12-23 10:58:17 | API-13 | Completed | Fail | 3 warn lines carry the path; evidence/API-03-docker-suite.log |
| 2026-12-23 10:59:28 | API-02 | Started | - | phone-rule server tests on Linux, builder image, user node |
| 2026-12-23 10:59:28 | API-08 | Started | - | PH-01 in the switch suite, same Linux run |
| 2026-12-23 11:08:07 | API-02 | Completed | Pass | 237 tests on Linux as user node; evidence/API-02-linux-server-tests.log |
| 2026-12-23 11:08:07 | API-08 | Completed | Pass | PH-01 passes on Linux; fails when the model route is off the phone list |
| 2026-12-23 11:08:13 | API-05 | Started | - | paired phone on a Docker node: run, files, artifacts, agent-named file, attachments |
| 2026-12-23 11:26:17 | API-05 | Completed | Pass | evidence/API-05-07-docker-phone-journey.json; FU-782-05 seen on base too |
| 2026-12-23 11:26:17 | API-06 | Started | - | node desktop screen on the phone, same journey |
| 2026-12-23 11:26:17 | API-06 | Completed | Pass | connected, View only, 1920x1080 picture; API-06-node-desktop.png |
| 2026-12-23 11:26:17 | API-07 | Started | - | dictation reaching the node, same journey |
| 2026-12-23 11:26:17 | API-07 | Completed | Pass | recording reached the stand-in (32318 bytes), text in composer |
| 2026-12-23 11:26:46 | API-10 | Started | - | fresh-start desktop macOS arm64 build from the clean clone |
| 2026-12-23 11:35:12 | API-10 | Completed | Pass | fresh-start desktop build, prisma and terminal probes; exit 0 |
| 2026-12-23 11:35:12 | API-14 | Started | - | iOS demo phone build (--demo): its coverage check reads the changed list |
| 2026-12-23 11:37:46 | API-14 | Completed | Pass | Demo phone build passes its coverage check (284 compiled operations). |
| 2026-12-23 11:53:39 | API-09 | Started | - | live cases MSP-98, MSP-106, MSP-107 through the test vault |
| 2026-12-23 11:53:39 | API-09 | Completed | Pass | MSP-98 passed; MSP-106/107 passed with a temporary helper fix (FU-782-06); no phone refusal |
| 2026-12-23 11:53:39 | API-12 | Started | - | typecheck, test catalog, diff check, secret scan |
| 2026-12-23 11:56:13 | API-12 | Completed | Pass | typecheck, test catalog, diff check and secret gate pass |
| 2026-12-23 12:07:42 | API-13 | Started | - | round 2: the node-log case against QR-001 of SR-006 |
| 2026-12-23 12:16:10 | API-13 | Completed | Pass | round 2: whole Docker suite 6/6; each faulty copy (path, content) fails its check |
| 2026-12-23 12:16:10 | API-12 | Completed | Pass | round 2: typecheck and test catalog pass |
