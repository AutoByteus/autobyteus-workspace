# API/E2E Test Progress
See api-e2e-coverage-investigation.md and api-e2e-execution-coverage-report.md.
| Time | ID | Event | Result | Note |
|---|---|---|---|---|
| Sun Dec 20 22:08:28 CET 2026 | API-01 | Started | | inspect reusable evidence |
| Sun Dec 20 22:08:57 CET 2026 | API-01 | Completed | Pass | IMP-15–19 reuse (not live skips) |
| Sun Dec 20 22:08:57 CET 2026 | API-02 | Started | | C8 fixture, built-node lifecycle and script |
| Sun Dec 20 22:10:42 CET 2026 | API-02 | Checkpoint | | 02a built script/server 3 passed; 02b two-node lifecycle |
| Sun Dec 20 22:12:52 CET 2026 | API-02 | Completed | Pass | script/server selection 3; two-node 2; outage and real run separately (04/08) |
| Sun Dec 20 22:12:52 CET 2026 | API-03 | Started | | C13 provider and application callers |
| Sun Dec 20 22:14:19 CET 2026 | API-03 | Checkpoint | | 03a Qwen 1; 03b provider 6 passed; next applications |
| Sun Dec 20 22:16:33 CET 2026 | API-03 | Completed | Pass | 24 passed; MCP and live paths deferred to broader cases |
| Sun Dec 20 22:16:33 CET 2026 | API-04 | Started | | runtime fixtures and run lifetimes |
| Sun Dec 20 22:19:43 CET 2026 | API-04 | Checkpoint | | 04a 2 passed; 04b setup duplicate label on shared DB, isolating writers |
| Sun Dec 20 22:22:35 CET 2026 | API-04 | Checkpoint | | 04c isolated 12, 04d 2 passed; 04e settings and runtime listing |
| Sun Dec 20 22:24:32 CET 2026 | API-04 | Checkpoint | | 04e passed 19; 04f Anthropic Use + provider refusal through real ws |
| Sun Dec 20 22:26:12 CET 2026 | API-04 | Checkpoint | | 04f wrong idle expectation after failed turn (TFC-01 expects error); 04g correct state, check replay and guidance |
| Sun Dec 20 22:27:00 CET 2026 | API-04 | Checkpoint | | 04g C11 raw 401; 04h isolate local vs shared via second built server |
| Sun Dec 20 22:27:29 CET 2026 | API-04 | Completed | Fail | 04h own and connected: C11 raw SDK error in both live and history. API-F01. |
| Sun Dec 20 22:27:29 CET 2026 | API-05 | Started | | C8/C13 changed-test gates only before routing; not whole E2E |
| Sun Dec 20 22:28:31 CET 2026 | API-05 | Checkpoint | | 05a server script gate PASS at existing baseline (0 production); hygiene and catalog |
| Sun Dec 20 22:29:01 CET 2026 | API-05 | Completed | Pass | subset 05a+b: typegate, hygiene, catalog and licensing; remaining gates next round |
| Sun Dec 20 23:24:02 CET 2026 | API-04 | Started | | CRR-004 rerun original 04h first (04h-r2), clean HOME and IMP-27 dist |
| Sun Dec 20 23:24:29 CET 2026 | API-04 | Checkpoint | | 04h-r2 unmodified own/connected 2 pass; verify app surface and owner ERROR |
| Sun Dec 20 23:26:21 CET 2026 | API-04 | Checkpoint | | 04i 2 passed incl. diagnostic; 04j app with real package and synthetic Anthropic |
| Sun Dec 20 23:26:45 CET 2026 | API-04 | Checkpoint | | 04j agent refusal passed; 04k all four |
| Sun Dec 20 23:27:23 CET 2026 | API-04 | Checkpoint | | 04k both 401 passed; 500 on launching without key. Capture application-side refusal before API wrapping |
| Sun Dec 20 23:27:59 CET 2026 | API-04 | Checkpoint | | 04l preflight blocks before run; 04m remove after attach, before first input |
| Sun Dec 20 23:28:29 CET 2026 | API-04 | Checkpoint | | 04m all 4 passed. Start conversation order after IMP-27 build |
| Sun Dec 20 23:31:48 CET 2026 | API-04 | Checkpoint | | 04n conversation-order 85 passed |
| Sun Dec 20 23:31:48 CET 2026 | API-02 | Started | | 02c built-server outage and timer |
| Sun Dec 20 23:33:14 CET 2026 | API-02 | Completed | Pass | 02c two built nodes 73s; restart cold refusal, recovery, timed revocation and disk/log markers |
| Sun Dec 20 23:33:14 CET 2026 | API-05 | Started | | server diagnostics for new tests; web generated schema comparison |
| Sun Dec 20 23:34:14 CET 2026 | API-05 | Checkpoint | | 05c new outage test used unknown replies. Specify GraphQL generic response types and recheck |
| Sun Dec 20 23:35:38 CET 2026 | API-05 | Checkpoint | | 05d server at baseline, codegen current; 05e preflight only, no credentials |
| Sun Dec 20 23:36:22 CET 2026 | API-05 | Checkpoint | | 05e preflight fails at first GraphQL request. 05f attach child to synthetic test node |
| Sun Dec 20 23:36:55 CET 2026 | API-05 | Checkpoint | | 05f isolated no-key preflight passed. No provider operation |
| Sun Dec 20 23:36:55 CET 2026 | API-08 | Started | | 08a DEC-042 small OpenAI pong via shared test harness; clean no other credentials |
| Sun Dec 20 23:37:25 CET 2026 | API-08 | Checkpoint | | 08a OpenAI preflight and operation 2 passed; 08b DeepSeek Flash direct TS |
| Sun Dec 20 23:37:54 CET 2026 | API-08 | Checkpoint | | 08b isolated core DeepSeek 1 passed. Runtime tools still pending |
| Sun Dec 20 23:37:54 CET 2026 | API-07 | Started | | repository probe C13 browser synthetic save |
| Sun Dec 20 23:39:48 CET 2026 | API-07 | Checkpoint | | 07a 1512x859 key change, use, confirmed removal, REST refusal passed |
| Sun Dec 20 23:39:48 CET 2026 | API-08 | Checkpoint | | 08c deterministic four choices on isolated fresh node |
| Sun Dec 20 23:40:04 CET 2026 | API-08 | Checkpoint | | 08c 1 pass; all auth rows NO_KEY_IN_USE |
| Sun Dec 20 23:40:05 CET 2026 | API-08 | Checkpoint | | 08d claude_agent_sdk API-key tool gate |
| Sun Dec 20 23:40:43 CET 2026 | API-08 | Checkpoint | | 08d Claude failed after launch; add allow-listed diagnostic tags instead of raw provider frames |
| Sun Dec 20 23:40:44 CET 2026 | API-08 | Checkpoint | | 08e claude_agent_sdk API-key tool gate |
| Sun Dec 20 23:41:16 CET 2026 | API-08 | Checkpoint | | 08e haiku HTTP 400; 08f isolate reason with filtered words only |
| Sun Dec 20 23:41:16 CET 2026 | API-08 | Checkpoint | | 08f claude_agent_sdk API-key tool gate |
| Sun Dec 20 23:41:44 CET 2026 | API-08 | Checkpoint | Not Tested | 08f identifies Claude provider usage limits HTTP 400. Request evidence decision, no more Claude calls |
| Sun Dec 20 23:42:02 CET 2026 | API-08 | Checkpoint | | 08g codex_app_server API-key tool gate |
| Sun Dec 20 23:43:50 CET 2026 | API-08 | Checkpoint | Not Tested | DEC-043 accepts Claude 08c-f beta gap Mac/Linux, FU-006. 08g Codex catalog fails before launch; create empty CODEX_HOME before spawning. |
| Sun Dec 20 23:43:51 CET 2026 | API-08 | Checkpoint | | 08g2 codex_app_server API-key tool gate |
| Sun Dec 20 23:44:11 CET 2026 | API-08 | Checkpoint | | 08h grok_build API-key tool gate |
| Sun Dec 20 23:45:06 CET 2026 | API-08 | Checkpoint | | 08g2 Codex success gpt-6.1-terra medium tool receipt; 08h Grok declined create, collect reason tags at launch before a turn. |
| Sun Dec 20 23:45:07 CET 2026 | API-08 | Checkpoint | | 08h2 grok_build API-key tool gate |
| Sun Dec 20 23:46:02 CET 2026 | API-08 | Checkpoint | | 08h2 grok-4.20-0309-non-reasoning offered but refused before launch. Compare existing grok-build-live-runtime preferred 4.7 or first offered. |
| Sun Dec 20 23:46:02 CET 2026 | API-08 | Checkpoint | | 08h3 grok_build API-key tool gate |
| Sun Dec 20 23:47:17 CET 2026 | API-08 | Checkpoint | | 08h3 ready failure default Grok; 08h4 status-only observation of ACP startup. |
| Sun Dec 20 23:47:18 CET 2026 | API-08 | Checkpoint | | 08h4 grok_build API-key tool gate |
| Sun Dec 20 23:48:00 CET 2026 | API-08 | Checkpoint | Fail | 08h4 ACP_MCP_SERVER_NOT_READY. Grok 2.0.25 (public 1.0.116) reports _x.ai/mcp_initialized only. Remove observer. Check independent AGY for 429 or tool receipt. |
| Sun Dec 20 23:48:01 CET 2026 | API-08 | Checkpoint | | 08i antigravity_cli API-key tool gate |
| Sun Dec 20 23:49:43 CET 2026 | API-08 | Checkpoint | Not Tested | 08i single AGY attempt, CLI logs Google 429 RESOURCE_EXHAUSTED; no retry. AC-015 Mac and Linux and AC-016 tool outcome require SD decision. |
| Sun Dec 20 23:50:01 CET 2026 | API-05 | Checkpoint | | 05g server type, hygiene and catalog after latest runtime guard. |
| Sun Dec 20 23:51:38 CET 2026 | API-05 | Checkpoint | | 05g server at baseline, hygiene and catalog pass. Retain small diagnostic whitelist only. |
| Sun Dec 20 23:51:38 CET 2026 | API-08 | Checkpoint | | 08j deterministic missing auth after diagnostic cleanup, no paid gates. |
| Sun Dec 20 23:52:57 CET 2026 | API-04 | Completed | Pass | 04h first, 04i,m,n owner and application, conversation order; remainder next round |
| Sun Dec 20 23:52:57 CET 2026 | API-05 | Completed | Pass | 05g server, hygiene and catalog subset only; full suite after rework |
| Sun Dec 20 23:52:57 CET 2026 | API-07 | Completed | Pass | 07a desktop browser English writes only; layout matrix next round |
| Sun Dec 20 23:52:57 CET 2026 | API-08 | Completed | Fail | 08j deterministic no key passed, 08g2 Codex receipt; Grok API-F02 blocks AC-015; 08c-f Claude DEC-043 Not Tested; Antigravity 08i DEC-044 pending |
| Mon Dec 21 00:14:35 CET 2026 | API-08 | Started | | CRR-006, IMP-29 build, 08h-r3 first after merge. |
| Mon Dec 21 00:14:36 CET 2026 | API-08 | Checkpoint | | 08h-r3 grok_build API-key tool gate |
| Mon Dec 21 00:15:13 CET 2026 | API-08 | Checkpoint | Pass | 08h-r3 MAC real Grok 2.x tool receipt, no sign-in. DEC-042 copy removed. |
| Mon Dec 21 00:15:56 CET 2026 | API-08 | Checkpoint | | 08k local provider, disposable key, both supported Grok versions in order. |
| Mon Dec 21 00:17:42 CET 2026 | API-08 | Checkpoint | | 08k real stable 1.0.116 instructions, tool and answer observed; remaining cases running. |
| Mon Dec 21 00:21:20 CET 2026 | API-05 | Started | | IMP-32 excess after synthetic guard repair; recheck server and repository hygiene. |
| Mon Dec 21 00:21:36 CET 2026 | API-08 | Checkpoint | Pass | 08k full file: 50 passed. Grok 1.0.116, 2.0.25, real CLI instructions and tools, relay and reply on both. |
| Mon Dec 21 00:22:26 CET 2026 | API-08 | Checkpoint | | 08k2 expected refusal, synthetic unreachable selector, no file. |
| Mon Dec 21 00:22:38 CET 2026 | API-05 | Completed | Pass | 05h server 0 production, 845 tests at 274-file baseline, hygiene and catalog pass. |
| Mon Dec 21 00:22:44 CET 2026 | API-08 | Checkpoint | Pass | 08k2 selector refused before installers; expected Vitest exit 1. |
| Mon Dec 21 00:22:44 CET 2026 | API-04 | Started | | 04o seven intersecting Grok/ACP, admission and credential-proxy callers, no credentials. |
| Mon Dec 21 00:23:52 CET 2026 | API-08 | Checkpoint | | 08l Linux package preparation; inventory captured, tracked sources only. |
| Mon Dec 21 00:26:48 CET 2026 | API-04 | Completed | Pass | 04o 54 passed, 7 files. |
| Mon Dec 21 00:26:48 CET 2026 | API-08 | Checkpoint | | 08l buildx server-package target with tracked cc3b9c8399 sources. |
| Mon Dec 21 00:30:17 CET 2026 | API-08 | Checkpoint | | 08m Linux grok_build empty. |
| Mon Dec 21 00:30:34 CET 2026 | API-08 | Checkpoint | | 08m probe tried direct ws devDependency; use package's transitive ws path. No product startup or external request yet. |
| Mon Dec 21 00:30:38 CET 2026 | API-08 | Checkpoint | | 08m2 Linux grok_build empty. |
| Mon Dec 21 00:30:52 CET 2026 | API-08 | Checkpoint | | 08m3 Linux grok_build launch. |
| Mon Dec 21 00:31:16 CET 2026 | API-08 | Checkpoint | | 08n Linux codex_app_server empty. |
| Mon Dec 21 00:31:28 CET 2026 | API-08 | Checkpoint | | 08n2 Linux codex_app_server launch. |
| Mon Dec 21 00:31:59 CET 2026 | API-08 | Checkpoint | Pass | Linux 08m2/m3 1.0.106 and 08n/n2 0.174.0 no key and real tool calls. Owned containers and copies removed. |
| Mon Dec 21 00:32:07 CET 2026 | API-08 | Checkpoint | | 08o merged scripted Grok runtime shell + GitHub credential proxy, authorized DEC-042, read only. |
| Mon Dec 21 00:32:47 CET 2026 | API-08 | Checkpoint | Not Tested | 08o GitHub HTTP 401 TOKEN_REJECTED, before Grok launch. Evidence decision requested. |
| Mon Dec 21 00:34:01 CET 2026 | API-08 | Checkpoint | Not Tested | DEC-045 GitHub accepted FU-007. No retry. |
| Mon Dec 21 00:34:01 CET 2026 | API-02 | Started | | 02d new Linux private LAN connection and wire markers; disposable synthetic nodes. |
| Mon Dec 21 00:37:02 CET 2026 | API-02 | Completed | Pass | 02d two network namespaces, four nodes, TLS bytes 16611 up and 24270 down; no markers. |
| Mon Dec 21 00:37:42 CET 2026 | API-06 | Started | | 06a fresh desktop build 5b43008aa2 isolated clone. |
| Mon Dec 21 00:46:28 CET 2026 | API-06 | Checkpoint | Pass | 06a macOS arm64 package. 06b Prisma + terminal + marker starting. |
| Mon Dec 21 00:46:48 CET 2026 | API-06 | Checkpoint | | 06c packaged renderer, synthetic shared and local HOME |
| Mon Dec 21 00:47:33 CET 2026 | API-07 | Checkpoint | | 07b UI layout and owner matrix. |
| Mon Dec 21 00:49:07 CET 2026 | API-06 | Checkpoint | | 06d packaged renderer, synthetic shared and local HOME |
| Mon Dec 21 00:49:43 CET 2026 | API-07 | Checkpoint | Pass | 07b 116 samples, 12 writes, 0 page errors, temp root removed |
| Mon Dec 21 00:49:46 CET 2026 | API-03 | Checkpoint | | 03e synthetic failed migration + retry and restart |
| Mon Dec 21 00:49:53 CET 2026 | API-06 | Completed | Pass | 06b marker 4 passed, spawn OK. 06c sidebar action timeout. 06d direct Settings links, two packaged sessions; labels, no edit and local controls, ports and roots released. |
| Mon Dec 21 00:50:26 CET 2026 | API-03 | Checkpoint | Pass | 03e 17 synthetic released rows, failure leaves old data usable; label and facts on retry + restart |
| Mon Dec 21 00:50:26 CET 2026 | API-04 | Checkpoint | | 04p C1 route and peer refusal, synthetic only |
| Mon Dec 21 00:50:41 CET 2026 | API-04 | Checkpoint | Pass | 04p peer refused before any upstream, then Gemini synthetic relay 200; removed temporary test |
| Mon Dec 21 00:52:33 CET 2026 | API-07 | Checkpoint | | 07c UI layout and owner matrix. |
| Mon Dec 21 00:53:19 CET 2026 | API-07 | Checkpoint | | 07d UI layout and owner matrix. |
| Mon Dec 21 00:53:58 CET 2026 | API-07 | Checkpoint | | 07e UI layout and owner matrix. |
| Mon Dec 21 00:54:47 CET 2026 | API-07 | Checkpoint | | 07f UI layout and owner matrix. |
| Mon Dec 21 00:55:30 CET 2026 | API-02 | Checkpoint | | 02e C8 negative, synthetic |
| Mon Dec 21 00:56:09 CET 2026 | API-02 | Completed | Pass | 02e C8 cold resolve names stopped node; changed settings and access cases |
| Mon Dec 21 00:56:09 CET 2026 | API-07 | Checkpoint | Pass | 07f owner UI. Prior probe iterations: absent import, heading vs row, unsaved draft included in scan. 83 responses observed. |
| Mon Dec 21 00:56:11 CET 2026 | API-07 | Checkpoint | | 07g UI layout and owner matrix. |
| Mon Dec 21 00:56:56 CET 2026 | API-07 | Checkpoint | Pass | 07g all seven C13 reasons over UI with real 422s and successful connect. |
| Mon Dec 21 00:57:10 CET 2026 | API-07 | Checkpoint | | 07h adjacent Settings component coverage not already recorded in IMP, 26 files. |
| Mon Dec 21 00:58:49 CET 2026 | API-07 | Checkpoint | Needs Update | 07h 163 passed, 1 stale grey ancestor. Rerun focused nuxt AgentPackagesManager. |
| Mon Dec 21 00:59:19 CET 2026 | API-07 | Completed | Pass | 07i all 13 pass after selector update. 25 other files pass in 07h. |
| Mon Dec 21 00:59:19 CET 2026 | API-04 | Checkpoint | | 04q first canary setup, remote RC-01..07. Scripted CLI. |
| Mon Dec 21 01:00:12 CET 2026 | API-04 | Completed | Pass | 04q 7/7 RC-01..07; 63 unrelated cases filtered out. |
| Mon Dec 21 01:00:13 CET 2026 | API-07 | Checkpoint | | 07j routing, two built nodes, scripted runtimes, five synthetic keys |
| Mon Dec 21 01:01:09 CET 2026 | API-04 | Checkpoint | | 04r SR-034 sticky state via built transformer |
| Mon Dec 21 01:01:15 CET 2026 | API-04 | Completed | Pass | 04r SR-034 masks diagnostic for same run only until next successful key. |
| Mon Dec 21 01:01:56 CET 2026 | API-07 | Completed | Pass | 07j MRP-01..07; 29 markers, 329 replies, 205 files, no hits. |
| Mon Dec 21 01:01:56 CET 2026 | API-05 | Checkpoint | | 05i web typecheck after AgentPackagesManager adjustment. |
| Mon Dec 21 01:03:44 CET 2026 | API-05 | Completed | Pass | 05i Nuxt/Electron gate 0 production; test 85 in 35 at baseline. |
| Mon Dec 21 01:03:44 CET 2026 | API-03 | Checkpoint | | 03f AC-019 new two-field MCP client and ordered regression suite. |
| Mon Dec 21 01:04:27 CET 2026 | API-03 | Checkpoint | Fail | 03f AC-019 new client got old value; 03g focused diagnostic with distinct client names |
| Mon Dec 21 01:04:58 CET 2026 | API-03 | Completed | Fail | 03g changed reference, sibling retained. Old at 0s, 2s and rediscovery; new on restart. API-F03. |
| Mon Dec 21 01:04:59 CET 2026 | API-05 | Checkpoint | | 05j type / hygiene after 03f, synthetic diagnostic removed. |
| Mon Dec 21 01:07:04 CET 2026 | API-05 | Completed | Pass | 05j 0 production, server 845 in 274 baseline; catalog and hygiene green. |
| Mon Dec 21 01:07:44 CET 2026 | API-REV-003 | Completed | Fail | 77% repository, 86% final; API-F03 next MCP use. DEC-044 separate pending decision. Focused review required. |
| Mon Dec 21 01:25:19 CET 2026 | API-REV-004 | Started | | CRR-008 SR-036 AC-019, current dist before first 03f rerun. No live gate. |
| Mon Dec 21 01:25:50 CET 2026 | API-03 | Started | | Rebuilt dist including closeServerInstance; 03f-r4 unchanged regression first. |
| Mon Dec 21 01:26:14 CET 2026 | API-03 | Checkpoint | Pass | 03f-r4 4/4. Unchanged red test uses new primary immediately and retains other field. |
| Mon Dec 21 01:26:52 CET 2026 | API-03 | Checkpoint | | 03g-r4 / 03h single case -t AC-019, only test-owned servers. |
| Mon Dec 21 01:28:34 CET 2026 | API-03 | Completed | Pass | 03g-r4 / 03h 1 selected, 3 filtered. Immediate through restart all new, sibling intact. Configure via connected client starts exactly one new STDIO server on next use. |
| Mon Dec 21 01:28:34 CET 2026 | API-04 | Started | | 04s affected session cleanup, scripted linked_skills no model. |
| Mon Dec 21 01:29:58 CET 2026 | API-04 | Completed | Pass | 04s 5/5, separate runs and gateway, delegated 60s idle teardown; fixture directory gone. |
| Mon Dec 21 01:30:04 CET 2026 | API-05 | Started | | 05k server type gate, test catalog and artifact hygiene after 988b5fd221. |
| Mon Dec 21 01:31:16 CET 2026 | API-05 | Completed | Pass | 05k production 0, test 845/274 at baseline; 3665 catalog and hygiene pass. |
| Mon Dec 21 01:31:46 CET 2026 | API-REV-004 | Completed | Blocked | API-F03 resolved. 84% repository, 93% final. Await DEC-044 for 08i; no handoff. |
| Mon Dec 21 04:05:55 CET 2026 | API-REV-005 | Started | | DEC-044 accepted for beta. Verify prior 04p and 08j plus IMP-30/31; no live calls or product changes. |
| Mon Dec 21 04:06:43 CET 2026 | API-REV-005 | Completed | Pass | 85% repository, 96% final for beta. DEC-044 accepted, 08i Not Tested. 04p assertions and 08j no-key checked; review required. |
| Mon Dec 21 04:16:04 CET 2026 | API-REV-006 | Started | | CRR-009 TR-001..004 suite setup and instructions. Synthetic fixtures only. |
| Mon Dec 21 04:20:00 CET 2026 | API-09 | Started | | 09a-c actual settings mutation, SDK mount and synthetic shared-home boundaries. |
| Mon Dec 21 04:20:48 CET 2026 | API-09 | Checkpoint | | 09abc collection failed: Vitest did not resolve package alias in mjs. Moved installer into shared test-support with explicit built imports. |
| Mon Dec 21 04:21:23 CET 2026 | API-09 | Checkpoint | Pass | 09abc2 4/4. Both auth modes saved, node and run use separate proxy passes, synthetic HTTPS reads after private HOME switches, twice READY. |
| Mon Dec 21 04:21:23 CET 2026 | API-09 | Checkpoint | | 09d: server type gate, catalog and hygiene. |
| Mon Dec 21 04:22:38 CET 2026 | API-09 | Checkpoint | | 09d server + catalog pass. Hygiene flags untracked installer; staged module and declaration for recheck. 09e web typecheck. |
| Mon Dec 21 04:24:31 CET 2026 | API-09 | Checkpoint | Pass | 09e web at baseline. 09f synthetic doc recipe, command audit and node --check. 09g hygiene recheck. |
| Mon Dec 21 04:24:55 CET 2026 | API-09 | Completed | Pass | 09g hygiene passed with both new test-support files staged. No baseline edits, no paid requests. |
| Mon Dec 21 04:26:08 CET 2026 | API-REV-006 | Completed | Pass | 85% repository, 96% final for beta. 4f47aebf99; TR-001–004 re-review required. |
| Mon Dec 21 04:51:44 CET 2026 | API-01r7 | Started | | DR-001 CRR-011: IR-007 integrated checks and prior case applicability. No live gate. |
| Mon Dec 21 04:53:01 CET 2026 | API-01r7 | Completed | Pass | Four shared paths, 0 of 91 test/support deltas. IMP-39..43 sufficient; 04p/08j/09b and availability still valid. No suite or provider rerun. |
| Mon Dec 21 04:53:01 CET 2026 | API-REV-007 | Completed | Pass | IR-007, CRR-011, DR-001: 85% repository, 96% final beta scope. No durable test changes. |
