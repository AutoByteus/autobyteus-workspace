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
