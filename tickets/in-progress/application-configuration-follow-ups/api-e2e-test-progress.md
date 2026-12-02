# API/E2E Test Progress

Your own progress log while tests run. Read it first whenever you pick the run back up.

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: `api-e2e-coverage-investigation.md` Planned Cases (same case IDs)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 22:06 | API-20 | Started |  | Electron Linux build in the background: /root/.autobyteus-e2e/a39/build-electron.sh, log /root/.autobyteus-e2e/a39/build-electron.log (commit 578523e59c) |
| 22:12 | API-20 | Checkpoint | Pass (build) | Electron Linux arm64 build finished, BUILD_EXIT=0, unpacked + AppImage; log copied to evidence/API-20-electron-build.log |
| 22:21 | API-10 | Checkpoint |  | wrote autobyteus-server-ts/tests/e2e/applications/application-page-isolation.e2e.test.ts (not yet run) |
| 22:21 | API-11 | Checkpoint |  | wrote autobyteus-web/tests/e2e/application-page-isolation-probe.mjs + package.json script (not yet run) |
| 22:21 | API-20 | Checkpoint |  | Electron instance starts as uid 20391 in own Xvnc :187 (sandbox on); CDP attach works; credential captured via request.allHeaders(); fake LM Studio model works; findings: Applications is off by default (ENABLE_APPLICATIONS), Socratic quarantined without Codex sign-in (pre-existing, setup page cannot load), devkit has no credential support (pre-existing) |
| 22:45 | API-20..24 | Checkpoint | Pass (dev runs) | desktop probe (probes/API-desktop-probe.mjs) passed all 8 cases in a dev run; token collection widened (maintained apps' tokens) — final evidence run follows; platform restart at 22:42 stopped nothing needed (Xvnc :187 alive) |
| 22:46 | API-20 | Completed | Pass | final desktop run on 578523e59c in real Electron 42/Chrome 148 as uid 20391: trigger 1 (Origin null) and trigger 2 (owner credential attached) confirmed; evidence/API-20-24-desktop-result.log |
| 22:46 | API-21 | Completed | Pass | page refused node APIs; node refused the same with Origin null + owner credential; app A->B 404; guessed token 404 |
| 22:46 | API-21-top-level | Completed | Pass | entry URL as the Studio window's top-level document: origin null, no storage, node APIs unreadable |
| 22:46 | API-22 | Completed | Pass | Brief Studio, Socratic Math Teacher (bundles byte-identical to the maintained build, imported through devkit dev --host studio) and the fixture's WebSocket route work |
| 22:46 | API-23 | Completed | Pass | previewed HTML (HtmlPreviewer shape) refused on node APIs, sockets and the page routes without the token |
| 22:46 | API-24 | Completed | Pass | reload, removal, re-import, node restart (old path 404, new token), re-entry; log search: 5 tokens, 114 files, 0 hits, 14/14 [BriefStudio] source= lines redacted |
| 22:46 | API-25 | Completed | Pass (with a finding) | devkit dev --host studio ran for both maintained projects with the owner credential attached below it; the devkit has no credential option, so unmodified it is refused 401 by any node (pre-existing) |
| 23:16 | API-23-extension | Completed | Pass | planted test-owned extension page in Electron: origin null, blocked by its CSP (4 violations), no request reached the node |
| 23:16 | API-04 | Completed | Pass | whole test:integration: 96 files passed, 20 gated skipped, 549 tests passed |
| 23:16 | API-10 | Completed | Pass | 8/8; negative controls M1 and M2 fail 2 cases each as required, dist restored |
| 23:16 | API-11 | Completed | Pass | durable web probe passed |
| 23:16 | API-02..06, API-12 | Completed | Pass | unit/arch 92, web specs 137, guards, electron spec 6, codegen current, server E2E 57 passed + NAS-07/29 container failures, configuration probe |
| 23:16 | ROUND | Completed | Pass | report, revision record, follow-ups written; test-owned data and display removed |
| 08:59 | ROUND B | Started | | Round B (API-REV-002): investigation updated; builds done (server test:integration:prepare, devkit); repository runner repo-suite-b.sh running (typecheck, devkit tests, unit subset, web, whole integration, server E2E subset); new tests written: devkit terminal test, API-31 E2E case, header probe; load probe written |
| 09:51 | API-B01..B05 | Completed | Pass | typechecks (969/85 = baseline), devkit 28/28, server unit+arch 51 files/305, web specs 45 files/201 (after removing my stale Round A build output, FU-005), guards, whole integration 97 files/556 tests, E2E subset (3 failures: API-31 test count fixed; E-002/E-004 container; gated shutdown E2E zombie, FU-009) |
| 09:51 | API-B12 | Completed | Pass | API-29 + new API-31 (14/14) |
| 09:51 | API-B13 | Completed | Pass | header probe, 3 apps x en/zh-CN x 2 surfaces + loading, no page errors |
| 09:51 | API-B10 | Completed | Fail | pseudo-terminal: typing/Backspace/Ctrl-C/empty pass; arrow, Delete, Ctrl-D, Ctrl-U corrupt the secret (F-1) |
| 09:51 | API-B11 | Completed | Fail | host under write load: busy 8/146 under load (7/110 with a person's pauses), idle 0/17, no orphan vault entry, host unaffected (F-2) |
| 09:51 | ROUND B | Completed | Fail | F-1 Local Fix, F-2 Design Impact for the Solution Designer; reports, revision record API-REV-002, follow-ups FU-008/FU-009 written |
