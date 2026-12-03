# API/E2E Test Progress

Your own progress log while tests run. Only rows are added; earlier rows are never changed.

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md` (Planned Cases, same case IDs)

| Time (UTC) | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-03T10:41:37Z | — | Checkpoint | — | Investigation written (api-e2e-coverage-investigation.md). Next: build server, WEB-01/02 typecheck+specs, SRV-01. Env: Linux arm64, root container, Node 22; HEAD 8c81c0bd0e (source = 2dc8260453). |
| 2026-12-03T10:42:30Z | SRV-01 | Started | — | existing application-listing.e2e.test.ts on the fresh build (evidence/API-SRV-01-listing-e2e.log) |
| 2026-12-03T10:42:58Z | SRV-01 | Completed | Pass | 9 passed in 21 s on a fresh build (evidence/API-SRV-01-listing-e2e.log) |
| 2026-12-03T10:43:05Z | WEB-01 | Started | — | pnpm -C autobyteus-web typecheck (evidence/API-WEB-01-typecheck-web.log). WEB-02 becomes Reused IMP-22: it ran at 94ca435779, the commit that changed ApplicationsManager.spec.ts |
| 2026-12-03T10:46:07Z | WEB-01 | Completed | Pass | production errors 0; test-file errors 85 in 35 files (baseline 85 in 35) (evidence/API-WEB-01-typecheck-web.log) |
| 2026-12-03T10:47:49Z | API-46-10…18 | Started | — | new application-listing-lifecycle.e2e.test.ts (first run; shapes of the note query results unverified) |
| 2026-12-03T11:01:44Z | API-46-10 | Completed | Pass | first run: phone and made-up credential refused on 8 operations + upload; owner Update then works. API-46-11,12,15,17 failed on my packagesLeft helper (platform/listing dirs are normal); API-46-13 Remove on a not-yet-installed package is refused as APPLICATION_PACKAGE_REFUSED (decided before busy: correct); API-46-14, 16, 18 timed out at 240 s: investigating a possible hang |
| 2026-12-03T11:02:18Z | API-46-11..18 | Checkpoint | — | the 240 s timeouts were my harness: a failed case left the publisher holding downloads; Publisher.reset() added. Rerunning the whole file (evidence/API-46-lifecycle-run2.log) |
| 2026-12-03T11:06:06Z | API-46-18 | Completed | Pass | after mapping apps by packageId (my test bug fixed); API-46-10…18: 9 of 9 green across runs |
| 2026-12-03T11:06:06Z | BRW-01..04 | Started | — | pnpm -C autobyteus-web test:e2e:application-listing -- --output-dir=/tmp/api46-probe/run1 (probe extended with soft checks) |
| 2026-12-03T11:08:00Z | BRW-01..04 | Checkpoint | — | run1 crashed in playwright (ERR_STRING_TOO_LONG: a 100 MiB zero-filled body is a 600 MB JSON string in the driver) after LST-16 and BRW-01 screenshots; file content changed to non-zero bytes; rerun as run2 |
| 2026-12-03T11:12:00Z | BRW-01..04 | Checkpoint | — | run1's crash orphaned its node, Nuxt dev server and temp root (mine, started 11:06, removed); run2 failed at frontend start because of the orphan; run3 starting |
| 2026-12-03T11:13:44Z | BRW-01..04 | Completed | Fail | run3: all LST-01..08c and BRW-02/03/04 pass; BRW-01a FAILS: the installed card's buttons are ["Remove"], no Open (F-1 confirmed); BRW-01b pass (app in Applications, setup page opens); BRW-02 shows "The package file is larger than 100 MiB." (H-2 disproved); evidence/API-BRW-01-04-browser-probe/ |
| 2026-12-03T11:13:49Z | API-46-10…19 | Started | — | final whole-file run of application-listing-lifecycle.e2e.test.ts incl. new API-46-19 (evidence/API-46-lifecycle-final.log) |
| 2026-12-03T11:19:33Z | API-46-10…19 | Completed | Pass | 10 passed in 202 s (evidence/API-46-lifecycle-final.log); committed 789a2aba11 |
| 2026-12-03T11:19:33Z | REL-01 | Started | — | pnpm -C applications/brief-studio build (autobyteus-app pack), then the documented tar, check-listing, sign-listing (workflow commands), publisher, node |
| 2026-12-03T11:21:16Z | REL-01 | Checkpoint | — | autobyteus-app is not linked in this worktree's brief-studio (no .bin): packed with node autobyteus-application-devkit/dist/cli.js pack (exit 0, importable package 244K). Driver probes/api-release-emulation.mjs written; running |
| 2026-12-03T11:23:52Z | REL-01 | Checkpoint | — | run2: REL-01b..l pass (check job steps, release job steps with the stand-in gh, node verifies/installs/updates, stranger key UNVERIFIED, file install, built-in source UNREACHABLE/404); the documented tar of the real devkit output also holds ./README.md at its root (docs say exactly one folder; node and check accept it): noted for the report; final run3 |
| 2026-12-03T11:25:00Z | REL-01 | Completed | Pass | run3 (probes/api-release-emulation.mjs, evidence/API-REL-01-release-emulation/: result.json, run.log, gh-calls.log): REL-01a..l all pass; scanned for credentials: none (key folder is deleted by the script). Note REL-01a: the documented tar of real devkit output also holds ./README.md (docs say exactly one folder) |
| 2026-12-03T11:26:00Z | EXT-01 | Started | — | extension catalog built-node E2E through the shared distribution code (dev catalog override via the harness) |
| 2026-12-03T11:31:00Z | EXT-01 | Completed | Pass | new tests/e2e/extensions/extension-signed-catalog.e2e.test.ts, 7 passed in 16 s on the built node with a dev catalog override (evidence/API-EXT-01-extension-signed-catalog.log): unreachable/unverified, verified list with platform/contract markers, Install, Update, restart, checksum and `..` refusals with the page's messages, Remove. rawArchive moved from the lifecycle test into listing-harness.ts (lifecycle rerun needed) |
| 2026-12-03T11:45:00Z | SRV-01, API-46-10…19 | Completed | Pass | rerun after the harness change (rawArchive shared) and a row-typing fix: application-listing.e2e 9 passed; lifecycle 10 passed (evidence/API-SRV-01-listing-e2e.log, API-46-lifecycle-final.log); server typecheck PASS, 969 test-file errors = baseline 969 (evidence/API-EXT-02-typecheck-server.log) |
