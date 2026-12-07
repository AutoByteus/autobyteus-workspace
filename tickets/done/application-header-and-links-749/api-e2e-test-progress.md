# API/E2E Test Progress — autobyteus-749

My working log while cases run. The result is in `api-e2e-execution-coverage-report.md`.

| Time (UTC+1) | Round | Case | Event | Note |
| --- | --- | --- | --- | --- |
| 10:04 | 1 | — | Investigation written | Clone `/private/tmp/api749/wt` @ `cc8e571e53`, frozen install done; load 96–189 (rule: no heavy run above 20) |
| 10:06 | 1 | API-41 | Evidence decision requested | To `/solution_designer`: desktop Full screen takes over the founder's display |
| 10:20 | 1 | API-41 | Decision received | DEC-005 (b): Accepted Unverified Risk; API-41 not run; FU-749-04 (founder checks in the beta), not a gate |
| 10:15 | 1 | G-02a | Started | server typecheck in wt (load 237.96 153.56 133.70) |
| 10:17 | 1 | G-02a | Completed | Pass: server typecheck 0 production errors; 924 test errors = baseline |
| 10:18 | 1 | G-02b | Completed | Pass: web typecheck 0 production; 85 = baseline |
| 10:19 | 1 | G-01 | Completed | Pass: check:contract-dist (3 tracked contract packages; the application SDK contracts have no tracked dist) |
| 11:03 | 1 | F-01 | Started | fresh-desktop clone; load 137 (the user said to start) |
| 11:09 | 1 | F-01 | Completed | Pass (10:03–10:09 UTC): build:electron:mac --arm64 incl. guards + typecheck PASS; Prisma and terminal runtime verify PASS |
| 11:10 | 1 | F-02 | Started | fresh-sdk clone; load 165 |
| 11:13 | 1 | F-02 | Checkpoint | the job's steps up to the devkit test pass; devkit test 97/2: FU-749-05 (pre-existing; the lookup finds /Applications/AutoByteus.app). Sent to the Solution Designer |
| 11:14 | 1 | F-02 | Checkpoint | rest of the job: release test `# pass 13`, application-sdk:verify OK, verify-packed PASS (pnpm 10.28.2, 11.29.0, 12.26.0; corepack from node's bin, as setup-node provides), npm publish --dry-run PASS with the runner's npm 10.9.8 for the four tarballs (my first try used the publish job's npm 11, which the verify job does not) |
| 11:16 | 1 | FU-749-05 | Started | the Solution Designer: fix it here as a baseline fix (PM, TESTING.md rule 9) |
| 11:24 | 1 | FU-749-05 | Completed | Pass: commit d9e09e49d8; devkit suite 102/102 on this Mac with AutoByteus installed (wt, after building the three SDK packages as the job does) |
| 11:24 | 1 | F-02 | Completed | Pass with the baseline fix: every verify-job step passes; the devkit step with d9e09e49d8 (FU-749-05) |
| 11:19 | 1 | API-10..12 | Started | test:e2e:application-header-and-links (HL-01…15); load 63.48 |
| 11:20 | 1 | API-10..12 | Checkpoint | run 1 (API-10/run): HL-01…08 Pass; HL-09 timed out on "panel closed": after the Links switch saves, Esc does not close the Configure panel |
| 11:23 | 1 | API-10..12 | Checkpoint | cause confirmed in isolation (API-10/focus-check, Chromium 145.0.7632.6): a focused button set `disabled` loses focus to BODY and stays there; Escape never reaches the panel. HL-09 now asserts the focus stays in the panel (product failure, for failure-origin review) |
| 11:35 | 1 | API-10..12 | Checkpoint | temporary copy recording HL-09 and closing with ×: probe defects fixed: HL-10/FM-10 read the icon initials ("CP") as the menu head; the sandbox's own "Blocked opening …/released-newtab" report (HL-13) was counted as an unexpected error and as the host logging a link URL |
| 11:41 | 1 | API-10..12 | Completed | Fail: HL-09 (focus BODY after the switch saves; Esc cannot close the panel). Every other case Pass in API-10/continue (HL-01…08, 10…15, sandbox block 1, no unexpected errors, no link URL logged) |
| 11:31 | 1 | API-20 | Started | test:e2e:application-full-mode; load 108.05 |
| 11:32 | 1 | API-20 | Completed | Pass: FM-01…11 (API-20/run) |
| 11:32 | 1 | API-21 | Started | test:e2e:application-configuration |
| 11:49 | 1 | API-21 | Completed | Pass (API-21/run): API-30a…f with Configure reached through the row ⋯ |
| 11:50 | 1 | API-22 | Checkpoint | try 1 Fail at AC-031 scroll 0 only (two parts and Configure panel, en and zh-CN): probe defect: "room for the row" ignored the part's top padding and the row's margin (sticky cannot lift the row above its containing block's content box; observed bottoms 813 and 542 equal that limit exactly). 749 moved the parts into that band. Probe now measures the limit from the DOM |
| 12:02 | 1 | API-22 | Completed | Pass (API-22/run): every check incl. AC-031 with no problems, en and zh-CN |
| 11:39 | 1 | API-24 | Started | test:e2e:application-page-isolation |
| 11:40 | 1 | API-24 | Completed | Pass (API-24/run): cases a…f and the descriptor |
| 11:40 | 1 | API-23 | Started | workspace-responsive probe via harness scripts/run-workspace-responsive.mjs (own node, imported configuration probe app, own dev server, Playwright Chromium) |
| 11:42 | 1 | API-23 | Completed | Pass (API-23/run): 21 states, 0 failures incl. /applications/:id entered at 700×700; harness 1st try failed on its own GraphQL selection (fixed) |
| 11:42 | 1 | API-30 | Started | server E2E application-owner-actions-and-link-trust |
| 11:42 | 1 | API-30 | Completed | Pass (API-30/run.log): OA-01, LT-01, LT-02 (3/3), receipt written |
| 11:42 | 1 | API-40 | Started | packaged desktop probe, app from F-01 (fresh-desktop) |
| 11:43 | 1 | API-40 | Checkpoint | try 1 Fail at DL-02 "the box": diagnostics (API-40/diag.log): sendInputEvent reaches only the main frame; the app page is an out-of-process frame (file: window, http: page), point = IFRAME, 0 clicks in the frame. Probe defect: in-frame clicks now go through Chromium's input routing (Playwright mouse); box buttons stay native. Also the probe's setApplicationsEnabled mutation lacked a selection (the 400 console error) |
| 11:46 | 1 | API-40 | Checkpoint | try 2: DL-01…06 Pass; the log check expected the full id, main logs it cut to 120 characters (externalLinkIpc.ts, by design). Probe fixed |
| 11:48 | 1 | API-40 | Completed | Pass (API-40/run): DL-01…06, 4 opens = 4 "opened" lines, 2 "refused", no address logged, 0 link-server hits, no console errors |
| 11:45 | 1 | W-01 | Started | test:nuxt --maxWorkers=2; load 23.05 |
| 11:59 | 1 | W-01 | Completed | Pass: 860 files passed, 1 skipped |
| 11:59 | 1 | W-02 | Started | test:electron |
| 12:00 | 1 | W-02 | Completed | Pass on rerun: whole suite 1 failed / 581 passed: PortOwnerInspectorFaults deadline test ENOENT under load (untouched code; FU-749-06); that file alone 11/11 |
| 12:03 | 1 | Round 1 | Completed | Fail (HL-09); report and revision record written; W-03…W-06 next round; routed to /code_reviewer for failure-origin review |
| 12:14 | 2 | setup | Completed | fresh clone of codex/autobyteus-749-api-e2e-r1 + merge of ad01c6a3dd (857cece85c fix, 0f7cb6daf4, CRR-004) = 5a4fb357b7; frozen install |
| 12:15 | 2 | API-10..12 | Started | whole header-and-links probe on 5a4fb357b7 (fix 857cece85c) |
| 12:16 | 2 | API-10..12 | Completed | Pass (API-10/run): HL-01…15; HL-09 focusAfterToggle application-links-ask-switch, inPanel true |
| 12:16 | 2 | W-01a | Started | the two specs that render ApplicationLinksSection |
| 12:17 | 2 | W-01a | Completed | Pass: 2 files, 16 tests |
| 12:17 | 2 | W-03 | Started | server test:unit; load 110 (user: heavy runs one at a time) |
| 12:31 | 2 | W-03 | Completed | Fail: 1 failed / 10043 passed (1190 files): tests/architecture/application-framework-boundaries.test.ts AFB-003 OUTWARD_OWNER_IMPORT: application-package-command-service.ts:25 imports application-orchestration/services/application-link-trust-service (added by 1619dc6c7c, as design SR-007 line 262 says); the rule allows only the catalog-transition seam. Design Impact (preliminary), sent to /code_reviewer |
| 12:31 | 2 | W-04 | Started | test:integration:prepare, test:integration; load 139.23 |
| 12:37 | 2 | W-04 | Completed | Pass on rerun: whole 1 failed / 569 passed: file-system-watcher "INCONCLUSIVE: the watcher saw no change; a fresh fs.watch stream did" (OS dropped events under load, FU-500-06; 749 touches no file-explorer code); that file alone 14/14 |
| 12:36 | 2 | W-05 | Started | pnpm test:e2e under envrun (background) |
| 12:41 | 2 | W-05 | Checkpoint | stopped 3 min in: CR-004's fix (56effce537, SR-010) changes server source; it reruns whole on the new merge |
| 12:40 | 2 | setup | Completed | merged 35f8b1e96a (56effce537, 46622d6546, CRR-006) = 48f3c1124e; follow-ups.md conflict: both sides' rows kept, the Solution Designer's FU-749-05 notes kept |
| 12:41 | 2 | W-03 | Started | rerun on 48f3c1124e; load 95.97 |
| 12:54 | 2 | W-03 | Completed | Pass: 1191 files passed, 5 skipped; 10052 tests passed, 9 skipped (AFB-003 green) |
| 12:54 | 2 | API-30 | Started | rerun on 48f3c1124e |
| 12:54 | 2 | API-30 | Completed | Pass: OA-01, LT-01 (forgotten with the package, now by the catalog transition), LT-02; 3/3 |
| 12:54 | 2 | W-04 | Started | rerun on 48f3c1124e |
| 12:58 | 2 | W-04 | Completed | Pass: 99 files passed, 21 skipped; 570 tests passed, 72 skipped |
| 12:58 | 2 | W-05 | Started | pnpm test:e2e on 48f3c1124e (background); load 106.37 |
| 13:10 | 2 | W-05 | Checkpoint | 25/338 files, no failure. Reason recorded: the whole server E2E suite never completed on any 749 commit (round 1 deferred it; the 12:36 start was stopped), so this is its one run TESTING.md line 187 places for server source, not a rerun for CR-004. User: follow the plan (W-05 whole, W-06) |
| 13:24 | 2 | W-05 | Completed | Pass: 147 files passed, 191 skipped (live-gated `runIf`/`describe.skip` suites, TESTING.md line 47); 674 tests passed, 907 skipped; 1534.7 s. Every application E2E file ran apart from the gated native-tool-search file; the owner-actions file ran 4 tests (LT-03 included) |
| 13:25 | 2 | API-30 (LT-03) | Completed | Pass alone with the receipt: 4/4; LT-03 rows keep links-kept, links-dropped 404, kept `askBeforeOpening:false` |
| 13:25 | 2 | API-30 mutation check | Completed | forget call disabled in the built transition service: LT-01, LT-03 fail (LT-02 by LT-01's leftover row); dist restored from its backup |
| 13:25 | 2 | G-02 | Completed | Pass: server typecheck, production 0, tests 924 = baseline |
| 13:25 | 2 | W-06 | Started | build:mobile-web (13:26), then test:e2e:mobile-shell |
| 14:13 | 2 | W-06 | Checkpoint | about 75 cases run under load about 100; founder asks why the phone runs at all |
| 14:16 | 2 | W-06 | Stopped | founder's decision on my recommendation: the phone shell does not reach 749's code (`pages/mobile.vue` `layout: false`; `MobileRemoteAccessShell.vue:47`); bundle built and loaded, 68 Pass; 9 Fail; leftovers: none, the probe's temp root removed by exact name |
| 14:17 | 2 | W-06 | Started | the 9 failed cases alone (`--cases=`), per reusing-test-results.md "A failure the change did not cause" |
| 14:33 | 2 | W-06 | Completed | the same 9 fail alone; all are desktop-window cases; alpha refuses the desktop's WebSockets `NODE_CREDENTIAL_REQUIRED`; `ws-header-check`: Chrome for Testing 145 drops the extra header on WebSocket upgrades. Environment, not 749 (FU-749-07); TESTING.md rule FU-749-08 |
