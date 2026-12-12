# API/E2E execution coverage report — autobyteus-778
**Pass — 95% scoped confidence (API-REV-005).** Integrated product ddab42d541, checked at 37dc681805 (CRR-011, IR-006 / DR-001). Large / High unchanged. Cases r5 supersede only the reached paths; retain earlier evidence elsewhere. SR-008: AC-010 is a required post-merge Delivery gate, not a result of these checks.
Large / High, reviewed; successful route Code Review, proportional test review required on pass.
Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-778-delegation-runtime/tickets/in-progress/autobyteus-778-delegation-runtime/evidence
ENV-1: macOS arm64 Node 22.23.1 pnpm 10.28.2 worktree 8d75bef6ce (product d954513e5a), test changes noted below. Clean env for E2E; no credentials.
## Cases
|Case|UC/AC|Boundary|Command or steps|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|API-01|001–013 / 001–009 partial|Reused|IMP-03 contract suites, IMP-10/11, IMP-12, IMP-19/20/21|—|Pass|—|—|git diff 97989e4a95 contracts and bf4577eb2f web empty, d954513e5a changed tickets only. See implementation-handoff.md rows. No binary or live integration inference.|
|API-02|001,002,007,008,009 / 001,003–005|Scoped MCP|API-02.log command: AGY MR-778 only; test added to model-routing-delegation.e2e.test.ts|1|Pass|API-02.log|1 passed, members[engineer].model, corrected first session via assertions|Real local team, default + inherited + named, routing active but no request or record, no new tree row on invalid model. Other 9 filtered.|
|API-05|All|Whole suites + typechecks|uptime; sysctl -n hw.ncpu|1|Not Tested|API-05-load.log|load averages|70–99 during narrow case, >20 from intake (55); TESTING.md Machine load. No current dist/app.js.|
|API-03|001,004,005,007,008,012 / 001–006|Scoped MCP to scripted Codex|API-03.log command + focused rerun -t whole-team|1 (ee3fc2a0d6+test)|Pass|API-03.log|First chapter high, Other chapter null; Plan high, writer high, review low|Agent case passed. Initial team driver incorrectly fell back to sender view for never-started member (ownRunOfAgent checks a memory folder that does not exist until activation); corrected to team WS. Restored delegator, first-ever member messages.|
|API-03N|004,009 / 002,008|Native + WS|API-03N.log command; canned native provider + Codex|1 (ee3fc2a0d6+test)|Pass|API-03N.log|native tool receipt; 1 passed|Actual native tool result and first-turn effort high. Five other cases filtered.|
|API-07|005,007 / 002–004 partial|CLI + scoped MCP|API-07.log command and embedded temporary Vitest probe|1 (ee3fc2a0d6+test)|Pass|API-07.log|2 passed, launched codex / launched claude|Both binaries call real tool via AGY session. Claude loopback canned SSE; Codex direct mcpServer/tool/call without inference. Actual stored effort high/high/low and scripted first turn. Not a signed-in production model turn.|
|API-08S|001,002,007,009,013 / 008|Skill and AGY|API-08S.log scoped MCP, WS + stored window|1 (ee3fc2a0d6+test)|Pass|API-08S.log|Live skill receipt, Stored skill receipt|Actual team members and launches after two reads; initial server assertion assumed bare receipt, corrected to actual envelope also pinned by agy-mcp-tool-call-transport. UI checked separately.|
|API-08W|009,013 / 008|Nuxt mount|API-08W.log command: successful AGY payload from API-08S through real presentation + ToolCallIndicator|1 (ee3fc2a0d6 + spec)|Fail|API-08W.log|expected [] to have a length of 3 but got +0|Bare receipt control yields three; AGY envelope yields zero. Old call correctly shows no list. No browser pass claimed.|
|API-10|All|Focused diagnostics|IMP-13 compiler method in API-10.log|1 (ee3fc2a0d6+test)|Pass|API-10.log|3 changed files; 0 diagnostics before baseline|No matching baseline entries (grep exit 1), not package checks.|
|API-09|all / 009|Docs|Read excerpts and compare with API-02,03,03N,07 + IMP-19|1|Pass|API-09.log|Agent example, Whole team, Named members, never with node|IDs explicitly illustrative; wording aligns with behavior.|
|API-04|003,009–011 / 005,007|Peer + regressions|Gated two-server incl RC-26, MR-01..09, project/restore checks|1|Not Tested|API-05-load.log|No built server|DEC-011 load bar; rerun after clean build, including new peer result assertions. No credit for static pin.|
|API-06|009,012|Fresh release package|Fresh clone / frozen install / unsigned arm64 build + package checks|1|Not Tested|API-05-load.log|80.88 at end|Build not safe, DEC-011. No signing/other OS claim.|
|API-08|009,013 / 008|Desktop and phone|MSP-778-1, full production phone probe, isolated app live/reopen|1|Next Round|API-08W.log, API-05-load.log|0 rows|Wait for card fix to finish mobile automation, DEC-011 headroom for builds. No packaged proof.|
|API-08W r2|009,013 / 008|Nuxt mount|API-08W-r2.log command unchanged|20b453b631|Pass|API-08W-r2.log|1 passed|CR-005 closes API-F01. IMP-24..26 also pass utility and browser components. No packaged proof.|
|API-02 r2|002,004,007 / 004–005|Scoped MCP|API-02-r2.log|20b453b631|Pass|API-02-r2.log|MR-778, 1 passed|After fixture update.|
|API-03 r2|005,007,012 / 003|Scoped MCP|API-03-r2.log|20b453b631+r2 tests|Pass|API-03-r2.log|2 passed, 6 first turns|Whole high/high/high, named high/high/low; asserts tree settings, stop + reopen before first turns of both lazy members.|
|API-03N r2|004,008 / 002,006|Native+WS|API-03N-r2.log|20b453b631+r2 tests|Pass|API-03N-r2.log|2 passed, usage not reported|Synthetic API provider allowed, high control.|
|API-02M|007 / 004|Admission|API-02M-r2.log|20b453b631+r2 tests|Pass|API-02M-r2.log|4 matrix: lines|No request or decision. Scripted report includes blocked Claude, validator stub; combined with scoped bypass and actual first turns, not four vendor sessions.|
|API-04L|008,011 / 005,007|Task MCP|API-04L-r2.log|20b453b631+r2 tests|Pass|API-04L-r2.log|5 refusals and start+assignment|Project files unchanged; one new copy, second assignment no launches.|
|API-04A|003,011 / 007|Task MCP|API-04A-r2.log|20b453b631+r2 tests|Pass|API-04A-r2.log|EXC-E2E-001 passed|Standalone root Team/Agent receipts, repeated assignment, views, sub-work.|
|API-04T|003,011 / 007|Task MCP|API-04T-r2.log|20b453b631+r2 tests|Pass|API-04T-r2.log|EXC-E2E-002/003 passed|Same journey under Team and Org roots.|
|API-10 r2|005,007,008|Focused diagnostics|API-10-r2.log|20b453b631+r2 tests|Pass|API-10-r2.log|151 true [], 5 files, 3 diagnostics|No new diagnostics. Matrix file 0 vs 5 baseline: check shrink with full server typecheck. No broad equivalence.|
|API-10B|all / required package gate|Focused compiler + project comparator|API-10B-r2.log script from server package|20b453b631|Fail|API-10B-r2.log|14 verified inputs, 5 lower|API-F02. Required shrink not applied. Not a full-package run; no increase seen in scope.|
|API-10C|all / required package gate|Focused control|API-10C-r2.log script in server|a8d348cd22 vs 20b453b631|Fail|API-10C-r2.log|base=0; head=1|Compared same 14 files, virtual git inputs against installed packages. First empty base selection discarded. API-F02 specific to changed inputs before API tests.|
|API-05 r2|all|Build and whole gates|uptime, ps -A (heavy jobs)|20b453b631|Not Tested|API-05-load-r2.log|789 test:e2e|Load under 20 but no exclusive slot at any checkpoint. DEC-011. No package typecheck claimed.|
|API-05S r3|all|Reused|pnpm -C autobyteus-server-ts typecheck|528da999bf load 38.32|Pass|IMP-29.log|0 production, 857 test diagnostics (exact), exit 0|Only tickets changed since.|
|API-10B r3|all|Scoped compiler|API-10B-r3.log script|528da999bf load 43.72|Pass|API-10B-r3.log|verified inputs 14, lower empty|Original set incl removed entries, same revision baseline.|
|API-10C r3|all|Scoped compiler|API-10C-r3.log script|a8d348cd22 528da999bf load 43.18|Pass|API-10C-r3.log|verified inputs 14, lower empty|Original set incl removed entries, same revision baseline.|
|API-05B r3|all|Clean server build|API-05B-r3.log header|528da999bf load 42.91|Pass|API-05B-r3.log|exit 0|build:full includes bootstrap smoke|
|API-05W r3|all|Web typecheck|API-05W-r3.log header|528da999bf load 39.58|Pass|API-05W-r3.log|exit 0|All web projects|
|API-05D r3|all|Contract dist|API-05D-r3.log header|528da999bf load 28.74|Pass|API-05D-r3.log|exit 0|Check declared outputs|
|API-05U r3|all|Server unit|API-05U-r3.log header|528da999bf load 28.68|Fail|API-05U-r3.log|exit 1|Includes architecture and migrations|
|API-05HR r3|all|Host fixture repro|API-05HR-r3.log header|528da999bf load 21.95|Fail|API-05HR-r3.log|exit 1|Rule 9 focused red|
|API-05H r3|all|Host fixture corrected|API-05H-r3.log header|528da999bf load 19.95|Pass|API-05H-r3.log|exit 0|After typed source.kind correction; no production change|
|API-10H r3|007|TS|API-10H-r3.log|b32b5d5bd2 + fixture|Pass|API-10H-r3.log|0 diagnostics|Fixture only.|
|API-05ST r3|all|Server typecheck|API-05ST-r3.log header|4e1ee6f7fc load 19.62|Pass|API-05ST-r3.log|exit 0|Recheck host fixture|
|API-05IP r3|all|Integration prep|API-05IP-r3.log header|4e1ee6f7fc load 24.53|Pass|API-05IP-r3.log|exit 0|Prerequisite for peers too|
|API-05I r3|all|Server integration|API-05I-r3.log header|4e1ee6f7fc load 27.63|Pass|API-05I-r3.log|exit 0|All ungated|
|API-05E r3|all|Server whole E2E|API-05E-r3.log|4e1ee6f7fc load 386.25|Fail|API-05E-r3.log|706 passed; 1 failed|RRB-2 teardown ENOTEMPTY checkpoint-nodejs; 983 skips.|
|API-05ER r3|all|RRB startup after checkpoint isolation|API-05ER-r3.log header|4e1ee6f7fc load 19.34|Pass|API-05ER-r3.log|exit 0|RRB-1..3 incl list|
|API-05STR r3|all|Server typecheck after RRB|API-05STR-r3.log header|98580c7e2e load 16.19|Pass|API-05STR-r3.log|exit 0|Final fixture TS|
|API-05N r3|all|Nuxt|API-05N-r3.log|98580c7e2e load 19.89|Not Tested|API-05N-r3.log|no final summary|Update interruption; rerun as 05NR.|
|API-05NR r3|all|Full Nuxt suite|API-05NR-r3.log header|98580c7e2e load 50.09|Fail|API-05NR-r3.log|exit 1|Resumed after update interruption|
|API-05IC r3|all|Icon bundle check|API-05IC-r3.log header|98580c7e2e load 119.51|Fail|API-05IC-r3.log|exit 1|AC-008 local package invariant|
|API-05IX r3|009,013 / 008|Local icon resolution|API-05IX-r3.log probe|98580c7e2e|Fail|API-05IX-r3.log|up false then true|Corrected diagnostic import, no file writes to product. The one missing glyph accounts for the complete difference.|
|API-05O r3|all|Conversation order|API-05O-r3.log header|98580c7e2e load 119.51|Pass|API-05O-r3.log|exit 0|Clean|
|API-06 r3|009,012|Fresh checkout|Release workflow as in investigation|macOS arm64|Next Round|API-05IC-r3.log|stale package|Build unsigned from corrected input. Signing, notarization and other OS: Not Tested (runner only).|
|API-08 r3|009,013 / 008|Isolated desktop and whole mobile-shell|MSP-778-1, desktop skill live and reopened|macOS arm64|Next Round|API-05IX-r3.log|missing expanded glyph|Wait for corrected local bundle. Check SVGs as well as launch rows.|
|API-04P r3|all|Projects|API-04P-r3.log header|98580c7e2e load 96.21|Pass|API-04P-r3.log|exit 0|8 pass. Real Claude inference gated.|
|API-04J r3|all|Existing task|API-04J-r3.log header|98580c7e2e load 104.13|Pass|API-04J-r3.log|exit 0|4 pass. Six unselected / gated; earlier A/T/L in r2.|
|API-04M r3|all|Model routing|API-04M-r3.log header|98580c7e2e load 32.67|Pass|API-04M-r3.log|exit 0|All 10: MR-01..09 & scoped MR-778|
|API-04 r3|010 / 005,007|Peer|API-04-r3.log header|98580c7e2e load 25.78|Fail|API-04-r3.log|52 passed incl RC-09/26; 9 red|RC-03 and RC-21 exact keys; 7 dependent failures (see 04R).|
|API-04R r3|all|Peer corrected shared session|API-04R-r3.log header|f6831b5a41 load 21.57|Pass|API-04R-r3.log|exit 0|61/61 including RC-03/09/21/26, dependent state and complete capture audit|
|API-05STP r3|all|Server typecheck after RC edits|API-05STP-r3.log header|f6831b5a41 load 71.49|Pass|API-05STP-r3.log|exit 0|Check server test files|
|API-05IC r4|all|Icon bundle check|API-05IC-r4.log header|2a4122c90c load 53.15|Pass|API-05IC-r4.log|exit 0|API-F03|
|API-05IX r4|all|Registry check|API-05IX-r4.log header|2a4122c90c load 53.15|Pass|API-05IX-r4.log|exit 0|API-F03|
|API-05NR r4|all|Previously failing Nuxt file|API-05NR-r4.log header|2a4122c90c load 53.15|Pass|API-05NR-r4.log|exit 0|API-F03|
|API-06C r4|all|Fresh clone|API-06C-r4.log header|2a4122c90c load 53.38|Pass|API-06C-r4.log|exit 0|Local branch, no development prep|
|API-06I r4|all|Frozen dependencies|API-06I-r4.log header|2a4122c90c load 98.36|Pass|API-06I-r4.log|exit 0|No development setup|
|API-06 r4|all|Unsigned package|API-06-r4.log header|2a4122c90c load 104.33|Pass|API-06-r4.log|exit 0|Workflow macOS arm64|
|API-06V r4|all|Prisma and terminal runtime|API-06V-r4.log header|2a4122c90c load 86.89|Pass|API-06V-r4.log|exit 0|release-desktop.yml 194–201 and 205–225|
|API-08D r4|all|Packaged desktop|API-08D-r4.log header|2a4122c90c load 79.28|Pass|API-08D-r4.log|exit 0|AC-008 live and reopen. API-08D-r4-{live,reopened}.png and API-08D-r4-probe.mjs; keyboard toggle, exact chevrons, three rows, cleanup.|
|API-08B r4|all|Production phone build|API-08B-r4.log header|7654d94991 load 83.07|Pass|API-08B-r4.log|exit 0|No development server used for phone|
|API-08 r4|all|Whole phone probe|API-08-r4.log header|7654d94991 load 91.25|Fail|API-08-r4.log|148 passed, 2 failed|MSP-778-1 passed; live and reopened API-08-r4-{live,reopened}.png. MSP-83-5 fixed (08R); MSP-28 out of scope, pre-existing FU-005 per CRR-009. Whole-run exit 1 retained.|
|API-08R r4|all|Phone targeted rerun with scoped observer|API-08R-r4.log header|cbddc6aef7 load 43.33|Pass|API-08R-r4.log|exit 0|MSP-83-5 both orders. MSP-28 passed on normal timing but remains out of scope under FU-005.|
|API-08T r4|all|MSP-28 controlled file timing|API-08T-r4.log header|cbddc6aef7 load 87.91|Fail|API-08T-r4.log|exit 1|Out of scope: FU-005 per CRR-009. Scheduled lookup and rename, no payload changes.|
|API-08T2 r4|all|MSP-28 controlled file timing|API-08T2-r4.log header|cbddc6aef7 load 74.64|Fail|API-08T2-r4.log|exit 1|Out of scope: FU-005 per CRR-009. Scheduled lookup and rename, no payload changes.|
|API-08B r5|AC 008|Integrated production phone|API-08B-r5.log header|37dc681805 load 17.99|Pass|API-08B-r5.log|exit 0|DR-001|
|API-08 r5|AC 008|Integrated phone cases|API-08-r5.log header|37dc681805 load 24.71|Pass|API-08-r5.log|exit 0|MSP-778-1; 83-5; 781-6; 789-1/2|
|API-01 r5|001–009|Integrated gates and reached tests|IR-006 and exact commands in IMP logs|ddab42d541 / 58d83880f2|Pass|IMP-35..45 (36 superseded by 37)|586 server and 68 web; both typechecks; strict cycles zero new pairs|Reused, not a second run. Only tickets changed after ddab42d541.|
|API-06 r5|AC 008|Integrated desktop package|API-06-r5.log header|37dc681805 load 65.45|Pass|API-06-r5.log|exit 0|DR-001 receipt build only; no release|
|API-08D r5|AC 008|Integrated packaged desktop|API-08D-r5.log header|37dc681805 load 34.99|Pass|API-08D-r5.log|exit 0|AC-008 probe as in evidence/API-08D-r4-probe.mjs|
|API-03 r5|AC 001–006,008|Integrated launch decisions|API-03-r5.log header|37dc681805 load 45.08|Pass|API-03-r5.log|4 passed (4)|Includes delayed team restore and skill|
|API-03N r5|AC 002,006,008|Integrated native tool launch|API-03N-r5.log header|37dc681805 load 63.74|Pass|API-03N-r5.log|7 passed (7)|Scripted local provider and WS|
|API-05ER r5|AC 001|Integrated retired agents|API-05ER-r5.log header|37dc681805 load 70.77|Pass|API-05ER-r5.log|3 passed (3)|RRB incl discovery|
|API-04M r5|AC 001,004,005,007|Integrated model routing|API-04M-r5.log header|37dc681805 load 76.28|Pass|API-04M-r5.log|10 passed (10)|MR-01..09 + MR778|
|API-04J r5|AC 005,007|Integrated existing task copy|API-04J-r5.log header|37dc681805 load 37.11|Pass|API-04J-r5.log|8 passed, 2 skipped (10)|No live Claude|
|API-04R r5|AC 005,007|Integrated two-server pair|API-04R-r5.log header|37dc681805 load 69.92|Pass|API-04R-r5.log|61 passed (61)|Full shared session incl RC09/26|
|API-04P r5|AC 003,007|Integrated projects|API-04P-r5.log header|37dc681805 load 36.80|Pass|API-04P-r5.log|8 passed, 1 skipped (9)|Defaults, lazy and forest restore|
|API-05IS r5|AC 007|Incoming migrations|API-05IS-r5.log header|37dc681805 load 21.33|Pass|API-05IS-r5.log|10 passed (10)|Startup roots|
|API-05IA r5|AC 007|Incoming application paths|API-05IA-r5.log header|37dc681805 load 17.54|Pass|API-05IA-r5.log|17 passed (17)|Native conversation, launch settings and import|
|API-05IH r5|AC 001,007|Incoming standalone application|API-05IH-r5.log header|37dc681805 load 41.82|Pass|API-05IH-r5.log|6 passed (6)|Read, reopen, stop and native tool visibility|
|API-05IL r5|AC 001,007|Incoming running agents|API-05IL-r5.log header|37dc681805 load 41.35|Pass|API-05IL-r5.log|2 passed (2)|Native and MCP discovery|

