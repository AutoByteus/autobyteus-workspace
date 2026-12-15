# API/E2E test progress — 771
Round 1; see api-e2e-execution-coverage-report.md and api-e2e-coverage-investigation.md.

| UTC | ID | Event | Result | Detail |
|---|---|---|---|---|
| 11:20:54 | API-00 | Started | - | IR-002 and earlier unaffected evidence |
| 11:21:14 | API-00 | Completed | Reused | Scoped only: IR-002 reruns supersede changed owners; no full-suite claim. |
| 11:21:15 | API-01 | Started | - | Narrow MR-01/02: current in-process server, scripted AGY/Grok, W9/W18 |
| 11:21:32 | API-01 | Checkpoint | Setup | Missing untracked application-sdk-contracts dist; no cases collected |
| 11:23:11 | API-01 | Completed | Pass scoped | MR-01/02 2 passed; 8 unselected, separate regression follow-through |
| 11:26:43 | API-02P | Started | - | Focused in-process source chain; in-memory transport, explicit lead only |
| 11:26:57 | API-02P | Completed | Fail | Both addresses in peer and outcome; neither in delegate_task text. No pending ID. |
| 11:27:31 | API-02T | Started | - | Raw parser and tool service with real RuntimeChoiceCheck; negative control ghost |
| 11:27:46 | API-02T | Completed | Fail | Ghost named with list; valid lead loses editor and writer, despite both in peer response. |
| 11:28:08 | API-02C | Started | - | Vitest list only; no server or peer execution |
| 11:28:19 | API-02C | Completed | Pass | Collection only: pairing + 2 cases. No execution. |
| 11:37:37 | API-02T | Started | - | Round 2, inspect fix evidence |
| 11:37:37 | API-02T | Completed | Reused | IMP-15 same probe passes; IMP-16 new control + 45 green |
| 11:37:37 | API-02P | Started | - | Recheck CR-006. Distinct from IMP-15: also checks internal outcome |
| 11:37:56 | API-02P | Checkpoint | Harness | Old probe expected internal launchNeeded after formatting. Peer and final answer correct. Observe pre-format outcome instead. |
| 11:37:58 | API-02P | Completed | Pass | Pre-format addresses reach delegator, no pending ID |
| 11:40:54 | API-03D | Started | - | Narrow clock test: silent vs not ready, production proposal log and router, synthetic failure and agent run |
| 11:41:27 | API-03D | Checkpoint | Harness | Cold case stores at 41 s; silent double lacked isActive; add and rerun. Check at 35 s independently of 40 s query. |
| 11:41:39 | API-03D | Completed | Fail | Silent stores 35000 ms; cold start: nothing stored at READY t+40000, appends at 41000 ms |
| 11:42:10 | API-03W | Started | - | Independent real timers, real store + recorder, delayed createAgentRun; not provider inference |
| 11:43:09 | API-03W | Completed | Fail | Real timers: READY at 40101 ms absent record; recorder null/null; released 41001 ms; wrote 41002 ms |
| 11:43:09 | API-03D | Started | - | Check final red regression after synchronizing any in-flight log append before READY read |
| 11:43:23 | API-03D | Completed | Fail | Final regression red, same 35000/41000 ms |
| 11:43:24 | API-02C | Started | - | Recollect updated remote cases and MR-05 after stale rewrites |
| 11:43:49 | API-02C | Completed | Pass | 10 collected only; no pair or MR behavior claimed. |
| 11:53:01 | API-03D/W | Started | - | Round 3 inspect IR-004 regression reruns |
| 11:53:01 | API-03D/W | Completed | Reused | IMP-18 111 green, IMP-19 wall stored +35000 ms, accepted true |
| 11:53:01 | API-02 | Started | - | Fresh pnpm -C autobyteus-server-ts test:integration:prepare, load 16.74 |
| 11:53:36 | API-02 | Checkpoint | Built | Integration prerequisites are present. Focused pair: RC-03 RC-771A/B |
| 11:54:12 | API-02 | Completed | Pass | RC-03 and RC-771A/B 3 passed. 60 unselected. |
| 11:54:20 | API-01 | Started | - | IR-004 carry changed: all MR including W18 and updated reset |
| 12:03:17 | API-01 | Checkpoint | Active | MR-09 routed after crash and thrown error; host fseventsd 57%; measure test-root delivery/close before interpreting timing. |
| 12:03:52 | API-01 | Checkpoint | Diagnose | 9/10 pass. MR-04 quick only 2 logged at assertion under load. Watcher delivery/close 12/1 ms. |
| 12:03:57 | API-03 | Started | - | Focused built UL-17: auto-approve off; isolated model and Codex limit |
| 12:04:23 | API-03 | Completed | Pass | UL-17 auto-approve off: TURN_FAILED, ASKING with history, READY router, CONTINUE_TURN accepted, person accepted true. |
| 12:04:32 | API-03 | Started | - | Focused UL-03 and UL-14 scripted answer vs silence on built server |
| 12:05:34 | API-03 | Completed | Pass | UL-03 UL-14 scripted router switched on tool answer and via history after silence; 2/2. |
| 12:05:34 | API-01 | Checkpoint | Harness | Grok prompt fixture holds catalog update behind session/prompt absent from discovery-only reads. Deliver recorded update on initialize for discovery. Recheck MR-02/04, unchanged delays and assertions. |
| 12:05:35 | API-01 | Started | - | Discovery fixture recheck, ordered bursts |
| 12:09:16 | API-01 | Checkpoint | Harness | Quick now passes. Slow first 25 s answer expired; 1 posted vs 2 expected, because short fake Grok processes also never answered _x.ai/billing (8 s per report). Replay billing on those processes. |
| 12:09:17 | API-01 | Started | - | Discovery and billing fixture recheck MR-02/04, unchanged timings |
| 12:11:05 | API-01 | Completed | Pass | MR-02 and MR-04 pass with realistic catalog and billing. Other 8 pass before test-only fixture adjustment. |
| 12:11:07 | API-06 | Started | - | UL-18A  delegated failures |
| 12:12:24 | API-06 | Checkpoint | Diagnose | UL-18A both started on Codex; own stream with root_kind=agent for Team member never CONNECTED. Check actual client addressing. |
| 12:12:59 | API-06 | Checkpoint | Harness | Client uses the copy's own browse subject in activeContextStore: Team run for delegated member; agent run for agent copy. Use that for stream + GraphQL. |
| 12:13:00 | API-06 | Started | - | UL-18A  delegated failures |
| 12:13:30 | API-06 | Completed | Pass | UL-18A both pass with real delegated Team under agent. |
| 12:13:31 | API-06 | Started | - | UL-18[BC]  delegated failures |
| 12:14:16 | API-06 | Completed | Pass | All 4 on real Org: delegated agent and task Team member, limit and ordinary error. |
| 12:14:16 | API-05 | Started | - | UL-19 application-owned on built server, auto-approve on |
| 12:14:42 | API-05 | Completed | Pass | UL-19 imported package → application-run launch → failure → shared ASKING/READY → no automatic switch. |
| 12:14:43 | API-02 | Started | - | Paired loopback RC-03 orRC-771[CDE] |
| 12:15:22 | API-02 | Completed | Pass | RC-03 and RC-771C/D/E all passed; retired peer model, race, interrupted start and restart. |
| 12:15:28 | API-03 | Started | - | Built baseline blocked-router, history, node fallback and restart, off |
| 12:16:03 | API-03 | Completed | Pass | 7 baseline incl UL-07 READY history off, no detection or switch; UL-04 restart. |
| 12:16:03 | API-03 | Started | - | Built remaining baseline exhausted launches, delegation and late detection UL-01 seeds exhaustion |
| 12:16:57 | API-03 | Completed | Pass | UL-01/06/08/10–13 all passed, including AGY late detection and delegation. |
| 12:16:58 | API-02 | Started | - | Paired loopback RC-03 orRC-771[FG] |
| 12:18:15 | API-02 | Completed | Pass | RC-03 and RC-771F/G deleted sender and auto-off timeout, Cancel, immediate start on defaults. |
| 12:18:19 | API-02 | Started | - | Paired loopback RC-0[23459] orRC-17 orRC-26  |
| 12:19:41 | API-02 | Completed | Pass | RC-02…05/09/17/26 pass; explicit validation, default change, listing, peer refusals. |
| 12:19:42 | API-02 | Started | - | Paired loopback RC-03 orRC-39 orRC-4[01]  |
| 12:21:48 | API-02 | Completed | Pass | RC-03 and RC-39–41 pass, router answer after 30 s, silence after 40 s. |
| 12:21:48 | API-03 | Started | - | ULP-01/02 signed-out router peer copy and exhausted launch |
| 12:22:23 | API-03 | Completed | Pass | ULP-01/02 2 passed: peer copy recovery visible in alpha tree, node fallback startup. |
| 12:22:29 | API-03 | Started | - | TFC changed callsites TFC-03 , TFC-04[cefhk], TFC-0[68] , TFC-1[267] , TFC-820  |
| 12:23:18 | API-04 | Checkpoint | Prepare | High load: inspect vault status with same built CLI as pnpm test-vault status (skip rebuild for discovery only). No secret reads. |
| 12:25:11 | API-03 | Completed | Pass | 12 TFC selected pass: stopped Team restart, Org roots, race, invalid settings, archive and no model. |
| 12:25:12 | API-03 | Started | - | Focused changed setting + subsequent request and crash while asking |
| 12:26:51 | API-03 | Checkpoint | Diagnose | UL-20 pass. UL-21 initial ASKING and node restart; no top-level TURN_FAILED on reconnect in 60s. Inspect actual restored frame placement. |
| 12:27:11 | API-03 | Checkpoint | Harness | Reconnect delivers AGENT_STREAM_SNAPSHOT.frames, not standalone live frames. Check nested TURN_FAILED then reconstruct picker. |
| 12:27:17 | API-03 | Completed | Pass | UL-20 settings and feedback. High effort accepted false, next Auto turn low. |
| 12:27:17 | API-03 | Started | - | Only interrupted asking after correcting restored snapshot read |
| 12:28:15 | API-03 | Completed | Pass | UL-21 reconnect nested failure same turn; history READY after 40 s, switched with null proposer/accepted. |
| 12:28:16 | API-08 | Started | - | Focused MCP delegation runtime schema |
| 12:28:34 | API-08 | Completed | Pass | MCP schema: 3 integration tests. |
| 12:28:36 | API-08 | Started | - | Demo operations and mobile case IDs |
| 12:28:57 | API-08 | Checkpoint | Diagnose | Demo operation coverage red, 5 unanswered entries; check current operation changes vs base and demo build enforcement. Case ID spec green. |
| 12:29:22 | API-08D | Started | - | Independent A/B: built-in source coverage checker over tracked web source at base and reviewed impl, no test changes. |
| 12:29:50 | API-08D | Completed | Fail | Base 277 covered; reviewed source alone 282 with five unanswered. F-771-03. |
| 12:29:50 | API-08 | Completed | Fail | mobileBuildChecks.spec.ts operation coverage red; 12 pass, one fail across both files including 5/5 case IDs. Compiled demo not run. |
| 12:30:12 | API-07 | Checkpoint | Prepared | Updated settings fixture and probe, MSP-771-1; syntax and case IDs only. Browser execution deferred following F-771-03. |
| 12:30:20 | API-08C | Started | - | New mobile case registered; check catalog and changed test/evidence whitespace |
| 12:30:31 | API-08C | Completed | Pass | 3631 files, 65 groups. Test manifests recognized. git diff --check clean. |
| 12:32:29 | API-05 | Checkpoint | Scope | SR-018 incoming; recheck app ownership and proposal integration V26–30 after 844 merge. |
| 12:32:29 | API-REV-003 | Completed | Fail | F-771-03 demo coverage base clean, five unanswered on change. 72.1%; remaining cases carried. |

