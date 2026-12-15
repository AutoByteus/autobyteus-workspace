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