Round 4: same macOS host and tool versions. 7e176f8956..2a4122c90c changed only the generated local icon bundle and ticket records. Reuse earlier green server, contract, desktop component, assignment, discovery, conversation-order and two-node cases (unchanged inputs); IMP-33 and 34 confirm the updated glyph and mocked render; reran the prior red independently. API-06 and 08D on fresh 2a4122c90c; 7654d94991 adds phone assertions only. Raw logs /tmp/api778.WwySga/<case number>-r4; committed excerpts by ID. 06V script is the exact workflow lines stated in Cases, run with bash -ex. API-08D probe saved in evidence; copy next to the fresh checkout, run from that checkout with Node. 06 signing, notarization and other OS Not Tested, runner-only per TESTING.md.

Environment clarification: Round 2 (r2) macOS arm64 Node 22.23.1 / pnpm 10.28.2, 20b453b631 (product 89bbac4d37), ac3cf237fb test delta. Commands in evidence headers from worktree root unless noted; HOME=<temp> is a fresh mktemp -d directory resolved with pwd -P. API-10B/C read CRR-004 versions, not the new tests, for the 14 baseline-bearing files. No changes to baseline or dependencies. Reuse 01 (except affected renderer checks superseded by IMP-24..26), agent part of 03, 07, 08S, 09: delta from 1af67f589d changes only provider envelope reader, utility specs and tickets. API-02 repeated after fixture change. Full suites not substituted. No merge.

