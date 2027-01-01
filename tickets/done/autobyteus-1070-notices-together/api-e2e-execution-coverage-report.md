# API/E2E Execution Coverage Report
## Round
2, API-REV-002 (api-e2e-revision-record.md), SR-003 at b2059cc2b2 after CRR-003. Plan: api-e2e-coverage-investigation.md. Progress: api-e2e-test-progress.md. Prior API-REV-001: Fail, 82.1%. No merge. Evidence committed in 89c9f6a561, with CRR-003 comparison included by b2059cc2b2. Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1070-notices-together/tickets/in-progress/autobyteus-1070-notices-together/evidence.
## Routing Classification
Reviewed Medium / High; successful output via Code Review.
## Tested Builds And Environments
- L: implementation commits as in headers and Checks Run; Darwin arm64, Node 22.23.1 pnpm 10.28.2, clean shell.
- M: same host/toolchain, ac5367a8d6, root cwd, env -i PATH, private HOME, TMPDIR; no real providers.
- Round 2: evidence review only, no test execution. From ac5367a8d6 through SR-003 only ticket files changed. All case IDs retain their original environment and receipts. Results below judge the observations against SR-003, not the exit status of superseded temporary assertions.
## Cases
|Case|AC|Boundary|Command or steps|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|API-01|001–008|Reused, scope per plan|Exact commands and commits line 1–2 each, implementation-handoff Checks Run|L|Pass|IMP-{05,06,07,11,12,15–18,27–35}.txt|05 native 4 + replay 11; 06 external 13, background 8, restart 2, router 28; 07 members/rows; 15–18: 2,85,28,12; 28:90; 29:100 each; gates exit 0|05 failed external superseded by 06; IR-001 skills superseded by 28. No new source since. Reused; same service and tests.|
|API-02|all|Others + adapters|Commands in receipt|M|Pass|API-02.txt|116+4+193+18, no new pair, info matches 200|Ticket mode c73c82f468 to ac5367a8d6, no warnings. Video node is a fixture only; no phone bundle/playback. Reused; unchanged suites and imports.|
|API-03|005–006|ACP refusal|Vitest tool-list-reopen-failure, see header|M|Pass|API-03.txt|1 passed|Scripted ACP, real server. Reused; same rejection path.|

## Post-repository confidence / broader validation decision
API-01..03. REQ proof 75%, directness 75%, integration 50%, environment 75%, failure/lifecycle 90%, UI 75%, durable 95%; mean 76.4%. No direct real runtime delivery or update wake yet; controls strong on retry, mocks leave R-1 and DOM. **Required**: project local model with installed programs, live API, real lifecycle and renderer. M extended with sandbox-exec profile on AGY and standalone loopback test node on disposable ports; no keys.
### Broader cases
|Case|AC|Boundary|Command or steps|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|API-04|004–005,007|Real CLIs / Studio|python3 evidence generator from root; env/commands in receipt. GraphQL save during first model request (4.8 s response), next message after idle.|M|Pass|API-04.txt, API-04-prepare.py.txt|DeepSeek first turn 321dbf8d ends without skill. Both 0180dc09. AGY two turns. All six two distinct notices once, live/stored ids equal.|Reassessed unchanged trace. Original DeepSeek assertion failed (expected a join); SR-003 requires no join. AGY: DEC-005. Not a green rerun.|
|API-05|001,007,008|Real native restore + Chrome|Seed; terminate; save new tool and edit SKILL.md; WS resume, follow-ups, reload, clean next. See script and receipt.|M|Pass|API-05.txt, API-05-{live,reopen}.png, API-05-ui.mjs.txt|model working 1; turn_0002; recorded timestamps, matching live/reopened; Finish report. alone|Warmup retry after probe variable shadow and wrong send-order oracle (plan). Reused; unchanged restore and DOM.|
|API-06|003,007|Real server restart, native and Chrome|Stamp scratch copy as 1.5.23; SIGTERM mid-request; add tool to agent-config.json + edit skill while stopped; launch current dist on same root. Open active wake before response, add two messages and reload. See shared API-05 script.|M|Pass|API-06.txt, API-06-{live,reopen}.png|model working 2 before any new send; history turn_0003 restart once → tools → skill → two inputs. Next clean.|No manual wake; both stamps same code. UI attached during wake, not before startup. Reused; unchanged restart and DOM.|
|API-07|001,004–005|Real non-appending CLI control|As API-04, save after idle then message after 3s; commands in receipt.|M|Pass|API-07.txt, API-07-control.py.txt|2 passed, seq 2 markers tools, skill, report; user first on wire|Both pending vs separate busy posts. Rechecked; same pending control. See 7443ce2b and 5924bd1e.|
|API-08|007|Complete order incl search tool|Run API-08 script with message then control (same restore, no edits). Hold scripted response through both sends + 1s, issue real search_tools. Compare DOM, WS and GraphQL after idle.|M|Pass|API-08.txt, API-08-compare.mjs.txt, code-review-002/results.txt; screenshots API-05/06 above show same movement|active vs reopened arrays and wire vs history: tool crosses follow-ups with and without notices|Reassessed unchanged rows: six match, four in control (DEC-006). Full-order mismatch remains: pre-existing, out of scope FU-001.|

