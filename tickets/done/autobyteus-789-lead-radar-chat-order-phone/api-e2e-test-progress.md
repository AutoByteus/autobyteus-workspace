# API/E2E Test Progress — autobyteus-789

| Time | Case | Event | Note |
| --- | --- | --- | --- |
| 2026-12-12 13:27 | setup | Completed | worktree build Pass (logs/setup-build.log) |
| 2026-12-12 13:28 | API-04 | Started | gated fixture suites red/green |
| 2026-12-12 13:29 | API-04 | Completed | Pass (3 gated files red with '6', green with '7') |
| 2026-12-12 13:37 | API-06 | Started | Lead Radar real-node suite tests/e2e/lead-radar.e2e.test.ts (rewritten + API-789-01..09) |
| 2026-12-12 13:46 | API-06 | Completed | Fail: 22/24 first run; API-789-07 test script fixed (pass on rerun); API-17 fails deterministically: first turn ending before the watch subscribes is never shut down (logs/API-06-*.log, logs/API-17-worker-log-excerpt.txt, logs/PROBE-first-turn-race.log) |
| 2026-12-12 13:46 | API-08 | Started | search-deletion.e2e.test.ts (rewritten + API-789-10) |
| 2026-12-12 13:50 | API-08 | Completed | 6/7; API-80-02 fails: same first-turn race (search never finishes) |
| 2026-12-12 13:50 | API-07 | Started | lead-radar.ui.e2e.test.ts (rewritten + UI-789-01) |
| 2026-12-12 14:15 | API-07 | Completed | Pass 8/8 after test-side fixes: harness credential through the Nuxt dev proxy (sockets were refused NODE_CREDENTIAL_REQUIRED), API-33 rewritten for the current setup page, pills scoped to #detail, UI-789-01 holds Tavily's answer so the running step shows; temporary LR_DEBUG_WS diagnostic removed (logs/API-07-lead-radar-ui.log, screenshots/API-07/) |
| 2026-12-12 14:16 | API-11a | Started | stale phone cases on the rebuilt phone bundle: MSP-07,13,59-74,781-1..8 |
| 2026-12-12 14:25 | API-11a | Completed | 24/26 on first run: MSP-07,13,59-74,781-1,2,5,6,7,8 pass; MSP-781-3 stale (filled the removed inline greeting input; MSP-781-4 failed only because it builds on it): rewritten to the sheet row (toggle, input, Done, the row's value; the key row's value, lock and no tap); MSP-781-3,4 pass (logs/API-11a-*.log, screenshots/API-11a/) |
| 2026-12-12 14:26 | API-05 | Started | new server E2E tests/e2e/applications/application-agent-conversation.e2e.test.ts |
| 2026-12-12 14:40 | API-05 | Completed | Fail 5/7 after test-side fixes (app lookup by local ID; one-shot FAIL_TURN/HOLD markers because the native runtime carries a failed turn's message into the next; CONV-03 moved last and follows the designed FAILED → idle shutdown → reopen path; CONV-06 70 turns, re-reads on expiry like the panel). Product: CONV-06 every earlier page answers 409 HISTORY_PAGE_EXPIRED (mapper.toCursor puts the replay turnGroupId into beforeTurnId; readHistoryByTurns wraps it again, anchor never found); CONV-03 the app stream carries no ERROR for a native failed turn (TURN_STARTED, TURN_COMPLETED only; projector unchanged since base) (logs/API-05-application-agent-conversation.log) |
| 2026-12-12 14:39 | API-09 | Started | upgrade-from-1.1.0.e2e.test.ts: base node a8d348cd22 + published lead-radar-1.1.0.tar.gz → this node + 1.2.0 |
| 2026-12-12 14:42 | API-09 | Completed | Fail (AC-011, design escalation trigger): base node + published 1.1.0 → this node + 1.2.0: old search reads as before (request = target, order, drafts), conversation reads back with the 1.1.0 first message, the chat reopens the same run with its memory, call_tool rank_leads resolves and re-ranks; but the reopened run keeps the 1.1.0 system prompt (no 1.2.0 instructions). Also: the macOS-packed 1.2.0 file is refused by Install from a file (AppleDouble ._ entries; RELEASE.md's tar -tzf check hides them); API-09 used the same package packed with COPYFILE_DISABLE=1 (logs/API-09-*.log) |
| 2026-12-12 14:42 | API-10 | Started | live Codex (package default), Tavily stand-in, sentence request + 3 chat messages |
| 2026-12-12 14:45 | API-10 | Completed | Pass (live Codex, Tavily stand-in): sentence request → done, 6 dated/undated leads, 4 first drafts (one per lead ≥5); chat: newest first → rank_leads; shorter rewrite → rewrite_drafts (pending again, disclosure kept); find 2 more → 6 month-window searches, honest 'no new posts'; second run: oldest first, undated last → rank_leads changed the order; key not in output (logs/API-10-live-codex*.log). AC-011 on Codex not run (waits for the redesign of the restore, API-09) |
| 2026-12-12 16:00 | round 2 | Started | CRR-004 pass (IR-003: AB 42c2c678ee, docs ec3f8d0e0a; Lead Radar ca6e1a3). My worktrees: AB fast-forwarded to ec3f8d0e0a; Lead Radar test commit rebased onto ca6e1a3 (b984dd5) |
| 2026-12-12 16:00 | setup-r2 | Started | scripts/round2-build.sh: frozen install, server build, SDK tarballs packed into Lead Radar .local-sdk, Lead Radar build + package:release |
| 2026-12-12 16:00 | setup-r2 | Completed | exit 0: AB ec3f8d0e0a built; SDK tarballs packed; Lead Radar b984dd5 built, release sha256 54418172… (logs/round2-build.log); the COPYFILE_DISABLE=1 copy for API-09 repacked |
| 2026-12-12 16:01 | API-05 | Started | round 2: CONV-01..07, CONV-03 rewritten (one ERROR end, reads at the ERROR) |
| 2026-12-12 16:03 | API-05 | Completed | Pass 7/7: CONV-06 no expiry (pages 53, 100); CONV-03 events TURN_STARTED/ERROR ×3, every read at the ERROR holds its TURN_FAILURE |
| 2026-12-12 16:03 | API-06 | Started | round 2, real-node suite on Lead Radar b984dd5 |
| 2026-12-12 16:10 | API-06 | Completed | Pass 24/24 (API-17 passes: F-1 resolved) |
| 2026-12-12 16:10 | API-08 | Started | round 2, deletion suite |
| 2026-12-12 16:12 | API-08 | Completed | Pass 7/7 (API-80-02 passes: F-1 resolved) |
| 2026-12-12 16:12 | API-07 | Started | round 2, browser suite; UI-789-01 + five failed chat turns (Known Risk 6) |
| 2026-12-12 16:20 | API-07 | Completed | Pass 8/8 on the second run. The first run: UI-80-02 and API-36 failed on Vite's "504 (Outdated Optimize Dep)" page reload, the dev server re-optimizing after the round-2 install (logs/API-07-lead-radar-ui-run1-vite-reoptimize.log). UI-789-01 + five failed chat turns: each error line shown live and never vanished through the settle (Known Risk 6), five read back after reload |
| 2026-12-12 16:21 | API-09 | Started | round 2, upgrade from the published 1.1.0 (native), instructions asserted |
| 2026-12-12 16:31 | API-09 | Completed | Pass (native): the reopened 1.1.0 run's system prompt holds 1.2.0's "**Another order**" and is not the one 1.1.0 sent: F-3 resolved on native |
| 2026-12-12 16:40 | API-10-fail | Started | live Codex, the slot set to a model Codex refuses (gpt-4o), no chat: the first turn fails (SR-009); search, conversation read and journal inspected |
| 2026-12-12 16:12 | API-10-fail | Completed | gpt-4o: refused at readiness (startSearch 500 "not offered by Codex App Server now"), no turn: not this case's trigger (logs/API-10-codex-failed-turn.log). A synthetic invalid Codex login (CODEX_AUTH): the first turn failed at the provider (401); the search read run_failed with Codex's message; conversation USER_MESSAGE, TURN_FAILURE, ended; journal RUN_STARTED, RUN_FAILED, RUN_TERMINATED idle_shutdown: Pass (logs/API-10-codex-failed-turn-badauth.log) |
| 2026-12-12 16:20 | API-05c | Started | new gated server E2E CONV-C01 (RUN_CODEX_E2E=1): Codex failed turn on the app stream, synthetic invalid login |
| 2026-12-12 16:16 | API-05c | Completed | Pass 1/1 on the second run (CONV-C01: events ["TURN_STARTED","ERROR"], 401 message, nothing after; read at ERROR holds TURN_FAILURE; FAILED, ended; idle shutdown). The first run's assertions on the stream passed; its last journal read met "database is locked" while the node wrote RUN_TERMINATED: test read fixed to wait (logs/API-05c-run1-journal-read-locked.log) |
| 2026-12-12 16:17 | API-10 | Started | round 2, live Codex (package default, real login) search + chat: newest first, shorter rewrite, find 2 more |
| 2026-12-12 16:18 | API-10 | Completed | Pass: live Codex search done (5 leads, 4 drafts); chat: rank_leads (newest first), rewrite_drafts (two sentences + disclosure), find 2 more: 8 month-scoped searches, submit_leads refused once ("Send at least one new lead."), honest reply "No new matching posts…"; key not found in output (logs/API-10-live-codex-chat-r2.log) |
| 2026-12-12 16:24 | API-10u | Started | live Codex upgrade (AC-011 on Codex): base node + published 1.1.0 search on Codex; this node + 1.2.0; chat: oldest first, then ask about "Another order"; CODEX_HOME session files inspected |
| 2026-12-12 16:26 | API-10u | Completed | Pass: 1.1.0 search done on Codex (base node), run TERMINATED; 1.2.0 replaced it on this node (key kept, search reads with request cal.com, 13 entries read back); chat 1: rank_leads with every lead (1.1.0 stored no dates: order unchanged); chat 2 (no tools): the model quoted 1.2.0 agent.md:62 "Another order … call `rank_leads` with every lead's url exactly once, in the order asked." verbatim; same run reopened, one Codex thread (one rollout file) (logs/API-10u-live-codex-upgrade.log) |
| 2026-12-12 16:28 | API-02 | Started | web test:nuxt, 2 workers |
| 2026-12-12 16:31 | API-02 | Completed | Pass: 887 files passed, 1 skipped; 7037 tests passed, 3 skipped (logs/API-02-web-test-nuxt.log) |
| 2026-12-12 16:32 | API-17 | Completed | Docs review: the guide documents contract 7 (AC-014: read, pages, HISTORY_PAGE_EXPIRED, tool events, Turn ends, reopen, interrupt, shutDownIfIdle on FAILED, chat panel). Docs-sync items for delivery: server application_communication_model.md 45-52 (ERROR as the failed turn's one end); the three SDK READMEs list the stream without TOOL_STARTED/TOOL_FINISHED, contracts README:119 says the stream "excludes … tools"; the guide's `ended` gloss "(the run is stopped)" and "RUN_FAILED … outside a turn" are narrower than observed (a failed turn also leaves the binding FAILED with RUN_FAILED, read as ended, input still accepted) |
| 2026-12-12 16:33 | API-05 | Started | rerun with CONV-08 (Known Risk 1 on native: a background task outlives its turn) |
| 2026-12-12 16:36 | API-05 | Checkpoint | first rerun 7/8: CONV-08 (then asserting a notice turn after the task's end) timed out; diagnostics: task started (pid, running), turn-end shutDownIfIdle false (correct), no turn after its end, a later shutDownIfIdle true; same without the turn-end check; BGT-01 standalone woken on this build; base a8d348cd22 app-bound probe: no notice turn either (pre-existing). Known Risk 1 sent to the Solution Designer (design_impact message), FU-007 added. CONV-08 rewritten to the approved part (false while running, true after its end; the turn printed, not asserted) |
| 2026-12-12 16:39 | API-05 | Completed | Pass 8/8 (CONV-01..08; CONV-08 prints no turn after the task's end: ["TURN_STARTED","TURN_COMPLETED"], 2 model requests) (logs/API-05-conversation-r2-final.log) |
| 2026-12-12 16:40 | API-11p | Started | new Lead Radar PHONE-789-01 (paired phone, chat sheet) |
| 2026-12-12 16:44 | DEC-018 | Received | Solution Designer: Known Risk 1 stays follow-up FU-007 (normal); report "materialized on native app-bound runs, pre-existing, Lead Radar unaffected; accepted by DEC-018; FU-007"; commit DEC-018 row and SR-010 with the round |
| 2026-12-12 16:46 | API-11p | Completed | Pass on the third run: PHONE-789-01 (paired phone 390 px, Lead Radar from Applications; sheet half 462 px full width at the bottom, tall on typing, reply streams with leads unchanged, Show → peek 68 px with the new lead above, tap → half, live re-rank, handle, close; no sideways scroll). Runs 1–2 were my script's error (two drafts for three leads scoring ≥5: the search correctly ended `incomplete`) (logs/API-11p-*.log, screenshots/API-11p/) |
| 2026-12-12 16:47 | API-11c | Started | MSP-789-1, MSP-789-2 alone (phone Configure, Lead Radar's fields and another app) |
| 2026-12-12 16:49 | API-11c | Completed | Pass: MSP-789-1, MSP-789-2 (labels 1 line at 390, none cut at 360; help as written; All 9 → 7 of 9; choice sheet; focused bordered field; 30 refused at the setting "Maximum leads per search must be at most 20."; owner reads every saved change, 30 never stored; another app the same rows) (logs/API-11c-*.log/json, screenshots/API-11c/). Then the Configure screenshot step waits for the agent rows (its 390 shot showed "Loading…" above the settings) |
| 2026-12-12 16:50 | API-11 | Started | whole phone probe (test:e2e:mobile-shell, MSP-789 included) |
| 2026-12-12 17:12 | API-11 | Checkpoint | Runtime handover stopped the probe during MSP-84; 59 passed. Resume all uncompleted IDs in a fresh stack. |
| 2026-12-12 17:12 | API-13 | Started | CONV-C02, one live Claude case, temporary HOME and test vault; native control BGT-01 in API-13-native-bgt-01-standalone.log |
| 2026-12-12 17:13 | API-13 | Completed | Pass CONV-C02, real haiku turn starts background command, ATTACHED and false at first end, autonomous turn returns marker, idle shutdown true and journal idle_shutdown. |
| 2026-12-12 17:13 | API-14 | Started | Two real npm workflow checks (runner and publish npm) against stand-in, fresh clone 99b2ee8482. |
| 2026-12-12 17:14 | API-14 | Checkpoint | 11/11 x2 with npm 10.9.8 and 11.21.3 in fresh clone 99b2ee8482. Starting its frozen install (SDK only proof, separate from desktop). |
| 2026-12-12 17:15 | API-14 | Checkpoint | Frozen install exited 0; SDK package-specific sequential verify from fresh clone, no desktop build products. |
| 2026-12-12 17:16 | API-14 | Checkpoint | Stale Devkit assertion detected at line 91 in the fresh run: expects 6, gets 7. Both expectations belong to contract 7, replacing both and rerunning on fresh clone. |
| 2026-12-12 17:16 | API-14 | Started | Correction committed 2f53131bcc. Fresh verification starting from a second clean clone, 3be7e2db06. |
| 2026-12-12 17:17 | API-18 | Started | Lead Radar test typecheck on f8313b9 before clean CI gate. |
| 2026-12-12 17:17 | API-18 | Checkpoint | Lead Radar typecheck exit 0. Check contract dist and server typecheck for added tests. |
| 2026-12-12 17:19 | API-18 | Completed | PASS: contract dist all three tracked packages; server production 0, tests same baseline 869/283; LR tsc exit 0. |
| 2026-12-12 17:19 | API-14 | Checkpoint | 2nd clone Devkit 102/102. Local corepack 0.34.0 tried nonexistent pnpm 12 bin/pnpm.cjs outside workspace. Reproduce CI pnpm 10.28.2 directly plus current compatible corepack for explicitly selected pnpm 11 and latest. |
| 2026-12-12 17:20 | API-14 | Completed | Pass locally. SDK 3be7e2db06 fresh clone: tests+verify, then standalone pnpm 10.28.2 and new Corepack 0.37.0 cache; starters npm, pnpm 10/11/12; all four publish dry runs. No GitHub verify receipt yet. |
| 2026-12-12 17:20 | API-16 | Started | Lead Radar f8313b9 fresh clone plus fresh-packed SDKs as specified until publication. CI steps and file checks, COPYFILE_DISABLE=1 for FU-005. |
| 2026-12-12 17:21 | API-16 | Checkpoint | Lead Radar fresh CI passes with supplied SDK tgzs. 254 passed, 41 gated; validation, secret gate, checksum, tar inspection OK. Now built-in apps. |
| 2026-12-12 17:21 | API-16 | Completed | All three built-ins pack and validate against IR-003. LR CI pass w/ local dependency substitution and COPYFILE_DISABLE=1. |
| 2026-12-12 17:21 | API-14e | Started | Devkit engine-config explicit files on already built server and SDK. |
| 2026-12-12 17:22 | API-14e | Checkpoint | Stale AGY test host: signed-out agy in empty HOME refuses the configuration-probe team at startup (774). Following assertion depends on the prior set while running. Use scripted AGY CLI in command and terminal startHost only; rerun both. |
| 2026-12-12 17:24 | API-03 | Started | Whole server E2E via repository script on 8449f8823e, env -i; load 16.86. |
| 2026-12-12 17:24 | API-14e | Checkpoint | Terminal host now starts; original test 31 PTY driver writes zero bytes to the exited CLI after its success sentinel (EIO reproduced by API-14e-pty-control.log). Skip only empty writes, retain sentinel and saved-value assertions. |
| 2026-12-12 17:39 | API-03 | Checkpoint | 87 file result/skip markers; root suite remains active. |
| 2026-12-12 17:59 | API-03 | Checkpoint | 265 file result/skip markers; root suite remains active. |
| 2026-12-12 18:05 | API-03 | Completed | Pass: 713 passed, 979 skipped; 156 files passed 200 skipped; 2439 s. |
| 2026-12-12 18:05 | API-14e | Started | Narrow rerun of both affected files only, serial. |
| 2026-12-12 18:06 | API-14e | Completed | 28/28 in both corrected files; export and lock checks (5) passed in first run. Standalone CLI real engine config now covered. |
| 2026-12-12 18:06 | API-12 | Started | AC-013. Single-target Android debug APK setup with one worker; own API 35 emulator. |
| 2026-12-12 18:10 | API-12 | Checkpoint | Android wrapper PASS on own API 35 390x844 device (390x792 content); both apps, steps, refused 30, Save after 10, no overflow. First method Playwright Browser.setDownloadBehavior not supported in WebView; raw CDP touch actions on same paired device. |
| 2026-12-12 18:20 | API-12 | Checkpoint | iOS Simulator 390×844: pairing, Configure and Save, both apps passed; immediate return to kept Lead Radar page still shows old settings summary. Inspect persistence separately. |
| 2026-12-12 18:21 | API-12 | Completed | Device Save persisted: owner GET after restart confirms both professional, Ryan and 7 or 8 sites respectively. The kept app can briefly show prior settings until focus, not a save failure (FU-008). Own AVD and simulator deleted. |
| 2026-12-12 18:21 | API-11 | Started | Narrow restart for the interrupted MSP-84 case (peer Stop) and associated delivery group 85..88, as machine is busy. |
| 2026-12-12 18:25 | API-11 | Checkpoint | MSP-84 peer Stop passed on fresh start; MSP-85 next. |
| 2026-12-12 18:26 | API-11 | Checkpoint | MSP-84..88 passed (API-11-send.log), 64/154. |
| 2026-12-12 18:26 | API-10s | Started | Narrow AC-005 negative case, one phone on one node, restart signed out of original runtime (not the same as a failed inference). |
| 2026-12-12 18:27 | API-10s | Completed | Pass: Codex search returned 6 leads. After moving new work to native and restarting with no Codex login the original search's phone chat says Codex App Server isn't signed in and where to sign in; all leads unchanged. |
| 2026-12-12 18:27 | API-11 | Checkpoint | Narrow application module from remaining whole-probe IDs as machine is busy (MSP-781 and MSP-789). |
| 2026-12-12 18:31 | API-11 | Checkpoint | Applications group 10/10 pass. 74 passed; first log confirms MSP-98, 106, 107 skipped by documented live-model gates, so 77 standard cases remain. |
| 2026-12-12 18:31 | API-11 | Checkpoint | Narrow desktop org, team recovery, peer and credential group, remaining cases on primary server pair. |
| 2026-12-12 18:38 | API-11 | Checkpoint | Extra primary-stack IDs 11/11 pass, MSP-684-1 through 32; 85 passed, 3 skipped, 66 left. |
| 2026-12-12 18:38 | API-10n | Started | One live native agent (gpt-5.4-mini on the LM Studio-compatible transport). Use read-only test vault for inference outside the node, writable artificial app config on node; no 32GB local load. |
| 2026-12-12 18:38 | API-10n | Checkpoint | Transport received HTTP 400, need provider code and parameter, not a successful live search. |
| 2026-12-12 18:39 | API-10n | Checkpoint | Provider reports function tools require reasoning_effort=none on this transport, adjusting test adapter. Request tool list includes native run_bash beyond package toolNames; verify DEC-018 premise. |
| 2026-12-12 18:40 | API-10n | Checkpoint | Live native agent delivered 400-day-old post lr0003, then ended without drafts. AC-004 contrary to Codex sample. Reproduce with date and tool diagnostics; first check against effective model input. |
| 2026-12-12 18:40 | API-10n | Checkpoint | Second search finishes, 5 drafts; the 400-day-old post is again included. First model input has age rule but no date. Run separate control with date supplied in request; inspect whether follow-up text arrives. |
| 2026-12-12 18:41 | API-10n | Checkpoint | Even dated control includes lr0003 (2025-11-07 on 2026-12-12). Both completed searches also accepted chat with no tool activity. Capture model stream counts to distinguish model choice vs lost event. |
| 2026-12-12 18:42 | API-10n | Checkpoint | Third ordinary native search again delivered stale post. Question answered (422 characters); best-fit and rewrite inputs reached model but stream returned stop with 0 characters and no calls. Check explicitly different order; diagnostic-only replay of identical model input without unqualified terminal tool instruction. |
| 2026-12-12 18:43 | API-10n | Completed | Fail F-5 (AC-004) and F-6 (AC-003/007). All five runs delivered lr0003, including 4 completed searches. Reverse request and draft change caused empty model outputs with no calls. Diagnostic-only replays scoped two stop phrases to the launch turn: tool selection returned both times. |
| 2026-12-12 18:43 | API-13 | Checkpoint | Solution Designer corrected DEC-018/FU-007 on premise check: native has run_bash; no supported Lead Radar task depends on a background shell. Out of scope decision stands. |
| 2026-12-12 18:44 | API-11 | Checkpoint | 85 unique IDs passed, 3 live gates skipped per suite, 66 Next Round per API-11-remaining.log (whole probe not passed). Keep completed evidence and resume after F-5/F-6 review when shared load permits. |
| 2026-12-12 18:44 | API-15 | Checkpoint | Clean 927801d105 clone prepared; not installed or built. Heavy build Next Round on final revision following live failures and sustained load above 20, TESTING.md. |
| 2026-12-12 18:45 | API-10n | Checkpoint | Founder clarification supersedes F-5 product classification: 400-day post despite instructions is model behavior, not an app issue. Do not filter or gate on it. Requested decision record. F-6 is separate: two stop instructions with controlled replay. |
| 2026-12-12 18:45 | API-10i | Started | DEC-019/SR-011 recorded. AC-004 explicitly requires a unit check of age instructions, missing in existing manifest/agent tests. Add focused guard, no model-output assertion. |
| 2026-12-12 18:45 | API-10i | Completed | Pass: unit (1 test) and both instructions in packed agent used in native test. F-5 superseded by DEC-019; record observations per model. |
| 2026-12-12 18:49 | cleanup | Completed | API-REV-002 test worktrees retained. Deleted own scratch, isolated data, credential links, temporary devices, diagnostics and detached base worktree; removed generated untracked outputs. Evidence committed separately from product code. |
| 2026-12-12 19:19 | setup | Started | Round 3, CRR-006. Fast-forwarded AB to 205b517820 and LR to 6d7e094. Narrow preflight: test vault status and dependency sync for changed lockfile. |
| 2026-12-12 19:20 | setup | Completed | vault status: OpenAI configured, server built by pnpm test-vault; frozen install lock current; bins to be relinked after devkit build. |
| 2026-12-12 19:20 | API-16 | Started | Merged workspace packages (0.3.0/contract 7), pack serially and prepare a fresh LR clone using local dependencies only; avoid stale 0.2.0 lock. |
| 2026-12-12 19:21 | API-16 | Checkpoint | 0.3.0 tarballs ready. pnpm offline relink explicitly reuses worktree store; throwaway HOME resolves another store and would require removing node_modules. |
| 2026-12-12 19:21 | API-16 | Checkpoint | CI retained the contracts 0.2.0 tarball via overrides. Update all four dependencies including overrides and regenerate only the scratch clone lock per IMP-29; rerun. |
| 2026-12-12 19:21 | API-16 | Completed | Pass on scratch clone, all four local packs 0.3.0 with contract 7, npm ci after lock regeneration, validate, release sha dc4f9a5d... and secret check. |
| 2026-12-12 19:21 | API-10n | Started | IR-004 reverse gpt-5.4-mini, dated synthetic corpus; capture real inputs and stream outcomes without diagnostic replay. |
| 2026-12-12 19:22 | API-10n | Checkpoint | Reverse: five leads/drafts; rank tool repaired schema, order changed but dates not strictly oldest-first, rewrite_drafts accepted. Prior output limited to 160 chars, same top prefix. Log complete draft text in scratch copy for question. |
| 2026-12-12 19:22 | API-10n | Started | IR-004 question gpt-5.4-mini, dated synthetic corpus; capture real inputs and stream outcomes without diagnostic replay. |
| 2026-12-12 19:25 | API-10n | Completed | Pass F-6 reverse and question. Question answered; best-fit order unchanged after tool, top text changed in persisted state. No silent turn. No vault key detected. |
| 2026-12-12 19:25 | API-10 | Started | IR004 isolated Codex chat, same release as native |
| 2026-12-12 19:26 | API-19 | Started | SR-012 guide examples, starter 0.3.0 and 0.2.0 with four packed SDK files; negative frontend 6. |
| 2026-12-12 19:27 | API-10 | Completed | Pass: 5 leads, 4 drafts; newest-first rank tool (already sorted), top text changed, empty submission refused, searched again then reported no new match. No key echoed. |
| 2026-12-12 19:27 | API-19 | Checkpoint | Starter typecheck, 4-pack install, handlers and pack passed. Unpinned standalone validate selected installed beta.6 (contract 6), refused 7; isolated home. Pin --autobyteus at built server under test. Negative source plus validate if needed. |
| 2026-12-12 19:27 | API-19 | Started | SR-012 guide examples, starter 0.3.0 and 0.2.0 with four packed SDK files; negative frontend 6. |
| 2026-12-12 19:28 | API-19 | Checkpoint | Both starters with contract 7 built and validated in package and this standalone engine; changing either to 6 rejected on build. Guide TS with chat + negative types and handler test passed. |
| 2026-12-12 19:28 | API-11 | Started | Production phone bundle: reconnect (MSP-21,MSP-22,MSP-23,MSP-24,MSP-25,MSP-26,MSP-34,MSP-27,MSP-35), one browser. |
| 2026-12-12 19:30 | API-14 | Started | Merged SDK release branch metadata and toolchain preflight. No publish. |
| 2026-12-12 19:33 | API-11 | Checkpoint | MSP-21..23 pass on merged build, moving to task cases. |
| 2026-12-12 19:37 | API-11 | Checkpoint | Reconnect: 9/9 assertions, aggregate Fail: four unknown desktop console lines only in MSP-27: 504 Outdated Optimize Dep twice, pages/index.vue load and related initialization. Keep them. TESTING.md cold Nuxt: recheck affected desktop case now warm with next file cases. |
| 2026-12-12 19:37 | API-11 | Started | Production phone bundle: files (MSP-27,MSP-28,MSP-29,MSP-30,MSP-89,MSP-91,MSP-92,MSP-31,MSP-37,MSP-90,MSP-39,MSP-40,MSP-41,MSP-42), one browser. |
| 2026-12-12 19:42 | API-11 | Checkpoint | Warm desktop MSP-27 and initial seven file cases passed, no unknown browser errors; MSP-37 in progress. |
| 2026-12-12 19:46 | API-11 | Checkpoint | Warm desktop 27 plus 13 file cases Pass, unknownBrowserErrors 0. 107/151 covered so far, 44 not yet run. |
| 2026-12-12 19:46 | API-19 | Started | Built standalone real host, launch, read, reopen attached, interrupt held AGY, confirm idle and configuration. |
| 2026-12-12 19:46 | API-19 | Completed | Pass: standalone 2/2 incl. AGY first exchange, attached reopen, held turn, interrupt and idle; packed starter examples, contract rejections as above. |
| 2026-12-12 19:46 | API-05 | Started | Merged built Studio server conversation, owner and phone lifecycle. |
| 2026-12-12 19:47 | API-05 | Completed | Pass 8/8 at IR004, including control cases; errors read immediately in three samples. |
| 2026-12-12 19:47 | API-06 | Started | Merged SDK, worker and node, scoped tool result on IR-004, byte checks. |
| 2026-12-12 19:51 | API-06 | Completed | Pass on IR004 24/24 real node, incl. API-789-01 through 09. |
| 2026-12-12 19:51 | API-15 | Checkpoint | Prepare clean clone: git clone --no-local --depth 1 from this AB worktree to /private/tmp/api789/desktop. |
| 2026-12-12 19:53 | API-14e | Started | Merged real devkit terminal/command host, export and lock checks. |
| 2026-12-12 19:55 | API-14e | Completed | IR-004 33/33 real CLI configuration, terminal input, lock and export serial. |
| 2026-12-12 19:55 | API-15 | Started | Fresh 205b517820 clone, unsigned package on macOS and arm64 Prisma and terminal probes. |
| 2026-12-12 19:59 | API-15 | Checkpoint | Release metadata hygiene and licensing passed; three dist directories are tracked contracts. Fresh install and desktop build to deployment symlink cleanup. |
| 2026-12-12 20:04 | API-15 | Completed | Pass: clean unsigned macOS ARM64 DMG 401514159 bytes, both Prisma checks, both terminal paths and Electron node-pty spawn probe. |
| 2026-12-12 20:04 | API-14 | Checkpoint | Prepare clean clone: git clone --no-local --depth 1 from this AB worktree to /private/tmp/api789/sdk-clean. |
| 2026-12-12 20:05 | API-07 | Started | IR-004 targeted real UI rank and rewrite with merged SDK. |
| 2026-12-12 20:06 | API-07 | Completed | Merged panel journey passed; 1/1 UI-789-01, other 7 not selected, five failure lines retained again. |
| 2026-12-12 20:06 | API-11 | Started | Production phone bundle: stopped (MSP-56,MSP-57,MSP-58,MSP-704-1,MSP-53,MSP-55,MSP-122,MSP-101-1,MSP-101-2,MSP-101-3,MSP-101-4), one browser. |
| 2026-12-12 20:07 | API-07 | Checkpoint | Visual review: scripted 'first draft' still targeted Reddit after X moved to top. Strengthen UI-789-01 fixture, identity and unaffected-row checks before acceptance. |
| 2026-12-12 20:10 | API-11 | Checkpoint | 11/11 stopped and file-size cases, unknown browser errors 0. 118/151 covered. |
| 2026-12-12 20:10 | API-18 | Started | LR with merged SDK, UI-789-01 addresses current first lead. |
| 2026-12-12 20:10 | API-18 | Checkpoint | Lead Radar typecheck with UI-789-01 update passes backend and frontend. |
| 2026-12-12 20:10 | API-07 | Started | UI-789-01 targets newly first X after rank; verifies same ID, approval reset and all other texts. |
| 2026-12-12 20:11 | API-07 | Completed | Corrected first-after-reorder assertion passed: X top card shortened, approval reset; all other texts unchanged. UI-789-01 five-sample error retention passed. |
| 2026-12-12 20:11 | API-11 | Started | Production phone bundle: restored (MSP-75,MSP-76,MSP-77,MSP-99,MSP-83-1,MSP-83-2,MSP-83-3,MSP-83-4,MSP-83-5,MSP-83-6,MSP-93,MSP-738-1,MSP-738-2,MSP-738-3), one browser. |
| 2026-12-12 20:15 | API-11 | Checkpoint | MSP-75..77,99 and 83-1 Pass. 83-2 in progress. |
| 2026-12-12 20:20 | API-11 | Checkpoint | Restored: 13/14 Pass, zero unknown errors. MSP-83-5 timeout: phone B submit initially resolves, unstable and detached as A continues. Diagnose real browser race before test-only correction. |
| 2026-12-12 20:20 | API-11 | Started | Production phone bundle: 83-diagnostic (MSP-83-5), one browser. |
| 2026-12-12 20:22 | API-11 | Checkpoint | MSP-83-5 control (NOT a result): B submit visible and enabled at ...1310. A sent CONTINUE_TURN ...1323. B got AGENT_STATUS ...1326, A accepted ...1346, B submit detached ...1347. A alone removes B target in 24ms; Promise.all of actionability checks does not stage simultaneous submissions. |
| 2026-12-12 20:22 | API-11 | Started | Production phone bundle: dual (MSP-83-5), one browser. |
| 2026-12-12 20:24 | API-11 | Checkpoint | Both staged real clicks now send exactly one Continue command each; one continuation in both orders. Switch-first final DOM has no refusal after 4s: verify actual refusal frames per turn for both clients rather than infer from cards. |
| 2026-12-12 20:24 | API-11 | Started | Production phone bundle: dual-wire (MSP-83-5), one browser. |
| 2026-12-12 20:26 | API-11 | Checkpoint | Staged race with exact wire assertions Pass. A accepted/B already_continued then B accepted/A already_continued; one provider continuation in each. Four seconds later rejection visible only in Continue-first. Test-only baseline fix, no changes to emitted frames or server. |
| 2026-12-12 20:26 | API-11 | Started | Production phone bundle: viewer (MSP-44,MSP-45,MSP-46,MSP-100,MSP-101,MSP-50,MSP-51,MSP-52,MSP-108,MSP-110,MSP-109,MSP-111,MSP-112,MSP-113,MSP-114,MSP-115,MSP-116,MSP-117,MSP-118), one browser. |
| 2026-12-12 20:31 | API-11 | Checkpoint | Viewer: 44..46,100,101,50..52 passed, MSP-108 in progress. 140/151 covered so far. |
| 2026-12-12 20:34 | API-11 | Completed | All 151 default IDs covered across sessions: 85 earlier + 66 resumed. No live gates for MSP-98, 106, 107. Initial MSP-27 and MSP-83-5 failures retained; affected IDs pass after warmup and aeb6f88677 baseline harness correction respectively. |
| 2026-12-12 20:34 | API-14 | Checkpoint | High load: run narrow workflow steps sequentially beginning with npm versions and unittest on fresh clone. Frozen install separately, single child. |
| 2026-12-12 20:34 | API-14 | Checkpoint | Two npm versions × 11 workflow checks pass. Install only from frozen lock, dedicated pnpm 10.28.2, npm_config_child_concurrency=1 npm_config_network_concurrency=4. |
| 2026-12-12 20:36 | API-14 | Checkpoint | Fresh clone frozen install passed. Small SDK packages only, isolated, one build at a time in job order. |
| 2026-12-12 20:36 | API-14 | Checkpoint | All four package builds passed. Contract, frontend and backend unit and type checks in sequence. |
| 2026-12-12 20:36 | API-14 | Checkpoint | Three checks passed. Devkit package, release command unit tests and version verify (serial). |
| 2026-12-12 20:37 | API-14 | Checkpoint | Devkit and release command tests passed. Verify packed SDK and starter installs against npm, pinned pnpm, 11 and latest. |
| 2026-12-12 20:38 | API-14 | Checkpoint | Packed installs and negative checks passed. Four tarball npm publish --dry-run only. |
| 2026-12-12 20:38 | API-14 | Completed | Fresh clone passes: 11 workflow checks per npm, 15/43/14/116 tests, 13 release tests, versions verify, npm and pnpm 10/11/12 starter, four publish dry runs. No GitHub branch run yet; no publishing. |
| 2026-12-12 20:38 | API-18 | Started | Merged: tracked contract dist and server typecheck for standalone test; one package; no baseline changes. |
| 2026-12-12 20:39 | API-18 | Checkpoint | 3 tracked dist packages clean. Server merged gate passes, zero production, 860 test errors/278 files at baseline, no new errors. |
| 2026-12-12 20:41 | API-18 | Completed | Pass: IR-004 and durable changes at d2cf0d95c4 + 01b4d07, contract dist, LR and server TS gates, artifact hygiene with evidence staged, licensing, shell/adapter syntax and no credential-pattern matches in new logs. |
| 2026-12-12 20:44 | API-REV-003 | Completed | Pass 96%, evidence 4b99c0e345; temporary homes, clones, scratch sources and build artifacts removed. Real Tavily still open per DEC-015/009 before release. Large/High proportional test review. |
| 2026-12-12 21:12 | API-20 | Started | DR-001, SR-013, IR-005 c34f1d1e51. Commit plan and run new clean tracked-tree module gate. Inherited untracked build artifacts inventoried. |
| 2026-12-12 21:13 | API-20 | Checkpoint | Checker exit 2 before comparison on inherited untracked Devkit .tmp-tests (generated starter fixtures). Do not alter foreign outputs. Use fresh detached worktree at same HEAD with installed web TypeScript and Vue parser links. Delivery needs clean working tree. |
| 2026-12-12 21:14 | API-20 | Completed | Pass on isolated clean ba4cc73c1b in both modes. Target/base ef4ec629c4, zero new reciprocal pairs, four retained warnings same as IMP-35. FU-010 and FU-011. |
| 2026-12-12 21:14 | API-05 | Started | pnpm -C autobyteus-server-ts run build:full after IMP-33 shared prerequisites; clean server dist only. |
| 2026-12-12 21:15 | API-05 | Checkpoint | Clean server build: bootstrap smoke passed, relocated history module emitted in dist. Running shared ordered CONV fixture. |
| 2026-12-12 21:15 | API-05 | Started | scripts/server-e2e-file.sh tests/e2e/applications/application-agent-conversation.e2e.test.ts --reporter=verbose |
| 2026-12-12 21:15 | API-05 | Checkpoint | 7/8; CONV-03 all three history reads passed but the test's separate read-only journal check hit SQLITE_BUSY (sqlite_master, line 170). Investigate writer contention and bound the read, no product changes. |
| 2026-12-12 21:16 | API-05 | Checkpoint | Controlled writer reproduced SQLITE_BUSY 5 on sqlite_master, default wait 0. Added PRAGMA busy_timeout=5000 only on observer, no service wait. Rerun journal consumers 03/05/08 plus ordered prerequisites 01/04/07. Reuse 02 and 06. |
| 2026-12-12 21:16 | API-05 | Started | scripts/server-e2e-file.sh tests/e2e/applications/application-agent-conversation.e2e.test.ts -t CONV-0[134578]: --reporter=verbose + observer wait. |
| 2026-12-12 21:17 | API-05 | Completed | Pass 8 IDs at IR-005. First run 7/8 incl. owner and paired-phone reads plus 53+100 row history. Affected 6/6 incl. journal, failed-turn immediate and post-restart reads pass after test-only observer fix. |
| 2026-12-12 21:17 | API-19 | Started | scripts/server-e2e-file.sh tests/e2e/applications/standalone-application-configuration.e2e.test.ts -t API-19: --reporter=verbose |
| 2026-12-12 21:17 | API-19 | Completed | Standalone history read, active reopen and Stop all passed on repaired server; configuration-only case unaffected. |
| 2026-12-12 21:17 | API-16 | Started | bash scripts/api-16-r4.sh; pack local SDK outputs, fresh LR clone, installed export and bundle. |
| 2026-12-12 21:17 | API-16 | Completed | Packed public import resolved to index.js with index.d.ts; no old flat files. JS function, LR runtime and type imports, app.js panel, validation, SHA and secret checks passed. |
| 2026-12-12 21:17 | API-07 | Started | scripts/lead-radar-suites.sh tests/e2e/lead-radar.ui.e2e.test.ts -t UI-789-01 --reporter=verbose on API-16 LR_COPY and RELEASE_FILE, fresh SHOTS. |
| 2026-12-12 21:19 | API-07 | Completed | Pass UI-789-01 on LR release 228ae1b39f…: packed panel loads, shows live actions and failure lines, reads back after reload. Seven other cases not selected. |
| 2026-12-12 21:19 | API-18 | Started | pnpm -C autobyteus-server-ts typecheck after observer-only change b62fe26077; carry unchanged IMP-39 web gate. |
| 2026-12-12 21:20 | API-18 | Checkpoint | Server typecheck PASS after observer fix, production 0, tests 860 in 278 at baseline. Reuse unchanged IMP-39 web; staged hygiene and licensing next. |
| 2026-12-12 21:24 | API-18 | Completed | Server typecheck at baseline; staged IR-005 evidence passes repository hygiene and licensing. Evidence 5f2a5b0659. Temp worktree, LR/SDK copies, nodes, homes and screenshots outside evidence cleaned. 940 inherited generated paths unchanged by inventory. |
| 2026-12-12 21:25 | API-REV-004 | Completed | Pass 96%, unchanged from API-REV-003. Both SR-013 boundaries verified. Proportional review of the test-only observer required. Founder Tavily check before Lead Radar release still open. |
| 2026-12-12 23:03 | API-07 | Started | DR-003. Reproduce 21aa4cc in fresh clone with SDK 0.4.0, beta.7 from finalize, desktop ordered file no shots (phone passed separately). Delivery confirmed founder Tavily; no live calls. One targeted suite only. |
| 2026-12-12 23:04 | API-07 | Checkpoint | Clean 21aa4cc build and npm gate passed; no shots and no phone setup, unmodified full desktop first. Command bash evidence/api-e2e/scripts/api-07-dr003.sh ui /private/tmp/api789dr3/start. |
| 2026-12-12 23:06 | API-07 | Checkpoint | No-shot unchanged 6/8: UI-80-01 and all five chat failures passed this time. UI-80-02 click did not open /chat, API-36 reported one unexpected line. Diagnostic only: hold list refresh (stale row), force two Stop matches, record identity, chat DOM/history/model and leftover active searches. |
| 2026-12-12 23:08 | API-07 | Checkpoint | Stale rendered list reproduced both UI-80 errors. Wrong ID deleted; two running searches left. UI-789-01 timed out on third error: browser DOM 2 vs history 3 failures after three accepted commands. Isolated control: hold only fifth send response until actual idle ending, log frame types and history. |
| 2026-12-12 23:10 | API-07 | Checkpoint | No prior searches, first four normal. Fifth send held 162 ms after real 200: 5 persisted failures, ended. ERROR TARGET_NOT_AVAILABLE / CLOSED ESTABLISHMENT_FAILED, UI 4 and Working still on. LR 2bab84a: bind exact progress Stop to request, add deterministic UI-789-02. Repeat fresh build and full unfiltered no-shot file. |
| 2026-12-12 23:13 | API-07 | Checkpoint | 2bab84a clean CI steps pass (256, 42 gated). Ordered no-shot browser: 8/9 passed including original UI-80-01, UI-80-02 and UI-789-01 (5 errors through reload). UI-789-02 only red, :861 expected visible agent-chat-error after real persisted TURN_FAILURE. API-36 passed. |
| 2026-12-12 23:14 | API-07 | Completed | Fail F-7 (AC-005/014), SDK late attach. UI-80 targeting repaired. Logs, reproducer and diagnostics 6ee80edc92. Hygiene and licensing passed. Clones and diagnostic scratch removed. |
| 2026-12-12 23:14 | API-REV-005 | Completed | Fail 77%. DR-003 user-confirmed search stands. Focused failure-origin review; no release or push. |
| 2026-12-12 23:26 | API-07 | Started | IR-006. CRR-011 approved fix. Prepare isolated SDK export at 5520d355c8 for 2bab84a (api-07-ir006-pack.sh). Beta.7 engine retained per DR-003. |
| 2026-12-12 23:26 | API-07 | Checkpoint | Fixed SDK 5520d355c8 exported, built and packed in isolation. Fresh 2bab84a clone with scratch lock. Require all four SHA-512 entries match packs and installed controller bytes match built source. First UI-789-02 only. |
| 2026-12-12 23:27 | API-07 | Checkpoint | 2bab84a rebuilt, local pack integrity matched. UI-789-02 red → green in isolation. Same release file (1164a910bf…): full ordered desktop without screenshots next, no filters or instrumentation. |
| 2026-12-12 23:28 | API-07 | Checkpoint | Ordered desktop 9/9 passed in 60s with UI-789-02, five errors, Stop, reload, IDs, activity view and API-36. |
| 2026-12-12 23:28 | API-07 | Checkpoint | Transport control on the same tarball, isolated UI-789-01 diagnostic with delayed fifth Send and error counter through settle; patch confined to scratch test copy. |
| 2026-12-12 23:29 | API-07 | Completed | Pass: isolated and ordered UI-789-02; UI-789-01 five rapid failures and late fifth replay through settle, Stop and reload. Diagnostic removed. |
| 2026-12-12 23:29 | API-11p | Started | Same release file. Paired-phone smoke on the fixed bundle (beta.7, no screenshots). |
| 2026-12-12 23:29 | API-11p | Completed | PHONE-789-01 passed (1/1). Same local SDK override, temporary test diagnostic absent. |
| 2026-12-12 23:29 | API-18 | Started | Stage evidence only and check repository artifact hygiene, licensing and whitespace. Reuse IMP-42 for the module graph. |
| 2026-12-12 23:31 | API-18 | Completed | Artifact hygiene, licensing and staged diff passed. Evidence d1e8c140ad; isolated homes, SDK export and consumer removed. No inherited generated file touched. |
| 2026-12-12 23:31 | API-REV-006 | Completed | Pass 96%. API-07 F-7 red to green on local packs only. Request proportional review of 2bab84a before delivery refresh, SDK patch and actual release consumer check. |