Round 5: bfaeb3a7cc (2bfccf8753 + origin/personal 441b6f8666), type-only ddab42d541. Same macOS arm64, Node 22.23.1 / pnpm 10.28.2. Commands from root, fresh HOME per clean run (agy expansion in logs); server workers capped at four with file parallelism off. No new dependency or account. DEC-011 amended: serial, one-minute load immediately before each run above. Rebuild /mobile and unsigned personal arm64 Electron from this worktree; disposable paired Chrome and isolated Electron with r4 scripted fixture and throwaway workspace. Screenshots: API-08-r5-{live,reopened}.png and API-08D-r5-{live,reopened}.png. Raw captures in /tmp/api778.WwySga/<number>-r5; committed excerpts by case.

## Acceptance-Criteria Proof
|AC|Critical|Cases|Result|Evidence limits|
|---|---|---|---|---|
|001|Yes|01,02,03,08S; r5 04M/05ER/05IL|Proven|Native/report units plus scoped local roster with unset members, non-team refusal, Codex settings and quota.|
|002|Yes|03,03N; r5 03/03N|Proven|Both transports reach turn/start gpt-e2e high. Omitted effort null, not definition low; model report default medium. Stored settings from tree.|
|003|Yes|03 r2,07; r5 03/04P|Proven|Six first-turn arguments and launches; high/high/high vs high/high/low; delayed members after reopening.|
|004|Yes|02 r2,02M,03,07; r5 04M|Proven|Four-member decisions with blocked Claude report and router sentinel on/off; actual scoped mixed routing bypass, no request/record. Matrix is admission, not four vendor binaries.|
|005|Yes|01,02,03,04L,04/04R; r5 03/04J/04R|Proven|Five actual saved Task refusals, files and tree unchanged; settings, wrong runtime, signed-out unit and block. RC-09 passed: node plus choice on saved Task with file, Omit node guidance before transfer or new run.|
|006|Yes|01,03,03N r2; r5 03/03N|Proven|Codex zero blocked with reset then paid credit allowed; native Sonnet without usage accepted and noted.|
|007|Yes|01,04A,04T,04L,04P/J/M,04R RC-26; r5 04M/J/P/R and 05IS/IA/IH|Proven|Agent/Team/Org roots, saved Task exact assignment, subwork passed. Defaults, forest restore, MR-01..09 and RC-26 on two real nodes passed, including discovery pin, Publisher and both Studio launch sources.|
|008|Yes|01,08S,08W r2,05NR/IC/IX r4,08D,08 MSP-778-1; r5 03/03N/08D/08|Proven|Desktop: writer chosen by copy_planner, other two inherited. Phone: editor chosen, reviewer default. Live, fold, reopened, chevrons, unknown usage note. No invented launches on older call (IMP-33).|
|009|Yes|01,09; r5 01|Proven|Shared contract and examples match successful checks; not proof of rendering.|
|010|Delivery|REQ-011, DEC-012|Pending Delivery|After merge into personal: beta checks, tag, publication, artifacts and notes naming runtime_model. No tag or publication claimed here.|

