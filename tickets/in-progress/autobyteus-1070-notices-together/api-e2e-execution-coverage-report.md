# API/E2E Execution Coverage Report
## Round
1, CRR-002 → API-REV-001 (api-e2e-revision-record.md); plan api-e2e-coverage-investigation.md, progress api-e2e-test-progress.md. No prior result or merge. Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1070-notices-together/tickets/in-progress/autobyteus-1070-notices-together/evidence.
## Routing Classification
Reviewed Medium / High; successful output via Code Review.
## Tested Builds And Environments
- L: implementation commits as in headers and Checks Run; Darwin arm64, Node 22.23.1 pnpm 10.28.2, clean shell.
- M: same host/toolchain, ac5367a8d6, root cwd, env -i PATH, private HOME, TMPDIR; no real providers.
## Cases
|Case|AC|Boundary|Command or steps|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|API-01|001–008|Reused, scope per plan|Exact commands and commits line 1–2 each, implementation-handoff Checks Run|L|Pass|IMP-{05,06,07,11,12,15–18,27–35}.txt|05 native 4 + replay 11; 06 external 13, background 8, restart 2, router 28; 07 members/rows; 15–18: 2,85,28,12; 28:90; 29:100 each; gates exit 0|05 failed external superseded by 06; IR-001 skills superseded by 28. No new source since.|
|API-02|all|Others + adapters|Commands in receipt|M|Pass|API-02.txt|116+4+193+18, no new pair, info matches 200|Ticket mode c73c82f468 to ac5367a8d6, no warnings. Video node is a fixture only; no phone bundle/playback.|
|API-03|005–006|ACP refusal|Vitest tool-list-reopen-failure, see header|M|Pass|API-03.txt|1 passed|Scripted ACP, real server.|

## Post-repository confidence / broader validation decision
API-01..03. REQ proof 75%, directness 75%, integration 50%, environment 75%, failure/lifecycle 90%, UI 75%, durable 95%; mean 76.4%. No direct real runtime delivery or update wake yet; controls strong on retry, mocks leave R-1 and DOM. **Required**: project local model with installed programs, live API, real lifecycle and renderer. M extended with sandbox-exec profile on AGY and standalone loopback test node on disposable ports; no keys.
### Broader cases
|Case|AC|Boundary|Command or steps|Env|Result|Evidence|Look for|Notes|
|---|---|---|---|---|---|---|---|---|
|API-04|004–005,007|Real CLIs / Studio|python3 evidence generator from root; env/commands in receipt. GraphQL save during first model request (4.8 s response), next message after idle.|M|Fail|API-04.txt, API-04-prepare.py.txt|DeepSeek first turn 321dbf8d ends without skill. Both 0180dc09. AGY two turns. All six two distinct notices once, live/stored ids equal.|AC-005 contradiction; see classification.|
|API-05|001,007,008|Real native restore + Chrome|Seed; terminate; save new tool and edit SKILL.md; WS resume, follow-ups, reload, clean next. See script and receipt.|M|Pass|API-05.txt, API-05-{live,reopen}.png, API-05-ui.mjs.txt|model working 1; turn_0002; recorded timestamps, matching live/reopened; Finish report. alone|Warmup retry after probe variable shadow and wrong send-order oracle (plan).|
|API-06|003,007|Real server restart, native and Chrome|Stamp scratch copy as 1.5.23; SIGTERM mid-request; add tool to agent-config.json + edit skill while stopped; launch current dist on same root. Open active wake before response, add two messages and reload. See shared API-05 script.|M|Pass|API-06.txt, API-06-{live,reopen}.png|model working 2 before any new send; history turn_0003 restart once → tools → skill → two inputs. Next clean.|No manual wake; both stamps same code. UI attached during wake, not before startup.|
|API-07|001,004–005|Real non-appending CLI control|As API-04, save after idle then message after 3s; commands in receipt.|M|Pass|API-07.txt, API-07-control.py.txt|2 passed, seq 2 markers tools, skill, report; user first on wire|Both pending vs separate busy posts.|
|API-08|007|Complete order incl search tool|Run API-08 script with message then control (same restore, no edits). Hold scripted response through both sends + 1s, issue real search_tools. Compare DOM, WS and GraphQL after idle.|M|Fail|API-08.txt, API-08-compare.mjs.txt; screenshots API-05/06 above show same movement|active vs reopened arrays and wire vs history: tool crosses follow-ups with and without notices|Input + notice block stable. Wider tool discrepancy to review.|

## Acceptance-Criteria Proof

|AC|Critical (REQ priority)|Cases|Result and limit|
|---|---|---|---|
|001|Yes|01,05|Proven. IMP-28 restored message and API-05 model request contains added tool, changed SKILL.md and message together. Next clean.|
|002|Yes|01|Proven. IMP-18 all six ordered and settled by source.|
|003|Yes|01,06|Proven. IMP-06 claimed reminder; API-06 automatic wake first, three headers together, restart one row and next request's new input clean.|
|004|Yes|01,04,07|Proven. IMP-06/28 producer posts and router; IMP-29 busy overlap. API-04 exactly one of each for one busy save, all six. This does not imply simultaneous eligibility.|
|005|Yes|01,04,07|Not Proven. Immediate and turn-start service modes in IMP-28; real DeepSeek disagrees with specified ACP grouping. AGY independent busy posts not the same as a pending list.|
|006|No|01,03|Proven. IMP-18 includes two-notice return/retry, take and settle exceptions; IMP-28 failed read and return; API-03 refuses without false delivery, then retries.|
|007|No|01,04–06,08|Not Proven as a whole. Input and labelled notice order correct including equal timestamps (IMP-05 native, IMP-06 external, IMP-16 conversation harness, API-05/06 real app). But relative tool row order changes, API-08.|
|008|No|01,03,05,06|Proven for prescribed scope: old direct reader (IMP-05), single/none, tool and compaction exclusions (IMP-17/18, 16, recovery bypass per implementation); no induced live compaction.|

