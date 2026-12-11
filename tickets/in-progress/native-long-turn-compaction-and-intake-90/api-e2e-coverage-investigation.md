# API/E2E Coverage Investigation — autobyteus-90

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence
scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-007)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-007)
- Design Spec (required on every route): `design-spec.md` (SR-007)
- Supplemental Task Artifacts: `probes/`, `follow-ups.md`
- Design Review Report: `design-review-report.md` (ARCH-REV-003, ARCH-REV-004)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-003)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-003, Pass 10/10)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): N/A
- Relevant Delivery Revision IDs: N/A
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-003`
- Current Investigation Round: 3 (round 1 `API-REV-001` at `c13e437d99`; round 2 `API-REV-002` comments only)
- Trigger: CRR-006 Pass (10/10) from `/code_reviewer` at HEAD `17ae9a5cfc`: delivery merged `origin/personal` `526161cb80` (`479c19d9c0`, DR-001) and found ESC-001 (duplicate raw-trace IDs for inputs written in one millisecond); the fix `a3afdbeb06` (`createRawTraceId()` = `rt_<ms>_<uuid>`) passed review
- Prior Investigation Reviewed: this file, round 1
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

The native AutoByteus runtime (all native providers) now:

1. runs a compaction requested during a turn at that turn's next model-request boundary (after the tool step, before
   the next model request), with the current tool call and its results kept in a form the provider accepts (REQ-001);
2. compacts before a request that would exceed the input budget (REQ-002), plans with a calibrated estimate
   (REQ-004) and falls back to a `no_recent` / `partial` plan or ends with the "cannot fit" message (REQ-005, REQ-007);
3. never holds a turn whose next request fits; holds only at the hard cap, and the user's retry re-plans (REQ-006,
   REQ-007);
4. treats a provider size refusal (and a `context_window_exceeded` finish) as a hard-cap compaction plus one resend;
   with no compaction possible, or a second refusal, the turn ends with the size message `LLM_CONTEXT_WINDOW_EXCEEDED`
   (REQ-003, CR-004);
5. takes a message that arrives during a running turn (another agent's or the user's) into that turn at its next
   model request, once each, FIFO; a message that the turn can no longer take starts the next turn (REQ-008..REQ-011);
6. keeps the text of accepted inputs on a failed call and drops their media except for a size refusal (REQ-013).

The design (DS-001..DS-006) puts the boundary in `LlmPhase.runRequestBoundary`, the intake in `TurnInputIntake`, and
on the server the AutoByteus backend now declares `activeTurnAppend: "supported"`.

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001..UC-016.
- Real-use scenarios added from investigating the implemented behavior:
  - UC-001: a native **Anthropic** agent with adaptive thinking on (the default for Claude rows), so the mid-turn
    summary request and the request after it carry a `tool_use` whose thinking was stripped (REQ-001's provider
    shape, design probe C). Trigger: Settings lowers the context window (`AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE`),
    as TESTING.md "Forcing compaction early" prescribes.
  - UC-007/UC-009: the sender is another Team member calling `send_message_to` (the platform tool real agents use),
    once during the native member's tool call and once during its model stream; the native member's tool loop is
    `run_bash sleep`.
  - UC-006 with no token budget (CR-004): an OpenAI-compatible custom provider whose model metadata resolves to
    `null` refuses a request as too long (OpenAI wording); the turn ends at once with the size message.
  - UC-006 `context_window_exceeded` finish (implementation deviation 3): the existing gated case OLR-E2E-007 covers
    this stop; its expected outcome changes (below). A real stop happens only when the conversation is near the window,
    so the rewritten case builds a four-turn conversation and sets the window (Settings override) just above it; with a
    tiny prompt under a 1M window the stop would report the whole window and calibration would make any plan
    `cannot_fit`, a shape real use does not produce. A single 21k-token message that alone fills the window ends in
    `LLM_COMPACTION_CANNOT_FIT`, which is correct (first API-05 run, `evidence/API-05-output-limit-olr-007/run1/`).
- Scenarios that fit no listed use case: None.
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): interrupting a
  running tool for a message (DEC-002); stopping the turn to take a message (DEC-001); persisting the compaction
  recovery state across restore.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | Changed | AC-001 (ts), AC-002 (live) | Reused ts proof (IMP-21/31/34); new live built-server case API-02 |
| UC-002 | New | AC-003a | Reused ts proof; a live hard-cap compaction runs in the rewritten OLR-E2E-007 (after the size refusal, API-05) |
| UC-003 | Changed | AC-004 | Reused ts proof (planner tests, mutations M1..M6) |
| UC-004, UC-005 | Changed | AC-005..AC-007 | Reused ts + server integration proof (IMP-28, IMP-30) |
| UC-006 | Changed | AC-003b, CR-004 | Reused ts proof; stale gated OLR-E2E-007 rewritten and run live (API-05); CR-004 on a built server (API-06) |
| UC-007, UC-008, UC-009 | New | AC-008 (ts + server), AC-009 (live) | Reused; new live built-server Team case API-03 |
| UC-010, UC-011, UC-012 | New/Changed | AC-008, AC-010 | Reused ts + server integration (IMP-28 `autobyteus-active-turn-append.integration.test.ts`) |
| UC-013..UC-016 | Passing through | AC-011 | Reused suites; whole server E2E suite (API-07) |
| REQ-013 | New | AC-012 | Reused ts proof (IMP-21/31, mutations M16/M17) |
| Contract `CompactionRecoveryBlockDto.position` → `heldTurnId` | Changed | IMP-25 | Reused contract suites; web typecheck (IMP-29) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | native loop, memory, compaction planner, intake | ts unit/loop tests, mutations (IMP-21, IMP-30, IMP-31, IMP-34) | real provider accepting the mid-turn shapes; real timing of boundaries | live built server (Anthropic, test vault) |
| API / transport / contract | Yes | server append dispatch, admission requeue, contract DTO | server unit + integration (IMP-27, IMP-28), contracts (IMP-25) | the built bundle; Team stream; real `send_message_to` between members | built-server Team run |
| Frontend component / state | No (spec fixtures only) | `heldTurnId` in 3 web specs | IMP-22, IMP-29 | none | — |
| Browser integration / user journey | No | the existing compaction card now also appears mid-turn on native runs (same frames Claude runs already emit) | stream frames + stored history | rendering is unchanged code | stream/history assertions |
| Authentication / session / permissions | No | — | — | — | — |
| Desktop renderer / web-equivalent UI | No | — | — | — | — |
| Desktop shell / Electron-specific integration | No | — | — | — | — |
| Process / lifecycle | Yes | Stop / runtime stop closes the intake; terminate cancels undelivered inputs (AR-002) | ts + server integration | — | whole server E2E suite |
| Persisted-data transition | No | `Not Affected` (stored shapes unchanged) | handoff | — | — |
| Worker / queue / distributed coordination | Yes | admission FIFO and one-at-a-time append dispatch | server integration | real concurrency of a Team member's send against a running native turn | built-server Team run |
| External integration | Yes | Anthropic Messages API (mid-turn summary, stripped thinking, user text after tool results); OpenAI-compatible refusal | converter tests; design probes C/E/F | the current API on the built bundle | live Anthropic via test vault |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/compaction-target-unattainable-recovery` (branch `codex/compaction-target-unattainable-recovery`)
- Project type and runtime stack: pnpm monorepo; Node 22.23.5; `autobyteus-ts` (core), `autobyteus-server-ts` (Fastify, GraphQL, WebSocket), Vitest
- Project testing guideline path(s): `TESTING.md` (root); `AGENTS.md`
- Conflicting, missing, or unclear project instructions: TESTING.md "Forcing compaction early" says a live compaction
  run "is not required proof for a ticket and not a gate … Run one only when the user asks for it". AC-002 is an
  approved acceptance criterion that names a live built-server run (the user's request asked for robust compaction;
  the Solution Designer approved AC-002 within the direction, DEC-009). Resolution: AC-002 runs live as the approved
  criterion requires, on the cheapest Claude row (Haiku 5.5), and is reported as the criterion's proof; it is not
  made a gate (the suite is gated by `RUN_NATIVE_LONG_TURN_LIVE_E2E=1`). The deterministic proof stays the reused ts
  and server tests.
