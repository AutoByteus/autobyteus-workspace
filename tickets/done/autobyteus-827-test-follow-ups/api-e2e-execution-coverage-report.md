# API/E2E Execution Coverage Report — autobyteus-827
Round 1, SR-003 and IR-002 superseding IR-001, no prior result/base merge. Plan: api-e2e-coverage-investigation.md. Log: api-e2e-test-progress.md. Revision: api-e2e-revision-record.md. Small / Low direct; successful route Delivery; test review Not Required — direct low-risk route.
Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-827-test-follow-ups/tickets/in-progress/autobyteus-827-test-follow-ups/evidence
Mac arm64, Node 22.23.1. Commands relative to ticket worktree root via probes/check.sh (temporary HOME) unless specified; exact command, date and commit in each log. Scripted AGY only. Mac cases use 0987062123 (product identical to f547dadce7; test changes through 21719fbc10) unless noted.
## Cases
|ID|Command / steps|Environment|Result|Evidence and look for|Notes|
|---|---|---|---|---|---|
|API-01|Reused IMP-03–05,10–11,14,18 (see handoff Checks Run)|as IMP|Pass|native 2, rows 8, No references, guards, migration 5+148|After 93aca71e84 only probe edits, withdrawn Team changes and tickets; no Team manager dependency for native stand-in, rows, gates or registry. IMP-19 confirms exact retained diff.|
|API-16|pnpm test:e2e:application-chat-message-box|2703508359|Pass|API-16-chat.log: result.json counts and 0.91 rows|source bundle only; unaffected by Team reversion|
|API-17|same with --browser-executable to Playwright shell|see log|Pass (expected exit 1)|API-17-old.log: needs Chromium 147 or newer (found 145.0.7632.6)|no measurement permitted|
|API-05|Reused IMP-19–26 (IR-002 Checks Run)|21719fbc10|Pass|Zero product source differences; 14 tests; both type gates PASS at baseline; 3763 catalog; licensing, hygiene, --ticket no finding|0987062123 adds ticket only, no test changes.|
|API-06|pnpm test:integration:prepare|Mac|Pass|API-06-prepare.log: Integration test prerequisites are present|includes fresh server build|
|API-08 (first)|§5.1 ordinary, nice 15|0987062123|Fail|API-08-first.log S16 and AGY_EXACT_STOP_FAILED|FU-002; S19 not reached. Repeated only §5.1 with ordinary scheduling after process-table preflight (API-08-host.log 26 ms; API-09-host.log 23 ms).|
|API-07|catalog others script tests; core, server, web Vitest folders; pnpm test:conversation-order|Mac|Pass|API-07-{node,core,server,web,order}.log: 116, 4, 183, 18, 85 passed respectively|native harness and migration boundary via API-01; no device journey|
|API-08|contract stories -t §5.1, CLI as logged|Mac|Pass|API-08-story.log S19 and S27; 28 states|comparison to INV-10, patterns unchanged|
|API-09|contract stories -t §5.1, CLI as logged|Mac|Pass|API-09-story.log S19 and S27; 28 states|comparison to INV-10, patterns unchanged|
|API-10|pnpm build:mobile-web --demo|Mac|Pass|API-10-demo-build.log 285 compiled operations, exit 0|fresh demo index present|
|API-11 (interrupted by app update)|pnpm test:e2e:mobile-demo|0987062123|Not Tested (partial)|API-11-interrupted.log|Update terminated crawl; no aggregate exit. Repeat command in fresh output.|
|API-11|pnpm test:e2e:mobile-demo|Mac|Pass|API-11-demo.log 12 runs and Messages totals|iPhone and both iPads; crawl, sheets, upload, final|
|API-12|node temporary 12.mjs; mutation per plan|Mac|Pass (expected exit 1)|API-12-control.log: 3 expected findings|real page, no product changes|
|API-13|node temporary 13.mjs; mutation per plan|Mac|Pass (expected exit 1)|API-13-control.log: 3 expected findings|real page, no product changes|
|API-14|node temporary 14.mjs; mutation per plan|Mac|Pass (expected exit 1)|API-14-control.log: 3 expected findings|real page, no product changes|
|API-15|node tests/e2e/agent-runs/turn-failure-demo-probe.mjs|Mac|Pass|API-15-turn.log 0 findings|script selects phone|
|API-18|pnpm check:module-cycles --ticket|0987062123|Pass|API-18-cycles.log: 0 new pairs, review: no finding|origin/personal 554a1c0a34 advanced; unique base f547dadce7. Pre-integration only.|

## Acceptance-Criteria Proof

AC-001/002 and REQ-001 withdrawn by user DEC-002 at SR-003. IMP-19 (API-05) verifies both product files and both withdrawn test files exactly match the base. The **story**, not the Team, waits.

