# API/E2E Execution Coverage Report — autobyteus-789

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md` (this folder)
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 1; CRR-002 passed (`code-review-report.md`, round 2, Large/High)
- Prior round reviewed: none (first round)
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - The user asked to make every stale case current first, then the new cases. Order run: API-01, API-04, the Lead Radar suites (API-06, API-08, API-07), the stale phone cases (API-11a), then API-05, API-09, API-10.
  - The round stops at `Fail` before the whole-suite and device cases (API-02, API-03, API-11 whole probe and the new MSP-789-n cases, API-12, API-13, API-14, API-15, API-16, API-17 docs review). Those cases run once per ticket on the final code. The fixes below change server source (the conversation mapper), Lead Radar's launch and, after the design decision, the restore of 1.1.0 runs, so all of them are `Next Round`.
  - API-09 installs a 1.2.0 file packed with `COPYFILE_DISABLE=1` from the same `dist/importable-package`. The file packed by `npm run package:release` on this Mac is refused by the node (FU-005).
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e/tickets/in-progress/autobyteus-789-lead-radar-chat-order-phone/evidence/api-e2e/` (`scripts/`, `logs/`, `screenshots/`)

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`. On this `Fail` round, failure-origin review comes first.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | AutoByteus `codex/autobyteus-789-api-e2e` = `92f82e1872` + `7bc072f712` (test fixtures only; code = `c7bb93bcc9`) | macOS 26 (Darwin 25.5), arm64, Node 22 | built `autobyteus-server-ts/dist` from a frozen install (`scripts/setup-build.sh`) | every process under `env -i` with an allowlist, HOME and TMPDIR under `/private/tmp/api789/`; no `~/.autobyteus`, no port 8000 |
| ENV-2 | Lead Radar `codex/autobyteus-789-api-e2e` = `7f027b8` + this round's test changes | as ENV-1 | Lead Radar 1.2.0 built from SDK tarballs packed from ENV-1 (`.local-sdk`); `release/lead-radar-1.2.0.tar.gz` | scripted model (LM Studio stand-in) on the native runtime; Tavily stand-in with a dated corpus; Codex login linked read-only into a throwaway `CODEX_HOME` |
| ENV-3 | ENV-1 + ENV-2 | as ENV-1 | Chromium (Playwright) against Studio served by `nuxt dev` through its dev proxy with the owner credential | 1440×1100 desktop page |
| ENV-4 | ENV-1 | as ENV-1 | phone bundle `build:mobile-web` served by the node at `/mobile`; headless Chrome | 390×844; paired through Phone Access on a mapped private address |
| ENV-5 | base AutoByteus `a8d348cd22` (worktree `autobyteus-789-api-e2e-base`, frozen install, server build: `scripts/api-09-base-build.sh`) then ENV-1 on the same data folder | as ENV-1 | published `lead-radar-1.1.0.tar.gz` (v1.1.0 release asset, sha256 `743d710e…3d2c`, checked), then Lead Radar 1.2.0 (ENV-2's package packed with `COPYFILE_DISABLE=1`) | scripted model, Tavily stand-in |
| ENV-6 | ENV-1 + ENV-2 | as ENV-1 | the package default runtime: Codex with the real model | Tavily stand-in (DEC-015: no Tavily test key) |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-IMP-01..14 | all | as recorded | Reused: IMP-01..IMP-14 | — | Pass (reused) | — | — | No code changed after them: `git diff --name-only c7bb93bcc9 92f82e1872` touches only tickets; Lead Radar IMP-14 ran on `7f027b8` |
| API-01 | all | web guards | `pnpm -C autobyteus-web guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | ENV-1 | Pass | `logs/API-01-web-guards.log` | `exit 0` three times | once per ticket |
| API-04 | contract 7 clean cut | gated server suites | `scripts/api-04-gated-fixtures.sh`: each gated file with the old fixture (contract 6), then with the fixture set to "7" | ENV-1 | Pass | `logs/API-04-gated-fixtures.log` | with "6": `host exited 92 … Unsupported ui.frontendSdkContractVersion`; with "7": `Tests  2 passed (2)`, `1 passed (1)` | fixtures committed in `7bc072f712` |
| API-05 | UC-004..010, UC-015, AC-005, AC-010, AC-014, QR-002 | framework on a built node: event stream, page conversation routes (owner and phone), idle shutdown, reopen, restart | `scripts/server-e2e-file.sh tests/e2e/applications/application-agent-conversation.e2e.test.ts` (probe app ×2, native runtime, scripted LM Studio, a paired phone) | ENV-1 | **Fail** (5/7) | `logs/API-05-application-agent-conversation.log` | `CONV-06 expiries: ["attempt 1, page 2","attempt 2, page 2","attempt 3, page 2"]`; `the app's stream for the failed turn: ["TURN_STARTED","TURN_COMPLETED"]` | Pass: CONV-01 tool events, CONV-02 read for owner and phone plus the refusals, CONV-04 working, Stop from the phone, CONV-05 idle shutdown, reopen from the phone with memory, CONV-07 restart and reopen. Fail: CONV-06 (F-2) and CONV-03's ERROR (F-4); the rest of CONV-03 (TURN_FAILURE, FAILED, idle shutdown, reopen, next message) passes. Test-side fixes before the result: app lookup by local ID; one-shot FAIL_TURN/HOLD markers (the native runtime carries a failed turn's message into the next user message); CONV-03 moved last |
| API-06 | UC-001..013, UC-016, AC-001, AC-002, AC-005..AC-010, QR-001 | Lead Radar on a real node | `scripts/lead-radar-suites.sh tests/e2e/lead-radar.e2e.test.ts` (rewritten for 1.2.0 + API-789-01..09) | ENV-2 | **Fail** (23/24) | `logs/API-06-lead-radar-real-node.log`, `logs/API-06-rerun-17-789-07.log`, `logs/API-17-worker-log-excerpt.txt`, `logs/PROBE-first-turn-race.log`, `scripts/PROBE-first-turn-race.e2e.test.ts` | API-17 `Timed out … the run freed`; worker log: the tool result before `subscribeEventStream`, no `shutDownIfIdle` for that binding; journal: RUN_STARTED only, binding ATTACHED | API-789-07's first failure was my script (it treated the mid-search message as a new turn); it passes after the fix. API-17 fails deterministically (F-1) |
| API-07 | UC-002, UC-004..009, UC-012, AC-002, AC-003, AC-005, AC-006, AC-009 | page and chat panel in Chromium on a real node | `SHOTS=… KEEP=1 scripts/lead-radar-suites.sh tests/e2e/lead-radar.ui.e2e.test.ts` | ENV-3 | Pass (8/8) | `logs/API-07-lead-radar-ui.log`, `screenshots/API-07/` | `Tests  8 passed (8)`; `UI-789-01-03-working.png`: the panel's bar "Searching posts for "booking links agencies" (last month)", the Working pill | UI-789-01: sentence search, ages ("12 days ago", "5 weeks ago", "7 months ago", "Date unknown"), panel history, reply, steps, new lead and notes without reload, Show, re-rank, rewrite, Stop, reload. Stale cases fixed (Studio drift, FU-006); API-36's console lists two Studio-side `runtime availabilities` errors outside the application |
| API-08 | UC-013, AC-012 | delete on a real node | `scripts/lead-radar-suites.sh tests/e2e/search-deletion.e2e.test.ts` (+ API-789-10) | ENV-2 | **Fail** (6/7) | `logs/API-08-search-deletion.log` | API-80-02 `the search never finished` | API-789-10 (delete after chat, also while the agent works) passes. API-80-02 is F-1 (its failed search's first turn ends before the watch) |
| API-09 | UC-011, AC-011, migration 002 | upgrade on real 1.1.0 data | `RELEASE_FILE=/private/tmp/api789/lr120-nometa/lead-radar-1.2.0.tar.gz scripts/lead-radar-suites.sh tests/e2e/upgrade-from-1.1.0.e2e.test.ts` | ENV-5 | **Fail** | `logs/API-09-upgrade-from-1.1.0.log`, `logs/API-09-release-file-appledouble.log`, `logs/API-09-base-build.log` | `the reopened run's system prompt is the one 1.1.0 sent: true \| holds 1.2.0's "**Another order**": false` | Pass: 1.1.0 install and search on the base node; after the upgrade the old search reads as before (request = target, order, drafts pending), its conversation reads back with "Find leads for this target: cal.com" first, the chat reopens the same run with its memory, `call_tool rank_leads` resolves ("3 leads put in your order.") and re-ranks. Fail: the 1.2.0 instructions (F-3). The new node lists no applications until 1.2.0 is installed (contract 6 package, the clean cut) |
| API-10 | AC-003, AC-004 (part), AC-006, AC-007, UC-015 (Codex tool names) | live Codex on a real node | `scripts/api-10-live-codex.sh`; then `CHAT="Put the oldest posts first, and the undated ones last." scripts/api-10-live-codex.sh` | ENV-6 | Pass | `logs/API-10-live-codex.log`, `logs/API-10-live-codex-oldest-first.log` | `tool rank_leads SUCCEEDED`; `AFTER [(7, '2026-04-26'), (8, '2026-11-02'), (10, '2026-11-30'), (7, None), (3, None), (2, None)]`; `tool rewrite_drafts SUCCEEDED … disclosure: I work on Cal.com.`; `the key found in node output or responses: false` | Sentence request → done, 6 leads, 4 first drafts (one per lead scoring 5+). "Find 2 more" ran 6 searches with `timeRange: month` and said honestly that none were new (small stand-in corpus). AC-011 on Codex: Next Round |
| API-11a | UC-014, UC-017, AC-013 (preview), AC-015 | phone bundle | `scripts/phone-probe.sh build`; `scripts/phone-probe.sh --cases=MSP-07,MSP-13,MSP-59..MSP-74,MSP-781-1..8`; after the rewrite `--cases=MSP-781-3,MSP-781-4` | ENV-4 | Pass | `logs/API-11-build-mobile-web.log`, `logs/API-11a-stale-phone-cases.log`, `logs/API-11a-msp-781-3-4-rewritten.log`, `screenshots/API-11a/` | first run `MSP-781-3 Fail: locator.fill: Timeout` (`#mobile-app-setting-greeting`); after: `MSP-781-3 Pass`, `MSP-781-4 Pass`, `mobile-shell probe: Pass` | 24/26 at first; MSP-781-3 rewritten to the sheet row (toggle, input, Done, the row's value; the key row: value "Not set", lock, nothing to tap). MSP-781-4 depended on it |
| API-02 | UC-014, UC-017, AC-015 | web renderer | `pnpm -C autobyteus-web test:nuxt -- --maxWorkers=2` | — | Next Round | — | — | whole suite once per ticket, on the fixed code |
| API-03 | all framework | server E2E | `pnpm test:e2e` (root) under `env -i` | — | Next Round | — | — | as API-02; includes API-05 |
| API-11 | AC-013, AC-015, AC-005 (phone) | phone bundle, whole probe + new MSP-789-n | `pnpm -C autobyteus-web test:e2e:mobile-shell` | — | Next Round | — | — | the new cases (Configure for Lead Radar with all 9 sites, the chat sheet, Run settings) are written in the next round with the whole run |
| API-12 | AC-013, AC-015, AC-005 (phone) | iOS Simulator, Android emulator | 781 native harness | — | Next Round | — | — | on the final code |
| API-13 | Known Risk 1 | Claude background task + `shutDownIfIdle` | probe | — | Next Round | — | — | — |
| API-14 | AC-014, QR-004 | SDK release checks | as planned | — | Next Round | — | — | — |
| API-15 | build | fresh-start desktop | as planned | — | Next Round | — | — | — |
| API-16 | QR-004, UC-016 | built-in apps and Lead Radar fresh start | as planned | — | Next Round | — | — | FU-005 bears on its Lead Radar part |
| API-17 | AC-014 docs | docs review | read | — | Next Round | — | — | the cursor fix may change the documented paging |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-06 (API-789-01), API-07 (UI-789-01), API-10 | Proven | — |
| AC-002 | Yes | API-06 (API-789-02), API-07 (UI-789-01 ages, "Date unknown"), API-10 (dates delivered) | Proven for the stand-in; real Tavily: open, waiting for DEC-009 (DEC-015) | Only the founder's Tavily key can run the real posts search; DEC-015 says report it as open, not as a pass, failure or accepted risk |
| AC-003 | Yes | API-06 (API-789-06), API-07 (UI-789-01 live re-rank), API-10 (both runs) | Proven | — |
| AC-004 | No | API-10 (part: dated stand-in corpus; no 13-month post in it) | Not Proven | the next live run adds a 13-month-old post to the corpus |
| AC-005 | Yes | API-06 (API-789-03), API-07 (UI-789-01), API-05 (CONV-02 phone read) | Proven (desktop); phone panel: Next Round (API-11, API-12) | — |
| AC-006 | Yes | API-06 (API-789-04), API-07 (UI-789-01), API-10 | Proven | — |
| AC-007 | Yes | API-06 (API-789-05), API-07 (UI-789-01), API-10 | Proven | — |
| AC-008 | Yes | API-06 (API-789-07, rerun) | Proven, but its first-turn path is F-1 | — |
| AC-009 | Yes | API-06 (API-789-08), API-07 (UI-789-01 Stop), API-05 (CONV-04) | Proven | — |
| AC-010 | Yes | API-06 (API-789-09), API-05 (CONV-07) | Proven | — |
| AC-011 | Yes | API-09 | **Not Proven**: F-3 | — |
| AC-012 | Yes | API-08 (API-789-10, API-80-01/03/05/06/07) | Proven, except API-80-02 (F-1) | — |
| AC-013 | Yes | API-11a (preview rows) | Not Proven: the Lead Radar Configure case and the devices are Next Round | — |
| AC-014 | Yes | API-05 | **Not Proven**: paging F-2 and the live ERROR F-4; SDK checks and docs Next Round | — |
| AC-015 | Yes | API-06, API-07, API-08 (existing flows), API-11a | Not Proven: API-17 and API-80-02 fail (F-1); whole suites Next Round | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 60% | 60% | API-06/07/08/10 | AC-011, AC-014 failing; AC-013 not run | fixes, then API-11/12 |
| Changed-boundary execution directness | 85% | 85% | every new route and tool on a built node; real browser; real Codex | devices, Claude | API-12, API-13 |
| Cross-boundary integration realism and mock gap | 85% | 85% | real node, real Codex, a real 1.1.0 release asset | Tavily stand-in (DEC-015) | DEC-009 key |
| Environment, configuration, identity, and fixture fidelity | 85% | 85% | `env -i` nodes, a paired phone, a base node, the published asset | the 1.2.0 file had to be repacked (FU-005) | the fix for FU-005 |
| Failure, edge-case, lifecycle, and recovery evidence | 60% | 60% | Stop, restart, idle shutdown, reopen, delete pass | F-1 (a failed or quick first turn), F-4 (failed turn ERROR) | fixes |
| User-surface, browser, and desktop-shell confidence | 75% | 75% | API-07 8/8, phone rows | phone chat sheet, devices, Configure for Lead Radar on the phone | API-11, API-12 |
| Durable regression coverage quality and relevance | 85% | 85% | three suites rewritten, API-05 and API-09 new, MSP-781-3 rewritten | the CONV-06 unit gap (fake turn ID hid F-2) | a unit with a real turn group ID |

- Overall post-repository confidence: 76%
- Overall final confidence: 76%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `No`
- Any final applicable category below `90%`: `Yes`: every category
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: F-1 to F-4 below; Next Round cases

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Browser`, `Live API`, `Lifecycle` (run this round); devices next round
- Confidence gap or residual risk it addresses, and the expected gain: the chat panel, the upgrade and the real model are reachable only on a real node; they found F-2, F-3 and F-4
- Browser validation needed, and why or why not: yes. The panel and page are new user surfaces (API-07 ran)
- If `Blocked`: —

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: migration 002 (Lead Radar: `target` → `request`, chat columns); the framework's bindings and histories are used directly
- Representative existing data used: a search made by the published 1.1.0 on the base node, and that node's data folder (API-09)
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving it: API-09 (the old search reads as 1.2.0 with `request: "cal.com"`, its order, drafts and conversation)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: the restored run's instructions (F-3)

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`. API-09 proves the approved upgrade path (AC-011), not a compatibility branch.

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | Notes |
| --- | --- | --- | --- |
| AB `autobyteus-server-ts/tests/e2e/shutdown/busy-application-terminate-fixture.mjs`, `native-standalone-host-fixture.mjs`, `tests/e2e/runtime/fixtures/deepseek-harness-standalone-host-fixture.mjs` | Updated | API-04 | contract "7" (`7bc072f712`) |
| AB `autobyteus-server-ts/tests/e2e/applications/application-agent-conversation.e2e.test.ts` | Added | API-05 | CONV-01..07 |
| AB `autobyteus-web/tests/e2e/mobile-applications-781-cases.mjs` | Updated | API-11a | MSP-781-3 to the sheet row |
| Lead Radar `tests/e2e/lead-radar.e2e.test.ts` | Updated + Added | API-06 | 1.2.0 request, rules; API-789-01..09 |
| Lead Radar `tests/e2e/lead-radar.ui.e2e.test.ts` | Updated + Added | API-07 | API-33 rewritten, pills scoped, UI-789-01 |
| Lead Radar `tests/e2e/search-deletion.e2e.test.ts` | Updated + Added | API-08 | request; API-789-10 |
| Lead Radar `tests/e2e/upgrade-from-1.1.0.e2e.test.ts` | Added | API-09 | gated on the base server and the 1.1.0 file |
| Lead Radar `tests/e2e/live/live-full-run.ts` | Updated | API-10 | `request`; `LIVE_RUN_CHAT` chat steps |
| Lead Radar `tests/e2e/support/{harness,scripted-model,tavily-stub,corpus,studio-web}.ts` | Updated | API-06..10 | chat helpers, dates, the dev-proxy owner credential |

- No durable test was removed.
- Added or updated paths attached for proportional test-code review: `Not Applicable` this round (`Fail`: failure-origin review first)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model inference (API-05..09) | scripted OpenAI-compatible endpoint announced as LM Studio | deterministic tool calls and timing | real model behavior: API-10 |
| Tavily | local stand-in with a dated corpus | no Tavily test key (DEC-009, DEC-015) | real dates and real search results |
| Phone | headless Chrome on the phone bundle, paired through Phone Access | devices next round | native shells |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| first-turn race probe (Lead Radar `tests/e2e/PROBE-…`) | Yes | removed from the tree; copy kept in `scripts/PROBE-first-turn-race.e2e.test.ts` | done |
| `LR_DEBUG_WS` browser diagnostic, `TEMP-DIAG` lines in API-05 | Yes | removed from the tests | done |
| kept test folders `/private/tmp/api789/lr/tmp/lead-radar-e2e-*`, `lead-radar-upgrade-*`, `/private/tmp/api789/unpack-check` | Yes | deleted by exact name | done |
| nodes, browsers, scripted models, stand-ins | Yes | stopped by each suite's `afterAll` / the live script's `finally` | done |
| base worktree `autobyteus-789-api-e2e-base`, `/private/tmp/api789/lr110-download`, `/private/tmp/api789/lr120-nometa` | Yes | kept for the next round's API-09 | kept |

## Preliminary Classification (On `Fail`)

| ID | Failing case and criteria | Expected | Observed | Preliminary classification, owner |
| --- | --- | --- | --- | --- |
| F-1 | API-17, API-80-02 (AC-008/AC-015, AC-012 path) | A search whose first turn ends at once (the agent gives up, a failed provider turn) ends with its own reason; its run is freed | The search stays `running`, the binding ATTACHED. `search-launch-service.ts` subscribes the watch (`watchSearchRun` → `subscribeEventStream`) after `startAgent` with `initialInput`; a first turn that ends before the subscription loses its TURN_COMPLETED, so `onTurnEnded` / `shutDownIfIdle` never run (worker log, journal, probe). 1.1.0 had the same order, but 1.2.0 relies on the turn end alone | `Local Fix` (Lead Radar launch: subscribe before the input, or check the turn state once subscribed), implementation engineer. Low likelihood with real model latency; when it happens, the search stays running until a restart |
| F-2 | API-05 CONV-06 (AC-014; AC-005 "earlier messages") | Older pages of a long conversation read back to its start | Every `?before=` read answers `409 HISTORY_PAGE_EXPIRED`, three fresh reads in a row, on a quiet run. `ApplicationAgentConversationMapper.toCursor` puts the replay `turnGroupId` (`turn:v1:9:turn_0004`) into `beforeTurnId`; `readHistoryByTurns` wraps it again with `buildReplayTurnGroupId`, so the anchor is never found (`end < 0` → expired). The unit test uses a fake turn group "t1". The panel answers expiry with a new first read, so "Load earlier" never shows older turns | `Local Fix` (mapper: pass `turnIdOfReplayTurnGroup(turnGroupId)`; a unit with a real turn group ID), implementation engineer |
| F-3 | API-09 (AC-011) | The reopened 1.1.0 run follows the 1.2.0 instructions and calls the new tools | Tools: yes (`rank_leads` through `call_tool`). Instructions: the model is sent exactly the system prompt 1.1.0 sent | `Design Impact`: design-spec "Known risks" names this the escalation trigger (options: a fresh run seeded from the search, or a restore that refreshes the agent definition). Solution Designer |
| F-4 | API-05 CONV-03 (AC-014, AR-003; AC-005 "runtime error: the reason in the chat") | A failed turn sends ERROR, then the event that ends it, on the app's stream | Native runtime, the model answering 400: the app stream has `TURN_STARTED`, `TURN_COMPLETED` only; the binding goes FAILED with the message (RUN_FAILED) and the read's TURN_FAILURE holds it. The projector maps ERROR and is unchanged since base | `Unclear`: the event may not reach the run's stream for this failure kind (pre-existing), or the design's assumption needs revising. The visible chat still shows the failure after the turn (TURN_FAILURE). Lead Radar's launch-turn kind may become `incomplete` instead of `run_failed` when the turn end beats RUN_FAILED |

Not failures, recorded for the reviewers:

- FU-005 (urgent for this ticket's release): a release file packed on macOS is refused by the node. API-09 worked around it.
- A FAILED binding reads as `ended: true` and never `working`, though it takes input (by the design's definition of `ended`). Lead Radar shuts it down at the turn end.
- Studio-side console error in API-36: `Failed to fetch runtime availabilities` (a 500) on the test node, outside the application.

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-011 (F-3), AC-014 (F-2, F-4), AC-012/AC-015 in part (F-1), AC-013 and the phone part of AC-005 (Next Round), AC-004 (Next Round); AC-002's real-Tavily part open, waiting for DEC-009 (DEC-015)
- Evidence decisions requested: `None` this round (DEC-015 already given for AC-002)
- Preliminary classification and recommended owner: F-1, F-2 `Local Fix` (implementation engineer); F-3 `Design Impact` (Solution Designer); F-4 `Unclear`
- Next recipient from `get_handoff_rules`: `/code_reviewer` (failure-origin review)
- Notes: the next round starts with these failures and the Next Round cases; the stale cases are all current.
