# API/E2E Coverage Investigation — autobyteus-1070

## Independent Group Pick

Before implementation plan: catalog rules 1,3 (preface contract and old assertions), 7 (conversation-order fixtures); 9 checked for composition edits (comments only). No change to tool exposure, system prompt, CLI selection, status, storage owner, API shape or registration.

|Group|Reason|
|---|---|
|agent-runs, running-agent-updates, background-tasks, model-routing, restart-resume, runtime-switch|Delivery and individual sources|
|memory, ts-agent, ts-memory, run-history, streaming, conversation-view|Native tag, both writers, replay and presentation|
|autobyteus-runtime, claude-runtime, codex-runtime, acp-runtime, grok-runtime, deepseek-runtime, antigravity-runtime|Forward vs next turn|
|collaboration, teams, orgs, app-runtime, projects|Member presentation, notice-as-input callers and composition|
|compaction, runtime-accounts, skills, agent-definitions, mcp-and-tool-lists|Recovery exclusion, account wake, save signals|
|others|Always|

Union: first four rows and compaction + others both. API only: projects (post Task), runtime-accounts (wake), skills/agent-definitions/mcp-and-tool-lists (existing triggers, no catalog or tool changes); cover at dispatch, definition save and runtime boundaries. Implementation only: phone, accepted as unchanged consumer (no renderer or mobile routing changes). Other groups excluded: no configuration, permission, deployment, transport schema, client or independent feature changes.

## Investigation Meta / Current Requirement And Design Basis

Round 1; reviewed Medium/High, CRR-002 Pass. See requirements-doc, investigation-notes, solution-revision-record, design-spec (SR-002, AC-007 as clarified); design-review-report and architecture-review-revision-record ARCH-REV-002; implementation-handoff and implementation-revision-record IR-002; code-review-report and code-review-revision-record CRR-002 (all .md here). Supplements: probes and evidence/reproduction-before, prototype-after, arch-rev-001 and code-review-001. No earlier/API/delivery result. Stage history: api-e2e-revision-record.md. Only accepted inputs carry the eligible list (DS-001); settle per id (DS-002); publish input then separate labelled rows and retain order through replay (DS-003).

## Supported Scenarios And Real Usage / Changed Behavior Summary

|UC|Status|Basis and proof|
|---|---|---|
|001|Changed|REQ-001 first restored input including agent/Task callers; tool+skill plus six-source tests|
|002|Changed|REQ-002 wake alone carries pending list; update not plain relaunch triggers wake|
|003|Changed|REQ-002 five notice posters; include SC-1 from CR-001|
|004|Changed|REQ-001 running turn by append mode|
|005|Changed|REQ-003 QR-001 every claim returns or settles independently|
|006|Changed|REQ-004 writer and replay incl AR-001 tied times and active follow-ups|
|007|Passing through|REQ-005 no change to blank or single|
|008|Passing through|REQ-005 no tool-result or compaction replay preface|
|009|Passing through|REQ-005 old order read through normal transformer|

No unlisted uses. Not testing source changes before detection as pending (scope guardrail).
## Changed Surface And Boundary Classification
Core and Studio backend contract, queue dispatch and busy save race, restart lifecycle, stored trace order and downstream live client rows: affected. No HTTP schema, authentication, web component, Electron shell, network topology, or model selection changes. Unit/integration and synthetic harness stop short of real CLI/engine delivery, process restore and DOM; exercise those separately.

## Project Execution Discovery / Desktop Application Validation Plan
Worktree codex/autobyteus-1070-notices-together at ac5367a8d6. Root TESTING.md only; root, server-ts and web AGENTS.md, README testing sections, package.json scripts and Vitest configs. TEST-CATALOG.md group map. No conflicting instructions. Compared git diff c73c82f468...HEAD: no release input or new package dependency (imports of existing autobyteus-ts message modules in server/tests, same workspace package relation and built exports). Use worktree Electron build for real desktop proof per docs/isolated-app-instances.md. Node 22, pnpm 10, installed and integration-prepared; env -i, scratch HOME and data, loopback scripted model only (no real keys, no vault). Serialize, check load, one worker. No signing, shell behavior or paid answer quality under test.
## Persisted Data Transition Coverage Basis
Directly Usable — No Migration (design Which Stored Order, IR-002 Persisted Data Transition Check and Legacy check clean). Exercise old native LLMUserMessageReadyEvent pairs and old external AgentRun.postUserMessage times through normal reader, new tied records untouched. No dual tag readers.
## Existing Durable Coverage Inventory
|Test family|Criteria and decision|
|---|---|
|agent-run-input-preface / input-shown-preface / input-row-order / preface-notice-order / platform-notice-identity, core preface and present-as-notice memory|Still Valid 002,005–008: take, settle, exclusions, id and both writers including old data|
|tool-list-update-service, skill-update-notice-service, parts and native history|Still Valid 001,003–007: obsolete first-only replaced, busy read held deterministically and retries|
|background-task, model-router, restart, account, handover, configured handle, memory, membership, host and AGY doubles|Still Valid 002–004,007–008: posters, suppression and presentation|
|conversation-order and native-input-history|Still Valid 007–008: active and reopened projection, member paths|
|tool-list-reopen-failure, immediate-tool-list-apply|Still Valid 005–006: scripted ACP refusal and backend modes|
|Paid single-source suites, Grok / Claude delayed preface spies, phone, title and unrelated matches|Still Valid; no new paid evidence needed; same take signature, no changed renderer. Exercise CLI behavior via local model instead.|

