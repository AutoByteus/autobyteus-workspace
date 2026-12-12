# API/E2E Coverage Investigation — autobyteus-789

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-011; DEC-019 (AC-004), DEC-015 at SR-006, DEC-017 at SR-009, DEC-018 at SR-010)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-001..SR-013)
- Design Spec: `design-spec.md` (SR-013)
- Supplemental Task Artifacts: Lead Radar UI/UX spec (VIS-L01..L29), AutoByteus phone UI/UX spec (VIS-W01..W10), `mock-consistency-check.md`, `evidence/prototype/`, `follow-ups.md`
- Design Review Report: `design-review-report.md` (ARCH-REV-005, Pass)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-006)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-010 failure origin, CRR-011 Pass; earlier durable tests CRR-007/009)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record: `delivery-revision-record.md` (DR-001..003, Lead Radar held before tagging)
- API/E2E Revision Record: `api-e2e-revision-record.md` (API-REV-001..006)
- Current API/E2E Revision ID: `API-REV-006`
- Current Investigation Round: 6
- Trigger: CRR-011 implementation pass of IR-006 after F-7 blocked DR-003. The published 0.4.0 does not contain this repair.
- Prior Investigation Reviewed: rounds 1–5 (this file, updated in place)
- Latest Authoritative Investigation: Round 6 below (beta.7, SDK `5520d355c8`, Lead Radar `2bab84a`)

Earlier commits under validation (round 2):

- AutoByteus: code `42c2c678ee` (IR-003), docs to `ec3f8d0e0a`; my worktree's branch was fast-forwarded to `ec3f8d0e0a`. Lead Radar: `ca6e1a3` (IR-003) on `7f027b8`, merged into my Lead Radar branch.
- Round 1 (kept for the reuse basis):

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
- **Round 2 changes (SR-008/SR-009, IR-003)**: one turn end per app turn (a failed turn sends `ERROR` and nothing after it: native `TURN_FAILED` → `ERROR`, the subscription drops the trailing `TURN_COMPLETED`); the conversation cursor carries the turn ID (F-2); a native restore replaces the system prompt with the current processed prompt (DEC-017, F-3); Lead Radar launch order `startAgent` → watch → `sendInput` (F-1), RUN_FAILED → `shutDownIfIdle`, worker start terminates ATTACHED and FAILED bindings.
- **Evidence decisions**: DEC-015; DEC-018 (Known Risk 1 on native app-bound runs is follow-up FU-007, not fixed here; CONV-08 asserts only the approved part). AC-002's code path is proven by the recorded unit tests plus real-node stand-in cases. AC-003/AC-004 include live Codex runs over a dated stand-in corpus. DEC-019 clarifies AC-004: prove the age instructions, date transport and absence of an app filter; record adherence by model only. Real Tavily date coverage is reported as "open: waiting for DEC-009".

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001..UC-017.
- Real-use scenarios added from investigating the implementation:
  - UC-005/UC-010: the chat on the **phone** reaches the page conversation routes with the phone's own credential (S-04, deviation 1). Real trigger: a paired phone opens Lead Radar in its app host.
  - UC-011: a 1.1.0 search made on a **released-shape node** (base build, contract 6). The node is then updated to this build and Lead Radar to 1.2.0, and the chat is opened. This is the founder's real upgrade order (README "AutoByteus version"; Known Risk 4).
  - UC-008: a message sent while the **first search** still runs. The idle shutdown at that turn's end answers `shutDown:false`, and the queued message runs as the next turn.
  - UC-015: tool names on **Codex** arrive as declared, not `mcp__…`, both live and in history (design Risks).
  - Known Risk 1 (UC-015 framework contract): a Claude turn ends while a background task still runs.
  - Round 2, UC-005/UC-016: a turn that **fails on Codex** (the provider refuses the login) reaches the app stream as one `ERROR` and nothing after it (contract 7, SR-009). Real trigger: a Codex search or chat turn whose provider call fails. A model Codex does not offer cannot trigger it: Codex refuses it before any turn (`logs/API-10-codex-failed-turn.log`), so the run uses a throwaway Codex login with a synthetic invalid key.
  - Round 2, UC-005/UC-008: Known Risk 1 on the **native** runtime: a background `run_bash` command that is still running when the turn ends. `shutDownIfIdle` must answer `false` while it runs and `true` after it ends.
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