## Validation Confidence Scorecard
|Category|Repository|Final|Evidence, uncertainty and improvement|
|---|---|---|---|
|Requirements and AC|90%|95%|All nine software criteria have evidence, including actual launch cards on both surfaces. Model responses intentionally deterministic.|
|Boundary directness|90%|95%|Scoped MCP and native, stored tree, built peer pair, live and reopened production renderer. Not all model vendors independently exercised.|
|Cross-boundary realism|90%|95%|Real CLI clients, scripted first turns, actual servers, WS, mobile pairing and Electron. No paid inference or real account exhaustion.|
|Environment and fixtures|95%|95%|Clean install and unsigned ARM64 package, packaged terminal process, test-owned data and isolated scripted CLI. Other OS and signing runner-only.|
|Failure, edge, lifecycle|95%|95%|Refusals before writes/transfer, corrected call, router failure, late start, quota fixtures, stops, restore and reload. File preview race tracked separately under FU-005.|
|User surface|75%|95%|08D and MSP-778-1 exact source labels, icons, keyboard/touch, saved result, fresh open. Phone via actual Chrome mobile viewport, not a physical handset.|
|Durable coverage|90%|95%|Regression coverage for routing, starts, task assignment, peers, component and phone receipts, plus existing asset gate. Packaged journey is a temporary probe.|
Pre-merge repository 625/7 = **89.3%** before integrated views; final **665/7 = 95%** for the approved delegation scenarios. This does not turn the whole-phone failure into a pass. No user-only checks or accepted risks.