Catalog-wide listing and search (including gated tests) for port, take/combine/hold/drop/settle, tag, nullable input, single rule, row and skill owners; compared IMP-plan and changed assertions. No stale tests found.
## Planned Cases
|ID|UC/AC (numeric)|Reality check|Kind, boundary and steps|Why|
|---|---|---|---|---|
|API-01|all|No user sequence|Reused IMP-05 (passing native and old replay only), 06–07 (non-skill paths), 11–12,15–18,27–35|Only skill service changed after first green layer, superseded there by IMP-28/29, docs only after e7b4f606b9|
|API-02|all|No user sequence|Existing tests: others scripts, core, server, web; ticket cycles; immediate tool mode|Mandatory remainder and adjacent adapters|
|API-03|004–005 / 005–006|No user sequence|Existing test: tool-list-reopen-failure on real Studio|Retry after rejected append target reload|
|API-04|003–004,006 / 004–005,007|Passed|Temporary probe: one busy definition save per real runtime on Studio; check model/turn and history plus next start|Hardware-specific installed programs and local endpoints; durable service and dispatch mode tests already in tree|
|API-05|001,006–007 / 001,007–008|Passed|Journey: isolated Electron native restore message, add follow-ups during work, reload|Real model request boundary and app rows|
|API-06|002,006 / 003,007|Passed|Journey: interrupt busy run, edit while down, restart with release stamp change, inspect wake and added message, reopen|Real update-wake dispatch and app|

Progress log: Yes.
### Reality Checks
|ID|Who, reason and sequence|Coincidences and timing|Result|
|---|---|---|---|
|04|Person enables a skill and its tool with one save to assist ongoing work, follows up on next turn (SC-1)|0. Script a model busy for seconds, ordinary latency; save starts both passes on its own. No source delayed.|Passed|
|05|Person resumes after improving tools and skill, adds details as work progresses and reopens to read answer|0; UC-006 explicitly includes consecutive messages. Allow seconds of work, deterministic tied-time test separately.|Passed|
|06|Update interrupts work. New version of agent files supplies updated tools and skill; user checks continuing work, adds direction and reviews later|0; reported delayed wake pattern. Hold inference until shutdown, emulate changed release like restart fixtures, no manual wake or record injection needed beyond version.|Passed|

## Durable Coverage To Add / Update / Remove
None by API/E2E: implementation already shipped regression tests, including both previously red cases and controlled busy overlap. Temporary external observations supplement them.
## Live Environment And Fixture Plan
API-04 adapt tests/e2e/runtime/teams/team-tools-real-runtimes and scripted-team-model, disposable programs' configs and server, GraphQL and WS readiness, local MCP. API-05/06 use pnpm --silent isolated-app start --build or --from-worktree, private root, LM Studio-compatible loopback SSE, GraphQL readiness, own agent and skill; CDP DOM vs streamed/stored rows plus model input excerpts, stop by instance id and verify absent. Remove all owned data. No user app, credentials or sessions. See Cases for exact invocations.
## Not Tested / Infeasible / Deferred / Ambiguities Or Reroute Triggers
None identified. Unexpected per-runtime contract differences require review.
## Investigation Decision
Proceed, no pre-execution reroute or durable edits.

### Scope of the app observation (before API-05/06)
Refinement under TESTING.md Choosing the path, Browser probes and Machine load: validate these as live **server** scenarios with an observation in the actual worktree **web renderer**, not full desktop journeys. The update wake requires two server stamps; use restart-reminder-built-server's disposable dist copy. The server alone changes here; no shell action/installer or desktop-only UI to exercise. Host 1-min load 23–46, so no heavy Electron packaging. Use one narrow Chrome probe, no parallel suites: build already current (IMP-27), real Node process, Nuxt via pnpm exec nuxi dev on own port BACKEND_NODE_BASE_URL and socket endpoints per tests/e2e/teams/team-status-live-probe, probe-node-access owner and AUTOBYTEUS_ALLOWED_ORIGINS. API-driven stop/save/message on that server; inspect /chat?id= before and after reload; close only created processes. No packaged shell claim.