### Round 2 plan

Reuse basis: `git diff --name-only 92f82e1872 ec3f8d0e0a` (IR-003 and round 1's own test commit) touches server `src/application-agent-streaming/`, `src/application-agent-communication/`, `src/agent-team-execution/`, the native restore in `autobyteus-ts/src/memory`, the frontend SDK panel model (`src/agent-chat/`), server tests, one web E2E test (mine, round 1) and the guide; Lead Radar `src/backend` changed (`ca6e1a3`). It does not touch `autobyteus-web/` source or the built-in apps. So API-01 (web guards) and API-11a (the round-1 targeted phone cases) are reused; every case that reaches the server, the SDK or Lead Radar runs again, and API-14 runs the SDK package tests on the round-2 code.

| Case ID | UC / AC | Kind | Round 2 plan |
| --- | --- | --- | --- |
| API-05 | AC-014, F-2, F-4 | Durable (update) | CONV-03 rewritten to contract 7 (one `ERROR`, no `TURN_COMPLETED` after it, FAILED binding still takes input); CONV-06 rerun (F-2); new CONV-08 (Known Risk 1, native, DEC-018 part only) |
| API-05c | AC-014, SR-009 on Codex | Durable (new, gated `RUN_CODEX_E2E=1`) | `application-agent-conversation-codex-failure.e2e.test.ts` CONV-C01: synthetic invalid Codex login → first turn fails → `ERROR` alone on the app stream, TURN_FAILURE in the read, FAILED, `shutDownIfIdle` → TERMINATED |
| API-06/07/08 | F-1 and all Lead Radar cases | Durable (rerun) | whole files on `ca6e1a3`; API-07 adds the Known Risk 6 check (error lines stay until the next turn) |
| API-09 | AC-011 native, F-3 | Durable (update) | the restored run's request carries the 1.2.0 instructions, strictly |
| API-10 | AC-003, AC-007, Codex failed turn | Probe | live chat rerun on Codex; first search with the synthetic invalid login (`run_failed`, 401 shown) |
| API-10u | AC-011 on Codex | Probe (new evidence script + `live/live-upgrade-run.ts`) | 1.1.0 search on a base node (Codex default), this build + 1.2.0 replace, chat: re-rank and a question that the 1.2.0 instructions answer, the same Codex thread |
| API-11p | UC-005 phone, AC-005 | Durable (new, Lead Radar `lead-radar.phone.e2e.test.ts` PHONE-789-01) | a paired phone (phone bundle, phone credential) runs a search and chats; the sheet sizes |
| API-11c / API-11 | AC-013, AC-015 | Durable (new MSP-789-1/2) | the new cases alone, then the whole phone probe once |
| API-02, 03, 12..17 | as planned | as planned | the round-1 `Next Round` cases; separate fresh clones for API-14 and API-15. Restrict native devices to AC-013; AC-005 and AC-015 specify the paired phone bundle (API-11p and API-11). |
| API-13 | Known Risk 1 | New gated CONV-C02 | Built node and vault-backed Claude haiku, real background Bash task, autonomous follow-on turn and journal |
| API-10i | AC-004 (DEC-019) | New unit check | Existing manifest tests check timeRange options, not the age instructions. Assert the two instructions in the shipped agent source, not a particular set of returned leads. |
| API-10s | AC-005 sign-in refusal | Focused phone probe | Complete a Codex search, change the slot for new searches, remove only the test login symlink, restart, ask about the saved search. The earlier failed-turn tests do not exercise restore admission. |
| API-10n | UC-003/005/012 | Live native model | Lead Radar TESTING.md additionally requires a native live run for a changed prompt. Use the same dated stand-in and a real model on the native runtime. The only installed local LLM is 32 GB, too large on this shared machine under load. Use a short-lived loopback LM Studio-shaped catalog and forward native chat completions to a real model through the test-vault resolver; the app node needs a separate writable vault to save a synthetic app secret. |
| API-18 | Package contracts, regression budget | Project gates | server typecheck after added files; contract-dist check. Desktop validation stays separate in API-15. |

- Test progress log needed: Yes.

## Durable Coverage To Add

| Case ID | Planned Test Path | Why |
| --- | --- | --- |
| API-05 | `autobyteus-server-ts/tests/e2e/applications/application-agent-conversation.e2e.test.ts` (+ fixture app builder) | contract 7 on real HTTP and WebSocket boundaries |
| API-06/07/08 | Lead Radar `tests/e2e/*.e2e.test.ts` chat cases (IDs API-789-*) | chat, order, dates and run-end rules on a real node |
| API-09 | Lead Radar `tests/e2e/upgrade-from-1.1.0.e2e.test.ts` | AC-011 and migration 002 on real 1.1.0 data |
| API-10i | Lead Radar `tests/agent-instructions.test.ts` | Required AC-004 age-rule unit coverage, no model oracle |
| API-11 | `autobyteus-web/tests/e2e/mobile-applications-789-cases.mjs` (MSP-789-1, MSP-789-2), wired into `mobile-applications-781-cases.mjs` and `mobile-shell-probe.mjs` | phone Configure rows and sheets for Lead Radar and another app (round 2) |
| API-05 | `autobyteus-server-ts/tests/e2e/applications/application-agent-conversation.e2e.test.ts` CONV-08 | Known Risk 1 on native, the DEC-018 part (round 2) |
| API-05c | `autobyteus-server-ts/tests/e2e/applications/application-agent-conversation-codex-failure.e2e.test.ts` | contract 7's failed-turn end on Codex (round 2) |
| API-11p | Lead Radar `tests/e2e/lead-radar.phone.e2e.test.ts` (PHONE-789-01) | the Lead Radar chat on a paired phone (round 2) |
| API-10u | Lead Radar `tests/e2e/live/live-upgrade-run.ts` | AC-011 on Codex live (round 2; a live script, as `live-full-run.ts`) |

## Durable Coverage To Update

- **API-14e terminal baseline**: the final Escape-before-Enter step is a read of SAVED_LINE, no input. The Python harness writes an empty byte string even after the CLI has closed the PTY; on this Mac that throws EIO after a successful CLI exit (control in API-14e-pty-control.log). Do not write on read-only steps. Retain the output check, process exit and backend assertions.


- **API-14e baseline fixture**: Devkit test:engine-config (command and terminal) starts the exact configuration-probe package from the server with an empty HOME. Since autobyteus-774, a signed-in runtime is required for every slot at startup; neither file supplies one. Follow standalone-application-configuration.e2e.test.ts and give each host the scripted AGY CLI (no provider or login), leaving every assertion intact. Command failure and dependent check in API-14e-engine.log. This is a test baseline fix under TESTING.md rule 9, not a change to readiness.


- **Round 2, API-14, Needs Update**: the Devkit pack test (autobyteus-application-devkit/tests/application-devkit.test.mjs:91,95) still asserts frontend contract 6 for the UI and backend package manifests. The clean cut and the starter template require 7 in both places. The fresh job reported 7 vs 6 after the package validated. Replace both literals, retain the two independent checks, rerun the file and verify. No other literal contract-6 tests found by a workspace search including ignored-by-default gates (excluding ticket records).


| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| API-04 | three AB gated fixtures | contract "7" | — |
| API-06..08 | Lead Radar suites and support | request, 1,000 refusal, launch prefix, idle shutdown, position order, add semantics, `canWork` text | Keep every old case that still holds |
| API-11 | stale phone probe cases | to the sheet rows | Found by a targeted run of the cases the sheet rows reach (MSP-07, 13, 59–74, 781-1..8): only MSP-781-3 was stale (it typed into the removed inline greeting input; MSP-781-4 failed only because it builds on it). Rewritten in round 1 |
| API-07 | Lead Radar `lead-radar.ui.e2e.test.ts` and `support/studio-web.ts` | Studio drift since autobyteus-80, not this ticket: the setup page's redesign (API-33) and node access (the browser's WebSockets were refused `NODE_CREDENTIAL_REQUIRED`: the harness now serves Studio through the Nuxt dev proxy with the owner credential, as TESTING.md says) | Round 1; FU-006 |