Round 5 reassessment: the same final scores stand for AC-001..009. Rebuilt clients resolve the merge-specific uncertainty about the local icons, both phone replies and receipt rendering. Server execution covers the merged roots and their new application callers. Remaining improvements: additional real provider variants and account states, OS/device coverage and a repeatable packaged UI test. The scope excludes publication, not a waiver of AC-010.

## Broader Validation Decision
Required and executed: 07 real Codex/Claude clients with controlled providers; 06 fresh arm64 release commands; 08D packaged Electron; 08 production mobile-shell/Chrome. These close the previous display and packaging gaps. No live vendor calls required by the approved scripted and recorded usage tests. The attachment preview failure is unrelated (CRR-009, FU-005); no remaining material risk requiring broader validation of delegation.

## Persisted data and compatibility
Directly Usable — No Migration. Existing contract fixtures and old call without launches (01,08W), normal tree for original defaults, new source (02/03), same live and stored window (08S); no version bridge, duplicate writer, compatibility-only behavior or compatibility tests introduced or requested. API-04P stopped and reopened forests for Team, Agent and Org roots. No new compatibility paths: DONE is a current transport envelope. No migration/rebuild tested or needed.

## Durable coverage changes
Test commit f5b0a8853d, no removals. Paths below. Cumulative proportional test review requested.
- API-02 updated autobyteus-server-ts/tests/e2e/model-routing/model-routing-delegation.e2e.test.ts
- API-03/08S added autobyteus-server-ts/tests/e2e/projects/delegation-runtime-choice.e2e.test.ts
- API-03/03N updated autobyteus-server-ts/tests/fixtures/codex-usage-limit-app-server.mjs and autobyteus-server-ts/tests/e2e/runtime/autobyteus-anthropic-stored-config-edit-launch.e2e.test.ts
- API-08S updated autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs
- API-08W updated autobyteus-web/components/conversation/__tests__/ToolCallIndicator.spec.ts