|AC|Critical|Case IDs|Result and evidence|
|---|---|---|---|
|003|Yes|06,08,09|Proven. Built server ×2 with paired nodes, real tool calls, ordinary AGY fixture then 1500 ms shutdown wrapper. In both API-08/09-story logs S19 has 0 diffs, 34 already-known entries as in INV-10, TASK_AGENT_RESOURCE_CLOSED; all 28 states through S27 have zero unexpected differences. Patterns, reasons and counts by step unchanged. INV-14 failed at S19 before the test fix.|
|004|Yes|01|Proven. IMP-03-history.log 2/2 standalone and Team member: held and queued inputs displayed once on reopen, no new requests until C, then each consumed once.|
|005|No|01|Proven. IMP-05-removed.log No references; IMP-04-row-specs.log 4+4 passed without obsolete mocks.|
|006|Yes|10–15|Proven. 285 compiled operations handled/listed. API-11-demo.log: 12 clean size/probe combinations; each crawl lists 26 runs with 20 populated, including valid short views on narrower screens. API-12/13/14 show the distinct findings for extra “can't”, blank content, and zero populated runs on every size, with zero browser errors. API-15 covers both failed-turn demos.|
|007|Yes|16,17|Proven. Chrome 159.0.8154.113: 97/97, zero browser errors including the six 0.91 cases. Explicit 145.0.7632.6 exits 1 with the 147 minimum before measurement.|
|008|No|01|Proven. IMP-14-migration-order.log 5/5 including moving, inserting, earlier date and append; IMP-18-migration-units.log 148/148. Registry unchanged. INV-20 covers unchanged schema-summary integration. No release recorder.|

### Evidence interpretation
Story status lines combine the measured contract comparisons with expected refusal codes from tests/fixtures/collaboration-contract/contract-states.json; not raw wire captures. The unchanged settle method compares refusals against the actual answer, including the code for this S19 report. The test now polls B's bound history row after DONE, before speaking. Only §5.1 selected, not §5.2/3. First S16 failure was independent (FU-002); retained its evidence. No weakening or timing overrides. Retry ran after other checks using standard priority; the run that failed was low priority. The completed API-11 replaces the interrupted result on the identical build. API-12–14 were independent isolated DOM mutations as detailed in the investigation, not faults in the demo data. No product files changed.

## Confidence and broader validation
Post-repository includes project browser/server suites and their planned controls. No additional broader run required, so final scores are the same. Simple mean 675/7 = **96.4%**.

|Category|Post-repo|Final|Basis, residual, possible improvement|
|---|---:|---:|---|
|Requirement and AC proof|100%|100%|All six current criteria directly exercised; no missing part.|
|Changed-boundary execution|100%|100%|Actual commands, story and probes under test; no substitute for changed checks.|
|Integration realism|95%|95%|API-08/09 real paired servers and CLI processes; scripted responses, API-01 socket stand-in. Real inference/transport variation not required.|
|Environment and fixtures|95%|95%|Isolated Mac Node 22, same slow exit reproducer; original Linux host not used. Could repeat there.|
|Failure, edge and recovery|95%|95%|Same pre-fix failure trigger, explicit refusals, DOM faults and migration negatives. Saturated host can independently disrupt AGY stop (FU-002).|
|User/browser|95%|95%|Real Chrome probes including scale rather than viewport emulation for MB-06. Not native iOS or exact Chromium 148; that version would further test ASM-001.|
|Durable regression quality|95%|95%|S19 reads the owner record; current history, demo and SDK checks remain strict. Planted faults are one-time controls, not a permanent mutation suite.|

Decision: **Not Required** beyond these project tests and controls. The changed surfaces are test drivers and assertions. API-08/09 run the actual distributed boundary, API-11–17 actual headless browser checks on local assets. A live provider, isolated Electron shell or a device would test different behavior. No shell, authorization, stored-data transition, migration, compatibility path or legacy retention involved. No effect on running AutoByteus. No user-only verification or accepted unverified risk.

## Durable coverage and cleanup
No net API/E2E source changes; temporary AGY case 5155e8e77f withdrawn in 2703508359 per user decision. Net IR updates (no moves or removed files):
- API-08/09: autobyteus-server-ts/tests/e2e/projects/collaboration/collaboration-contract-stories.e2e.test.ts
- API-01: test-support/native-input-history/native-accepted-input-history.integration.test.ts and adjacent README.md; autobyteus-web/components/runList/__tests__/RunListRow.agent.spec.ts; autobyteus-web/components/workspace/history/__tests__/AgentRunTaskRowsDisclosure.spec.ts
- API-11–15: autobyteus-web/tests/e2e/helpers/mobile-demo-probe-support.mjs and autobyteus-web/tests/e2e/phone/mobile-demo-crawl-probe.mjs
- API-16/17: autobyteus-web/tests/e2e/app-pages/application-chat-message-box-probe.mjs

Test-owned server roots torn down, temporary Org probe and interrupted Org data removed. No matching probe processes remained. Demo build served locally, shell bridge emulated where needed. Browser controls and generated screenshots removed; restored designer's original test-results. Removed generated Brief Studio package; left existing SDK build outputs untracked. Completed check wrappers clean their temporary homes; interrupted wrapper cleanup not independently confirmed. Sanitized excerpts committed, raw diagnostic logs local only under /tmp/api827.s4WEd8. No credentials or application data used.

## Latest authoritative result — API-REV-001
**Pass** on 0987062123. No in-scope failure or open evidence decision. User hold lifted per SR-003/IR-002. Direct to Delivery for integration, not a merged-state or release claim. Origin advanced during validation; Delivery must use the impact plan and integrated gates at refresh. No independent review required.
