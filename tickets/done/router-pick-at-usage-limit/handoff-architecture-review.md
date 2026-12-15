# Handoff — Architecture Design Complete (autobyteus-771)

- Package `router-pick-at-usage-limit`, Project Task **autobyteus-771** (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`; absorbs autobyteus-396): "Usage limit card: two ways to pick the next model, yours or the Model Router's"
- From: Solution Designer (run `solution_designer_ab383b2a28394f6ba52dde1f7083f5bd`); To: Architecture Reviewer
- Date 2026-12-15; revision SR-004; classification **Large / High**
- Task re-read 2026-12-15 (no new comments since the delegation)

## Round SR-032 (delta, answers ARCH-REV-020 AR-036), 2026-12-15

- `blocked` stays a reader's limit. A new `AvailableModel.exhausted?: {until}` is written through the same port.
- R-16 (`run-events-composition.ts:73-77`), the explicit-choice check (`runtime-choice-check.ts:66-68`) and the web read `blocked` only, by stated decision. `usableRuntimesNow` applies both.
- The tool text and agent.md show both as "not usable now".
- Walks V52'', V54 (R-16) and V55 (explicit choice).

## Round SR-031 (delta, answers ARCH-REV-019 AR-035), 2026-12-15

- The runtime report marks a model held by the exhaustion memory as `blocked: {until, by: "usage limit reached on this node"}`, after `blockByLimits`; a reader block wins.
- An optional structural `exhaustion` dependency on `AvailableAgentRuntimesService`, declared in available-agent-runtimes with no import of launch-preferences (`launch-preferences → available-agent-runtimes` exists, `launch-usability-check.ts`, so importing back would cycle).
- The composition `agent-runtime-status-composition.ts:59` passes `PROCESS_RUNTIME_EXHAUSTION`; compositions → launch-preferences already exists (`model-routing-composition.ts:14`). Standalone host: none.
- Walk V52' (exhausted only in memory).

## Round SR-030 (DEC-032, the founder), 2026-12-15

- The request carries only the need. "Usable now" is removed: the router calls `list_available_agent_runtimes` itself, which reports models, settings, usage limits and `blocked.until` (`available-agent-runtimes-report.ts:9-52`).
- `propose_runtime_and_model` keeps checking the answer against `usableRuntimesNow`; that is validation, not fact-finding.
- agent.md step and contract § 6 updated. V52, V53.

## Round SR-029 (delta, CRR-016 caveats), 2026-12-15

- DEC-031: the app picker's settled wait is capped at 60 s, then shows the current pick (the history pick while asking). FU-002 residual.
- Startup repair: every opened proposal line without a result gets the history pick with "the server restarted before the Model Router answered".
- The SR-028 revision row is corrected to the 60 s class.
- design-spec § SR-029; V50, V51.

## Round SR-028 (DEC-030; answers ARCH-REV-016 AR-031, AR-033), 2026-12-15

- **DEC-030** (the founder: longer, configurable; values mine):
  - `AUTOBYTEUS_MODEL_ROUTING_TIME_LIMIT_MINUTES` in Settings → Model Routing, default 10, range 1–30;
  - every request, starts and usage limits;
  - a change applies to requests opened after it, because the proposal stores `askUntil` at open;
  - `readModelRoutingMode().timeLimitMs`.
- **Usage limit:** due at limit − 5 s; the card asks until the limit, both counted from the failure.
- **Start:** `callBoundOf(runtime)`:
  - Codex and Claude 3600 s, read by their materializers;
  - in-process runtimes 3600 s;
  - others 50 s.
  - Margins are subtracted once per hop (transport 10 s, start 10 s), with a 10 s floor.
  - This node: `min(limit, bound − 10)`.
  - A sends `answerWithinMs = bound − 10`; A's HTTP bound = bound.
  - B routes `min(own limit, answerWithinMs − 10)`.
  - Below the floor: no routing, then the layers apply.
  - An older B works as today.
- **AR-033:** the "continue studying after you answered" line is dropped. The request states "Answer within N minutes."
- Walks V37'' (two close requests), V37''', V46 to V49.

## Round SR-027 (DEC-029, replaces the SR-026 delta), 2026-12-15

- The founder (relayed by you): a 3-minute limit. DEC-029: every router request has 3 minutes.
- SR-025 C and all of SR-026 are withdrawn. The design returns to the timed shape with new values: `ROUTING_BUDGET_MS` 180 s, `ROUTER_DUE_AFTER_FAILURE_MS` 175 s, `CARD_ASKS_FOR_MS` 180 s, `PEER_START_REQUEST_TIMEOUT_MS` 200 s.
- The usage-limit clock counts from the failure's time.
- Start nesting: 180 < 200 < 3600, which answers AR-029 through (a).
- After the time, the layers apply as before.
- The asking state is timed again: no stored line and no repair. AR-030 is moot.
- The app read waits for the settled answer, at most until the window's end.
- The queue drop is kept.
- agent.md: about 3 minutes; answer in time, then go on learning.
- Native runtime: tools run in process, so there is no client bound.

## Round SR-026 (delta, answers ARCH-REV-014), 2026-12-15

- AR-029, choice (a): a start's routing ends under its caller's bound.
  - The one table `agentToolsCallBoundOf(runtimeKind)`: Codex and Claude 3600 s from their materializers, which read it; native 3600 s; other runtimes set to 3600 s where a setting exists, else their recorded default; unknown 50 s.
  - `START_MARGIN_MS` 2 min.
  - Same node: `routingEndsAt` → on expiry the request fails, a late answer is discarded, then rule 4 (the delegating run's launch).
  - Other node: `answerWithinMs` in the start request, nested (B's routing < B's answer < A's HTTP < the tool call) → `needsLaunch` with the history pick → card. Older peers as today.
- AR-030: a dropped queued request settles failed → `ready` line.
- Residual risk (a hung router turn holds the queue): accepted under DEC-028; stopping the router's run fails waiting requests.
- Walks V42b, V43b, V45.

## Round SR-025 (DEC-027, DEC-028, the founder), 2026-12-15

- **DEC-027:** the router learns by itself.
  - The request no longer carries platform-gathered launch history or switches. It keeps the need, the Task, covered members and "Usable now" (the answer is checked against it).
  - agent.md says where and how it learns: its knowledge file; `search_memory` over the journals and reading the lines found; the runtimes tool; the web. It learns first when its knowledge is missing or does not cover the agent, then records.
- **DEC-028:** no time limit on a proposal. These are removed: the 40 s budget, the 35 s due time and the card's 40 s window.
  - A request ends on the answer or on the router's failure (run error or stop, Model Routing off, router replaced).
  - The asking state is stored, with a startup repair.
  - The queue drops a usage-limit request whose turn closed.
  - The same-node start waits (the tool-call bound, 3600 s for Codex). The peer start bound equals the tool-call bound.
  - The app read waits 60 s, then gives the interim history pick (FU-002).
- design-spec § SR-025 (A, B, C, Files, V37…V44); contract § 4, § 5 card and § 6 updated.

## Round SR-022 (delta, answers ARCH-REV-012 AR-027), 2026-12-15

- Carrier, as recommended: the generic notice tag gains opaque `details` (`presentAsNoticeMetadata({senderId, details?})`, `readPresentAsNotice → {senderId, details}`). Only the listener writes `{kind: "runtime_switch", …}`, and only the web segment reads it.
- Every hop copies `details` beside `preface`, in the same files.
- The spine in call order: writer → live (input rows, payload, presentation event, projector) → native trace (autobyteus-ts memory ingest, memory manager, trace item) → external trace (accumulator, writer) → replay (normalizer, transformer, `history-run-events` emits the same payload as live) → web (messageTypes, handlers incl. Team, segment).
- Persisted: an optional raw-trace `details`; older traces and malformed details show as today; no migration.
- The full file table includes autobyteus-ts. Walks V33 and V35 for native and Codex.

## Round SR-021 (delta, DEC-025), 2026-12-15

- The founder asked for UI transparency of an automatic switch. Evidence:
  - the auto-approve path posts a continue notice that the web labels "Agent runtime changed", and its body is only "Continue the task where it was left off.";
  - the `cause` (`resetAt`, `chosenBy`, `reason`) reaches only the launch source.
- Fix: the listener adds notice metadata `runtime_switch` `{from, to, resetAt, chosenBy, reason}`. It travels with the notice (trace, frame, replay) to `SystemTaskNotificationSegment.runtimeSwitch`, which renders one localized line for the person. The agent text stays behind "full message".
- No new store or event kind. The app panel's version joins FU-002. Contract § 5 rule 5 names the content. V33…V36.

## Round SR-020 (delta, DEC-024, the founder), 2026-12-15

- The router's knowledge is one file, `model-routing-knowledge.md`, in its semantic memory folder. The instruction names it, and no code reads it (REQ-005 holds: no code reads or names it).
- `toolNames` gains `search_memory`. agent.md gets a paragraph: when the user asks, learn from the node's work journals, summarize, ask, then record.
- Contract § 6: tools and Knowledge.
- V32 (synthesized journals only). The deeper analysis of the switch and decision records stays in autobyteus-683.

## Round SR-019 (delta, answers ARCH-REV-009 AR-025; adds DEC-023), 2026-12-15

- AR-025: `ConversationSwitchSources` becomes `{runtimes, proposals, switchRecorder}`. Studio binds the process `SwitchProposals.settledProposalFor` and `PersonSwitchRecorder`, found at read time. The standalone host binds a history-only `proposalFor` that answers at once (`fallbackLaunch(agentDefinitionId, true, failed)`, `llmConfig: null`, as 844 today) and a no-op recorder. Its `FallbackChooser` is adapted to 771's dependencies (`router.requestRuntimeChoices` → failed; no `switchRecords`). Files: `compositions/conversation-switch-sources-composition.ts`, `conversation-switch-options.ts`. V31.
- DEC-023 (the founder): the router agent's `toolNames` gains `run_bash`; agent.md: keep semantic memory with the file tools and the terminal. The bootstrapper syncs templates at startup; the router run auto-executes tools. Contract § 6 lists the router's tools.
- Task re-read 2026-12-15: no new comments since the PM's 844 FU-002 comment.

## Round SR-018 (delta, integration with autobyteus-844), 2026-12-15

- Trigger: the PM, 2026-12-15 (844 FU-002): 844 merged into origin/personal first (`9498dbb4fc`) without 771's services. The earlier design line "844 changes its `suggested` source to `proposalFor`" now lands in 771.
- design-spec § SR-018 covers:
  1. Merge origin/personal first.
  2. `ConversationSwitchOptions.read` takes `{root, agentRunId, turnId}`. Its suggestion comes from `SwitchProposals.settledProposalFor` (waits ≤ the card's 40 s from the failure; DEC-022), settings included. `sources.suggest` is removed.
  3. Roots: agent binding `{agent, agentRunId}`; Team binding `{agent_team, binding.runtime.teamRunId}` with the member run.
  4. `ApplicationRunBindingContinuationService` records committed switches with a turnId through `PersonSwitchRecorder` (as `FailedTurnContinuation`).
  5. App runs stay proposal-only even with auto-approve on, verified after the merge.
- New edge: application-orchestration → `PersonSwitchRecorder` (model-routing; that direction exists already). V26…V30. FU-002 (SDK progress text) deferred.
- Task re-read 2026-12-15: no new comments.

## Round SR-016 (delta, answers ARCH-REV-007), 2026-12-15

- Task re-read 2026-12-15: no new comments.
- AR-023 (Medium): fixed as proposed. The router's proposal at a start on another node comes from `CollaboratorLaunchResolver` step 3, the one owner of a start's router request. `DelegationRouting.autoApprove` (the mode `openDelegation` already read). With the `defaults_only` base and auto-approve off: one start request for all uncovered agents, not applied; `CollaboratorNeedsLaunchError` with each uncovered agent's suggestion (the router's choice with `proposedBy`/`reason`; on `failed`/`not_active`, the history pick from the existing `FallbackLaunchPort` with `routerFailure`). B's receiver maps it to `AGENT_NEEDS_LAUNCH`, `why: "auto_approve_off"`. The `inherited` base does not read `autoApprove`. No new edge. The team starter needs no change: it receives already-resolved launches (`remote-team-run-starter.ts:8`) and maps no resolver error. This corrects § SR-015's file list.
- AR-024 (Low): the contract § 5 "Start" row now reads "applied at once on this node (no card exists at a start on this node; on another node see 'Not configured')".
- Where: design-spec § SR-016 (data contract, step 3 branch, receiver, time, dependencies, files, W13…W18); the dependency table has two new rows (the `autoApprove` field; "receiver → `choose`/mode: none"). § SR-015's receiver, Time, Files and Validation bullets are marked "replaced by § SR-016"; its peer contract, card and records stand.
- Open with the founder, not in this revision: whether auto-approve off should also mean "propose only" for starts on this node (W18 keeps today's behaviour). If he chooses that, a later revision throws the same error for the `inherited` base and maps it to the card on this node.

## The founder's decisions (requirements-doc.md DEC-001…DEC-013)

- A strategy only proposes a launch (runtime, model, settings): history while Model Routing is off or the router is not configured; the Model Router while on. With auto-approve off (default) the failed turn's card preselects the proposal and only the person's tap switches; with auto-approve on the run switches by itself (646/675 behaviour).
- Model Routing on by default (absent = on; a stored `false` stays off); off and disabled on the page while the router's runtime/model is not set.
- One router tool `propose_launches` for every case (delegation start and switch), `settings` mandatory, may be `{}`; one "Launch request" format with each agent's reason.
- The router's knowledge is its own (semantic memory); no code reads or names a knowledge file.
- Delegation start order unchanged and automatic.
- Requirements approved by the founder 2026-12-15; the design is the Solution Designer's ("you are responsible for the design … send for review"); no Product round.

**Done when (Task):** he approved the behaviour; with Model Routing on the pick shown comes from the router, with it off as today; merged into personal. No release without his word.

## Review focus

- Data contract (design-spec § Data Contract, validation V1…V18): the proposal store and `SwitchProposals` as the one source for the product card and autobyteus-844's page route; `propose_launches` replacing two tools (clean cut); the default change of `AUTOBYTEUS_MODEL_ROUTING_ENABLED`; the switch record additions.
- The usage-limit path with two modes (listener proposes or switches) and the detector covering application-owned runs (G-10).
- The delegation path: report read only with a router configured; settings applied.
- Overlap: autobyteus-314's items (honest router status, stop the replaced router run, exhaustion-memory fix) touch the same files (`model-router.ts`, the detector); 314 to follow after 771. autobyteus-844 calls `SwitchProposals.proposalFor(agentRunId, turnId)` (coordinated with its Solution Designer, run `solution_designer_56b5592895ea429e9a346b7eeef9f0d8`).

## Artifacts (absolute paths)

- /Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/requirements-doc.md
- /Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/investigation-notes.md
- /Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-spec.md
- /Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/solution-revision-record.md

## Workspace

Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit`, branch `codex/router-pick-at-usage-limit`, base `origin/personal` `a3492e07f0` (refresh before building); documents uncommitted. Test rules: `env -i` with an allowlist for every server start; test vault only; synthesized data; one heavy suite at a time.

## Route taken

- 2026-12-15: rule "Architecture Design Complete with task_size=Large or architectural_risk=High" → `/architecture_reviewer` (run `architecture_reviewer_0fda00a36595499d940b4fb4017ee06f`), delivered.
- 2026-12-15: round 2 (SR-007, with the project contract `docs/model-routing-contract.md`) → `/architecture_reviewer`, delivered.
- 2026-12-15: SR-016 delta (ARCH-REV-007 answers) → `/architecture_reviewer`.
- 2026-12-15: SR-018 delta (844 integration) → `/architecture_reviewer`.
- 2026-12-15: SR-019 delta (AR-025, DEC-023) → `/architecture_reviewer`.
- 2026-12-15: SR-020 delta (DEC-024) → `/architecture_reviewer`.
- 2026-12-15: SR-021 delta (DEC-025) → `/architecture_reviewer`.
- 2026-12-15: SR-022 delta (AR-027) → `/architecture_reviewer`.
- 2026-12-15: SR-025 (DEC-027, DEC-028) → `/architecture_reviewer`.
- 2026-12-15: SR-026 delta (AR-029, AR-030) → `/architecture_reviewer`.
- 2026-12-15: SR-027 (DEC-029, replaces SR-026) → `/architecture_reviewer`.
- 2026-12-15: SR-028 (DEC-030, AR-031, AR-033) → `/architecture_reviewer`.
- 2026-12-15: SR-029 delta (CRR-016 caveats) → `/architecture_reviewer`.
- 2026-12-15: SR-030 delta (DEC-032) → `/architecture_reviewer`.
- 2026-12-15: SR-031 delta (AR-035) → `/architecture_reviewer`.
- 2026-12-15: SR-032 delta (AR-036) → `/architecture_reviewer`.

## Round SR-034 (2026-12-15) — the router's instruction: a small agent.md and two skills

**Classification:** Architecture Design Complete, revised; ticket stays Large/High. Behaviour unchanged; requirements DEC-034 (the founder's decision, his words quoted there); acceptance stays DEC-033 (Sonnet 5.5).

**What changed (written by the Solution Designer at the founder's word, uncommitted in this worktree):**
- `autobyteus-server-ts/src/built-in-agents/templates/model-router/agent.md` is now small: two jobs → two skills, the knowledge file, the rules.
- New: `.../model-router/skills/answer-runtime-request/SKILL.md` (SR-033's steps 1–9 moved, plus "Skip this step when you did not search in step 2.") and `.../model-router/skills/learn-routing-knowledge/SKILL.md`.
- `.../model-router/agent-config.json`: `skillNames` lists both; `skillScope` `ALL_INSTALLED` → `CONFIGURED`.
- `src/model-routing/services/runtime-request-text.ts`: adds "Use your answer-runtime-request skill."; the SR-033 sentences stay.
- Tests: `tests/unit/model-routing/model-router-tools.test.ts` rewritten for the new structure; e2e UL-03 and UL-23 checks updated in `usage-limit-switch-built-server.e2e.test.ts`.
- Records: design-spec SR-034, requirements DEC-034, solution-revision-record SR-034 row, contract § 6 "Its instruction" line, FU-003 folded.

**Evidence:** `vitest run tests/unit/model-routing/` 16 files, 129 tests pass. Not run: `tests/unit/built-in-agents/built-in-agent-bootstrapper.test.ts` (it fails to load here because `autobyteus-application-sdk-contracts` is not built in this worktree, which is unrelated).

**Please check:**
- The skill path needs no code. The bootstrapper mirrors `skills/`; catalog tier 2 lists `agents/*/skills/*`; the configured-skill catalog is in the system prompt.
- The `CONFIGURED` scope.
- The known effect: `ALL_INSTALLED` agents also see the two skills.
- Keeping the request text's SR-033 sentences for now.

**After the review:** the implementation engineer commits these files on `codex/router-pick-at-usage-limit` together with its SR-028…SR-033 work and runs the bootstrapper test after building the contracts package. Then the code review, then the API/E2E reruns on Claude · Sonnet 5.5: UL-16 and UL-31 cold, and UL-23.