Round 2 test commit ac3cf237fb. No removals. Paths relative to server tests unless stated:
- API-03,03N: parameterized the two above, whole-only plus stored settings, and unknown usage.
- API-02M: unit/agent-collaboration/collaborators/collaborator-admission-launch-defaults.test.ts
- API-04L/A/T: e2e/projects/task-existing-copy-assignment.e2e.test.ts (two obsolete exact key lists corrected; no change to existing assignment keys).
- API-04: e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts (RC-09/26 executed in r3).
- API-08: autobyteus-web/tests/e2e/mobile-shell-probe.mjs and new mobile-delegated-launches-cases.mjs (MSP-778-1; syntax and IDs only).

Round 4 test commit 7654d94991, no removals. autobyteus-web/tests/e2e/mobile-delegated-launches-cases.mjs checks visible glyph change on touch fold and the restored expanded glyph after a fresh open. See also round 3 test commits in Previous result below. Baseline-only cbddc6aef7 updates autobyteus-web/tests/e2e/mobile-turn-failure-cases.mjs for MSP-83-5 (below). No product file changed by API/E2E.

Round 5: no new durable edits by API/E2E. CRR-010 reviewed the 14 paths above and in the r3 section. Only autobyteus-web/tests/e2e/{mobile-shell-probe.mjs,mobile-turn-failure-cases.mjs} differ within that set from 2bfccf8753: incoming Configure registration plus integrated MSP-83-5 send gates. Request proportional review of this delta only (CRR-011 already reviewed the resolutions).

