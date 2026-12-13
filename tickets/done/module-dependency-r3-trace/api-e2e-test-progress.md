# Test progress · Round 3 · UTC 2026-12-13
| Time | ID | Event | Result | Detail |
|---|---|---|---|---|
| 13:04:06 | API-01 | Started | — | Compare committed inputs and reuse focused evidence |
| 13:04:20 | API-01 | Completed | Pass | No product diff vs IR-001. Reused compiled checks and 177 tests, prepared gates only. |
| 13:04:20 | API-02 | Started | — | Committed ticket mode against current origin/personal |
| 13:04:35 | API-02 | Completed | Pass | 0 new and 0 removed; no finding |
| 13:04:35 | API-03 | Started | — | Stock Work Journal E2E and Memory page heads |
| 13:05:11 | API-03 | Completed | Pass | 5/5, active entry head captured |
| 13:05:11 | API-04 | Started | — | Disposable rebuild control with independent literal records |
| 13:05:36 | API-04 | Completed | Pass | Closed file and raw hashes match, all four entries verified |
| 13:05:36 | API-05 | Started | — | Independent clean gate clone |
| 13:07:36 | API-05 | Checkpoint | — | Candidate detached; clean output and dependency dirs absent. Metadata, frozen install and both typechecks. |
| 13:09:24 | API-05 | Checkpoint | — | S src clean; gate TS2307 in imported Brief Studio client, web check in flight. Compare same S gate on f711865e43 separately. |
| 13:11:45 | API-05 | Checkpoint | — | Candidate W passes at 85/35; isolated same clean S command on base now. |
| 13:13:32 | API-05 | Completed | Fail | S typecheck TS2307 in imported Brief Studio client, identical on base, FU-001. W gate and both metadata checks pass. |
| 13:13:42 | API-06 | Started | — | Independent clean Linux ARM64 workflow clone, build-only. Private loopback. |
| 13:16:07 | API-06 | Checkpoint | — | Hygiene + license + frozen install done; starting workflow blocks after install |
| 13:17:04 | API-06 | Checkpoint | — | 84/84 node units, Go success, web/localization guards clean; build typecheck underway. |
| 13:19:16 | API-06 | Checkpoint | — | Build-only web typecheck production 0, tests at baseline, cross-package clean. Server prep in progress. |
| 13:22:17 | API-06 | Checkpoint | — | Initial build reached pnpm deploy; metadata EAI_AGAIN in private net. Stop owned download attempts and check offline caches before independent repeat. |
| 13:22:46 | API-06 | Checkpoint | — | Isolated deploy preflight with offline public metadata passed; repeat clean job from scratch. |
| 13:25:58 | API-06 | Checkpoint | — | Repeat: fresh clone has no dist after install; 84/84 units, Go and guards passed. |
| 13:28:51 | API-06 | Checkpoint | — | Repeat: stock typecheck, bootstrap, mobile assets complete; pnpm deploy resolved offline, downloaded 0. |
| 13:29:13 | API-06 | Checkpoint | — | Metadata fixed. Isolated electron-rebuild missing Electron 42.11.16 headers, not in Node header cache. Restore matching Electron cache and repeat clean. |
| 13:29:32 | API-06 | Checkpoint | — | Header preflight passed. Third clone with pinned Electron headers, no repo outputs, no extra prebuild. |
| 13:32:41 | API-06 | Checkpoint | — | Third clone SHA verified, no generated apps preloaded, 84/84 units, Go and guards passed. |
| 13:36:15 | API-06 | Checkpoint | — | Third clone stock W gate, server build and smoke, mobile build, offline deploy and Electron native rebuild passed; packaging underway. |
| 13:37:02 | API-06 | Checkpoint | — | Build reached ARM64 AppImage tool fetch. Offline GitHub download blocked; retrieve only the two pinned tools into isolated cache with locked hashes. |
| 13:38:18 | API-06 | Checkpoint | — | Both tool archives and static runtime SHA verified; preflight passed. Repeat job in fourth clean clone with all tools available. |
| 13:42:15 | API-06 | Checkpoint | — | Fourth clone: tool copy created root-owned .cache parent, Nuxt prepare refused. Fix only staging ownership; fresh repeat, no prior outputs. |
| 13:46:27 | API-06 | Checkpoint | — | Fifth clone: correct cache owner + SHA, no workspace dist after install, node 84/84, Go tests and Nuxt prepare passed. |
| 13:50:23 | API-06 | Checkpoint | — | Fifth clone: W typecheck and built S boot smoke clean, offline deploy, native rebuild and Electron packaging reached AppImage. |
| 13:50:38 | API-06 | Completed | Pass | Clean Linux build-only personal AppImage, verification, packaged migrations/startup, package-local imports and exact lines. Docker not tested. |
| 13:51:54 | API-07 | Started | — | Scan branch through primary evidence commit |
| 13:52:10 | API-07 | Completed | Pass | 7 commits through 241f106503, zero findings |
| 18:07:26 | API-05 | Disposition | Out of scope | CRR-001 confirmed FU-001 as pre-existing. Command remains failed. API-REV-002 reuses unchanged evidence; no rerun. |
