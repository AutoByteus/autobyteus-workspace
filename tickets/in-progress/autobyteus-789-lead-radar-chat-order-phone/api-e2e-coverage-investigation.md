# API/E2E Coverage Investigation — autobyteus-789

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-005; DEC-015 added at SR-006)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-001..SR-006)
- Design Spec: `design-spec.md` (SR-005)
- Supplemental Task Artifacts: Lead Radar UI/UX spec (VIS-L01..L29), AutoByteus phone UI/UX spec (VIS-W01..W10), `mock-consistency-check.md`, `evidence/prototype/`, `follow-ups.md`
- Design Review Report: `design-review-report.md` (ARCH-REV-002, Pass)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-002, IMP-01..IMP-14)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-002, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record: N/A
- API/E2E Revision Record: `api-e2e-revision-record.md` (created with the first result)
- Current API/E2E Revision ID: `N/A` (round 1)
- Current Investigation Round: 1
- Trigger: code review CRR-002 Pass (`/code_reviewer`, 2026-12-12)
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this round

Commits under validation:

- AutoByteus `codex/autobyteus-789-lead-radar-chat-order-phone`: code `a8d348cd22..c7bb93bcc9`; docs up to `92f82e1872`. My worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e`, branch `codex/autobyteus-789-api-e2e`, made from `92f82e1872`.
- Lead Radar `codex/autobyteus-789-chat-order-phone` `bbf2ced..7f027b8`. My worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-lead-radar-api-e2e`, branch `codex/autobyteus-789-api-e2e`, made from `7f027b8`. It builds from SDK tarballs that I pack from my AutoByteus worktree. They are not taken from the implementation's `.local-sdk`.

## Current Requirement And Design Basis