## Dependencies and cleanup
AGY, Grok and Codex session endpoints scripted; no model spend. Native synthetic vault and canned Anthropic stream, CLI probe loopback SSE and direct RPC. 08W mounts production presentation and indicator with existing mocked navigation/icons, not a full app. Harness teardown closed owned nodes, sockets and data directories. Temporary CLI probe removed; source embedded in API-07.log. Probe homes and generated CLI schema removed. Raw local diagnostics in /tmp/api778.WwySga (private temporary folder); reviewed excerpts in evidence. Existing unrelated report edits and SDK output left alone.

## Previous result — Fail (API-REV-003)
API-F01 resolved at CRR-004 and verified by API-08W r2. API-F02 resolved at CRR-006; API-10B/C: both baselines match; IMP-29, API-05ST/STR/STP: 0 production errors, 857 test diagnostics in 280 files as allowed. Only test and evidence changes since 528da999bf. R1/R2 passing cases reused for unchanged inputs. DEC-011 as amended (a0f40cf609): serial heavy checks, launch loads in Cases, no load deferrals or waived checks.

Full raw round-3 suite output is private scratch /tmp/api778.WwySga/<case without API->-r3; reviewed excerpts in evidence. 05B/W/D passed, 05I 603 passed (72 gated/skipped), 05O 85 passed. No provider inference or user app needed. No user-only gap.

Round 3 durable test changes, no removals (under autobyteus-server-ts/tests):
- 1a29d1d81e and f6831b5a41: e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts RC-03 expected an obsolete peer row without provider (base peer-store.ts already writes null). RC-21 omitted launches, stopping before ids.studio could be assigned, hence RC-22/51/56/33/12/13/24. Corrected exact assertions. Rerun the affected file as one journey: shared paired servers and run IDs, cross-case stops and restores, RC-20 audits every captured request; not another whole server suite. API-04R 61/61; 05STP production 0, tests at baseline.
- 4e1ee6f7fc: unit/standalone-application-host/standalone-application-host-delegation.test.ts. API-05U 10602 passed, 9 skips, 1 red; API-05HR repeated the failure. Test double had hidden the missing discriminator under a cast. Corrected typed agent source and checked the new receipt. API-05H both passed.
- 98580c7e2e: e2e/app-data-migrations/remove-retired-built-in-agents-startup.e2e.test.ts. API-05E 706 passed, 983 skips, 1 red. RRB-2 ENOTEMPTY after child exit; the prisma-* cache file in the failed directory and installed CLI detached fork identify the unrelated checkpoint writer, not a migration or delegation regression. Disabled this optional background request in that test only. API-05ER 3/3 including the gated AGY list. Residual test directory inspected then removed. Rule 9 baseline fix in place; no open external item. As TESTING.md requires, reran affected files, not entire suites. Gated skips are not counted as passes.


API-F03 — AC-008 / REQ-009, Local Fix recommended (implementation_engineer via focused failure-origin review). After the environment restart, 05NR ran Nuxt to completion (7,034 passed, 3 skipped, 2 failed). scripts/__tests__/buildIconBundle.spec.ts:19 and :34 both correctly require the registered local icons to match sources. New DelegatedLaunchList.vue:12 requests heroicons:chevron-up for the expanded team; two and three members start expanded. The committed bundle lacks it. plugins/01.localIcons.client.ts registers this bundle in every build and aborts online requests. API-05IC reproduces independently; API-05IX shows up false vs down true, up true after in-memory generation, and byte equality after removing just that one entry. No claim that text, clicks or persistence fail. Regenerate with pnpm -C autobyteus-web icons:build, check only the intended change, rerun icons:check, the affected Nuxt spec and registry, then complete 06/08. Do not mask with remote fetching or weaken the spec. Cumulative successful-test review waits for a passing round.


## Pre-merge result — Pass (API-REV-004)

All nine critical criteria proven. 95% scoped confidence. CRR-009 confirmed FU-005 is outside the ticket. All original failures remain visible in Cases. No product or test delta since ee4428fb58, only review documents; no repeated checks or new validation round.
API-F03 resolved: 05IC, 05IX and 05NR passed first. Verified committed registry loads both chevrons, matches generated bytes, 3/3 in formerly failing spec. API-06C/I/06/V: new clone, frozen install alone, unsigned macOS ARM64 DMG/ZIP, Prisma engine and client, staged and bundled terminal helpers, successful Electron Node spawn. API-08D real packaged app from this build; owned ports, HOME, backend, skill, scripted CLI. Keyboard composer request without runtime, three local tools, exact SVG paths up/down/up and three provenance rows live and after reload from a folded list. Screenshot and saved receipt agree. Stopped isolated instance by ID, data removed and instance gone from list.


API-08 ran the entire default phone probe at 7654d94991 (150 executed, 148 passed, 2 failed; optional live-provider MSP-98,106,107 gated off). MSP-778-1 passed: actual skill selection and discovery order, both stored launches and default vs chosen labels live and after fresh navigation, visible glyph change on folding, expanded icon restored, no horizontal overflow. All four runs (08, 08R, 08T, 08T2) stopped their frontends, removed their data roots and left zero servers. Artifacts under /tmp/api778.WwySga/{phone,phoneR,phoneT,phoneT2}; reviewed excerpts only in evidence. No other user processes touched.