- Changed build-input paths: `*/package.json`? No. `autobyteus-server-ts/typecheck-baseline.json` (shrunk 870 → 869)
  and the three contract packages (`autobyteus-*-contracts/**`, source and tracked `dist/`). Fresh-start case:
  the baseline only shrinks (typecheck gate on a fresh clone); the contract packages are a build input → API-08
  (fresh clone, `pnpm install --frozen-lockfile`, `pnpm check:contract-dist`, both typechecks).
- Required environment variables or secrets available: Yes — test vault `provider.anthropic.api-key` (`pnpm test-vault status`: READY). No OpenAI, DeepSeek, Gemini keys (other-provider live checks not possible; DEC-009 accepts converter tests for them).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` Test layers, Choosing the path | layers | server source + `autobyteus-ts` source → whole server unit, integration (implementation), whole server E2E under `env -i` (API/E2E) |
| `TESTING.md` Environments | env | build first (`pnpm -C autobyteus-server-ts build`); `env -i PATH HOME=<temp> TMPDIR`; one heavy run at a time; Node 22 |
| `TESTING.md` Test vault | live keys | `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault`; built server gets it via `startBuiltTestServer({ testVaultSetting: capturedTestVaultSetting() })`; the node vault is then read-only |
| `TESTING.md` Forcing compaction early | compaction | `AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE`, `AUTOBYTEUS_COMPACTION_TRIGGER_RATIO` server settings |
| `TESTING.md` Gates | gated suites | a skipped file never fails: update every client of a changed behavior, gated files included |
| `TESTING.md` Rule 9, 12 | failures, waits | find each failure's cause; wait for what the assertion reads with bounded labelled limits |
| `autobyteus-server-ts/tests/e2e/helpers/native-runtime-live-harness.ts` | in-process live harness | records provider POST bodies through a `globalThis.fetch` wrapper |
| `test-support/live-e2e/test-runtime-bootstrap.mjs` `startBuiltTestServer` | built server | `environment` is passed to the child; `NODE_OPTIONS=--import <preload>` precedent in `github-private-repository-built-server.e2e.test.ts` |
| `autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs` | scripted Team member | `CALL_TOOLS:[{name,arguments,untilFile}]` calls real agent tools when the test creates each gate file |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built server | `autobyteus-server-ts` | `pnpm -C autobyteus-server-ts build` then `startBuiltTestServer` per suite | own runtime root under `tests/.tmp`, own port and SQLite db | "Server listening on" marker | `server.stop()`, `removeOwnedTestRuntime` |
| Provider-call recorder | ticket-owned preload in the test folder | `NODE_OPTIONS=--import <recorder>` | writes request bodies (no headers) to a test-owned file | first recorded call | removed with the runtime root |
| Scripted AGY Team member | — | `ANTIGRAVITY_CLI_COMMAND=<agy-failure-cli.mjs>`, `AGY_FAKE_CASE=linked_skills` | no model | its tool call results | ends with the run |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Agent and Team definitions, runs | GraphQL as the app does | test-owned runtime root, never `~/.autobyteus` | runtime root removed |
| Anthropic key | test vault, read-only | never printed; recorder stores no headers | — |
| Context-window settings | `updateServerSetting` | test-owned node | node removed |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-ts/tests/**` loop, intake, planner, recovery, classifier tests (this ticket's) | AC-001, AC-003..AC-008, AC-010, AC-012 | REQ-001..REQ-013 | Still Valid | IMP-21, IMP-30, IMP-31, IMP-34 | Reuse |
| `autobyteus-server-ts/tests/integration/**/autobyteus-active-turn-append.integration.test.ts` and admission tests | AC-008, AC-010, AR-002 | REQ-008..REQ-011 | Still Valid | IMP-27, IMP-28 | Reuse |
| `tests/e2e/runtime/autobyteus-compaction-cache-reuse-live.e2e.test.ts` CCR-E2E-002 (gated, Anthropic) | "compaction stayed pending through T3 (the setting change happens before it runs)"; header and `runToPendingCompaction` say a mid-turn crossing runs at the start of T4 | REQ-001 makes it untrue: the crossing now compacts inside T3 | Needs Update | file lines 12-14, 197-200, 305 | Move the setting change before the compaction turn; assert the mid-turn summary request keeps the earlier requests' tools and thinking |
| same file CCR-E2E-001, CCR-E2E-004 | summary request extends the last agent request, cache read ≥ 90 %, completed, continues | site-agnostic (`compactionView` over T3+T4) | Needs Update (header, `compactionSite` label, comments only) | lines 197-200, 244 | Fix the description and label; rerun on Haiku (cheapest cached-mode Claude row) |
| `tests/e2e/runtime/autobyteus-native-output-limit-recovery-live.e2e.test.ts` OLR-E2E-007 (gated, Anthropic) | a `model_context_window_exceeded` stop ends the turn with `LLM_CONTEXT_WINDOW_EXCEEDED` after ONE call, message contains the stop reason, no tool runs | UC-006 / deviation 3 / CR-005: the stop is now a size refusal → hard-cap compaction and one resend; the error text changed | Needs Update | file lines 457-490; `llm-phase.ts` `settleFailed`; `turn-failure-messages.ts` | Rewrite to the new behavior (see Durable Coverage To Update) |
| `tests/e2e/runtime/autobyteus-compaction-token-reading-live.e2e.test.ts` (gated, DeepSeek) | compaction after a final answer (no tools) | UC-014 passing through | Still Valid | after-final site unchanged | None (no DeepSeek key) |
| `tests/e2e/agent/standalone-error-termination-lifecycle.e2e.test.ts` | a fixture backend with `activeTurnAppend: "unsupported"` | not the AutoByteus backend | Out Of Scope | line 86 | None |
| `tests/e2e/agent/agent-command-correlated-status.e2e.test.ts` | a fixture backend declaring `supported` | not the AutoByteus backend | Out Of Scope | line 57 | None |
| Whole server E2E suite | every API journey | AC-011 | Still Valid (to run) | TESTING.md | Run once (API-07) |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | UC-001..UC-016, AC-001, AC-003..AC-008, AC-010..AC-012 | ts loop, memory, server dispatch | Reused | IMP-21, IMP-25, IMP-26, IMP-27/27b, IMP-28, IMP-29, IMP-30, IMP-31, IMP-33, IMP-34 | Ran on `5a76876c70`/`7a6f74f053`/`4cbd4ea9b1`/`cad6c0be93`; `git diff --name-only 5a76876c70 c13e437d99 -- . ':!tickets'` = `memory-manager.ts`, `agent-worker.ts` (imports only, IMP-33/34 cover them) |
| API-02 | UC-001, AC-002, REQ-001, QR-003 | built server → native loop → Anthropic | Durable (gated live) | new `tests/e2e/runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts` LT90-E2E-001: Haiku 5.5 (thinking on), `run_bash` tool loop, Settings lower the window; one turn | The approved criterion is a live built-server run |
| API-03 | UC-007, UC-009 (UC-008 shape), AC-009, REQ-008, QR-001, QR-003 | built server Team: scripted AGY member → `send_message_to` → admission → native append → Anthropic | Durable (gated live) | same file LT90-E2E-002: native Haiku member in a `sleep` loop; message 1 during the tool call, message 2 during a model stream | The approved criterion is a live built-server run |
| API-04 | UC-001 (stale coverage), REQ-001, QR-003 | in-process live harness, Anthropic strict thinking | Existing Test (updated) | `RUN_COMPACTION_CACHE_E2E=1 COMPACTION_CACHE_E2E_ANTHROPIC_MODEL=claude-haiku-5-5 vitest run …cache-reuse-live… -t "CCR-E2E-00[124]"` | The ticket made CCR-E2E-002's premise untrue; the updated cases must run once |
| API-05 | UC-006, REQ-003, deviation 3 (stale coverage) | in-process live harness, Anthropic, rewritten stop | Existing Test (updated) | `RUN_NATIVE_OUTPUT_LIMIT_E2E=1 … -t "OLR-E2E-007"` | The ticket changed the asserted outcome |
| API-06 | UC-006, REQ-003, REQ-013, CR-004 | built server, custom OpenAI-compatible provider without metadata | Durable | new case in the same new file (LT90-E2E-003), not gated on a key: `createCustomProvider` to a test-owned OpenAI-compatible endpoint on 127.0.0.1 whose `GET /v1/models` lists `lt90-unlisted-model` (no metadata, `maxContextTokens: null`) and whose chat endpoint refuses a message carrying the marker with the OpenAI wording and code (`maximum context length is 4096 tokens … resulted in 5000 tokens`, `context_length_exceeded`); the next message is answered | The reviewer asked for one live-shape check of a model with no metadata; no real such provider is reachable here, and the server path (catalog, custom provider client, classifier, turn failure) is the real one |
| API-07 | UC-013..UC-016, AC-011 | whole server E2E suite | Existing Test | `env -i PATH HOME=<temp> TMPDIR pnpm test:e2e` (from the root, per TESTING.md) | TESTING.md: once per ticket for server source changes |
| API-08 | build inputs (contract `dist/`, shrunk baseline) | fresh clone | Existing Test | `git clone --no-local`, `pnpm install --frozen-lockfile`, `pnpm check:contract-dist`, both typechecks | TESTING.md Fresh-start build |

- Test progress log needed: Yes

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-02, API-03, API-06 | `autobyteus-server-ts/tests/e2e/runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts` (+ a small recorder preload in `tests/fixtures/`) | No built-server proof exists for mid-turn native compaction, in-turn intake between Team members, or the no-budget size refusal; the cases enter through GraphQL and the Team stream as the app does |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-04 | `autobyteus-compaction-cache-reuse-live.e2e.test.ts` | Header and comments: the crossing compacts inside T3; CCR-E2E-002 changes the image-model setting before T3 and asserts that the summary request keeps the tools and thinking of the requests before the change | Gated; Anthropic key present |
| API-05 | `autobyteus-native-output-limit-recovery-live.e2e.test.ts` OLR-E2E-007 | New expected outcome: on a four-turn conversation near the window (override = 1.15 × observed prompt + run `max_tokens` 1024 + 256, ratio 0.95), the `model_context_window_exceeded` stop is a size refusal: the stopped tool call never runs, a hard-cap compaction runs in the turn (requested/started/completed), the request is sent again once on the compacted context (under half the stopped prompt), the tool runs after the compaction and the turn completes; the next message is valid | Gated; Anthropic key present; run with `OUTPUT_LIMIT_E2E_ANTHROPIC_MODEL=claude-haiku-5-5` |

## Durable Coverage To Remove

None.

## Live Environment And Fixture Plan

- Startup order: build → each suite starts its own built server (`startBuiltTestServer`) with the test vault (API-02,
  API-03) or without (API-06); an in-process server for API-04/API-05 (their harness).
- Environment: `env -i PATH HOME=<temp> TMPDIR AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault <gate>=1`.
- Evidence: per-case JSON receipts (request summaries without headers, frame digests, history rows) written into
  `evidence/` with the case prefix; vitest output logs.
- Owned processes and state: the built server child, the scripted AGY child, runtime roots under
  `autobyteus-server-ts/tests/.tmp` and temp dirs: removed by the suites.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Live mid-turn shapes on OpenAI, Gemini, DeepSeek, Mistral … (QR-003) | no keys in the test vault | provider-specific refusal of the shape | No | DEC-009 accepts converter tests for them; recorded as residual risk |
| A real provider refusal "prompt is too long" at 1M tokens | needs ~1M input tokens per attempt | the live wording drifting | No | classifier test uses the recorded wording (screenshot 2) |

## Round 3 Rerun Plan (merge `479c19d9c0` plus fix `a3afdbeb06`)

- Merge: delivery recorded the plan and ran it (`release-deployment-report.md`, DR-001 steps 01-17), including this
  ticket's built-server suite on the merged state (step 12, 3/3). It stands for every file the fix does not touch.
- Fix `a3afdbeb06` (`raw-trace-item.ts`, `raw-trace-ingestion.ts`, `memory-manager.ts`, `run-memory-file-store.ts`):
  the id of every user, assistant, notice and system-instruction trace a native run writes. No code parses the id
  (searched `autobyteus-ts/src`, `autobyteus-server-ts/src`, `autobyteus-web`). Ids are not sent to providers.
  - Reaches: every native run. Rerun: the LT90 built-server suite (API-09), extended with the user's message and a
    teammate's note during one tool call (LT90-E2E-004) and a stored-trace-id check (ESC-001); OLR-E2E-007 (API-10,
    the size-refusal resend path delivery's defect sat in); the whole server E2E suite (API-11, TESTING.md places it
    for an `autobyteus-ts` source change).
  - Stands: API-04 (CCR live cases) asserts request bodies, cache shares and compaction status, none of which carries
    a trace id; the mid-turn compaction on the bundle is rerun in LT90-E2E-001. API-08 (fresh start): the fix changes
    no build input. Implementation reran the ts and server unit/integration files that read traces (IMP-35..IMP-39).
