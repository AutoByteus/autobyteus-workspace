# API/E2E Execution Coverage Report — autobyteus-90

The run record and the result: what ran, what it proves, how confident I am, and the outcome. The coverage
investigation is the plan; `api-e2e-revision-record.md` is the history across rounds.

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-003`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 3; CRR-006 Pass (10/10) from `/code_reviewer` at HEAD `17ae9a5cfc` (fix `a3afdbeb06` for
  delivery's ESC-001, on delivery's merge `479c19d9c0`). Round 1 (`API-REV-001`, cases API-01..API-08) at
  `c13e437d99`; round 2 (`API-REV-002`) changed comments only.
- Prior round reviewed: round 1 / 2 (this report's cases API-01..API-08 stay as recorded)
- Base merged since the prior round: Yes, `origin/personal` `526161cb80` as `479c19d9c0`. Rerun plan used: delivery's
  (`release-deployment-report.md`, DR-001 steps 01-17, including this ticket's LT90 suite on the merged state, step 12).
  The fix's own delta is planned in the investigation's "Round 3 Rerun Plan" and reran API-09, API-10 and API-11.
  Stands: API-01, API-04 (no trace id in what it asserts; the bundle's mid-turn compaction reran in API-09), API-08
  (no build input changed), and IMP-35..IMP-39 cover the ts and server files that write or read traces.
- Deviations from the investigation's plan, and why:
  - LT90-E2E-001 fixture resized after its first run (`API-02-03-06-long-turn-suite/run1.log`). The mid-turn
    compaction (the AC-002 subject) passed in that run. A second compaction after the final answer then failed with
    `post_compaction_target_exceeded`, because the test's window was too small. The post-compaction target is 0.9 of
    the trigger, about 10.1k tokens, and the system prompt and tools alone used 5.3k of it. The fixture now uses four
    files of about 4k tokens with the trigger at warm + 11k. The request after the third read crosses the trigger, and
    the final request stays below it (one compaction, inside the turn). The `no ERROR` assertion stays strict.
  - OLR-E2E-007 fixture split after its first run (`API-05-output-limit-olr-007/run1/`). One 21k-token user message
    that alone fills the window ends in `LLM_COMPACTION_CANNOT_FIT`, which is the correct outcome for that shape. A
    real stop happens on a long conversation, so the history is now four turns.
  - API-04 added a run of the rewritten CCR-E2E-002 on its default Opus 5.5, because Haiku sends no `thinking`
    parameter and the strict preserved-thinking check therefore does not apply on Haiku.
  - Round 3: extending LT90-E2E-002 with the user's message during the tool call showed that a second input in one
    step is offered one at a time (the next request carries the first, the request after it the second). That is
    approved (QR-001, DEC-011, `design-spec.md:539`). An assertion written first that both are in the next request was
    wrong; its run is kept as evidence (`API-09-long-turn-suite-r3/strict-attempt/`). LT90-E2E-002 keeps its AC-009
    shape; the two-inputs shape is its own case, LT90-E2E-004.
- Evidence folder: `/home/autobyteus/workspace/.codex/worktrees/compaction-target-unattainable-recovery/tickets/in-progress/native-long-turn-compaction-and-intake-90/evidence/`
  (each case folder has an `API-0x-README.txt` header: command, commit, environment and date). Full request-body
  dumps (`API-04-cache-reuse/calls-full.json` 7.3 MB and `opus-ccr-002/calls-full.json` 1.7 MB) stay in the worktree
  and are not committed. The committed `calls-summary.json` and `case-results.json` hold what the assertions read.

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `c13e437d99` source and `dist/` (built `env -u NODE_ENV pnpm -C autobyteus-server-ts build`, exit 0), plus this round's test files (committed as `a923442636`; `fcf59059ec` between them changes only a ticket document) | Linux 6.12 (linuxkit container), Node 22.23.5 | Built server `dist/app.js` as a child process (`startBuiltTestServer`), own runtime root under `autobyteus-server-ts/tests/.tmp`, own SQLite and port; provider-call recorder preloaded (`NODE_OPTIONS=--import tests/fixtures/provider-call-recorder.mjs`) | `env -i PATH HOME=<temp> TMPDIR AUTOBYTEUS_TEST_VAULT=/root/.autobyteus-test/vault RUN_NATIVE_LONG_TURN_LIVE_E2E=1`; Anthropic key from the test vault (read-only); model `claude-haiku-5-5`; scripted AGY lead (`tests/fixtures/agy-failure-cli.mjs`) |
| ENV-2 | same | same | In-process server through `NativeRuntimeLiveHarness` (the existing gated suites' harness) | `env -i … AUTOBYTEUS_TEST_VAULT=… RUN_COMPACTION_CACHE_E2E=1` / `RUN_NATIVE_OUTPUT_LIMIT_E2E=1`; Haiku 5.5 via `COMPACTION_CACHE_E2E_ANTHROPIC_MODEL` / `OUTPUT_LIMIT_E2E_ANTHROPIC_MODEL`; Opus 5.5 (default) for the strict CCR-E2E-002 run |
| ENV-3 | same | same | Whole server E2E suite, built server present | `env -i PATH HOME=<mktemp -d> TMPDIR pnpm test:e2e` from the repository root; no vault, so gated suites skip |
| ENV-4 | `a923442636` (fresh clone: `c13e437d99` code plus this round's test files) | same | `git clone --no-local`, no build output, new empty HOME (empty pnpm store) | see API-08 |

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001..UC-016; AC-001, AC-003..AC-008, AC-010..AC-012 | `autobyteus-ts` loop, memory, planner, intake; server dispatch, admission, contracts | Reused: IMP-21, IMP-25, IMP-26, IMP-27/27b, IMP-28, IMP-29, IMP-30, IMP-31, IMP-33, IMP-34 | — | Pass | (implementation handoff rows) | (implementation handoff rows) | Still holds: `git diff --name-only 5a76876c70 c13e437d99 -- . ':!tickets'` = `autobyteus-ts/src/agent/runtime/agent-worker.ts`, `autobyteus-ts/src/memory/memory-manager.ts` (imports only), which IMP-33/IMP-34 ran on `cad6c0be93`. Reviewer reruns at `c13e437d99`: focused vitest 80/80, collaboration-stream contracts 38/38 |
| API-02 | UC-001; AC-002; REQ-001, QR-003 | GraphQL → built server → native loop → Anthropic Messages API; agent WebSocket | `LT90-E2E-001` in `tests/e2e/runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts`: `env -i PATH HOME=<temp> TMPDIR AUTOBYTEUS_TEST_VAULT=/root/.autobyteus-test/vault RUN_NATIVE_LONG_TURN_LIVE_E2E=1 LT90_E2E_EVIDENCE_DIR=<evidence>/API-02-03-06-long-turn-suite/final ./node_modules/.bin/vitest run tests/e2e/runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts --no-watch` (from `autobyteus-server-ts`) | ENV-1 | Pass | `API-02-03-06-long-turn-suite/final/run.log`, `final/LT90-receipts.json` (`LT90_E2E_001`) | `✓ LT90-E2E-001: a tool loop that crosses the trigger is compacted inside the running turn`; receipts: `"trigger": 16289`, crossing `"prompt": 17336`, `"hadThinking": true`; COMPACTION_STATUS `requested`/`started`/`completed` all `"turn_id": "turn_0002"`; summary call `"summaryMode": "cached"` 200; the `after` call shape `user[text] · assistant[text, tool_use] · user[tool_result, text]`, prompt `10943`; every call `"status": 200`; final text `LT90-P1-37 LT90-P2-74 LT90-P3-10 LT90-P4-47` | Thinking on with high effort (`thinking: {type: adaptive}`, `output_config.effort: high` in every request). Request N+1 keeps the crossing tool call (same id) without its thinking, followed by its result, and Anthropic accepts it. Runs 1 and 2 are kept (`run1.log`, `run2/`; see Deviations) |
| API-03 | UC-007, UC-009, UC-010 (UC-008 shape); AC-009; REQ-008..REQ-011, QR-001 | Team stream; scripted AGY lead calling the real `send_message_to` → admission → native append → Anthropic | `LT90-E2E-002`, same command and run as API-02 | ENV-1 | Pass | `final/run.log`, `final/LT90-receipts.json` (`LT90_E2E_002`) | `✓ LT90-E2E-002`; `noteCounts` `[0,0,0]`, `[1,0,0]`, `[1,1,0]`, `[1,1,1]` (calls 7..10); `usageTurns` `["turn_0001","turn_0001","turn_0001","turn_0002"]`; NOTE-1 arrived `…154838` after R1 ended `…154594`, before R2 `…174659`; NOTE-2 arrived `…175463` while R2 streamed (headers `…175280`, end `…180510`); NOTE-3 arrived `…187384` while R3 (end_turn) streamed; every note's text starts `You received a message from the agent with sender address "/lead"` | Note 1 was sent during the member's `sleep 20`, note 2 during its model stream, note 3 during its final answer (which starts the next turn, UC-010). History shows the three notes once each, in order, as `inter_agent_message` rows |
| API-04 | UC-001 (stale coverage), REQ-001, QR-003 | in-process live harness, Anthropic (strict preserved-thinking check when a `thinking` parameter is sent) | (a) `env -i PATH HOME=<temp> TMPDIR AUTOBYTEUS_TEST_VAULT=/root/.autobyteus-test/vault RUN_COMPACTION_CACHE_E2E=1 COMPACTION_CACHE_E2E_ANTHROPIC_MODEL=claude-haiku-5-5 COMPACTION_CACHE_E2E_EVIDENCE_DIR=<evidence>/API-04-cache-reuse ./node_modules/.bin/vitest run tests/e2e/runtime/autobyteus-compaction-cache-reuse-live.e2e.test.ts -t "CCR-E2E-00[124]" --no-watch`; (b) the same with the default Opus 5.5 and `-t "CCR-E2E-002"` into `API-04-cache-reuse/opus-ccr-002` | ENV-2 | Pass | `API-04-cache-reuse/run.log`, `case-results.json`, `calls-summary.json`; `opus-ccr-002/run.log`, `case-results.json`, `calls-summary.json` | (a) `Tests  3 passed \| 1 skipped (4)`; CCR-E2E-001 `"compactionSite": "inside T3 (mid-turn)"`; summary cache shares 0.950 / 0.937 / 0.936. (b) `✓ CCR-E2E-002`; summary request `thinkingBlocks: 20`, `strictInjected: true`, status 200; three agent calls after it, each 200 with `strictInjected: true`; `toolsChanged: false` | The mid-turn crossing now compacts inside T3. CCR-E2E-002 changes the image model before T3 and compares with T2's last request. CCR-E2E-003 (Gemini) is skipped: no Vertex key |
| API-05 | UC-006, UC-002; AC-003b (live shape); REQ-003, deviation 3 | in-process live harness, Anthropic, real response rewritten to `stop_reason: model_context_window_exceeded` | `env -i PATH HOME=<temp> TMPDIR AUTOBYTEUS_TEST_VAULT=/root/.autobyteus-test/vault RUN_NATIVE_OUTPUT_LIMIT_E2E=1 OUTPUT_LIMIT_E2E_ANTHROPIC_MODEL=claude-haiku-5-5 OUTPUT_LIMIT_E2E_EVIDENCE_DIR=<evidence>/API-05-output-limit-olr-007 ./node_modules/.bin/vitest run tests/e2e/runtime/autobyteus-native-output-limit-recovery-live.e2e.test.ts -t "OLR-E2E-007" --no-watch` | ENV-2 | Pass | `API-05-output-limit-olr-007/run.log`, `case-results.json`, `calls-summary.json`; first run `run1/` | `✓ OLR-E2E-007`; call 4 `rewritten: true`, stop `model_context_window_exceeded`, prompt 22,526; call 5 `transcript` summary 200; call 6 (resend) `tool_use` 200, prompt 10,523; compaction phases `requested, started, completed`; one `write_file` start after `completed`; `fileText: "hello"` | Settings: override 27,154 (1.15 × 22,499 + 1024 + 256), ratio 0.95, run `max_tokens` 1024. The hard-cap compaction uses the transcript summary because the cached one would itself be too long |
| API-06 | UC-006; CR-004; REQ-003, REQ-013 | built server, custom OpenAI-compatible provider whose model has no metadata | `LT90-E2E-003`, same file and run as API-02 (no gate: it runs whenever `dist/app.js` exists, so the whole E2E suite runs it too) | ENV-1 | Pass | `final/run.log`, `final/LT90-receipts.json` (`LT90_E2E_003`) | `✓ LT90-E2E-003`; `"refusedRequests": 1`; error `"code": "LLM_CONTEXT_WINDOW_EXCEEDED"`, `"message": "The conversation is too long for this model (5,000 tokens > 4,096). Compacting it did not free enough room. Send a message to try again, or start a new run with a model that has a larger context window."`; next request user text `LT90-OVERSIZE: please read this long report … The user's current message is:\n\nReply with OK.` | The endpoint is test-owned on 127.0.0.1; everything server-side is real (catalog discovery, custom provider client, classifier, turn failure, merge of the kept input into the next message) |
| API-07 | UC-013..UC-016; AC-011 | whole server E2E suite | `env -i PATH="/root/.autobyteus-e2e/bin:$PATH" HOME=<mktemp -d> TMPDIR pnpm test:e2e` from the repository root | ENV-3 | Pass (4 out-of-scope failures, FU-006) | `API-07-server-e2e-suite/API-07-failures-excerpt.txt` (committed); full log `API-07-run.log` (1.8 MB, kept in the worktree, not committed) | `Test Files  3 failed \| 147 passed \| 195 skipped (345)`, `Tests  4 failed \| 673 passed \| 938 skipped (1615)`, `Duration  2349.30s`; `✓ tests/e2e/runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts (3 tests \| 2 skipped)` | The 4 failures are machine causes, and the ticket touches none of these files or their code. NAS-07/11 and NAS-29: `/.dockerenv` exists, so `runsInContainer()` turns network admission off (`node-access-composition.ts:36`). E-002/E-004: `chmod 0o555` (line 101), which uid 0 ignores. node-vocabulary suite: `spawnSync sqlite3 ENOENT` (no sqlite3 CLI). Urgent follow-up FU-006, sent to the Solution Designer. Every file of the changed areas (agent, runtime, team, collaboration, compaction, streaming) passed or skipped by its gate |
| API-09 | UC-001, UC-007..UC-010; AC-002, AC-008 (server, QR-001), AC-009, CR-004; ESC-001 | built server at `17ae9a5cfc` (GraphQL, agent and Team streams, Anthropic) | the LT90 file at `7fd36e1016`, command as API-02 with `LT90_E2E_EVIDENCE_DIR=<evidence>/API-09-long-turn-suite-r3` | ENV-1 at `17ae9a5cfc` | Pass | `API-09-long-turn-suite-r3/run.log`, `LT90-receipts.json`; first look `exploration-*`; `strict-attempt/` | `Tests  4 passed (4)`; `LT90_E2E_004.counts` `user/note` = `0/0`, `1/0`, `1/1` (calls 12..14), `usageTurns` all `turn_0001`, R2 `tool_use`; LT90-E2E-002 counts `[0,0,0]`, `[1,0,0]`, `[1,1,0]`, `[1,1,1]`; stored traces 13/13 and 11/11 unique, user trace ids like `rt_1796955587..._<uuid>` | LT90-E2E-004 is new (round 3). The user's message and the lead's note were both sent during one `sleep 15`. Per QR-001, the message is in the next request and the note in the request after it, in one turn, each stored once in order |
| API-10 | UC-006; REQ-003 | in-process live harness, Anthropic | OLR-E2E-007 alone, command as API-05 with `OUTPUT_LIMIT_E2E_EVIDENCE_DIR=<evidence>/API-10-olr-007-r3` | ENV-2 at `17ae9a5cfc` | Pass | `API-10-olr-007-r3/run.log`, `case-results.json`, `calls-summary.json` | `✓ OLR-E2E-007`; call 4 rewritten `model_context_window_exceeded` 22,526; call 5 `transcript` 200; call 6 resend `tool_use` 200, 10,431; `fileText: "hello"` | The size-refusal resend path, where delivery's ESC-001 stall happened in the scripted test |
| API-11 | UC-013..UC-016; AC-011 | whole server E2E suite | as API-07, at `7fd36e1016` | ENV-3 at `17ae9a5cfc` | Pass (the 4 FU-006 failures) | `API-11-server-e2e-suite-r3/API-11-failures-excerpt.txt`; full log `API-11-run.log` kept in the worktree only | `Test Files  3 failed \| 149 passed \| 195 skipped (347)`, `Tests  4 failed \| 680 passed \| 939 skipped (1623)`; the same 4 tests as API-07 | The 4 failures have the round-1 machine causes (FU-006, sent; Task autobyteus-16). LT90-E2E-003 passed inside the suite |
| API-08 | build inputs (contract `dist/`, shrunk typecheck baseline) | fresh clone of `a923442636` | `git clone --no-local`, checkout; `pnpm install --frozen-lockfile`; `pnpm check:contract-dist`; then the Docker job's order (`Dockerfile.monorepo`): the three contract builds, `git status` of the contract packages, `prisma generate`, `pnpm -C autobyteus-server-ts build`; both typechecks; `pnpm -C autobyteus-web build:mobile-web`. All under `env -i PATH HOME=<new empty home> TMPDIR CI=true` (`/root/.autobyteus-e2e/scripts/a90-fresh.sh`) | ENV-4 | Pass | `API-08-fresh-start/API-08-fresh-start.log` | 13 lines `=== exit=0`, none non-zero; the `git status` of the contract packages prints nothing (tracked `dist/` equals the rebuild); `[typecheck] production errors: 0; test-file errors: 869 in 283 files (baseline 869 in 283 files)`; web `test-file errors: 85 in 35 files (baseline 85 in 35 files)`; `Mobile web assets written to …` | Desktop packaging (macOS ARM64 `build:electron:mac`, signing) needs the runner and was not tested. The change touches no packaging input |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-01 (IMP-21, IMP-31, IMP-34); live shape API-02, API-04 | Proven | — |
| AC-002 | Yes | API-02, API-09 (rerun at `17ae9a5cfc`); API-04 (cache-reuse cases now compact mid-turn, Opus strict) | Proven | The card is proven on the live stream of the turn. Stored history has no native compaction card, which is pre-existing (FU-005) |
| AC-003 | Yes | API-01 (IMP-21, IMP-30 M18/M19); live (b) shape API-05; CR-004 API-06 | Proven | — |
| AC-004 | Yes | API-01 (planner tests, IMP-30 mutations) | Proven | — |
| AC-005 | Yes | API-01 | Proven | — |
| AC-006 | Yes | API-01 (IMP-21, IMP-28) | Proven | — |
| AC-007 | Yes | API-01 (IMP-21, IMP-25, IMP-28) | Proven | — |
| AC-008 | Yes | API-01 (IMP-21, IMP-28, IMP-36/37 incl. ESC-001); live Team shape API-03; on the server, user + teammate during one tool call per QR-001: API-09 (LT90-E2E-004) | Proven | — |
| AC-009 | Yes | API-03, API-09 (rerun at `17ae9a5cfc`) | Proven | — |
| AC-010 | Yes | API-01 (IMP-21, IMP-28); live "message during the final answer starts the next turn" API-03 | Proven | — |
| AC-011 | Yes | API-01 (IMP-23, IMP-27, IMP-28), API-07, API-11 | Proven | The 4 API-07 failures come from the machine (FU-006), not from the change |
| AC-012 | Yes | API-01 (IMP-21, IMP-31, mutations M16/M17; ESC-001: IMP-35..IMP-37); text kept after a refusal API-06, API-09 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 97% | API-01 (reused deterministic proof of AC-001, AC-003..AC-008, AC-010, AC-012 incl. mutations); live AC-002 (API-02, API-04), AC-009 (API-03), AC-003b shape (API-05), CR-004 (API-06), AC-011 (API-07) | AC-002's card in stored history is pre-existing absent (FU-005); AC-002 is proven on the live stream, which the criterion names | A history card would need a product change (FU-005) |
| Changed-boundary execution directness | 85% | 96% | API-02/03/06 drive the built `dist/` through GraphQL and the agent and Team WebSockets; the recorder reads the request bodies production built | The in-process harness (API-04/05) is not the built bundle; API-02 covers the same loop on the bundle | — |
| Cross-boundary integration realism and mock gap | 80% | 94% | Real Anthropic for every agent and summary request (Haiku 5.5; Opus 5.5 strict for CCR-E2E-002); real `send_message_to` between Team members; real custom-provider path | The scripted AGY lead decides when the messages are sent (the native member's side is real); the context-window stop is a rewrite of a real response; no live check on other providers (no keys; DEC-009) | Keys for OpenAI, Gemini and DeepSeek in the test vault |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | `env -i`, test vault, own runtime roots; Settings changed through `updateServerSetting` as the app does; a fresh clone builds (API-08) | Small Settings windows stand in for long real conversations (TESTING.md "Forcing compaction early"); the fixtures were sized to real-use shapes (Deviations) | — |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | Reused Stop, hold, retry and size-refusal tests (IMP-21/28/30); live size refusal with and without a budget (API-05, API-06); message during the final answer (API-03) | A second size refusal after the resend, live (unit-proven by IMP-21/IMP-30) | — |
| User-surface, browser, and desktop-shell confidence | N/A | N/A | No renderer or shell code changed (only `heldTurnId` in 3 web spec fixtures, IMP-22/29). The card and messages use existing frames that the existing renderer already shows for Claude runs | — | — |
| Durable regression coverage quality and relevance | 90% | 96% | New gated built-server suite; recorder fixture; two stale gated cases rewritten (CCR-E2E-002, OLR-E2E-007); LT90-E2E-003 runs in every `test:e2e` | Live cases are gated (cost); the deterministic proof stays in the ts and server suites | — |

- Overall post-repository confidence: 88% (simple average of the six applicable categories)
- Overall final confidence: 95.5% (simple average of the six applicable categories)
- Calculation method: simple average of the applicable categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Round 3: the scores stand. API-09..API-11 reproduce rounds 1's proof on the fixed, merged code and add the server-level two-inputs shape (QR-001) and the stored-trace-id check.
- Confidence-limiting residual risks: no live mid-turn check on providers other than Anthropic (no keys; DEC-009
  accepts converter tests); the context-window stop is produced by rewriting a real response, not by a real 1M-token
  conversation.

## Broader Validation Decision (Mandatory)

- Decision: `Required` (and executed)
- Execution mode: `Live API` (built server with a real provider, a Team with a scripted coordinator) plus `Lifecycle`
  (fresh-start build)
- Confidence gap it addresses, and the expected gain: whether the provider accepts the mid-turn shapes (summary, then
  the tool call without its thinking, then its result; a message after a tool result) and whether Team sends reach a
  running native turn on the real bundle. These were mocked in the repository tests. Gain: the integration-realism
  score went from 80 % to 94 %.
- Browser validation needed, and why or why not: No. No renderer code changed. The compaction card and the
  inter-agent rows use the existing stream frames, which the existing renderer already shows; API-02 and API-03
  assert those frames on the live stream.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (the contract field
  `position` was renamed to `heldTurnId` with no alias; the handoff's Legacy / Compatibility Removal Check is clean)
- Durable coverage added or retained only for compatibility-only behavior: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/runtime/autobyteus-native-long-turn-live-built-server.e2e.test.ts` (LT90-E2E-001/002 gated by `RUN_NATIVE_LONG_TURN_LIVE_E2E=1` + vault; LT90-E2E-003 ungated) | Added | API-02, API-03, API-06 | — |
| same file, round 3 (`7fd36e1016`): LT90-E2E-004 added; LT90-E2E-002 and -004 check unique stored trace ids; one `startTeam` helper for both Team cases | Updated | API-09 | — |
| `autobyteus-server-ts/tests/fixtures/provider-call-recorder.mjs` (preload for a built server: records provider request bodies and response times/usage; no headers) | Added | API-02, API-03 | — |
| `autobyteus-server-ts/tests/e2e/runtime/autobyteus-compaction-cache-reuse-live.e2e.test.ts` (header and comments; `runToPendingCompaction` → `runToCompaction(…, beforeT3)`; CCR-E2E-002 rewritten; `compactionSite` label) | Updated | API-04 | The obsolete assertion `compaction stayed pending through T3` was replaced by "the summary request in T3 has the tools and thinking of the requests before the change" |
| `autobyteus-server-ts/tests/e2e/runtime/autobyteus-native-output-limit-recovery-live.e2e.test.ts` (OLR-E2E-007 rewritten; header) | Updated | API-05 | The obsolete assertions (one call, no recovery, message contains the stop reason) were replaced by the size-refusal flow (REQ-003, deviation 3) |

- Added or updated paths attached for proportional test-code review: `Yes`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Team coordinator's model | Repository's scripted Antigravity CLI (`agy-failure-cli.mjs`, `CALL_TOOLS` with gate files) calling the real `send_message_to` | Exact timing (during a tool call, during a stream) cannot be asked of a model | None for the native member: its side, admission and append are real |
| Anthropic `model_context_window_exceeded` stop | One-shot rewrite of the real response's `stop_reason` (existing harness mechanism) | A real stop needs a conversation near the real 1M window | The real stop's other fields (usage) are those of a normal response |
| OpenAI-compatible provider without metadata, and its size refusal | Test-owned HTTP endpoint on 127.0.0.1 with the OpenAI error body | No such provider or key is reachable here | Provider wording drift; the classifier's OpenAI pattern is unit-tested on the recorded wording |
| Other providers' live mid-turn shapes (OpenAI, Gemini, DeepSeek, Mistral …) | Not run | No keys in the test vault | Residual risk accepted by DEC-009 (converter tests) |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Built-server children and runtime roots under `autobyteus-server-ts/tests/.tmp` | Yes | `server.stop()`, `removeOwnedTestRuntime` in each suite | Done: no `native-long-turn-*` or `native-size-refusal-*` root left, no `dist/app.js` child of mine running |
| In-process harness temp dirs (CCR/OLR) | Yes | harness `stop()` | Done |
| Test HOME folders `/root/.autobyteus-e2e/a90/home*`, the API-07 `mktemp -d` HOME, the fresh clone and its HOME | Yes | `rm -rf` | Done |
| Exploration runs (`/root/.autobyteus-e2e/a90/explore1`, `explore2`) | Yes | removed (their findings are in the final receipts) | Done |
| Round 3: `/root/.autobyteus-e2e/a90/home6`, `r3explore`, the API-11 `mktemp -d` HOME, pid files | Yes | `rm -rf`; checked no vitest or `dist/app.js` process of mine left | Done |
| The user's node on port 8000 (`/home/autobyteus/data`) | No | not touched | — |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None` (AC-002's stored-history
  card is pre-existing absent, FU-005, and the criterion's live card is proven)
- Evidence decisions requested: `None`
- Next recipient from `get_handoff_rules`: `/code_reviewer` (Large / High: proportional test-code review of the
  changed durable tests)
- Notes (round 3): Pass at `17ae9a5cfc`. Test change `7fd36e1016`; documents and evidence in the next commit. QR-001's
  one-offer-at-a-time rule means an input that waits behind another can miss the turn's last request and start the
  next turn (seen in the exploration run). That is the approved cost (DEC-011), not a finding.
- Notes (round 1): follow-ups added this round: FU-004 (renderer duplicates pre-tool text, No), FU-005 (no native compaction card
  in stored history, No), FU-006 (three E2E files cannot pass on a root container, Yes, sent to the Solution
  Designer). The test changes are in commit `a923442636`; this report and the evidence are in the next commit.