## Preliminary Classification — focused failure-origin review

1. **API-04 / AC-005 — Requirement Gap.** SC-1 (plan Reality Checks 04), GraphQL save of tool + skill while model answers. Model's first request held 4.8 s, no product timers, claims or dispatches manipulated. Real Claude 2.1.358 and native showed both in current turn. Codex 0.180.0 and Grok 2.0.31 showed skill now, tool at next start. DeepSeek 0.4.0-rc.2 did **not** show skill now: next input was the skill post itself, which carried the tool first, both in turn 0180dc09. See API-04.txt version, live and model fields. DeepSeek has no runningTurnMessages profile hook: acp-agent-session.ts:116–122 and acp-agent-run-backend.ts:72 expose no join. agent_execution.md:631,653 expressly documents this, and Grok 1 differs too. No backend changes in ticket. Ask whether AC-005 should distinguish capability from source eligibility rather than require a new runtime feature.
   - Antigravity 1.6.7 also does not join. Two **separately posted** busy inputs (0434c1f7 tools, c4d073c2 skill), neither duplicated. No same-turn assertion on AGY in 04: the two in-flight changes are not both waiting for a carrier. Both services post via deliverIfBusy and withhold in-flight claims. API-07 confirms when both really wait for a carrier, both go together on AGY and DeepSeek. Review the intended distinction before treating two busy inputs as a failure of batching. Do not equate scripted marker seq with turn id.
2. **API-08 / AC-007 — Unclear scope, likely separate native ordering problem.** Reality check 08. While report generation is underway, send two details, then return one tool call after one second; reload after idle. Expected full order unchanged. Live WS and rendered page put both follow-ups before search_tools; raw traces, GraphQL and reopened page put search_tools before them. See API-08.txt, including both no-edit control and raw seq 5–8 in edited run; screenshots 05 and 06 independently show it on ordinary and wake scenarios. The tool crosses **only** the follow-ups. This is not a replay swap or a frontend reorder. Native records the tool before consuming the follow-ups at LlmPhase.takeInputsAndAssemble; live append rows publish directly at settlement (agent-run.ts:435–437), while tool events go through the separate asynchronous stream pump (autobyteus-agent-run-backend.ts:398, AgentEventStream.allEvents, queue-streamer.ts polling at 10 ms). The two paths have no common ordering fence here. Same disagreement with no tool/skill edits; those event paths are unchanged. No base run or claim of established pre-existing status: reviewer to determine origin and scope. No added load or delayed product event.

## Validation Confidence Scorecard

|Category|Post-repo|Final|Support; remaining risk / next proof|
|---|---:|---:|---|
|Requirements|75%|50%|05/06 close R-1; explicit 005 conflict, clarify then check affected paths|
|Directness|75%|98%|04–08 real processes and model requests; 002/006 intentionally controlled lower layers|
|Integration realism|50%|96%|Real CLI transports and restart; scripted responses, AGY account discovery stub only. Paid inference would not establish dispatch order better|
|Environment|75%|95%|Actual programs, worktree renderer, local isolated roots; not installed update or full desktop packaging|
|Failure/lifecycle|90%|96%|01/03 retries plus 06 busy restart. Not all producer failures injected in real nodes|
|User surface|75%|50%|05/06 real labelled cards; 08 contradicts whole order. Recheck after disposition|
|Durable coverage|95%|90%|Regression suite catches original bugs, but mode doubles don't test join support and synthetic writer tests don't catch live pump divergence. Add focused regression at responsible boundary once scope decided|

Arithmetic mean 76.4% → **82.1%**. Critical criterion 005 unresolved; requirements and UI below 90%, below 95% target.

## Desktop / persisted data / compatibility
Web-equivalent observation in isolated Chrome 159.0.8154.113, 1520×1130, en-US; actual Nuxt chat against built Studio. Plan refinement: no heavy Electron build (high host load); no packaged shell, installation, mobile or actual release transition claimed. No effect on running user app. Directly Usable — No Migration: 11 preface-notice-order cases, new native and external writer fixtures and real same-time records. No schema rewrites, legacy compatibility branches or compatibility-only tests observed.

## Durable Coverage Changed / dependencies / cleanup
No durable additions, edits, moves or removals by API/E2E. Temporary scripts attached as text, not test-suite files. For API-04/07 run generators at root with python3, use fresh scratch HOME, replay API-04 command with AGY sandbox from tickets/done/autobyteus-965-team-tools/evidence/API-RTT-real-runtimes.log (substitute actual home). Remove api1070-model.ts and api1070.e2e.test.ts after use. For API-05/06 and 08 place .mjs in private temp and run there by absolute path from root as in receipts. Clean that temp after use. All models were local scripted endpoints; DeepSeek relay redirected to loopback, AGY sign-in commands stubbed; no customer key needed. The receipts are excerpts; private raw logs discarded with isolated data. Closed owned agent sessions, servers, Chrome, Nuxt, local endpoints, deleted stamp copy and temporary Vitest files. Generated dist excluded.

## Latest Authoritative Result
**Fail**. No evidence decision requested; cases ran. AC-005, AC-007 above. Route /code_reviewer for failure origin, not successful-test review. No release or integration.