- **Framework (contract 7)**:
  - tool activity events (`TOOL_STARTED` / `TOOL_FINISHED`, the declared name, `arguments: null` over the size limit);
  - the page conversation read (`USER_MESSAGE`, `AGENT_TEXT`, `TOOL_CALL`, `TURN_FAILURE`; `earlier` cursor; `working`, `ended`);
  - `reopen` of a TERMINATED binding (restore with its memory; `RUN_NOT_RESTORED` with the node's text; `TARGET_NOT_AVAILABLE`);
  - `shutDownIfIdle` (quiet → TERMINATED `idle_shutdown`; not quiet → `false`);
  - page `interrupt`;
  - one queue per binding;
  - the `agent-chat` panel;
  - page routes for owner and phone (deviation 1).
- **Lead Radar 1.2.0**:
  - the free sentence (≤ 1,000 characters);
  - leads in the agent's order with source dates;
  - the chat (`sendChatMessage`: reopen → watch → send);
  - `canWork`; add semantics; `rank_leads` and `rewrite_drafts`, both selected by the agent (CR-001);
  - the run-end rule table (idle shutdown at each turn end);
  - migration 002;
  - the agent instructions (12 and 6 months; DEC-003 ranking).
- **Phone**:
  - Configure rows and sheets for every app;
  - New run and Run settings model rows over `useModelConfigEditing`.
- **Evidence decisions**: DEC-015. AC-002's code path is proven by the recorded unit tests plus real-node stand-in cases. AC-003/AC-004 are proven by live Codex runs over a dated stand-in corpus. Real Tavily date coverage is reported as "open: waiting for DEC-009".

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001..UC-017.
- Real-use scenarios added from investigating the implementation:
  - UC-005/UC-010: the chat on the **phone** reaches the page conversation routes with the phone's own credential (S-04, deviation 1). Real trigger: a paired phone opens Lead Radar in its app host.
  - UC-011: a 1.1.0 search made on a **released-shape node** (base build, contract 6). The node is then updated to this build and Lead Radar to 1.2.0, and the chat is opened. This is the founder's real upgrade order (README "AutoByteus version"; Known Risk 4).
  - UC-008: a message sent while the **first search** still runs. The idle shutdown at that turn's end answers `shutDown:false`, and the queued message runs as the next turn.
  - UC-015: tool names on **Codex** arrive as declared, not `mcp__…`, both live and in history (design Risks).
  - Known Risk 1 (UC-015 framework contract): a Claude turn ends while a background task still runs.
- Scenarios that fit no listed use case: none so far.
- Rejected scenarios (not tested): chat in AutoByteus's normal run view; a chat that starts a search for another target; posting; voice/images; changing settings from the chat.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 free sentence | Changed | REQ-001/002, AC-001 | Real-node: launch message "The user's request: …"; 1,000 limit refusal; website from the sentence → own-site check |
| UC-002 order + dates | Changed | REQ-003/004, AC-002, AC-003 | Real-node over stand-in (dates, agent order); live Codex (judged order) |
| UC-003 dates to the agent | Changed | REQ-003/005, AC-002, AC-004 | Real-node: `include_published_date`, `publishedDate` in tool output, `timeRange`; live Codex (13-month post dropped, >6 months lower) |
| UC-004/005 chat panel, question | New | AC-005 | Real-node + browser (desktop page); phone bundle + device |
| UC-006 more leads | New | AC-006 | Real-node + browser: add semantics, live redraw, edits and decisions kept; Tavily refusal in chat |
| UC-007 rewrite draft | New | AC-007 | Real-node (scripted) + live Codex |
| UC-008 message during work | New | AC-008 | Real-node: during the first search and during chat work |
| UC-009 Stop | Changed | AC-009 | Real-node: Stop in chat work, results kept, next message reopens |
| UC-010 come back later | New | AC-010 | Real-node with node restart, history read, reopen continues with memory |
| UC-011 1.1.0 search | New (edge) | AC-011 | Upgrade journey from a base-build node with Lead Radar 1.1.0: scripted (native) and live Codex |
| UC-012 another order | New | AC-003, REQ-011 | Real-node (`rank_leads`) + browser live re-rank; live Codex |
| UC-013 delete | Changed | AC-012 | Real-node: delete after chatting (one binding, every run) |
| UC-014 phone Configure | Changed | AC-013 | Phone probe on a real node; iOS Simulator + Android emulator screenshots; Lead Radar and another app |
| UC-015 framework chat | New | AC-014, QR-002, QR-004 | New server E2E on a built node; SDK release checks; built-in apps rebuilt on contract 7 |
| UC-016 existing Lead Radar flows | Passing through | AC-015 | Rewritten gated suites (all old cases kept where still valid) |
| UC-017 New run / Run settings rows | Passing through | AC-015 | Phone probe (existing settings cases + Run settings live/stopped) and device screenshots |
| Contract 6 → 7 clean cut | Changed boundary | Key Tradeoffs, Known Risk 4 | Every fixture and probe app in every layer must declare "7" (gated files too) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised | Candidate Broader Validation |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | continuation, queue, idle shutdown, team split; Lead Radar services | server unit/integration (IMP-03/04), Lead Radar unit (IMP-14) | real runs' quiescence, real restore | real-node suites |
| API / transport / contract | Yes | page routes, worker protocol, contract 7 events, conversation read | route unit tests, integration | built node routes with owner and phone credentials; Codex tool names | server E2E (new), Lead Radar real-node |
| Frontend component / state | Yes | `agent-chat` panel; phone rows | SDK tests, web component tests, render checks IMP-11/12 | the panel against a real node; Configure with a real node | browser suite, phone probe |
| Browser integration / user journey | Yes | Lead Radar page + panel; phone Configure | render checks with faked `startApplication` | real streaming, reopen, notes from real notifications | Lead Radar UI suite, phone probe |
| Authentication / session / permissions | Yes | page conversation routes owner+phone; app-only conversations | `node-route-permissions.test.ts` | the phone credential on a built node; other app's binding | server E2E |
| Desktop renderer | Yes | `ModelConfigSection` over `useModelConfigEditing` | IMP-07 | other desktop forms that mount it | whole `test:nuxt` |
| Desktop shell / Electron | No (no `electron/` change) | — | — | build only: SDK contracts are a desktop build input | fresh-start desktop build |
| Process / lifecycle | Yes | run restore, idle shutdown, node restart, worker start | unit | real restart, real Codex restore of a long-ended run | real-node restart cases, upgrade journey |
| Persisted-data transition | Yes | Lead Radar migration 002; binding TERMINATED → ATTACHED | `migration.test.ts` | the migration on a real node over 1.1.0 data | upgrade journey |
| Worker / queue | Yes | per-binding and per-search queues | unit | real interleaving of send and turn end | real-node AC-008 |
| External integration | Yes | Tavily `include_published_date`, `time_range` | unit with recorded answers | real Tavily date coverage | open: DEC-009 (DEC-015) |

## Project Execution Discovery

- Assigned worktrees: above.
- Stack: pnpm monorepo (Node 22: server Fastify/Prisma, Nuxt web, application SDK packages); Lead Radar is an npm project built with the devkit.
- Testing guidelines: AutoByteus `TESTING.md` (root); Lead Radar `TESTING.md` (root). No closer guideline under the changed folders.
- Conflicts or unclear instructions:
  - Lead Radar TESTING.md's real-Tavily path reads `LEAD_RADAR_TAVILY_KEY` from the environment, which conflicts with AGENTS.md. Not used (FU-002, DEC-015).
  - AutoByteus TESTING.md places the whole phone probe and the server E2E with API/E2E.
- Changed build-input paths: `autobyteus-application-*/**` (SDK packages), `autobyteus-application-sdk-contracts/**` (a contract package; the web typecheck builds it, so it is a desktop input), and `autobyteus-application-frontend-sdk/package.json` (new export). Cases: fresh-start desktop build (API-15) and the SDK workflow's `verify` job steps from the fresh clone (API-14). Lead Radar: `package.json`, `package-lock.json`, `application.json` → Lead Radar fresh-start (API-16).
- Secrets:
  - test vault: anthropic and openai keys present; no Tavily key (DEC-009/DEC-015);
  - Codex login `~/.codex/auth.json`, linked into a throwaway `CODEX_HOME` only (both TESTING.md files allow this).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| AutoByteus `TESTING.md` | layers, whole suites once per ticket, fresh-start, machine load, env -i | `pnpm test:e2e` (root) under `env -i`; `test:nuxt`; `test:e2e:mobile-shell`; guards; one heavy run; `--maxWorkers=2`; MSP-<ticket>-n IDs |
| Lead Radar `TESTING.md` | real-node and browser suites, live runs, fresh-start | `RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=…`; `AUTOBYTEUS_WEB_DIR` for the UI suite; whole file runs; `live-full-run.ts` |
| `AGENTS.md` (both) | keys only from the test vault | `AUTOBYTEUS_TEST_VAULT=~/.autobyteus-test/vault` |
| My lessons file | env -i, short TMPDIR socket paths, phone probe stale IDs, release smoke for new test classes | applied |

| Component / Dependency | Working Directory | Start / Setup Command | Notes | Readiness | Stop |
| --- | --- | --- | --- | --- | --- |
| AutoByteus build | my AB worktree | `evidence/api-e2e/scripts/setup-build.sh` (frozen install, prebuild, build, integration prepare, nuxi prepare) | done 2026-12-12 13:25 | `dist/app.js` | — |
| Built test nodes | per suite | suites' own helpers (`startBuiltTestServer`, Lead Radar `startStudioNode`) | temp data roots, own ports, launch credential | `Server listening` | suites stop them |
| Base-build node (AC-011) | a `git worktree` of `a8d348cd22` | frozen install + server build | contract 6, for Lead Radar 1.1.0 | listening | removed after |
| Phone probe | AB worktree | `pnpm -C autobyteus-web build:mobile-web` then `test:e2e:mobile-shell` | ~60 min | probe receipt | probe cleanup |
| iOS Simulator / Android emulator | — | 781 harness `native-apps-node.mjs` pattern; own AVD | headless emulator | device shows page | delete own AVD, shut down sim |

| Data / Fixture / Identity Need | Mechanism | Safety | Cleanup |
| --- | --- | --- | --- |
| Lead Radar data | its own release file imported into a test node; scripted LM Studio model; Tavily stand-in with dated corpus | synthetic `tvly-` keys; no real key | suite removes its folder |
| 1.1.0 data | Lead Radar `bbf2ced` release file run on a base node | test-owned data root | removed |
| Codex live | throwaway `CODEX_HOME` with the `auth.json` symlink | spends Codex quota; no write to `~/.codex` | folder removed |
| Claude live (Known Risk 1) | `CLAUDE_AGENT_SDK_AUTH_MODE=api-key`, throwaway `CLAUDE_CONFIG_DIR`, test vault | no `~/.claude` | removed |

## Persisted Data Transition Coverage Basis

- Approved decision: `Migration Required` (Lead Radar only); AutoByteus bindings: no migration, a new transition only.
- References: design "Persisted Data / State Transition Decision", "Migration Plan"; handoff "Persisted Data Transition Check".
- Representative existing data: what Lead Radar 1.1.0 itself writes on a base-build node (searches with `target`, leads with free-text `posted_at`, drafts with decisions and edits, a TERMINATED binding).
- Planned evidence:
  - after the upgrade, the worker start runs 002;
  - every search, lead, draft, edit and decision reads back unchanged;
  - `request` holds the old target, and the old date shows "Date unknown";
  - a second start changes nothing.
- Upstream ambiguity: none.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| Lead Radar `tests/e2e/lead-radar.e2e.test.ts` (API-10..22, 31, 32) | 1.1.0 behavior on a real node | UC-016 | Needs Update | `target` field, 300-char refusal, "Find leads for this target", score order, replace semantics, `NOT_RUNNING` text, `time_range` only | Rewrite to 1.2.0; add chat cases |
| Lead Radar `tests/e2e/lead-radar.ui.e2e.test.ts` (API-33..36, 39, UI-80-01/02) | Studio page journeys | UC-016 | Needs Update | `#target`, order, prefix | Rewrite; add panel cases |
| Lead Radar `tests/e2e/search-deletion.e2e.test.ts` (API-80-*) | delete on a real node | UC-013 | Needs Update | `startSearch({target})` and the 1.1.0 run end | Rewrite; add delete after chat |
| Lead Radar `tests/e2e/support/scripted-model.ts` | parses `target` from the launch | — | Needs Update | the prefix changed | Parse `request`; expose the last user message for chat turns |
| Lead Radar `tests/e2e/live/live-full-run.ts` | one live search | AC-003/004 | Needs Update | `target` field | Update; add the chat steps and the dated corpus |
| AB `tests/e2e/shutdown/busy-application-terminate-fixture.mjs`, `native-standalone-host-fixture.mjs`, `runtime/fixtures/deepseek-harness-standalone-host-fixture.mjs` (gated: `RUN_BUSY_STOP_NOW_E2E`, `RUN_NATIVE_STANDALONE_SHUTDOWN_E2E`, `RUN_DEEPSEEK_HARNESS_STANDALONE_E2E`) | fixture apps declare `frontendSdkContractVersion: '6'` | contract 7 clean cut | Needs Update | `git grep` (above); missed by IR-001 because the files are gated | Set to "7"; run each gated file (red before, green after) |
| AB `autobyteus-web/tests/e2e/mobile-applications-781-cases.mjs` (MSP-781-*) | phone Configure with inline inputs and native selects | UC-014 | Unclear until run (row testids, inputs replaced by sheets) | `settings` testid list, `keyInput` | Run in the whole probe; rewrite the stale steps |
| AB `autobyteus-web/tests/e2e/mobile-every-run-settings-cases.mjs` and other model-row probes | phone model settings rows | UC-017 | Unclear until run (rows replaced) | uses the model config section on the phone | Run in the whole probe; rewrite the stale steps |
| AB server unit/integration (IMP-03/04) | as recorded | all | Still Valid (Reused) | no code change since `c7bb93bcc9` | Reuse |
| AB `tests/e2e` changed only for contract 7 (5 files) | their own behavior | — | Still Valid | handoff | Run in the whole E2E |

## Planned Cases

| Case ID | UC / AC | Boundary | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| R-IMP-01..14 | all | as recorded | Reused | IMP-01..IMP-14 | No code changed after them (`git diff --name-only c7bb93bcc9 92f82e1872` = tickets only; Lead Radar IMP-14 ran on `7f027b8`) |
| API-01 | all | web guards | Existing Test | `pnpm -C autobyteus-web guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | Once per ticket (TESTING.md) |
| API-02 | UC-014, UC-017, AC-015 | web renderer | Existing Test | `pnpm -C autobyteus-web test:nuxt -- --maxWorkers=2` | Web source changed; `ModelConfigSection` is mounted outside the folders IMP-07 ran |
| API-03 | all framework | server real boundaries | Existing Test | `pnpm test:e2e` (root) under `env -i` | Server source changed (TESTING.md: API/E2E) |
| API-04 | contract 7 | gated fixtures | Durable (update) | three fixtures to "7"; their gated files run before (red) and after | A stale gated file never fails a whole run |
| API-05 | UC-004..UC-010, UC-015, AC-010, AC-014, QR-002, S-04 | framework on a built node | Durable (new) | `tests/e2e/applications/application-agent-conversation.e2e.test.ts` (probe app, native runtime, scripted LM Studio): tool events, conversation read (owner and phone credentials), paging, `TURN_FAILURE`, reopen with memory, `shutDownIfIdle` quiet / not quiet, interrupt, refusals, restart then reopen | No real-boundary test of contract 7 exists (the prototype was removed) |
| API-06 | UC-001..UC-013, UC-016, AC-001, AC-002, AC-005..AC-010, AC-012, QR-001 | Lead Radar on a real node | Durable (update + new) | rewritten `lead-radar.e2e.test.ts` plus chat cases | The project's real-node layer for any `src/backend` change |
| API-07 | UC-002, UC-004..UC-009, UC-012, AC-003 (live re-rank), AC-005, AC-006 | page + panel in Chromium | Durable (update + new) | rewritten `lead-radar.ui.e2e.test.ts` plus panel cases | Render checks faked the node |
| API-08 | UC-013, AC-012 | delete | Durable (update) | rewritten `search-deletion.e2e.test.ts` plus delete after chat | Stale; AC-012 |
| API-09 | UC-011, AC-011, persisted transition | upgrade | Durable (gated, new) | Lead Radar `tests/e2e/upgrade-from-1.1.0.e2e.test.ts`: base-build node + 1.1.0 release → search → this build + 1.2.0 → chat → re-rank (scripted, `call_tool rank_leads` must resolve; the request carries the 1.2.0 instructions) | Escalation trigger; AC-011 |
| API-10 | AC-003, AC-004, AC-007, AC-011 (Codex), UC-015 Codex tool names | live Codex | Temporary Probe (evidence script) | live search over a dated stand-in corpus; chat: "best fit first", "rewrite the first draft shorter", "find 2 more"; 1.1.0 upgrade on Codex; read the conversation | Model behavior is judged, not durable |
| API-11 | UC-014, UC-017, AC-013, AC-015, AC-005 (phone) | phone bundle on a real node | Durable (new MSP-789-n cases + stale rewrites) | `pnpm -C autobyteus-web test:e2e:mobile-shell` whole | Phone-bundle renderer changed (TESTING.md) |
| API-12 | AC-013, AC-015, AC-005 (phone) | iOS Simulator, Android emulator | Journey | 781 native harness: Configure (Lead Radar, another app), Run settings, Lead Radar chat sheet | AC-013 names the devices |
| API-13 | Known Risk 1 | Claude background task | Temporary Probe or gated case in API-05 | a Claude turn that leaves a background task, `shutDownIfIdle` at the turn end, then the task's end | Handoff Known Risk 1 |
| API-14 | AC-014, QR-004 | SDK release checks | Existing Test | `pnpm -C autobyteus-application-devkit test`, `test:engine-config`, `pnpm application-sdk:verify`, `verify-packed`, the workflow unittest | SDK release gate; the SDK changed |
| API-15 | build | fresh-start desktop | Existing procedure | fresh clone, frozen install, `build:electron:mac -- --arm64`, verify steps | Build inputs changed |
| API-16 | QR-004, UC-016 | built-in apps and Lead Radar fresh-start | Existing procedure | brief-studio, socratic, computer-desk `build` + `validate`; Lead Radar CI steps from a fresh clone | Contract 7 rebuild of every packaged app |
| API-17 | AC-014 docs | docs review | Journey (read) | `docs/custom-application-development.md` + SDK READMEs against the API | AC-014 "the guide documents it" |
| — | conversation order invariant | — | Not run | — | The history projection did not change; the read is a new mapper, unit-tested (handoff). The suite cannot reach the new code |

- Test progress log needed: Yes.

## Durable Coverage To Add

| Case ID | Planned Test Path | Why |
| --- | --- | --- |
| API-05 | `autobyteus-server-ts/tests/e2e/applications/application-agent-conversation.e2e.test.ts` (+ fixture app builder) | contract 7 on real HTTP and WebSocket boundaries |
| API-06/07/08 | Lead Radar `tests/e2e/*.e2e.test.ts` chat cases (IDs API-789-*) | chat, order, dates and run-end rules on a real node |
| API-09 | Lead Radar `tests/e2e/upgrade-from-1.1.0.e2e.test.ts` | AC-011 and migration 002 on real 1.1.0 data |
| API-11 | `autobyteus-web/tests/e2e/mobile-applications-789-cases.mjs` (MSP-789-n) | phone Configure, New run, Run settings and the chat sheet on the phone bundle |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-04 | three AB gated fixtures | contract "7" | — |
| API-06..08 | Lead Radar suites and support | request, 1,000 refusal, launch prefix, idle shutdown, position order, add semantics, `canWork` text | Keep every old case that still holds |
| API-11 | stale phone probe cases | to the sheet rows | Found by a targeted run of the cases the sheet rows reach (MSP-07, 13, 59–74, 781-1..8): only MSP-781-3 was stale (it typed into the removed inline greeting input; MSP-781-4 failed only because it builds on it). Rewritten in round 1 |
| API-07 | Lead Radar `lead-radar.ui.e2e.test.ts` and `support/studio-web.ts` | Studio drift since autobyteus-80, not this ticket: the setup page's redesign (API-33) and node access (the browser's WebSockets were refused `NODE_CREDENTIAL_REQUIRED`: the harness now serves Studio through the Nuxt dev proxy with the owner credential, as TESTING.md says) | Round 1; FU-006 |

## Durable Coverage To Remove

None planned. A 1.1.0 assertion that no longer holds is rewritten to the 1.2.0 behavior, not deleted, unless the run shows it has no 1.2.0 counterpart. Any removal is recorded here first.

## Live Environment And Fixture Plan

- Order (one heavy run at a time): API-01 → API-03 (background, long) → API-02 → API-04 → API-05 → Lead Radar packing and API-06/07/08 → API-09 → API-10 (live) → API-11 → API-12 → API-13 → API-14/15/16.
- Every node runs under `env -i` with an allowlist, on temp roots under `/private/tmp/api789/`, never `~/.autobyteus`.
- Evidence: logs, receipts, screenshots and DOM reads under `evidence/api-e2e/`. No credential or key is printed.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Follow-Up |
| --- | --- | --- | --- | --- |
| Real Tavily date coverage (U-001) | no Tavily test key (DEC-009); DEC-015 | most real leads may show "Date unknown" | Yes (his key) | open: waiting for DEC-009 |
| Signing and notarization, other OS builds | the runner | — | No | release run |
| AC-011 on Codex (API-10 part) | waits for the design decision on the restore (API-09) | as API-09 | No | next round |

## Ambiguities Or Reroute Triggers

The escalation triggers to watch were:

- AC-011 restore keeps the 1.1.0 instructions or lacks the tools: **fired** (round 1, API-09). On the native runtime the reopened 1.1.0 run is sent exactly the system prompt 1.1.0 sent (no 1.2.0 instructions); the tools come from 1.2.0 (`call_tool rank_leads` resolves and re-ranks). design-spec "Known risks" makes this a return to design (a fresh run seeded from the search, or a restore that refreshes the agent definition). Codex not run: it waits for that decision.
- a Codex or native restore loses its memory: not seen (API-789-03, API-789-09, API-09, CONV-05, CONV-07).
- Codex tool names arrive `mcp__…`: not seen (API-10: `rank_leads`, `rewrite_drafts`, `search_tavily`, `submit_leads` as declared).

Found in round 1 (each in the report's Preliminary Classification):

- The app stream carries no `ERROR` for a native failed turn (CONV-03): only `TURN_STARTED`, `TURN_COMPLETED`; the binding goes FAILED (RUN_FAILED has the message) and the read's TURN_FAILURE has it. The design (AR-003, contract 7 "a failed turn sends ERROR, then the event that ends it") and Lead Radar's monitor (`turnEnded.errorMessage`) rely on it. The projector is unchanged since base.
- A FAILED binding reads as `ended: true` and never `working`, though it still takes input (design-spec: `ended` = not ATTACHED; input, reopen-as-is and idle shutdown accept FAILED). Lead Radar shuts it down at the turn end, so its chat is unaffected; another app's panel after a reload would not connect to a FAILED binding until the user sends. Recorded as observed, not asserted beyond the design's words.

## Investigation Decision

- Proceed To API/E2E Execution: Yes
- Durable Coverage Added / Updated: Yes
- Reroute Required Before Validation Execution: No
- Notes: the rerun-by-impact basis is the implementation's records at `c7bb93bcc9` / `7f027b8`.