- MSP-83-5 resolved, baseline harness fix cbddc6aef7. One phone's continuation removed the other phone's button while Playwright scrolled it into view. Instead of assuming Promise.all makes two click commands simultaneous, hold only the two actual recovery sends on the two paired phones, check one Continue and one Switch for the same turn and release unmodified in requested order. API-08R: both orders, exactly one continuation each, both cards clear. No mocked answer.
- **API-F04 / FU-005** — API-08 MSP-28, whole-phone gate, no failed 778 AC. Final origin: pre-existing unrelated product defect, out of scope (CRR-009). FU-005 sent urgently to the Project Task Manager at 723904be94. Standalone phone sends PNG, PDF and notes. Expect 4×3 thumbnail and each attachment viewable with Back. Observed one unexpected 500 and sent thumbnail timeout. 08R reran both cases with a temporary passive observer and passed: draft GET finished 2ms before finalize response. Passing alone is not the diagnosis.
- 08T/08T2 reproduced the race on the real trigger by scheduling overlapping I/O only. Details in API-08T2-r4.log, including reproduction steps and matching timing trace. 08T immediate viewer tap got 500 ENOENT on draft image; 08T2 thumbnail itself got 500 ENOENT, finalize succeeded, no final image fetch, zero thumbnails, four chips and identical timeout. Server context-files.ts:159–162 resolves the draft, then separately stats/opens it; context-file-finalization-service.ts moves it in between. Pending send shows the draft before agentRunStore.ts:217–228 updates it. UserMessage.vue:151–171 remembers failure by ID; contextAttachmentModel.ts:191 uses storedFilename unchanged across phases. No changes vs a8d348cd22 in those paths or test, no delegation on the isolated epsilon run. No separate base run claimed (Rule 9). Timing observer and hooks removed, no product writes. Recommended owner: separate file lifecycle and conversation preview Task; sent FU-005 urgently to Solution Designer. No full-suite repeat.
- All DEC-011 stages executed serially with loads in Cases. No unresolved 778-specific check. Test-review decision: request cumulative proportional review of all 14 API/E2E test paths before delivery (task_size=Large, architectural_risk=High).
Cleanup: removed the private fresh clone (including package outputs) and desktop scratch home after recording the verification, screenshots and stop/list result. No residual diagnostic hook or active session.

## Latest authoritative result — Pass (API-REV-005)

**DR-001, integrated at 37dc681805.** AC-001..009 proven, 95% scoped confidence. AC-010 pending Delivery. No new product or test changes by API/E2E. No open delegation failure; API-F01..03 remain resolved, API-F04 remains the unrelated FU-005 per CRR-009. No whole-suite repeat.

- **Integrated gates:** IR-006 records the parent comparisons (264 own, 908 incoming, seven shared), resolved assets and gate. IMP-37 strict against target/base origin/personal 441b6f8666 at ddab42d541 has zero new reciprocal pairs. Retain the four reviewed changes: three focused files, depth 1 runtime report edges, depths 2/3 runtime-choice joining existing consumers. IMP-38/40..45 cover hygiene, licensing, assets, fresh prerequisites, both typechecks, 654 reached tests and contract dist. Reused because ddab42d541..37dc681805 changes tickets only. Prior fresh-clone packaging, real CLI clients with controlled providers and unaffected suites stand at their original revisions.
- **Production mobile:** 5/5. MSP-778-1 exact stored launches and source text before/after reopen, touch fold and both glyphs. MSP-83-5 released A Continue first then B Switch first on separate turns; the winner in each got accepted, the other already_continued, exactly one continuation each time. MSP-781-6 and 789-1/2 passed including Configure at 390 and 360, validation refusal then successful save. Frontend exited, zero servers left, test data removed.
- **Packaged desktop:** rebuilt unsigned personal ARM64; repeated the isolated r4 probe. Live and reopened lists match three stored launches; writer chosen, lead and review inherited. Keyboard fold and up/down/up glyphs passed. Isolated instance stopped by ID, data removed, absent from list; scratch HOME moved to Trash. No signing or beta publication.
- **Server:** 136 passed across 17 files, 3 skipped. Six own files: 93 passed, including first-turn high/high/high vs high/high/low after restore, five saved Task refusals and corrected assignment, and 61/61 peer tests in one session (including RC-09/26). Defaults/lazy activation/forest restore: 8 passed. Skips: EXC-006 lacks a real trigger (unit-covered), EXC-008 and the Org Claude case require live inference. Incoming: 35 passed including both startup migrations, conversation stop/failure/background/idle/reopen/restart, application launch and import, standalone and native/MCP listing. No live vendor calls required by the merge; no risk waiver.
- **Next integration:** during validation origin/personal moved to a8269cb0ed (SDK 0.4.0, seven paths, no path overlap with the ticket). Not in the tested merge. Delivery to check the latest target, reached SDK/application paths, strict cycles and pre-tag gates on its integrated state.
