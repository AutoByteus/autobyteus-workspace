# API/E2E execution coverage report — autobyteus-778
Round 1, CRR-002 Pass. See api-e2e-coverage-investigation.md, api-e2e-test-progress.md and api-e2e-revision-record.md (API-REV-001). No base refresh.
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

Environment clarification: DEC-011 was added during execution at ee3fc2a0d6 (ticket docs only); code unchanged. New tests committed f5b0a8853d. API-02 preceded the additional AGY fixture branch in API-08S; rerun MR-778 and other uses of the changed fixture on next validation. Commands in evidence headers from worktree root unless noted. Cases ran narrowly under load; CLI probe advanced because it does not need a build. No new base merged. Preflight at 17:07 and subsequent checks never gave a safe heavy start. Do not mark the remaining gates passed.

## Acceptance-Criteria Proof
|AC|Critical|Cases|Result|Evidence limits|
|---|---|---|---|---|
|001|Yes|01,02,03,08S|Proven|Native/report units plus scoped local roster with unset members, non-team refusal, Codex settings and quota.|
|002|Yes|03,03N|Proven|Both transports reach turn/start gpt-e2e high. Omitted effort null, not definition low; model report default medium. Stored settings from tree.|
|003|Yes|01,03,07|Not Proven|Combined team high overrides and low named, both lazy first messages and tree seen; separate whole-only three-session check pending.|
|004|Yes|01,02,03,07|Not Proven|Active router skipped in mixed actual node and both CLI clients accept combined input. Complete four-member matrix with blocked default on/off still pending.|
|005|Yes|01,02,03|Not Proven|No copied row or Codex turn on block/invalid settings; correctable wrong model. Complete Task/file side-effect checks still pending.|
|006|Yes|01,03,08S|Not Proven|Codex zero blocked with reset then paid credit allowed; AGY unknown noted, not direct unknown API-provider execution.|
|007|Yes|01|Not Proven|Unit provenance, contract tests; built peers and broader no-choice regressions pending.|
|008|Yes|01,08S,08W|Not Proven|Failed: AGY live and stored envelope hides all launches on component. Desktop and phone actual journeys pending.|
|009|Yes|01,09|Proven|Shared contract and examples match successful checks; not proof of rendering.|

## Validation Confidence Scorecard
|Category|Repository|Final|Evidence, uncertainty and improvement|
|---|---|---|---|
|Requirements and AC|50%|50%|02/03/03N real joins but critical 008 failing, pending matrix.|
|Boundary directness|75%|75%|WS, stored and real component, missing peer and packaged execution.|
|Cross-boundary realism|75%|75%|07 actual clients and 03 first turns; peer and UI stacks not proven.|
|Environment and fixtures|75%|75%|Test-owned credentials, data, recorded CLI facts. Fresh build and integrated bundle pending.|
|Failure, edge, lifecycle|75%|75%|02/03 correct/retry, quota and restored sender. Complete Task and file effects needed.|
|User surface|25%|25%|08W contradicts 008; bare native positive, missing AGY and no device journeys.|
|Durable coverage|75%|75%|New failing regression and scripted cases; phone case pending.|
Mean 450/7 = **64.3%** both; early partial round, not a pass. Critical proof incomplete; all below 90%; 95% target missed. CLI checks already included in evidence. No waiver.

## Broader Validation Decision
Required: browser/production phone, isolated worktree Electron, CLI, lifecycle and distributed. Focused CLI ran, but real renderer state, live/reopen and peer propagation still require direct evidence. No change or interaction with user desktop. DEC-011 requested 2026-12-12, received, no accepted risk: test here with 1-minute load ≤20 and no other heavy run. Resume after repair: failed case first, targeted deltas, clean server build, both package typechecks, contract-dist, whole suites, two-server, packaged/phone and fresh build per investigation. Runner-only signing excluded.

## Persisted data and compatibility
Directly Usable — No Migration. Existing contract fixtures and old call without launches (01,08W), normal tree for original defaults, new source (02/03), same live and stored window (08S); no version bridge, duplicate writer, compatibility-only behavior or compatibility tests introduced or requested. Earlier default-only restore suite pending. No migration/rebuild tested or needed.

## Durable coverage changes
Test commit f5b0a8853d, no removals. Paths below. Failure-origin review now, cumulative test review after pass.
- API-02 updated autobyteus-server-ts/tests/e2e/model-routing/model-routing-delegation.e2e.test.ts
- API-03/08S added autobyteus-server-ts/tests/e2e/projects/delegation-runtime-choice.e2e.test.ts
- API-03/03N updated autobyteus-server-ts/tests/fixtures/codex-usage-limit-app-server.mjs and autobyteus-server-ts/tests/e2e/runtime/autobyteus-anthropic-stored-config-edit-launch.e2e.test.ts
- API-08S updated autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs
- API-08W updated autobyteus-web/components/conversation/__tests__/ToolCallIndicator.spec.ts

## Dependencies and cleanup
AGY, Grok and Codex session endpoints scripted; no model spend. Native synthetic vault and canned Anthropic stream, CLI probe loopback SSE and direct RPC. 08W mounts production presentation and indicator with existing mocked navigation/icons, not a full app. Harness teardown closed owned nodes, sockets and data directories. Temporary CLI probe removed; source embedded in API-07.log. Probe homes and generated CLI schema removed. Raw local diagnostics in /tmp/api778.WwySga (private temporary folder); reviewed excerpts in evidence. Existing unrelated report edits and SDK output left alone.

## Latest authoritative result — Fail
API-F01 (Local Fix recommended: implementation_engineer). UC-009/013, REQ-008/009, AC-008, DS-007. The AGY converter emits a successful result as {provider_state:"DONE", output: receipt} (agy-stream-event-converter.ts:258–265); API-08S captured it live and from stored history. The web lifecycle parser passes payload.result unchanged (toolLifecycleParsers.ts:185, toolLifecycleHandler.ts:391). toolResultRecord understands JSON, structuredContent and content, not this provider envelope. delegationToolResult.ts:23 rejects it as lacking delegated:true. API-08W line 274: three rows bare; zero in the supported AGY case. Handle the actual success envelope without inventing launches for old, failed or unrelated results. No intended behavior change. Recommend focused failure-origin review by /code_reviewer; no successful-test review yet. Missing proof as listed; no user-only parts. DEC-011 applies even after correction.