## Acceptance-Criteria Proof

|AC|Critical (REQ priority)|Cases|Result and limit|
|---|---|---|---|
|001|Yes|01,05|Proven. IMP-28 restored message and API-05 model request contains added tool, changed SKILL.md and message together. Next clean.|
|002|Yes|01|Proven. IMP-18 all six ordered and settled by source.|
|003|Yes|01,06|Proven. IMP-06 claimed reminder; API-06 automatic wake first, three headers together, restart one row and next request's new input clean.|
|004|Yes|01,04,07|Proven. IMP-06/28 producer posts and router; IMP-29 busy overlap. API-04 exactly one of each for one busy save, all six. This does not imply simultaneous eligibility.|
|005|Yes|01,04,07|Proven for the three modes: IMP-28 service modes; API-04 running turns, API-07 genuinely waiting pair. Runtime detail below.|
|005: Grok Build 1 live only|Yes|04,07 analogues only|**Accepted Unverified Risk** — SR-003, solution-revision-record.md last item and handoff-sr-003.md Grok Build 1 row (no separate DEC number assigned). No real v1 run; excluded from scoring.|
|006|No|01,03|Proven. IMP-18 includes two-notice return/retry, take and settle exceptions; IMP-28 failed read and return; API-03 refuses without false delivery, then retries.|
|007|No|01,04–06,08|Proven. Input then labelled notices retain order including tied times and two follow-ups (IMP-05 native, IMP-06 external, IMP-16 conversation harness, API-05/06 actual renderer, API-08 control). Tool position excluded by DEC-006.|
|008|No|01,03,05,06|Proven for prescribed scope: old direct reader (IMP-05), single/none, tool and compaction exclusions (IMP-17/18, 16, recovery bypass per implementation); no induced live compaction.|

## Resolution of API-REV-001 findings

**API-04 and 07 / AC-005.** Compare live and stored event types, turn and message IDs, then model markers. Model seq indicates the latest scripted user message, not a turn ID. Each of six busy saves produced exactly one tool notice and one skill notice. No service timing was forced.

|Runtime|Running turn|After that turn|
|---|---|---|
|Native and Claude 2.1.358|Tools and skill|Neither repeated on the follow-up|
|Codex 0.180.0 and Grok Build 2.0.31|Skill only|Tool notice with next user turn|
|DeepSeek 0.4.0-rc.2|Neither in 321dbf8d|Skill post starts 0180dc09 carrying tools first in the model; live skill row then tools. Both before next user input. This is precisely the turn difference in the original failed assertion.|
|Antigravity 1.6.7|Neither in 5ea7a122|Tools 0434c1f7, skill c4d073c2 before the next message. DEC-005 accepts two already-sent inputs, not splitting a pending list.|

API-07 distinguishes that last case from two waiting notices. After an idle save, both DeepSeek and Antigravity supply tools → skill → report in model request seq 2; live and stored show user → tools → skill in a single turn. No required capability left to run. Grok Build 1 outside a provider-started turn shares DeepSeek's refusal path (acp-agent-session.ts acceptsJoin; grok-build-running-turn-messages.test.ts checks 1.x and recorded handshake). Source inspection is not proof of actual v1 behavior.

**API-08 / AC-007.** Active and reopened: Begin report → Resume report → Tools updated → Skill updated → Include blockers → Include dates. Control: identical minus the two notices. The search_tools row still moves across the two follow-ups. CRR-003 reproduced that short-tool discrepancy without notices in 10/10 branch and 10/10 base runs. It is not fixed or part of this acceptance decision (DEC-006; follow-ups.md FU-001). API-05/06 additionally show restored user and wake paths with the actual renderer.

## Validation Confidence Scorecard

|Category|Post-repo|Final|Support; remaining risk / next proof|
|---|---:|---:|---|
|Requirements|75%|98%|05/06 close R-1; 04/07 prove all required modes; six-source combination exercised at dispatch, not every live producer permutation|
|Directness|75%|98%|04–08 real processes and model requests; 002/006 intentionally controlled lower layers|
|Integration realism|50%|96%|Real CLI transports and restart; scripted responses, AGY account discovery stub only. Paid inference would not establish dispatch order better|
|Environment|75%|95%|Actual programs, worktree renderer, local isolated roots; not installed update or full desktop packaging|
|Failure/lifecycle|90%|96%|01/03 retries plus 06 busy restart. Not all producer failures injected in real nodes|
|User surface|75%|97%|05/06 actual labelled cards before and after reload, 08 confirms follow-ups. External UI proof uses projection plus live and stored events, not every CLI in Chrome|
|Durable coverage|95%|96%|Durable batch, busy overlap, settle, old and tied-order coverage; actual CLI matrix remains a temporary probe|

Arithmetic mean 76.4% → **96.6%** (676/7). Broader validation required and completed in round 1. The change from 82.1% reflects corrected acceptance criteria, not new execution. Only the accepted Grok Build 1 live check is excluded.

