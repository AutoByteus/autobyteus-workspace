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
| 21:20 | ROUND B RERUN | Started | | API-REV-003 for CRR-007 / IR-005 (code 171048d178): the delta read (25 files); plan at the top of the investigation; builds done; repository runner started; terminal, lock-wait, header and load tests extended |
| 21:25 | API-B01..B05 | Completed | Pass (3 outside the change) | typechecks at baseline; server units 419 pass (2 Socratic jsdom files fail at import: FU-011); web 45 files / 215 tests, guards; whole integration 97 files / 556 tests; E2E subset 43 pass, E-002/E-004 fail as root (FU-010); gated shutdown E2E fails (FU-009); all three run on the base `9cd1281f13`: identical |
| 21:26 | API-B10-wait | Completed | Pass | lock-wait file 2 of 2; negative control (wait removed from built server) 0 of 2, dist restored and diffed |
| 21:28 | API-B11 | Completed | Pass | unchanged load probe 163 commands, 0 busy, 0 host busy lines; holds on the fixed build 0 failed calls (max wait 1,641 ms), on the base build 117; Electron 42 Node 24.19.0 honours the wait |
| 21:29 | API-B13 | Completed | Pass | header probe: card pill, entry gate, starting canvas, loading; settings-only, slots-only, both; en and zh-CN; no page errors; FU-008 resolved |
| 21:30 | API-B10 | Checkpoint | Pass (23 of 23) | the 8 old cases and 15 new exact-value cases pass: F-1 verified fixed |
| 21:31 | API-B10 | Completed | Fail | 5 new bare-Escape cases red (22-26): `abc`+Esc+`de` saves `abce`; Esc first drops a character; `Ocd` and `[x` swallowed; Esc then Enter does not end the line. FU-012 first filed, then taken into this ticket by the Solution Designer: F-3 `Local Fix` |
| 21:32 | ROUND B RERUN | Completed | Fail | report, revision record API-REV-003, follow-ups FU-010/011 (urgent, sent) and FU-012 (taken in); hand off to `/code_reviewer` (failure-origin review) |
| 21:44 | ROUND B RERUN 2 | Started | | API-REV-004 for CRR-009 / IR-006 (code 421cc837a6, HEAD 012edc4ef5): the delta is `hidden-line-editor.ts` and its unit test only; devkit rebuilt (`pnpm build`, same output as the implementation's) |
| 21:46 | API-B10 | Completed | Pass | the whole terminal file in the real pseudo-terminal: 28 of 28; the five bare-Escape cases (22-26) that were red are green; evidence/B-rerun2-10-terminal-tests.log |
| 21:48 | API-B10-explore | Completed | Pass | throwaway exploration of eleven more reflex keys (ESC ESC, Alt-Enter, a 2000-character paste, split paste markers, Esc then Backspace / Ctrl-U / arrow / Ctrl-C, ESC split from `[`): all as intended; the throwaway test deleted; evidence/B-rerun2-10-reflex-key-exploration.log |
| 21:53 | API-B02 | Completed | Pass | whole devkit script on this commit: 68 of 68, 0 skipped (the lock-wait file and the editor's unit tests included); evidence/B-rerun2-02-devkit-tests.log |
| 21:55 | ROUND B RERUN 2 | Completed | Pass | report, revision record API-REV-004, FU-012 resolved; hand off to `/code_reviewer` for test-code review of the three durable files |
| 22:05 | ROUND B RERUN 3 | Started | | API-REV-005 for CRR-010 (test-code review Fail): TR-001 (four stale loose cases in the terminal test) and TR-002 (the lock-wait case compared two runs); product code untouched (421cc837a6) |
| 22:09 | API-B10-wait | Completed | Pass | lock-wait case 2 now measures inside the locked run: 2 of 2; the command refused 5209 ms after its data dir was open (bound 5000); evidence/B-rerun3-10-lock-wait-tests.log |
| 22:12 | API-B10-wait | Completed | Pass (negative control) | with the wait removed from the built server: 0 of 2; the command refused 30 ms after its data dir was open; dist restored and diffed identical; evidence/B-rerun3-10-lock-wait-negative-control.log |
| 22:16 | API-B10 | Completed | Pass | terminal file without the four loose cases: 24 of 24; evidence/B-rerun3-10-terminal-tests.log |
| 22:17 | ROUND B RERUN 3 | Completed | Pass | report, revision record API-REV-005 written; the two changed files go back to `/code_reviewer` |

| 23:20 | ROUND B RERUN 4 | Started | | merged base (`6a7f979178`), `config` through the engine boundary; plan in the investigation's rerun 4 part (four groups) |
| 23:34 | API-B02-devkit | Completed | Pass | devkit plain gate 99 of 99; evidence/B-rerun4-02-devkit-plain-gate.log |
| 23:35 | API-B10 / B10-wait | Completed | Pass | `test:engine-config` 32 of 32 (the command refused 5107 ms after its data dir was open); evidence/B-rerun4-10-engine-config-gate.log |
| 23:37 | API-B20 | Completed | Pass | scenario script 18 of 18 against the built server folder (stdout only the command's lines, secret in no argv/environ of the devkit and the runner, unknown action refused before any write, one database per APP_ENV); evidence/B-rerun4-20-engine-config-scenarios.log |
| 23:54 | API-B11 | Completed | Pass | load probe through the engine, 3 samples: 252 commands, 0 busy, 0 other, host busy lines 0; evidence/B-rerun4-11-config-load-probe.log |
| 00:00 | API-B02 | Completed | Pass (1 on base) | server unit/architecture 77 files, 434 pass, 1 fails: FU-013, fails on the base alone; evidence/B-rerun4-04-server-unit-architecture.log |
| 00:04 | API-B04 | Completed | Pass | whole integration 96 files / 548 tests (the base deleted a 6-test file); evidence/B-rerun4-05-server-integration-suite.log |
| 00:10 | API-B05 | Completed | Pass (2 on base) | E2E subset 9 files, 62 pass; E-002 and E-004 fail as root (FU-010), the same two on the base; evidence/B-rerun4-06-server-e2e-subset.log, B-rerun4-30-failures-on-base.log |
| 00:15 | API-B21 | Completed | Pass | older engine (`76049d5fe1`, no configure export): refusal before any prompt on a pty and piped, list/set/clear refused alike, nothing stored, `validate` passes: 6 of 6; evidence/B-rerun4-21-older-engine.log |
| 00:22 | API-B22 | Completed | Pass | packaged Linux installation (AppImage extracted, Rule 13): 15 of 15 (list, set by kind, hidden prompt, piped secret behind a lock with both processes scanned, clear, busy line after 5153 ms); first run failed one check on a wrong column width in my own script, fixed and rerun; evidence/B-rerun4-22-installation-config.log |
| 00:24 | API-B23 | Completed | Pass (negative control) | update-kind integration case 8 of 8; with the removal off 3 fail; file restored clean; evidence/B-rerun4-23-update-kind-ac010.log |
| 00:26 | API-B03, B13, B14 | Completed | Pass | web specs 44 files / 215 tests and guards; header probe; page-isolation probe; evidence/B-rerun4-03-…, -13-…, -14-… |
| 00:35 | FU-015 | Checkpoint | | the base's engine tests leave `abx-*` temp folders (non-urgent row); `application-config-engine.test.mjs` has the same flaw (non-blocking note to the code reviewer) |
| 00:40 | ROUND B RERUN 4 | Completed | Pass | report, revision record API-REV-006 written; cleanup done (desktop build outputs, extracted installation, base worktree); to `/code_reviewer` for the proportional test-code review |
| 00:45 | API-B20, B21, B22 | Checkpoint | Pass | the repository's secret gate (`gitleaks protect --staged -c .gitleaks.toml`) flagged the four key-shaped synthetic secrets in my two new scripts (generic-api-key); renamed to plain words, gate clean ("no leaks found"); rebuilt the Linux desktop, extracted it, reran B20 18 of 18, B21 installation 15 of 15 (busy line after 5153 ms) and B21 older engine 6 of 6 on the committed scripts; evidence logs replaced; build outputs, extracted folder and base worktree removed again |