API-05/06 oracle correction (TESTING Rule 12): two consecutive sends may be admitted in either order (observed dates, blockers in WS, DOM, trace and model despite sending blockers, dates). AC-007 compares **live to reopened**, not order of calls; assert both present and compare identities to the node, including if tied. Hold first answer to let both reach one request boundary, not the admission order.

## API-04 findings and further planned case
DeepSeek cannot append (agent_execution.md:631,653). AC-005 treats it as an accepting ACP. Antigravity's two busy posts were separately in flight, not eligible prefaces. Distinguish eligibility from post timing before classification.

|Case|UC / AC|Check|Kind, boundary and steps|Reason|
|---|---|---|---|---|
|API-07|001/001,004,005|Passed|Temporary probe: same two installed programs, save both while idle, then send a message|Control for both actually waiting at a turn start, not already posted|
Reality check API-07: user lets the current task finish, equips agent for new work with one save, then asks. No coincidences. Allow 3 s after Save for both asynchronous passes, as live-skill-definition-changes does; normal composing time. No delayed source. Passed.

## Supplemental AC-007 comparison
API-05/06's cropped **assertion scope** counted the input and notification rows only. Full screenshots show the search tool appears on opposite sides of the follow-up pair. Check the full visible order and pinpoint the layer.

|ID|UC/AC|Check|Kind, boundary and steps|Reason|
|---|---|---|---|---|
|API-08|006/007|Passed|Temporary probe: repeat API-05 with tool in DOM and wire order, and no-change control|Isolate wider row-order delta and locate its source, not a repeat of proven notice checks|
Reality check API-08: same user and rationale as 05, asks two followups while model works then reviews output; 0 coincidences. Hold one response until messages arrive plus one second, return a tool call (real search); ordinary tool work. The control leaves the definition unchanged. Passed.

### Group Evaluation
Catalog file lists (all 83 groups), affected cases and direct use. Agree with IR-002 counts and grouping throughout; no reorganization. Cases API-04 and 08 expose limits of the assertions, not a second feature in a folder.

|Group|Files|Answer and reason|
|---|---:|---|
|agent-runs|128|Still one feature: run lifecycle including turn admission and publication|
|antigravity-runtime|63|Still one feature: AGY session and stop contract|
|app-runtime|119|Still one feature: running application sessions including host wiring|
|background-tasks|13|Still one feature: task completion and delivery|
|collaboration|159|Still one feature: communication paths including member input presentation|
|memory|83|Still one feature: recorded agent context including input ids|
|model-routing|21|Still one feature: selecting a model via router request|
|others|59|Cross-cutting exception: mixed writer/client checks, not a place for a single source's tests|
|restart-resume|28|Still one feature: resume causes, claims and wakes|
|running-agent-updates|15|Still one feature: a single definition save exercises both tool and skill delivery|
|runtime-switch|24|Still one feature: transfers and markers|
|ts-agent|126|Still one feature: core agent lifecycle including message ingest|

### Resulting reroute triggers
AC-005 as written conflicts with actual non-joining ACP capabilities. AC-007 wider order mismatch concerns tool output, not the position of notices relative to inputs. Both require failure-origin review; do not extend runtime or storage scope unilaterally.

## Round 2 — SR-003 evidence decision (API-REV-002)
Current basis: requirements-doc.md and handoff-sr-003.md at b2059cc2b2 after CRR-003 (CR-002); ARCH-REV-002, IR-002 and CRR-002 still apply. The reroute triggers above describe round 1. No intended behavior or design contract changed. UC-004/AC-005 depends on whether the runtime can join the turn at all. UC-006/AC-007 compares input and notice rows, not unrelated tool events.

Plan: reassess the two previous failures first (04: turn IDs and save counts by capability, DEC-005; 08: active/reopened input and notice rows, DEC-006 and FU-001), then 07 as the pending-at-start control. Reuse 01–03 and 05–06 as recorded: git diff --name-only ac5367a8d6 HEAD through SR-003 touches only ticket documentation and evidence, not tests, runtimes, app, fixtures or build inputs. Same catalog groups, scenarios and reality checks. No new case or execution unless a required mode lacks proof. Grok Build 1 real execution expressly excepted by SR-003; inspect the shared join predicate and version fixture, do not claim a live result.
