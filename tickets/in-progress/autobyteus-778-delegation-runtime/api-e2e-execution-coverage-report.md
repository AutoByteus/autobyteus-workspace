# API/E2E execution coverage report — autobyteus-778
Round 3, CRR-006 Pass (IR-004). Earlier rounds retained in Cases; round-3 results supersede the corresponding earlier rows. See api-e2e-coverage-investigation.md, api-e2e-test-progress.md and api-e2e-revision-record.md (API-REV-003). No base refresh.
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

Environment clarification: Round 2 (r2) macOS arm64 Node 22.23.1 / pnpm 10.28.2, 20b453b631 (product 89bbac4d37), ac3cf237fb test delta. Commands in evidence headers from worktree root unless noted; HOME=<temp> is a fresh mktemp -d directory resolved with pwd -P. API-10B/C read CRR-004 versions, not the new tests, for the 14 baseline-bearing files. No changes to baseline or dependencies. Reuse 01 (except affected renderer checks superseded by IMP-24..26), agent part of 03, 07, 08S, 09: delta from 1af67f589d changes only provider envelope reader, utility specs and tickets. API-02 repeated after fixture change. Full suites not substituted. No merge.

## Acceptance-Criteria Proof
|AC|Critical|Cases|Result|Evidence limits|
|---|---|---|---|---|
|001|Yes|01,02,03,08S|Proven|Native/report units plus scoped local roster with unset members, non-team refusal, Codex settings and quota.|
|002|Yes|03,03N|Proven|Both transports reach turn/start gpt-e2e high. Omitted effort null, not definition low; model report default medium. Stored settings from tree.|
|003|Yes|03 r2,07|Proven|Six first-turn arguments and launches; high/high/high vs high/high/low; delayed members after reopening.|
|004|Yes|02 r2,02M,03,07|Proven|Four-member decisions with blocked Claude report and router sentinel on/off; actual scoped mixed routing bypass, no request/record. Matrix is admission, not four vendor binaries.|
|005|Yes|01,02,03,04L,04/04R|Proven|Five actual saved Task refusals, files and tree unchanged; settings, wrong runtime, signed-out unit and block. RC-09 passed: node plus choice on saved Task with file, Omit node guidance before transfer or new run.|
|006|Yes|01,03,03N r2|Proven|Codex zero blocked with reset then paid credit allowed; native Sonnet without usage accepted and noted.|
|007|Yes|01,04A,04T,04L,04P/J/M,04R RC-26|Proven|Agent/Team/Org roots, saved Task exact assignment, subwork passed. Defaults, forest restore, MR-01..09 and RC-26 on two real nodes passed, including discovery pin, Publisher and both Studio launch sources.|
|008|Yes|01,08S,08W r2,05NR/IC/IX|Not Proven|API-F01 resolved at component, receipt present on wire and history. API-F03: expanded toggle missing from the icon registry; integrated desktop and phone live/reopen still pending.|
|009|Yes|01,09|Proven|Shared contract and examples match successful checks; not proof of rendering.|

## Validation Confidence Scorecard
|Category|Repository|Final|Evidence, uncertainty and improvement|
|---|---|---|---|
|Requirements and AC|90%|90%|Local and peer criteria covered. AC-008 requires corrected assets and actual conversations.|
|Boundary directness|90%|90%|Scoped MCP, native starts, peer requests and stored window. Need integrated display.|
|Cross-boundary realism|90%|90%|CLI clients, scripted first turns, real peer and file boundaries. Packaged UI missing.|
|Environment and fixtures|75%|75%|Clean nodes, dist and both compiler gates; web asset mismatch and no fresh package yet.|
|Failure, edge, lifecycle|95%|95%|Task files unchanged, correction, quota, routing fallback, stop/reopen and refusal before transfer. Browser reopen still to verify.|
|User surface|50%|50%|08W covers AGY receipt; 05NR/IC/IX expose missing local glyph. Require both packaged and phone views.|
|Durable coverage|90%|90%|Real transport, routing, assignment, peers, component and asset guards. New phone case still needs execution.|
Mean 580/7 = **82.9%** both; icon probe confirmed rather than closed the repository gap. Critical proof incomplete; below 95% target and 90% floor. No waiver.

## Broader Validation Decision
Required. R1/R2 07 exercised real local MCP clients but did not prove rendering. R3: pnpm icons:check failed; an in-memory @iconify/vue registry probe isolated the exact discrepancy between the committed and required bundles. This gives direct proof of a fault, not of the live or reopened conversation. Next: use the fresh build of the corrected product for the isolated desktop and a production phone build with the full mobile-shell probe. Read actual launch rows, assert the toggle icon is present on expansion and collapse, correlate stored results and reopen. No deferral for load, no waiver, no use of a personal app. The earlier threshold decision is superseded by amended DEC-011.