### API-REV-004 — 2026-12-15 UTC

| UTC | ID | Action | Result | Detail |
|---|---|---|---|---|
| 12:40:12 | API-08D | Reused | Pass | CRR-008 IR-005 IMP-21/22/23, 282/282 source and compiled; F-771-03 resolved pre-integration. |
| 12:40:12 | API-04P | Started | - | Clone f5f6300786 away from SR-018 concurrent implementation. Frozen install. |
| 12:41:58 | API-04V | Started | - | f5f6300786 frozen install passed; build reviewed server, check test vault status |
| 12:42:05 | API-04P | Completed | Pass | Private f5f6300786 clone and frozen install (pnpm 10.28.2, store reused). |
| 12:42:05 | API-07S | Started | - | Add SW-proposal in dedicated fixture mode: late AGY limit, two open pickers, controlled answer after edit, first launch. |
| 12:42:34 | API-04V | Completed | Pass | Built server; pnpm test-vault status provider.anthropic.api-key configured. No user login required. |
| 12:42:41 | API-04 | Started | - | UL-16 gated vault Claude, replay limit on Codex; automatic and manual |
| 12:43:40 | API-04 | Completed | Pass | Claude Haiku called real router tool. Automatic +11231ms; manual on second run person, proposedBy model_router, accepted true. 1/1 selected. |
| 12:43:40 | API-07S | Checkpoint | Prepared | node --check three files. Execution pending production bundle. |
| 12:43:41 | API-07B | Started | - | Build production mobile web in private clone |
| 12:44:21 | API-07B | Completed | Pass | Production bundle clean of demo, dist-mobile/public. |
| 12:45:07 | API-03Q | Started | - | UL-22: three Team members simultaneously fail. Compare trace ts, proposal log, GraphQL. One held reply; no late post. |
| 12:45:14 | API-03Q | Started | - | One filtered case (UL-22) under load; single server |
| 12:46:16 | API-03Q | Completed | Pass | UL-22 one post, all three READY at +34999ms, history each, two busy one timeout. |
| 12:46:18 | API-07M | Started | - | MSP-771-1 paired production phone, desktop and extra peer |
| 12:49:00 | API-07M | Checkpoint | Investigate | msp1 timeout peer settings on desktop; Alpha stored peer low with reason. Add screen and query traces. |
| 12:49:05 | API-07M | Started | - | Retry desktop and phone with failure screenshots, operation outcomes on desktop |
| 12:51:07 | API-07M | Checkpoint | Fixture | Alpha msp2 pending row 12:50:17.946 waiting, gpt-peer-771 low; raw trace exactly user CALL_TOOL and assistant CALLED, no tool step. Use streamed real MCP result like MSP-778. |
| 13:08:05 | API-07M | Checkpoint | Fixture | msp2 stopped. Phone screenshot confirms no tool call segment. Retry integrated build with real streamed result. |
| 13:08:05 | API-REV-004 | Checkpoint | Scope | CRR-009 integrated source 6ef24ec75f (IR-006), merge 3e086fe96e. Private clone updated to source before quiet window; old server must be rebuilt. |
| 13:08:05 | API-REV-004 | Checkpoint | Pause | Solution Designer requested no builds, suites, emulators or probes until 2026-12-15 15:20 CET (14:20 UTC) for 848. No runs active. Light preparation only. |
| 13:09:42 | API-05 | Checkpoint | Design | Stage UL-19 integrated in private clone; app agent opens +10, response +25, Team edit, off history, binding no duplicate. Extend standalone V31. No execution in quiet window. |
| 13:11:27 | API-04K | Checkpoint | Prepared | Staged UL-23 V32 separately gated in private scratch. Synthetic newsletter journal, server index, live consent and cross-run knowledge use. No run started. |
| 13:11:52 | API-REV-004 | Checkpoint | Prepared | 6ef24ec75f integrated client + server test edits in $D/r4 only (not transferred to shared checkout); UL-23 in $D/v32.txt. No probes or builds active. Rebuild before execution after quiet window. |
| 13:28:04 | API-REV-004 | Checkpoint | Pause | After platform update: only quiet-window wait interrupted; no active test. r4 staged files and private evidence intact. Shared checkout has newer, unreviewed DEC-025 source, separate from 6ef24ec75f. |
| 13:43:05 | API-REV-004 | Checkpoint | Resume | Quiet window cancelled by founder via Solution Designer. No shared phone/emulator; only isolated desktop Chrome contexts. |
| 13:43:19 | API-08N | Started | - | Integrated syntax and targeted TypeScript transpilation in private clone; validate frozen workspace links, no production build at high load. |
| 13:43:26 | API-08N | Completed | Pass | Six JavaScript syntax checks, three TypeScript transpilation checks and frozen offline install. Not a typecheck. |
| 13:43:52 | API-08T | Started | - | Check diagnostics for three edited TS files only against integrated tsconfig.tests (not full gate). |
| 13:44:19 | API-08T | Checkpoint | Fixture | ES2022 target has no findLast in UL-22. Use reverse().find on the newly read array. |
| 13:44:27 | API-08T | Completed | Pass | 0 targeted semantic errors in three files; full gate still required on final revision. |
| 13:44:39 | API-08C | Started | - | Validate updated probe annotations, case modules and folded fixture count in private integrated clone. |
| 13:44:58 | API-08C | Completed | Pass | check:test-catalog: 3641 test files, 65 groups, 718 folder lines. |
| 13:45:25 | API-08G | Started | - | One case: web codegen from integrated source schema and changed-schema control |
| 13:46:03 | API-08G | Completed | Pass | One source-generated GraphQL comparison plus negative control; 6ef24ec75f integrated server. |
| 13:46:10 | API-01 | Started | - | 6ef24ec75f integrated studio source: MR-02 local route and MR-08 MCP list under updated template (two filtered cases) |
| 13:46:53 | API-01 | Checkpoint | Inspect | MR-02 pass, MR-08 MCP exactly list_available_agent_runtimes, propose_runtime_and_model, search_memory. Check AGY native vs MCP policy (DEC-023). |
| 13:47:12 | API-01 | Checkpoint | Fixture | AGY_NATIVE_TOOL_NAMES run_command, view_file, write_to_file are native. Assert configured names via installed definition, scoped MCP list separately. |
| 13:47:18 | API-05B | Started | - | Refresh integrated shared packages, server and application artifacts at reviewed 6ef24ec75f |
| 13:47:58 | API-05B | Completed | Pass | 6ef24ec75f integrated build: server, SDKs, devkit and Brief Studio package ready. |
| 13:47:59 | API-05 | Started | - | UL-19: isolated Studio + imported app, AGY/Codex/LM Studio fixtures, app and Team bindings, 10/25s settlement, decisions |
| 13:48:57 | API-05 | Completed | Pass | UL-19: +10005 picker, +26032 settled; Team alternate accepted false, agent true, off history, no automatic or duplicate. |
| 13:49:00 | API-05S | Started | - | Narrow single case V31 standalone host immediate picker, no switch/proposal logs and real continue |
| 13:49:32 | API-05S | Completed | Pass | Standalone V31, 1172ms, AGY default no settings, single continuation and neither record present. |
| 13:49:57 | API-01 | Started | - | Only MR-08 on isolated AGY, source, one worker; split configured template from MCP exposure |
| 13:50:31 | API-01 | Completed | Pass | MR-02 and MR-08, after separating nine configured tools and three on AGY agent MCP. Search exactly once. No collaboration. |
| 13:50:31 | API-04V | Started | - | Verify selected test vault via built CLI on fresh prep6 artifacts (no build). |
| 13:50:31 | API-04V | Completed | Pass | Updated CLI selected provider.anthropic.api-key via isolated test vault. |
| 13:50:38 | API-04K | Started | - | Only UL-23, V32 real test vault router, indexed synthetic newsletter turn in temporary server. No user journals. |
| 13:51:18 | API-04K | Checkpoint | Investigate | V32 Sonnet wrote 286 bytes before approval following search_memory; no approval question. Check actual template installation and repeat isolated. |
| 13:51:52 | API-04K | Started | - | Repeat only UL-23 fresh root, identical synthetic journal and prompt, compare installed template, initial and preapproval file size, prompt compliance |
| 13:52:53 | API-04K | Checkpoint | Investigate | Second new Sonnet node verified installed template, 0 bytes before yes, 380 after. New Haiku router posted proposal without a Read (tool #0). Capture full turn to exclude late persistence. |
| 13:53:08 | API-04K | Started | - | Third and final isolated UL-23 diagnostic: identical input; wait for fresh router turn completion, check stored tool order |
| 13:53:41 | API-04K | Checkpoint | Fixture | Third run installed template identical, search OK and no prior write. Offered "If you want, I can create …" (valid offer, test rejected lack of ?). Include affirmative conditional offers, rerun after fixture correction. |
| 13:53:41 | API-04K | Started | - | Correct conditional-offer assertion only; identical journal and prompt, no waiver of prior early write |
| 13:54:13 | API-04K | Completed | Fail | F-771-04 V32: latest fresh server, installed template matches 6ef24ec75f, initial 0, search landed on synthetic journal, Write before any Yes, 333 bytes with Sonnet. Initial run 286 characters (correct unit), second confirmed 380 after consent but no read; conditional offer on third. |
| 13:54:13 | API-08T | Started | - | Check diagnostics for final test changes (3 targeted), syntax, no production changes. |
| 13:54:18 | API-08T | Completed | Pass | Three targeted diagnostics zero; six JS syntax checks; diff whitespace clean. |
| 13:57:40 | API-REV-004 | Completed | Fail | 72.9%; F-771-04 UL-23 V32 premature write. Focused failure-origin review; integrated follow-through in execution report. |
| 14:00:26 | API-04K5 | Started | - | DEC-026 SR-024 supersedes consent. Prepare UL-23 for three instruction-based runs; CRR-012 still Fail on CR-010; no live claim. |
| 14:01:02 | API-08T5 | Started | - | UL-23 only TS diagnostics, no suite or live provider invocation. |
| 14:01:13 | API-08T5 | Completed | Pass | UL suite syntactic and semantic diagnostics 0 (tsconfig.tests, changed file only), git diff --check clean. |
| 14:01:13 | API-04K5 | Checkpoint | Prepared | UL-23: no confirmation, verify journal hit, saved lesson, disclosure, completed reader order. Three fresh live runs require reviewed CR-010 prompt. |
| 14:05:40 | API-00R5 | Started | - | CRR-013 IR-009. Rebase private validation files on exact handoff 8ace3aeaae, existing frozen dependencies only if identical. |
| 14:05:49 | API-00R5 | Completed | Pass | 8ace3aeaae detached private checkout, previous frozen install manifests and lockfile unchanged; no tracked diff. |
| 14:05:49 | API-04V5 | Started | - | Verify vault provider status via CLI, no value access. |
| 14:06:30 | API-04V5 | Completed | Pass | pnpm test-vault status rebuilt server, shared packages and SDK via project script; provider.anthropic.api-key CONFIGURED. Private clone at 8ace3aeaae. |
| 14:06:31 | API-04K5 | Started | - | 8ace3aeaae rebuilt, gated UL-23  isolated k51, synthetic fixtures only |
| 14:07:13 | API-04K5 | Completed | Fail | k51 1/3: synthetic journal hit, saved 288 bytes + disclosed Sonnet; distinct Haiku reader TURN_COMPLETED, sole tool call propose_runtime_and_model, missing read. |
| 14:07:14 | API-04K5 | Started | - | 8ace3aeaae rebuilt, gated UL-23  isolated k52, synthetic fixtures only |
| 14:07:47 | API-04K5 | Checkpoint | Fixture | k52 saved 434 bytes. Explicit I created … It records one lesson, correct disclosure rejected by vocabulary check before reader. Not a product miss. Keep transcript; replace invalid trial. |
| 14:07:48 | API-04K5 | Started | - | 8ace3aeaae rebuilt, gated UL-23  isolated k52b, synthetic fixtures only |
| 14:08:28 | API-04K5 | Completed | Fail | k52b 2/3: explicit Marigold fallback saved 317 bytes + disclosed, search hit. New Haiku TURN_COMPLETED, sole proposal, no read. |
| 14:08:29 | API-04K5 | Started | - | 8ace3aeaae rebuilt, gated UL-23  isolated k53, synthetic fixtures only |
| 14:09:17 | API-04K5 | Completed | Fail | k53 3/3: synthetic journal hit, saved 392 bytes + explicit lesson. New Haiku TURN_COMPLETED only propose_runtime_and_model. F-771-05 0/3 reads. |
| 14:09:17 | API-08N5 | Started | - | TypeScript changed UL suite incl. notice comparisons, V36 older persisted continuation. |
| 14:09:22 | API-08N5 | Completed | Pass | UL suite syntactic and semantic diagnostics 0, git diff --check clean. |
| 14:09:23 | API-04L5 | Started | - | 8ace3aeaae rebuilt, gated UL-16  isolated l51, synthetic fixtures only |
| 14:10:23 | API-04L5 | Completed | Pass | l51 UL-16 live manual and auto; V33/35 automatic notice details identical live and agentRunHistoryPage. |
| 14:10:23 | API-03N5 | Started | - | 8ace3aeaae rebuilt targeted notices n51 UL-(20|24)  |
| 14:10:52 | API-03N5 | Completed | Pass | n51 UL-20/24 2 passed: automatic Codex settings and native history identical metadata, pre-771 trace after restart retains content/preface without details. |
| 14:10:53 | API-03N5 | Started | - | 8ace3aeaae rebuilt targeted notices n52 UL-(03|14)  |
| 14:11:21 | API-08C5 | Started | - | pnpm check:test-catalog on updated UL suite. |
| 14:11:50 | API-08C5 | Completed | Pass | 3641 files / 65 groups / 718 folder lines. |
| 14:11:50 | API-03N5 | Completed | Pass | n52 2/2 UL-03 router to native; UL-14 silent deadline and history chooser. Both native live and stored notice payloads match. |
| 14:12:38 | API-REV-005 | Completed | Fail | F-771-05 V32: missing read in 3/3 completed trials; 75.0%. UL-16 and notice checks passed. Focused failure-origin review. |
| 14:22:15 | API-00R6 | Started | - | CRR-015: compare private checkout with full 8ace3aeaae server, prepare focused IR-010 rebuild and recheck vault. |
| 14:22:41 | API-00R6 | Completed | Pass | 51d2a7b902 exact runtime delta two files. TS targeted emit, copy-build-assets, exact JS delta, cmp template, provider.anthropic.api-key CONFIGURED. |
| 14:22:42 | API-04K6 | Started | - | 51d2a7b902 rebuilt, gated UL-23  isolated k61, synthetic fixtures only |
| 14:23:27 | API-04K6 | Completed | Pass | k61 1/3: synthetic journal hit, saved 293 bytes, explicit What I recorded, new Haiku TURN_COMPLETED Read #0 file + lesson, proposal #1. |
| 14:23:28 | API-04K6 | Started | - | 51d2a7b902 rebuilt, gated UL-23  isolated k62, synthetic fixtures only |
| 14:24:14 | API-04K6 | Completed | Pass | k62 2/3: synthetic journal hit, saved 423 bytes, explicit It records one lesson, new Haiku TURN_COMPLETED Read #0 file + lesson, proposal #1. |
| 14:24:15 | API-04K6 | Started | - | 51d2a7b902 rebuilt, gated UL-23  isolated k63, synthetic fixtures only |
| 14:24:59 | API-04K6 | Completed | Pass | k63 3/3: synthetic journal hit, saved 326 bytes, explicit Recorded disclosure, new Haiku TURN_COMPLETED Read #0 file + lesson, proposal #1. |
| 14:25:00 | API-04L6 | Started | - | 51d2a7b902 rebuilt, gated UL-16  isolated l61, synthetic fixtures only |
| 14:25:59 | API-04L6 | Completed | Pass | l61 no prior file: named Read error then proposal success, reminder present. Sonnet medium auto +10789 ms, same live and replay; Opus medium accepted true ASKING → READY +12022 ms. |
| 14:26:39 | API-REV-006 | Checkpoint | Scoped | IR-010 requested recheck complete, 3/3 V32 + UL-16 pass. Pending delta not covered; cumulative work open. |
