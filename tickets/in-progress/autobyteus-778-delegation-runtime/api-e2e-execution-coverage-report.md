# API/E2E execution coverage report — autobyteus-778
Round 2, CRR-004 Pass (IR-003), server unchanged. Prior CRR-002 round 1 retained in Cases. See api-e2e-coverage-investigation.md, api-e2e-test-progress.md and api-e2e-revision-record.md (API-REV-002). No base refresh.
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

Environment clarification: Round 2 (r2) macOS arm64 Node 22.23.1 / pnpm 10.28.2, 20b453b631 (product 89bbac4d37), ac3cf237fb test delta. Commands in evidence headers from worktree root unless noted; HOME=<temp> is a fresh mktemp -d directory resolved with pwd -P. API-10B/C read CRR-004 versions, not the new tests, for the 14 baseline-bearing files. No changes to baseline or dependencies. Reuse 01 (except affected renderer checks superseded by IMP-24..26), agent part of 03, 07, 08S, 09: delta from 1af67f589d changes only provider envelope reader, utility specs and tickets. API-02 repeated after fixture change. Full suites not substituted. No merge.

## Acceptance-Criteria Proof
|AC|Critical|Cases|Result|Evidence limits|
|---|---|---|---|---|
|001|Yes|01,02,03,08S|Proven|Native/report units plus scoped local roster with unset members, non-team refusal, Codex settings and quota.|
|002|Yes|03,03N|Proven|Both transports reach turn/start gpt-e2e high. Omitted effort null, not definition low; model report default medium. Stored settings from tree.|
|003|Yes|03 r2,07|Proven|Six first-turn arguments and launches; high/high/high vs high/high/low; delayed members after reopening.|
|004|Yes|02 r2,02M,03,07|Proven|Four-member decisions with blocked Claude report and router sentinel on/off; actual scoped mixed routing bypass, no request/record. Matrix is admission, not four vendor binaries.|
|005|Yes|01,02,03,04L|Not Proven|Five actual saved Task refusals, files and tree unchanged; settings, wrong runtime, signed-out unit and block. RC-09 node plus file transfer pending.|
|006|Yes|01,03,03N r2|Proven|Codex zero blocked with reset then paid credit allowed; native Sonnet without usage accepted and noted.|
|007|Yes|01,04A,04T,04L|Not Proven|Agent/Team/Org roots, saved Task exact assignment, subwork passed. Gated defaults, forest restore, MR-01..09 and two-node cases pending.|
|008|Yes|01,08S,08W r2|Not Proven|API-F01 resolved at component, receipt present on wire and history. Integrated desktop and phone live and reopened still missing.|
|009|Yes|01,09|Proven|Shared contract and examples match successful checks; not proof of rendering.|

## Validation Confidence Scorecard
|Category|Repository|Final|Evidence, uncertainty and improvement|
|---|---|---|---|
|Requirements and AC|75%|75%|Local matrix and usage now covered. Critical peer, file and integrated UI gaps.|
|Boundary directness|75%|75%|WS, stored and real component, missing peer and packaged execution.|
|Cross-boundary realism|75%|75%|07 actual clients and 03 first turns; peer and UI stacks not proven.|
|Environment and fixtures|50%|50%|Actual type gate comparator mismatch; cannot verify complete builds, suites and fresh package yet.|
|Failure, edge, lifecycle|75%|75%|Task files unchanged, correction, quota and restored sender; missing peer transfer.|
|User surface|75%|75%|08W passes with observed AGY shape. IMP-25 browser component only; no integrated phone/desktop.|
|Durable coverage|75%|75%|Launch controls and assignment journeys executed; phone and peer additions need real runs.|
Mean 500/7 = **71.4%** both; early partial round. Critical proof incomplete; below 95% target and 90% floor. CLI checks already included in evidence. No waiver.

## Broader Validation Decision
Required, currently blocked for builds, distributed and integrated journeys. Scripted substitutes cannot establish peer protocol or packaged rendering. No change or interaction with user desktop. DEC-011: no accepted risk. Machine load ≤20 AND no other heavy run. 789 whole E2E ran throughout this round, plus 808 later. Resume after repair: confirm the shrinking baseline was regenerated with the prescribed command, then DEC-011 order (clean build + both typechecks + contract-dist, whole suites, two-server including RC-09 and RC-26, packaged/phone and fresh build per investigation). Runner-only signing excluded.

## Persisted data and compatibility
Directly Usable — No Migration. Existing contract fixtures and old call without launches (01,08W), normal tree for original defaults, new source (02/03), same live and stored window (08S); no version bridge, duplicate writer, compatibility-only behavior or compatibility tests introduced or requested. Earlier default-only restore suite pending. No new compatibility paths: DONE is a current transport envelope. No migration/rebuild tested or needed.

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
- API-04: e2e/remote-collaboration/remote-delegation-two-server.e2e.test.ts (RC-09/26 not yet executed).
- API-08: autobyteus-web/tests/e2e/mobile-shell-probe.mjs and new mobile-delegated-launches-cases.mjs (MSP-778-1; syntax and IDs only).

## Dependencies and cleanup
AGY, Grok and Codex session endpoints scripted; no model spend. Native synthetic vault and canned Anthropic stream, CLI probe loopback SSE and direct RPC. 08W mounts production presentation and indicator with existing mocked navigation/icons, not a full app. Harness teardown closed owned nodes, sockets and data directories. Temporary CLI probe removed; source embedded in API-07.log. Probe homes and generated CLI schema removed. Raw local diagnostics in /tmp/api778.WwySga (private temporary folder); reviewed excerpts in evidence. Existing unrelated report edits and SDK output left alone.

## Latest authoritative result — Fail
API-F01 resolved by CR-005; unchanged API-08W green. New API-F02, Local Fix recommended (implementation_engineer): TESTING.md requires a shrink for lower counts, even when no new errors were introduced. API-10B/C run scoped package compiler diagnostics and the actual project comparator, NOT pnpm typecheck. Same 14 baseline-listed tests at base match. CRR-004: five lower (12 fewer diagnostics), no increases. See API-10C-r2.log for counts and script, API-10B-r2.log for the gate exit policy. Implementation fixed fixture types without regenerating the server baseline. No ambiguity about intended runtime behavior. Request focused failure-origin review and when safe run pnpm -C autobyteus-server-ts typecheck:update-baseline, verify only reductions, rerun full typecheck. Do not copy scoped counts into baseline. Heavy cases are separately Not Tested per DEC-011. API-04/06/08 not run this round (see API-05-load-r2.log). No user-only parts or waiver.