## Durable Coverage To Remove

None planned. A 1.1.0 assertion that no longer holds is rewritten to the 1.2.0 behavior, not deleted, unless the run shows it has no 1.2.0 counterpart. Any removal is recorded here first.

## Live Environment And Fixture Plan

- Order (one heavy run at a time): API-01 → API-03 (background, long) → API-02 → API-04 → API-05 → Lead Radar packing and API-06/07/08 → API-09 → API-10 (live; includes API-10n) → API-11 → API-12 → API-13 → API-14/15/16.
- Every node runs under `env -i` with an allowlist, on temp roots under `/private/tmp/api789/`, never `~/.autobyteus`.
- Evidence: logs, receipts, screenshots and DOM reads under `evidence/api-e2e/`. No credential or key is printed.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Follow-Up |
| --- | --- | --- | --- | --- |
| Real Tavily date coverage (U-001) | no Tavily test key (DEC-009); DEC-015 | most real leads may show "Date unknown" | Yes (his key) | open: waiting for DEC-009 |
| Signing and notarization, other OS builds | the runner | — | No | release run |
| AC-011 on Codex (API-10 part) | round 1: waited for the design decision on the restore | — | No | resolved by API-10u |
| Known Risk 1, native app-bound notice turn | pre-existing (base `a8d348cd22` too); DEC-018 keeps it out of this ticket | an app-bound native run is not woken when its background command ends; Lead Radar's agent has `run_bash`, but no supported scenario requires a background task | No | FU-007 |