- Finding while extending LT90-E2E-002 (exploration, `evidence/API-09-long-turn-suite-r3/exploration-*`): with the
  user's message and note 1 sent during one tool call, the next request carried only the user's message; note 1 came
  one request later, and note 2 (sent during the next model stream) then started a new turn. Cause: the native
  backend's append resolves when the turn takes the input (`autobyteus-agent-run-backend.ts:255-261`) and admission
  holds one claim at a time (`agent-run-input-admission-state.ts:163`). This is the approved behaviour (QR-001: "When
  several arrive in one step, the server offers them one at a time: each later message is in the request after the
  one that took the message before it"; DEC-011; `design-spec.md:539`). AC-008's "both in the next request" is the
  native-intake (scripted) shape. A strict assertion written first was wrong and is kept only as evidence
  (`strict-attempt/`); LT90-E2E-004 asserts QR-001, and LT90-E2E-002 keeps its AC-009 shape.

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-09 | UC-001, UC-007..UC-010; AC-002, AC-008 (server, QR-001), AC-009, CR-004; ESC-001 | built server at `17ae9a5cfc` | Durable (updated) | LT90 file, all four cases, live Haiku 5.5 | The fix reaches every native trace; LT90-E2E-004 is new |
| API-10 | UC-006; REQ-003 | in-process live harness | Existing Test | OLR-E2E-007 alone | The size-refusal resend path |
| API-11 | UC-013..UC-016; AC-011 | whole server E2E suite | Existing Test | `env -i … pnpm test:e2e` | TESTING.md for an `autobyteus-ts` source change |

## Pre-Existing Problems Found (follow-ups, not this ticket's)

- FU-004 (Urgent: No): `anthropic-prompt-renderer.ts` renders an assistant's pre-tool text a second time as a text block
  in the following user tool-result message (line 46 passes the assistant message to `renderToolResultMessage`); the
  same line is on base `3c3c1dc497` and on `origin/personal`. Seen in the recorded request bodies of LT90-E2E-001/002
  (`user` messages with `['tool_result', 'text']`); Anthropic accepts the requests.
- FU-005 (Urgent: No): stored history has no native compaction card: history compaction rows come only from
  `provider_compaction_boundary` traces, which only external runtimes write. AC-002's card is proven on the live
  stream (the criterion's "in that turn"); the stored-history part of the card is pre-existing behaviour.

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: Yes
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: Yes (added: one new gated file + recorder; updated: two gated live files)
- Reroute Required Before Validation Execution: No
- Notes: the whole server E2E suite (about an hour) runs after the live cases, one heavy run at a time. Fixture sizes of
  LT90-E2E-001 and OLR-E2E-007 were set from the first runs (see the execution report's Deviations).