## Desktop / persisted data / compatibility
Web-equivalent observation in isolated Chrome 159.0.8154.113, 1520×1130, en-US; actual Nuxt chat against built Studio. Plan refinement: no heavy Electron build (high host load); no packaged shell, installation, mobile or actual release transition claimed. No effect on running user app. Directly Usable — No Migration: 11 preface-notice-order cases, new native and external writer fixtures and real same-time records. No schema rewrites, legacy compatibility branches or compatibility-only tests observed.

## Durable Coverage Changed / dependencies / cleanup
No durable additions, edits, moves or removals by API/E2E. Temporary scripts attached as text, not test-suite files. For API-04/07 run generators at root with python3, use fresh scratch HOME, replay API-04 command with AGY sandbox from tickets/done/autobyteus-965-team-tools/evidence/API-RTT-real-runtimes.log (substitute actual home). Remove api1070-model.ts and api1070.e2e.test.ts after use. For API-05/06 and 08 place .mjs in private temp and run there by absolute path from root as in receipts. Clean that temp after use. All models were local scripted endpoints; DeepSeek relay redirected to loopback, AGY sign-in commands stubbed; no customer key needed. The receipts are excerpts; private raw logs discarded with isolated data. Closed owned agent sessions, servers, Chrome, Nuxt, local endpoints, deleted stamp copy and temporary Vitest files. Generated dist excluded.

### Cumulative durable coverage paths for proportional review
IR-002 and earlier, reviewed in CRR-002. Base c73c82f468 through SR-003; M = updated. No additions, moves or removals. No API/E2E test-code delta.
```text
M	autobyteus-server-ts/tests/fixtures/agent-run-execution-profile-fixtures.ts
M	autobyteus-server-ts/tests/integration/background-task-notices/background-task-notice-service.integration.test.ts
M	autobyteus-server-ts/tests/integration/restart-resume/restart-reminder-preface.integration.test.ts
M	autobyteus-server-ts/tests/integration/skill-update-notices/native-skill-notice-history.integration.test.ts
M	autobyteus-server-ts/tests/integration/skill-update-notices/skill-update-notice-service.integration.test.ts
M	autobyteus-server-ts/tests/integration/tool-list-updates/tool-list-update-service.integration.test.ts
M	autobyteus-server-ts/tests/unit/agent-collaboration/collaboration/configured-agent-execution-handle.test.ts
M	autobyteus-server-ts/tests/unit/agent-collaboration/message-sender/message-sender-runtime-marks.test.ts
M	autobyteus-server-ts/tests/unit/agent-execution/agent-runs/agent-run-input-preface.test.ts
M	autobyteus-server-ts/tests/unit/agent-execution/agent-runs/agent-run-input-row-order.test.ts
M	autobyteus-server-ts/tests/unit/agent-execution/agent-runs/agent-run-manager.test.ts
M	autobyteus-server-ts/tests/unit/agent-execution/agent-runs/input-shown-preface.test.ts
M	autobyteus-server-ts/tests/unit/agent-execution/agent-runs/platform-notice-identity.test.ts
M	autobyteus-server-ts/tests/unit/agent-execution/backends/antigravity/agy-stop-keeps-the-run.test.ts
M	autobyteus-server-ts/tests/unit/agent-memory/external-runtime-user-message-identity.test.ts
M	autobyteus-server-ts/tests/unit/agent-memory/message-sender-recording.test.ts
M	autobyteus-server-ts/tests/unit/agent-memory/runtime-memory-event-accumulator.test.ts
M	autobyteus-server-ts/tests/unit/agent-memory/runtime-memory-system-task-notification.test.ts
M	autobyteus-server-ts/tests/unit/model-routing/model-router.test.ts
M	autobyteus-server-ts/tests/unit/restart-resume/account-change-notice.test.ts
M	autobyteus-server-ts/tests/unit/restart-resume/restart-notice.test.ts
M	autobyteus-server-ts/tests/unit/restart-resume/restart-resumer.test.ts
M	autobyteus-server-ts/tests/unit/run-events/usage-limit-listener.test.ts
M	autobyteus-server-ts/tests/unit/runtime-handover-notices/runtime-handover-notice-service.test.ts
M	autobyteus-server-ts/tests/unit/skill-update-notices/skill-update-notice-parts.test.ts
M	autobyteus-server-ts/tests/unit/standalone-application-host/standalone-application-host-lifecycle.test.ts
M	autobyteus-ts/tests/unit/agent/platform-input-preface-memory.test.ts
M	autobyteus-ts/tests/unit/agent/present-as-notice-memory.test.ts
M	test-support/conversation-order/README.md
M	test-support/conversation-order/history-frames-writers.integration.test.ts
M	test-support/conversation-order/syntheticRunHistory.ts
```

## Latest Authoritative Result
**Pass — 96.6%, API-REV-002.** All in-scope criteria proven apart from the expressly accepted live Grok Build 1 exception. No user-only check, blocker or prerequisite. FU-001 remains separate. Request proportional test-code review by Code Reviewer on the reviewed Medium / High route. No integration or release performed.