## Persisted data and compatibility
Directly Usable — No Migration. Existing contract fixtures and old call without launches (01,08W), normal tree for original defaults, new source (02/03), same live and stored window (08S); no version bridge, duplicate writer, compatibility-only behavior or compatibility tests introduced or requested. API-04P stopped and reopened forests for Team, Agent and Org roots. No new compatibility paths: DONE is a current transport envelope. No migration/rebuild tested or needed.

## Durable coverage changes
Test commit f5b0a8853d, no removals. Paths below. Failure-origin review now, cumulative test review after pass.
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

## Dependencies and cleanup
AGY, Grok and Codex session endpoints scripted; no model spend. Native synthetic vault and canned Anthropic stream, CLI probe loopback SSE and direct RPC. 08W mounts production presentation and indicator with existing mocked navigation/icons, not a full app. Harness teardown closed owned nodes, sockets and data directories. Temporary CLI probe removed; source embedded in API-07.log. Probe homes and generated CLI schema removed. Raw local diagnostics in /tmp/api778.WwySga (private temporary folder); reviewed excerpts in evidence. Existing unrelated report edits and SDK output left alone.

## Latest authoritative result — Fail (API-REV-003)
API-F01 resolved at CRR-004 and verified by API-08W r2. API-F02 resolved at CRR-006; API-10B/C: both baselines match; IMP-29, API-05ST/STR/STP: 0 production errors, 857 test diagnostics in 280 files as allowed. Only test and evidence changes since 528da999bf. R1/R2 passing cases reused for unchanged inputs. DEC-011 as amended (a0f40cf609): serial heavy checks, launch loads in Cases, no load deferrals or waived checks.

Full raw round-3 suite output is private scratch /tmp/api778.WwySga/<case without API->-r3; reviewed excerpts in evidence. 05B/W/D passed, 05I 603 passed (72 gated/skipped), 05O 85 passed. No provider inference or user app needed. No user-only gap.

Round 3 durable test changes, no removals (under autobyteus-server-ts/tests):
- 1a29d1d81e and f6831b5a41: e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts RC-03 expected an obsolete peer row without provider (base peer-store.ts already writes null). RC-21 omitted launches, stopping before ids.studio could be assigned, hence RC-22/51/56/33/12/13/24. Corrected exact assertions. Rerun the affected file as one journey: shared paired servers and run IDs, cross-case stops and restores, RC-20 audits every captured request; not another whole server suite. API-04R 61/61; 05STP production 0, tests at baseline.
- 4e1ee6f7fc: unit/standalone-application-host/standalone-application-host-delegation.test.ts. API-05U 10602 passed, 9 skips, 1 red; API-05HR repeated the failure. Test double had hidden the missing discriminator under a cast. Corrected typed agent source and checked the new receipt. API-05H both passed.
- 98580c7e2e: e2e/app-data-migrations/remove-retired-built-in-agents-startup.e2e.test.ts. API-05E 706 passed, 983 skips, 1 red. RRB-2 ENOTEMPTY after child exit; the prisma-* cache file in the failed directory and installed CLI detached fork identify the unrelated checkpoint writer, not a migration or delegation regression. Disabled this optional background request in that test only. API-05ER 3/3 including the gated AGY list. Residual test directory inspected then removed. Rule 9 baseline fix in place; no open external item. As TESTING.md requires, reran affected files, not entire suites. Gated skips are not counted as passes.


API-F03 — AC-008 / REQ-009, Local Fix recommended (implementation_engineer via focused failure-origin review). After the environment restart, 05NR ran Nuxt to completion (7,034 passed, 3 skipped, 2 failed). scripts/__tests__/buildIconBundle.spec.ts:19 and :34 both correctly require the registered local icons to match sources. New DelegatedLaunchList.vue:12 requests heroicons:chevron-up for the expanded team; two and three members start expanded. The committed bundle lacks it. plugins/01.localIcons.client.ts registers this bundle in every build and aborts online requests. API-05IC reproduces independently; API-05IX shows up false vs down true, up true after in-memory generation, and byte equality after removing just that one entry. No claim that text, clicks or persistence fail. Regenerate with pnpm -C autobyteus-web icons:build, check only the intended change, rerun icons:check, the affected Nuxt spec and registry, then complete 06/08. Do not mask with remote fetching or weaken the spec. Cumulative successful-test review waits for a passing round.
