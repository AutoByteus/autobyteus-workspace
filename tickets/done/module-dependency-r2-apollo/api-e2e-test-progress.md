# API/E2E test progress · Round 2

Plan: api-e2e-coverage-investigation.md. Cases: api-e2e-execution-coverage-report.md.

| UTC 2026-12-12 | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 19:50:08 | API-01 | Started | — | Compare commits, initial dependency and owner evidence. |
| 19:50:14 | API-01 | Completed | Pass | No changes outside tickets since f625bc712c; 84 readers; only one leaf reachable. |
| 19:50:14 | API-02 | Started | — | Verify isolated Nuxt, typechecks and guards against actual assertions. |
| 19:50:22 | API-02 | Completed | Pass | IMP-16 7028 passed with 3 unrelated skips on 5c8a14e97e (unchanged); typechecks/guards pass. |
| 19:50:22 | API-03 | Started | — | Run required ticket graph under current records commit. |
| 19:52:03 | API-03 | Completed | Pass | 0 added; only plugins ↔ utils removed D1–3; no warnings. |
| 19:52:03 | API-04 | Started | — | Verify private networking and tools; build server then production phone. |
| 19:52:16 | API-04 | Checkpoint | — | Preflight stopped before commands: namespace has inert DOWN tunnel interfaces. Verify only lo UP, no other addresses or external routes. |
| 19:53:15 | API-04 | Checkpoint | — | Private net verified; server built (smoke passed). Building production phone. |
| 19:54:14 | API-04 | Completed | Pass | Both built in ISO. Production phone confirms no demo code. |
| 19:54:14 | API-05 | Started | — | Whole mobile-shell, no filters. /tmp/api98r2/whole.log and whole/mobile-shell-probe.json. |
| 19:56:12 | API-05 | Checkpoint | — | MSP-01 desktop and phone, MSP-15 view windows pass; full suite continuing. |
| 20:01:33 | API-05 | Checkpoint | — | MSP-01/15 pass; 08/16 fail after offline Monaco loader request, diagnosing while whole suite runs. |
| 20:02:42 | API-05 | Checkpoint | — | Exec ended with exit 143 in MSP-102; 22 passed, 2 failed, no cleanup receipt. Checking owned namespace. |
| 20:04:20 | API-05 | Completed | Not Tested | Whole incomplete. 22 pass, 08/16 fail (FU-003). Verified no remaining namespace PIDs; separated tmp root. |
| 20:04:35 | API-05b | Started | — | Whole replacement run, separate session and ISO net. Only Monaco CDN files served from exact local package, passive history responses. /tmp/api98r2/API-05b.log and .rc. |
| 20:08:47 | API-05b | Checkpoint | — | Both history operations returned 200 on phone and desktop within MSP-01. MSP-08 passed with exact assets loaded. |
| 20:13:27 | API-05b | Checkpoint | — | 24 pass including both 08 and 16, no unknown browser errors; MSP-102 in progress. |
| 20:23:40 | API-05b | Checkpoint | — | 40 passed, 0 unknown browser errors; no prior interruption at MSP-102 in this attempt. |
| 20:33:51 | API-05b | Checkpoint | — | 60 completed passes, no unknown browser errors; MSP-85 active. |
| 20:44:00 | API-05b | Checkpoint | — | 76 completed passes, no unknown browser errors; continuing full probe. |
| 20:54:10 | API-05b | Checkpoint | — | 90 completed passes, no unknown browser errors; probe active. |
| 21:04:25 | API-05b | Checkpoint | — | 118 completed passes incl. desktop and phone media, no unknown browser errors; MSP-117 running. |
| 21:15:41 | API-05b | Completed | Fail | Whole 149 executed: 148 pass incl. 08/16, MSP-781-7 fails socket closure; zero unknown browser errors; exit 1. |
| 21:16:21 | API-05c | Started | — | Targeted stock MSP-781-7 only, no CDN helper. Assess current socket events vs stale measurement. |
| 21:19:30 | API-05c | Completed | Pass | Current Echo socket observed; four close signals within 1 ms; 4403 and 403; session cleared at Check. |
| 21:20:53 | API-06 | Started | — | Scan range through 48f774d5d9. |
| 21:21:00 | API-06 | Completed | Pass | Secret scan passed, 14 commits through 48f774d5d9. |