## Ambiguities Or Reroute Triggers

The escalation triggers to watch were:

- AC-011 restore keeps the 1.1.0 instructions or lacks the tools: **fired** (round 1, API-09). On the native runtime the reopened 1.1.0 run is sent exactly the system prompt 1.1.0 sent (no 1.2.0 instructions); the tools come from 1.2.0 (`call_tool rank_leads` resolves and re-ranks). design-spec "Known risks" makes this a return to design (a fresh run seeded from the search, or a restore that refreshes the agent definition). Codex waited in round 1. Round 2 checks the approved refreshed restore on both runtimes.
- a Codex or native restore loses its memory: not seen (API-789-03, API-789-09, API-09, CONV-05, CONV-07).
- Codex tool names arrive `mcp__…`: not seen (API-10: `rank_leads`, `rewrite_drafts`, `search_tavily`, `submit_leads` as declared).
- Round 2: Known Risk 1 on native app-bound runs **materialized** (CONV-08 first version, API-13): no notice turn when the background command ends; pre-existing at the base. Sent to the Solution Designer as `Design Impact`; DEC-018 (SR-010) made it FU-007, and CONV-08 asserts only `shutDownIfIdle` false while the command runs and true after it.

Found in round 1 (each in the report's Preliminary Classification):

- The app stream carries no `ERROR` for a native failed turn (CONV-03): only `TURN_STARTED`, `TURN_COMPLETED`; the binding goes FAILED (RUN_FAILED has the message) and the read's TURN_FAILURE has it. The design (AR-003, contract 7 "a failed turn sends ERROR, then the event that ends it") and Lead Radar's monitor (`turnEnded.errorMessage`) rely on it. The projector is unchanged since base.
- A FAILED binding reads as `ended: true` and never `working`, though it still takes input (design-spec: `ended` = not ATTACHED; input, reopen-as-is and idle shutdown accept FAILED). Lead Radar shuts it down at the turn end, so its chat is unaffected; another app's panel after a reload would not connect to a FAILED binding until the user sends. Recorded as observed, not asserted beyond the design's words.

- Round 2, UC-003: initially treated delivery of a post aged 400 days as F-5. The founder clarified and Solution Designer recorded DEC-019: only the instructions, actual date input and no app filter are AC-004 assertions. Keep model adherence as an observation. See API-10i and API-10n.
- Round 2, UC-007 and UC-012: F-6. A real user asks for an explicitly different order and a shorter draft after the first search. The native model can take the message ending the first search as applying to later chat. Inspect actual streamed model chunks, history and results; use an isolated replay, never a changed product, to distinguish a dropped call from a missing one.

## Investigation Decision

- Proceed To API/E2E Execution: Yes
- Durable Coverage Added / Updated: Yes
- Reroute Required Before Validation Execution: No
- Notes: round 1 basis `c7bb93bcc9` / `7f027b8`; round 2 IR-003 `42c2c678ee` / `ca6e1a3` (see Round 2 plan).

### Round 2 — Known Risk 1 premise check

The API-10n actual request advertises run_bash with run_in_background, even though Lead Radar does not declare that tool. Native prepends AUTOBYTEUS_DEFAULT_TOOL_NAMES (unchanged since base). No ordinary posts/search/chat scenario requires a shell, but absence of run_bash is not a valid reason for exclusion. Solution Designer reconfirmed DEC-018/FU-007 on supported-scenario grounds, corrected the premise; unchanged CONV-08 observations. Not a failure of a case.

### Next-round base amendment (SR-012)

See [handoff-base-update-810.md](handoff-base-update-810.md). After the next implementation's 810 Step 0 checks, reconcile evidence by impact. Verify 810's typed examples, the starter on SDK 0.4.0 / frontend contract 7, and the typed agent-chat call in the combined build. API-14 and API-16 on the earlier SDK are not proof for that package. No change to the round 2 result.

## Round 3 — F-6 first, then SR-012 and remaining gates

- CRR-005 attributed F-6 to two unqualified stop clauses. CRR-006 passes IR-004: LR 6d7e094 on 9ba0f15 scopes both clauses to the first turn and adds unit tests. AB 205b517820 includes 9615304e19 (merge c76435dee5); docs only after merge. No new compatibility or data transition. Reviewed IMP-22..30 (including the corrected IMP-29 run), new TESTING.md gates and 810 Step 0. No new behavior or user scenario. Reuse earlier unaffected evidence and merge checks; no repeated full server/web suites: app worker stderr echo and SDK types do not change unrelated suites. Phone code unchanged (AB web manifest version only).
- SDK publication numbering is not validation: pre-release package manifests are 0.3.0 with frontend contract 7, not the published 0.3.0. Use only merged local packs, isolated dependencies. LR still pins 0.2.0 tarball paths pending publication. Release step owns 0.4.0, minimum and compatibility row.
- API-10n (--reverse, --question) and API-10 over the same controlled corpus, real native gpt-5.4-mini then Codex. Judge the initial stop, follow-up model actions and stored results; record age choices, do not assert compliance (DEC-019). Recheck app and stream cases at merged worker/SDK. No SDK release or real Tavily without founder's key.
- API-14/14e and API-19 (SR-012): typed examples, starter (including previous project, declare 7), SDK release checks and actual standalone host conversation paths. Reuse IMP-23..28 for unchanged checks. API-16 LR pack, build and run with new SDK (isolated copy). API-18 cheap gates.
- API-11: 66 remaining non-live IDs only; new stacks as needed. API-15: fresh unsigned desktop build, workflow preflights, package checks. No signing. Preserve earlier 85 results; terminal verdict from unique IDs and browser errors.

- API-19 host coverage decision: the Studio conversation suite cannot fail when standalone forgets to register one route. Keep the existing standalone configuration case unchanged in substance; add a separate case on its real built standalone fixture with the optional single-agent slot and existing scripted AGY. Start through a backend query, read the first exchange through the page, reopen an attached binding, send a held turn and interrupt it. No model or credential needed. Use the same host rather than another duplicate lifecycle.

- API-07 screenshot review, IR-004: UI-789-01's scripted "first" draft was still the original Reddit one after newest-first put X at the top. The app correctly rewrote the specified URL, but the scripted action and assertion missed the selected row. **Needs Update** before final acceptance: address the new top URL, prove the top draft identity survives approval and rewrite, and prove the prior first draft did not change. API-789-05 starts a fresh search without reordering; its first Reddit draft is still correct.

- MSP-83-5 (API-11) **Needs Update** if confirmed: two Playwright clicks launched with Promise.all do not guarantee both commands reach the wire. The click log reports an unstable then detached picker on B during A's Continue. The mobile turn failure module has not changed since 83. Trace both real phones, verify the competing effect, then synchronize only the submission race, without disabling actionability, hiding console failures or altering the server. TESTING.md rules 9, 12; keep a confirmed baseline fix in its own commit.

- Closure: resume the full list of 66 default IDs by module; count a case with unknown browser errors only after a clean rerun. The MSP-83-5 trace confirmed a test race; the baseline correction requires two replies on the same turn in addition to the prior provider and DOM checks. The disposable one-click control is not a pass. Use the IR-004 clean builds, not the preflight clone from round 2. See API-11, API-14, API-15 and API-19 in the execution report for the evidence and remaining runner-only gates.

## Round 4 — integration repair SR-013

- Trigger: delivery DR-001 (delivery-revision-record.md and release-deployment-report.md), SR-013 in solution-revision-record.md and design-spec.md “Delivery Response”, ARCH-REV-005, IR-005 (implementation-handoff.md and revision record), CRR-008 (code-review-report.md round 7 and revision record). Prior API-REV-003 passed with cumulative durable review CRR-007. Requirements, persisted-data decision and public contract 7 are unchanged. Existing decisions on real Tavily, provider access, scoped background risk and model behavior stand.
- Compared AB 6dfffe01c5 → 22179edc85 (ef4ec629c4) → c34f1d1e51. Only TESTING.md changed among applicable guidelines: clean-commit module analysis, target, base, candidate and warning disposition. Apply TESTING.md “Rerun by impact”, “Cheap gates and whole suites”, load, isolation and browser rules; unchanged package guidance and Lead Radar TESTING.md. IR-005 4718ef655c moves the exported entry and history port, no behavior, schema, version, application code or runtime dependency change. Review of the legacy/persisted-data checks: no alias or migration added. The new port is the service's single reader; no path through the old type.
- API-20 (new gate, existing repository procedure): on a clean tracked commit, pnpm check:module-cycles --ticket and strict on the already integrated base. Compare the four DR-001 pairs and retained review items with IMP-35 and C-R7-1. Delivery refreshes origin and repeats strict on final integration.
- API-05, API-19b **Rerun** (history port moved; cases still valid): build the actual server on the repaired tree; run the conversation file (ordered history across all eight cases, so no filtering) and the standalone conversation test. Fixtures exercise real worker, page reads, access isolation, history pages and restart. Keep the scripted models. No live provider dependency.
- API-16 → API-07 **Rerun** (entry moved; cases still valid): pack the four SDK packages, install from scratch in a temporary 01b4d07 clone including contracts override. Check the packed JS and declaration exports, public import, and absence of old flat entry. Bundle and validate; use the resulting tarball for UI-789-01 on a real node in Chromium. Opening and reloading the panel proves the bundle consumed the subpath and read actual history.
- Reuse IMP-31..39 for initial failure and review items, SDK types, devkit, packed starters, server tests, gates, LR typecheck/tests. Carry API-REV-003 on unrelated behavior. Pinned versions and release commands did not change; no repeat desktop build, device or live-model campaigns. Initial plan: no stale expectation, durable test change or new migration anticipated. No checker/tool modification. Pre-existing untracked SDK dist and devkit .tmp-tests belong to the preceding round, not this run.

- API-05 CONV-03 setup correction (TESTING.md rules 9, 12): the fresh app's immediate HTTP history checks succeeded. Reading sqlite_master after idle shutdown failed in the test observer's synchronous read-only connection (SQLITE_BUSY), not the service. **Needs Update** if confirmed: reproduce with a lock held by another process, then use a bounded busy timeout for the observer, like application-run-deletion.e2e.test.ts. Preserve assertions, especially immediate ERROR→TURN_FAILURE, and retry neither assertion nor HTTP. Re-execute the ordered scenario fixture with CONV-01 launch and CONV-07 restart before CONV-03; the journal observer is shared with CONV-05 and CONV-08.
- Confirmed by the controlled writer (API-05-r4-busy-control.log). Updated the read-only observer only, `b62fe26077`, and reran its callers and setup (6/6). The independent paired phone and paginated cases passed on the first run. Rerun API-18 for test typing and artifact gates. No product defect identified. Reuse prior broad and live runs; no new model input, change to identity, server storage, phone UI or data transition.
- API-20 setup: the checker correctly refused uncommitted generated starter inputs. Repeated on the identical clean detached commit; both modes passed. FU-012 for fixture cleanup. API-16 rechecks the affected SDK package using the IR-005 build (IMP-32/37/38), new pack and fresh consumer. API-14/15 remain the previous workflow and desktop fresh builds, not new release job runs. Release checks on the final version belong to delivery.

## Round 5 — DR-003 pre-tag desktop failures

- Delivery reprioritized API-07 after API-REV-004 / CRR-009. Read DR-003 in release-deployment-report.md and delivery-revision-record.md, lr-ui.log and isolated lr-chat.log. Archive now under tickets/done. Reuse unchanged TESTING.md in both projects. Release host beta.7, not subsequent main; AB branch at 53cfb85ef1, LR 01b4d07 → 21aa4cc (only README, published SDK dependencies and lock). Reuse published SDK and engine checks, phone recovery, file and real-node results. Founder confirmed Tavily in DR-003; no live run.
- Rerun API-07 on a clean npm clone, real 1.2.0 pack, full ordered desktop file without screenshots. Determine which history and detail the confirmation actually target, whether the run is active, which error cards persist, and whether a previous failure changes later behavior. Reproduce before changing tests. Update only proven harness defects, keep all behavioral assertions. Product gap → failure-origin review. Retest the full file on the repaired test revision. No release actions.
- **Needs Update** UI-80-01/02. A pending browser list refresh while the new search was running proved the old test actually chose the previous ID: its Cal.com title and selected position both matched. The loose Stop was a Stopped history button. Confirm the request in the detail, exact Stop in the progress area, running status and selected row, deletion by ID, preservation of the old one. Keep the original confirmation, binding and late-response checks. Signal the model gates even if a test fails.
- **Still Valid** UI-789-01. The fifth error was not an overly strict expectation. A full diagnostic saw the same missing error on turn three. On its own, delay delivery of the fifth real HTTP success to the browser until after idle shutdown: no work left, five failures stored, only four shown and Working stuck. In DS-F4 the stored history is authoritative even for events missed before connecting. **Missing** deterministic coverage: add UI-789-02, a single failed turn after a completed search with the actual response held until the real history shows the terminal state. No synthetic HTTP response, provider key, extra sleep or test-only retry. Keep the original five-turn case unchanged.
- Preliminary F-7: Local Fix, frontend SDK. The independent single-turn case and UI-789-01 force different sides of the same timing boundary. Existing real-call, deletion, phone, package installation and SDK verification evidence does not exercise this ordering. Repeat API-07 after the fix on a packed SDK candidate, then verify the actual released dependency before Lead Radar delivery. No new data, compatibility or public API requirement.

## Round 6 — F-7 after CR-010

- CRR-010 classified F-7 as SDK Local Fix CR-010; IR-006 5520d355c8 passed CRR-011, 8fb0e34690. No base refresh here. Compared 90042b090a to 8fb0e34690: only SDK agent-chat.ts, two tests and a test-command change outside the archive. No server, schema, public API, compatibility, launch prompt or project guide change. Lead Radar unchanged at 2bab84a. Review basis: implementation-handoff.md IR-006, code-review-report.md CRR-010/011, FU-014, DS-F4, DR-003.
- Reuse IMP-40..43 (controller red/green, ticket module gate, packed consumer), unaffected DR-003 real-node/install/real-search checks and prior cases. API-07 Rerun: prepare only the four fixed SDK packages in scratch, verify installed identity, rerun red UI-789-02 first, then full no-shot UI including five ordinary error settles, Stop and reload. Replay late fifth response with transport capture to compare to F-7; check phone use of the shared panel. No published 0.4.0 client as proof of the repair. No new durable case planned. No provider calls.
- Execution matched the plan. The four tarballs were exported separately to avoid modifying the inherited dist and Devkit fixtures. Verified the resolved lock integrity, compiled panel bytes and packaged JS placement of the catch-up read. The previously red durable case passed, then the whole desktop file. The late fifth response produced the same attach refusal as before but recovered, and all sampled errors survived settling. Phone chat passed. No change to a repository test this round; the pending API/E2E test diff for proportional review is Lead Radar `2bab84a`.
- Carry Known Risk 6 (the native recorder may still lose a race to the read), and Known Risk 8 (a connection lost while the page still says working; FU-014). No reconnect or resend is part of CR-010. No additional finding or change to the proof required of delivery.
