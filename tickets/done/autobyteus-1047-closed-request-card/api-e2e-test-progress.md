# Executable validation progress

|Time|Case|Event|Result|Note|
|---|---|---|---|---|
| 2026-12-31 10:04:33 | API-01 | Started |  | Reviewed upstream checks |
| 2026-12-31 10:04:33 | API-01 | Completed | Pass | Reuse latest IMP results where applicable |
| 2026-12-31 10:04:33 | API-02 | Started |  | Prerequisites: own test phone bundle and server |
| 2026-12-31 10:04:59 | API-02 | Checkpoint |  | Server compiled |
| 2026-12-31 10:06:08 | API-02 | Completed | Pass | Production mobile bundle and B built. |
| 2026-12-31 10:06:14 | API-03 | Started |  | RTT native,codex isolated pair |
| 2026-12-31 10:06:35 | API-03 | Completed | Pass | native and codex 6/6 |
| 2026-12-31 10:06:36 | API-03 | Started |  | RTT claude,antigravity isolated pair |
| 2026-12-31 10:07:20 | API-03 | Completed | Pass | Claude and AGY real programs 6/6 |
| 2026-12-31 10:07:20 | API-03 | Started |  | RTT grok,deepseek isolated pair |
| 2026-12-31 10:09:50 | API-03 | Completed | Pass | grok,deepseek 6/6 |
| 2026-12-31 10:09:55 | API-04 | Started |  | Codex |
| 2026-12-31 10:14:23 | API-04 | Checkpoint |  | Codex unselected omitted both; 28 ms pair; recommendations 10/10 and none on private facts; running-page controls 3 pairs. |
| 2026-12-31 10:14:23 | API-09 | Started |  | Catalog, licensing and hygiene |
| 2026-12-31 10:14:59 | API-09 | Checkpoint |  | Catalog 3809/82 groups. License and hygiene clean. |
| 2026-12-31 10:15:23 | API-07 | Checkpoint |  | New isolated API 35 Play Store AVD ua1047; no existing devices. |
| 2026-12-31 10:16:22 | API-04 | Completed | Pass | Codex 6/6 incl restart. 21/21; 0/9. |
| 2026-12-31 10:16:22 | API-06 | Started |  | First mobile stack includes both editors |
| 2026-12-31 10:16:23 | API-05 | Started |  | Mobile stack a |
| 2026-12-31 10:19:05 | API-06 | Completed | Pass | MSP-1047-6 actual list, ask, and removal in four new chats |
| 2026-12-31 10:19:05 | API-05 | Checkpoint |  | MSP-1047-1,3,4,5 pass. MSP-1047-2 timeout on local-address notice: investigate phone vs desktop. |
| 2026-12-31 10:21:44 | API-05 | Checkpoint |  | a 21/26. Fix 1047-2 local vs phone; 1016-1 and 14 wrapper selector, 4 older listing and 11/14 member materialization. Rerun. |
| 2026-12-31 10:21:49 | API-05 | Started |  | Mobile stack b |
| 2026-12-31 10:23:25 | API-05 | Completed | Pass | b 6/6 incl five corrected probe assumptions and MSP-94 Activity control. |
| 2026-12-31 10:23:28 | API-04 | Started |  | claude |
| 2026-12-31 10:25:44 | API-04 | Checkpoint |  | Claude omitted note and tool, pair 391.9 ms, 10/10 decisions, 0/2 private, 3/3 pages and controls. |
| 2026-12-31 10:29:19 | API-04 | Completed | Pass | Claude 6/6 incl restart. 21/21; 0/9. |
| 2026-12-31 10:29:22 | API-04 | Started |  | gemini |
| 2026-12-31 10:31:46 | API-04 | Checkpoint |  | Gemini absence, 18.8 ms pair, 10/10 suggestions, 0/2 private. |
| 2026-12-31 10:34:25 | API-04 | Checkpoint |  | Gemini running page setup failed before first page prompt: Chrome ended without creating page.png; remaining independent trials continue. |
| 2026-12-31 10:38:09 | API-04 | Checkpoint |  | Gemini 21/21, 0/9, restart. Retry only the unopened running-page test with isolated Chrome keychain and GPU disabled. |
| 2026-12-31 10:39:39 | API-04 | Completed | Pass | Gemini real page with adjacent screenshot 3/3 linked, 0/3 unnecessary after setup retry. |
| 2026-12-31 10:39:39 | API-08 | Started |  | Fresh arm64 release commands without signing/publishing |
| 2026-12-31 10:41:16 | API-10 | Started |  | Prior open-file read through production build |
| 2026-12-31 10:41:23 | API-10 | Completed | Pass | Both valid entries retained, superseded action omitted with warning, no rewrite. |
| 2026-12-31 10:41:23 | API-08 | Checkpoint |  | Clean --no-local clone be91413edc, pnpm frozen install; package build underway |
| 2026-12-31 10:47:39 | API-08 | Completed | Pass | Arm64 package and terminal spawn, zero production web errors, 84-baseline matched. |
| 2026-12-31 10:47:39 | API-08D | Started |  | Embedded isolated packaged desktop |
| 2026-12-31 10:49:48 | API-08D | Completed | Pass | Embedded click GET /preview 1; preview.md, Looks good under You; isolated stop, empty list. |
| 2026-12-31 10:49:48 | API-07 | Started |  | API 35 headless AVD ua1047, unique port 5634 |
| 2026-12-31 10:52:26 | API-07 | Checkpoint |  | Gboard shown before/after Clear, empty, still focused. Saturday typed without refocusing. |
| 2026-12-31 10:55:02 | API-07 | Completed | Pass | Android 15 Chrome 124, keyboard and accessibility. Bound TalkBack AX tree and focused empty field with IME; no audible output. |
| 2026-12-31 10:55:14 | API-09 | Checkpoint |  | Server typecheck (web embedded in clean package 08) |
| 2026-12-31 10:56:26 | API-09 | Checkpoint |  | Server src zero, 711 unchanged baseline. Web 84 unchanged. Generated outputs removed, dist restored. |
| 2026-12-31 10:57:57 | API-09 | Completed | Pass | c5ccd9af34 cycles unchanged advisories, catalog 3809, license, hygiene and secrets pass. |
