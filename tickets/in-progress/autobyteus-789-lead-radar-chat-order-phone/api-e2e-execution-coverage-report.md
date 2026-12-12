# API/E2E Execution Coverage Report — autobyteus-789

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md` (this folder)
- API/E2E revision record: `api-e2e-revision-record.md`, API-REV-002, round 2 (CRR-004 pass of IR-003); prior API-REV-001 failed at 76%. Progress: `api-e2e-test-progress.md` (CET, sequence by entry; some earlier entries are estimates; use the logs for exact run times).
- No base merge. Both round-1 test commits incorporated. Earlier logs under reused names are in AutoByteus `e573930f8a`; for this round use the files below. F-1..4 rechecked first. DEC-015 controls real Tavily; DEC-018 excludes the native wakeup path; DEC-019 (SR-011) separates model adherence from AC-004.
- Deviations: API-09 and API-10u use the same 1.2.0 build repacked with COPYFILE_DISABLE=1 on macOS (FU-005). Device checks focus on Configure (AC-013); the authenticated production phone bundle covers chat and Run settings. The handset probe was interrupted at runtime handover; 85 unique cases passed across stacks; see API-11 for the remainder. The SDK and desktop preflight used separate clean clones.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e/tickets/in-progress/autobyteus-789-lead-radar-chat-order-phone/evidence/api-e2e/` (`scripts/`, `logs/`, `screenshots/`)

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`. Large/High route.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | AutoByteus `codex/autobyteus-789-api-e2e` = `42c2c678ee` (implementation), docs through `ec3f8d0e0a`, tests `99b2ee8482` then `2f53131bcc`, `3be7e2db06`, `8449f8823e`, `927801d105` | macOS 26 (Darwin 25.5), arm64, Node 22 | built `autobyteus-server-ts/dist` from a frozen install (`scripts/round2-build.sh`) | server and provider runs under `env -i` with an allowlist, HOME and TMPDIR under `/private/tmp/api789/`; no `~/.autobyteus`, no port 8000 |
| ENV-2 | Lead Radar `codex/autobyteus-789-api-e2e` = `ca6e1a3` + `b984dd5`, `f8313b9` (tests), `9ba0f15` (API-10i only) | as ENV-1 | Lead Radar 1.2.0 built from SDK tarballs packed from ENV-1 (`.local-sdk`); `release/lead-radar-1.2.0.tar.gz` | scripted model (LM Studio stand-in) on the native runtime; Tavily stand-in with a dated corpus; Codex login linked read-only into a throwaway `CODEX_HOME` |
| ENV-3 | ENV-1 + ENV-2 | as ENV-1 | Chromium (Playwright) against Studio served by `nuxt dev` through its dev proxy with the owner credential | 1440×1100 desktop page |
| ENV-4 | ENV-1 | as ENV-1 | phone bundle `build:mobile-web` served by the node at `/mobile`; headless Chrome | 390×844; paired through Phone Access on a mapped private address |
| ENV-5 | base AutoByteus `a8d348cd22` (worktree `autobyteus-789-api-e2e-base`, frozen install, server build: `scripts/api-09-base-build.sh`) then ENV-1 on the same data folder | as ENV-1 | published `lead-radar-1.1.0.tar.gz` (v1.1.0 release asset, sha256 `743d710e…3d2c`, checked), then Lead Radar 1.2.0 (ENV-2's package packed with `COPYFILE_DISABLE=1`) | scripted model, Tavily stand-in |
| ENV-6 | ENV-1 + ENV-2 | as ENV-1 | the package default runtime: Codex with the real model | Tavily stand-in (DEC-015: no Tavily test key) |
| ENV-7 | ENV-1 (927801d105) + ENV-2 | iOS 26.1 iPhone 14 Simulator and Android API 35 Pixel 7 emulator (1170×2532 @480); 390×844, Android content 390×792 | real wrappers, production phone bundle, separate paired nodes, extracted 1.2.0 and Phone Probe | synthetic required key, scripted AGY slot. XCUITest scratch copy, Android debug CDP touch actions |

## Cases

Commands start at the corresponding worktree root; `scripts/`, `logs/` and `screenshots/` in this table are under the evidence folder. Unless stated otherwise, December 12, 2026 on ENV-1. Code is unchanged between the IR-003 implementation and the listed test commits (see `logs/round2-build.log`).

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-IMP-01..14 | all | unit, integration, components | implementation-handoff.md Checks Run IMP-15..21 supersede the corresponding IMP-01..14 runs; retain the earlier checks for unchanged surfaces | ENV-1/2 | Pass (reused) | ../implementation/ir003-*.log, lead-radar-checks-ir003.log and implementation handoff | IR-003 unit and integration results, memory restore, 43 SDK tests, 254 Lead Radar tests | Only tests and ticket files since IR-003; API-18/16 recheck type effects |
| API-01 | all | web guards | `pnpm -C autobyteus-web guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | ENV-1 | Pass | `logs/API-01-web-guards.log` | `exit 0` three times | once per ticket, round 1, web production source unchanged |
| API-04 | contract 7 clean cut | gated server suites | `scripts/api-04-gated-fixtures.sh`: each gated file with the old fixture (contract 6), then with the fixture set to "7" | ENV-1 | Pass | `logs/API-04-gated-fixtures.log` | with "6": `host exited 92 … Unsupported ui.frontendSdkContractVersion`; with "7": `Tests  2 passed (2)`, `1 passed (1)` | round 1 fixtures committed in `7bc072f712`; same contract and standalone bootstrap |
| API-05 | UC-004..010, UC-015, AC-005/010/014 | app stream and read routes incl. phone, native runtime | `scripts/server-e2e-file.sh tests/e2e/applications/application-agent-conversation.e2e.test.ts` | ENV-1 | Pass 8/8 | logs/API-05-conversation-r2-final.log | CONV-06 pages 53, 100; CONV-03 three TURN_STARTED/ERROR pairs; CONV-08 two model requests | F-2/F-4 resolved. Also tool events, foreign binding refusals, phone interrupt and reopen, restart with memory. See API-13 for DEC-018. |
| API-05c | UC-005/016, AC-014 | failed Codex turn | `RUN_CODEX_E2E=1 scripts/server-e2e-file.sh tests/e2e/applications/application-agent-conversation-codex-failure.e2e.test.ts` | ENV-1 synthetic invalid login | Pass 1/1 | logs/API-05c-codex-failed-turn-app-stream.log | CONV-C01 TURN_STARTED, ERROR; 401 | No trailing end, read at ERROR contains TURN_FAILURE, idle shutdown after FAILED. First attempt met a concurrent journal write; wait for committed terminal row. |
| API-06 | UC-001..013, UC-016, AC-001..002/005..010 | worker and application | `scripts/lead-radar-suites.sh tests/e2e/lead-radar.e2e.test.ts` | ENV-2 | Pass 24/24 | logs/API-06-lead-radar-real-node.log | API-17 and API-789-01..09; 24 passed | F-1 resolved; fast first turn, dates, source checks, queued message, tool changes, restart, key byte search |
| API-07 | UC-002/004..009/012, AC-002/003/005/006/009 | UI and panel on real node | `SHOTS=… KEEP=1 scripts/lead-radar-suites.sh tests/e2e/lead-radar.ui.e2e.test.ts` | ENV-3 | Pass 8/8 | logs/API-07-lead-radar-ui.log, screenshots/API-07/ | UI-789-01-03-working.png activity bar; 06b-failed-turns.png error lines | Sentence, ages, history, steps, Show, re-rank, rewrite, Stop, reload. Five failed turns retained their reasons through settle (risk 6 sampled, not timing guarantee). Vite invalidated optimized deps after install in run 1 (API-07-lead-radar-ui-run1-vite-reoptimize.log); warm rerun. |
| API-08 | UC-013, AC-012 | delete | `scripts/lead-radar-suites.sh tests/e2e/search-deletion.e2e.test.ts` | ENV-2 | Pass 7/7 | logs/API-08-search-deletion.log | API-80-02 and API-789-10; 7 passed | F-1 resolved incl. failed searches; delete after chat or during work |
| API-09 | UC-011, AC-011 | real 1.1.0 migration, native | `RELEASE_FILE=/private/tmp/api789/lr120-nometa/lead-radar-1.2.0.tar.gz scripts/lead-radar-suites.sh tests/e2e/upgrade-from-1.1.0.e2e.test.ts` | ENV-5 | Pass | logs/API-09-upgrade-from-1.1.0.log, API-09-base-build.log | original system prompt false, Another order true, rank_leads | F-3 resolved; contract 6 not loaded; old target, order, drafts and chat kept after upgrade |
| API-10 | UC-003/005/012/015, AC-003/004/006/007 | real Codex | `scripts/api-10-live-codex.sh`; round 1 also CHAT=oldest first | ENV-6 | Pass | logs/API-10-live-codex-chat-r2.log, API-10-live-codex-oldest-first.log | leads before the chat: scores 10,8,7 aged 12,40,230 days; rank_leads and rewrite_drafts SUCCEEDED, two sentences with disclosure | Dated corpus includes 400-day indieAsk (lr0003), contrary to round 1's report: fifth matching discussion item, max 8; stub filters domain, not time. Not delivered. Find more tried month searches; no new posts in fixed corpus, honest reply. |
| API-10-fail | UC-016 | Codex first turn | `CODEX_AUTH=<synthetic invalid login> INSPECT=1 CHAT="" scripts/api-10-live-codex.sh` | ENV-6 | Pass | logs/API-10-codex-failed-turn-badauth.log | 401, run_failed, TURN_FAILURE, RUN_TERMINATED | Unsupported model alone refused at readiness, not a failed turn |
| API-10u | UC-011, AC-011 | real Codex resume | `scripts/api-10u-live-codex-upgrade.sh` | ENV-5+6 | Pass | logs/API-10u-live-codex-upgrade.log | the same run reopened: true; model quotes “Another order”; rank_leads | New instructions and tools, remembered old leads. No dates in that search, no order change. |
| API-11a | UC-014, UC-017, AC-013 (preview), AC-015 | phone bundle | `scripts/phone-probe.sh build`; `scripts/phone-probe.sh --cases=MSP-07,MSP-13,MSP-59..MSP-74,MSP-781-1..8`; after the rewrite `--cases=MSP-781-3,MSP-781-4` | ENV-4 | Pass | `logs/API-11-build-mobile-web.log`, `logs/API-11a-stale-phone-cases.log`, `logs/API-11a-msp-781-3-4-rewritten.log`, `screenshots/API-11a/` | first run `MSP-781-3 Fail: locator.fill: Timeout` (`#mobile-app-setting-greeting`); after: `MSP-781-3 Pass`, `MSP-781-4 Pass`, `mobile-shell probe: Pass` | 24/26 at first; MSP-781-3 rewritten to the sheet row (toggle, input, Done, the row's value; the key row: value "Not set", lock, nothing to tap). MSP-781-4 depended on it |
| API-02 | UC-014/017, AC-015 | Nuxt | scripts/api-02-web-nuxt.sh | ENV-1 | Pass | logs/API-02-web-test-nuxt.log | 887 files, 7037 passed; 1 file, 3 tests skipped | whole suite, two workers |
| API-03 | all framework | server E2E | scripts/api-03-server.sh, pnpm test:e2e (root), env -i | 8449f8823e | Pass | logs/API-03-{excerpt,full}.log | 713 passed, 979 skipped, 156 files passed, 200 skipped; 2439 s | one file at a time, provider gates separate |
| API-11p | AC-005 | Lead Radar on paired phone | SHOTS=… scripts/lead-radar-suites.sh tests/e2e/lead-radar.phone.e2e.test.ts | ENV-4+2 | Pass | logs/API-11p-lead-radar-phone.log, screenshots/API-11p | PHONE-789-01-03..08: half, tall, reply, Show peek, rerank, closed | Full width 462 px half, 68 px peek, no overflow. First two runs supplied too few scripted drafts for qualifying leads, fixed. |
| API-11c | AC-013 | phone bundle, two applications | scripts/phone-probe.sh --cases=MSP-789-1,MSP-789-2 | ENV-4 | Pass | logs/API-11c-msp-789-cases.log, API-11c-msp-789-facts.json, screenshots/API-11c | All 9 → 7 of 9, focused field, 30 refused at Maximum leads, owner reads saved values | Phone Radar uses Lead Radar fields, plus Phone Probe. 390 and 360 widths. |
| API-11 | AC-013/015 | phone bundle, whole probe | bash scripts/phone-probe.sh; then --cases per send, apps, stream logs with new --output-dir for each | ENV-4 | Next Round (partial) | logs/API-11-whole-phone-probe.log, API-11-first-59.json, API-11-{send,apps,stream}.log, API-11-progress.json, API-11-remaining.log, screenshots/API-11 | 59 before runtime handover (MSP-84 interrupted), then 5+10+11 passed, zero unknown browser errors; live-only MSP-98,106,107 skipped by runner | 85/151 default IDs complete; 66 remaining after F-6 review at safe load, not a whole-suite pass. Resume with --cases from last line of API-11-remaining.log (api-11-remaining.mjs applied to four logs, minus live gates) |
| API-12 | AC-013 | actual wrappers | scripts/api-12-node.mjs + api-12-ios.sh with api-12-ios.swift tests testPair/testLead/testOther; api-12-android.{sh,mjs}; restart same data with --readback (Android 61582, iOS 61584) | ENV-7 | Pass | logs/API-12-{android-build,android,ios,readback}.log, screenshots/API-12 | Both: labels and help, locked key, choice sheet and 9 site sheet, focused input, Save appears after edits, second app. Android: 30 refused at field, 10 saved. Persisted Professional, Ryan, 7 sites Android / 8 iOS | XCUITest switched from button to generic AX label after two selector misses, Android WebView lacks Playwright Browser.setDownloadBehavior so used CDP. iOS immediate return view can show prior app hint (FU-008); independent GET confirms save |
| API-13 | Known Risk 1 | real Claude vs native | RUN_CLAUDE_E2E=1 scripts/server-e2e-file.sh tests/e2e/applications/application-agent-conversation-claude-background-task.e2e.test.ts | ENV-1 isolated HOME and CLAUDE_CONFIG_DIR, vault | Pass | logs/API-13-claude.log, API-13-native-bgt-01-standalone.log, API-13-base-app-bound-notice-probe.log, API-05-conv08-diagnose*.log | CONV-C02 Bash run_in_background true; false/ATTACHED, autonomous turn returns marker, terminal journal. BGT-01 standalone wakes | Native CONV-08 idle check false then true, but no automatic notice turn: materialized on native app-bound runs, pre-existing; outside Lead Radar’s supported scenarios; accepted by DEC-018; FU-007. Native adds run_bash (API-10n-tools.log); if used in background the work stays open until another message or Stop |
| API-14 | AC-014, QR-004 | SDK verify | scripts/api-14-sdk-release-checks.sh /private/tmp/api789/sdk-clean, then scripts/api-14-packed.sh | fresh git clone --no-local 3be7e2db06, isolated HOME | Pass locally | logs/API-14-excerpt.log, API-14-clean.log, API-14-packed2.log, API-14-branch.log | two npm versions × 11 workflow checks, frozen install; contracts 15, frontend 43, backend 10, Devkit 102, release 13; consistent versions; starter installed/packed/validated with npm + pnpm 10.28.2, 11.29.1 and 12.29.0, four npm dry runs | First clone 99b2ee8482 Devkit pack test expected 6 in UI and backend (API-14-sdk-verify.log): updated both to 7, 2f53131bcc. Local Corepack 0.34 looked for pnpm.cjs instead of pnpm.mjs outside workspace. Reused cache also failed with 0.37. Separate pnpm 10 bin as in CI and fresh 0.37 cache fixed it. gh run list returned no branch verify yet: Delivery check before publishing; no real registry write, token or provenance tested |
| API-15 | build | desktop macOS unsigned | bash scripts/api-15-fresh-start-desktop.sh <new clone> | macOS ARM64 | Next Round | logs/API-15-preflight.log | Clone only, no install or build | Shared load above TESTING.md limit (48 vs 20 at handback preflight); run on corrected build after F-6 review. Signing and other platforms Not Tested (release runners) |
| API-16 | QR-004, UC-016 | built-in pack/validate and LR fresh start | bash scripts/api-16-apps-fresh-start.sh "$PWD" f8313b9 lr and builtin | ENV-1, fresh LR clone + .local-sdk tarballs from API-14 (same SHA as build) | Pass with local SDK | logs/API-16-lr.log, API-16-builtin.log | 254 passed, 41 skipped (gated suites separately); package valid, no secret-like value in 115 files; SHA OK, raw tar includes LICENSE and one app directory, no AppleDouble; 3 built-ins valid | COPYFILE_DISABLE=1 on macOS (FU-005). Publication step must replace local dependencies, then run CI against published packages |
| API-17 | AC-014 | guide | read docs/custom-application-development.md against contract 7, server and SDK READMEs | ENV-1 | Pass | logs/API-17-docs.log | Turn ends, paging, HISTORY_PAGE_EXPIRED, panel send and stop, reopen, idle shutdown | Delivery sync: server application_communication_model.md:45–52 ERROR is sole failure end; three SDK READMEs omit tool events (contracts:119); guide ended includes FAILED, RUN_FAILED also emitted for failed turns |
| API-14e | CLI, real host | Devkit engine configuration | node --test --test-concurrency=1 tests/application-config-{export,command,terminal,lock-wait}.test.mjs in autobyteus-application-devkit | built ENV-1 | Pass after test fixes | logs/API-14e-engine.log, API-14e-pty-control.log, API-14e-engine-rerun.log | First run 30/33 incl. 5 unaffected export/lock; 28/28 command and terminal rerun | Two linked failures in command from signed-out AGY; added scripted fixture to both host starters (terminal already used the fix during first run). PTY control reproduced macOS EIO writing zero bytes after CLI exit: now wait-only steps send nothing. |
| API-10s | AC-005, runtime not signed in | phone, real Codex | copy scripts/API-10s-signed-out.e2e.test.ts into LR tests/e2e for lead-radar-suites.sh; SHOTS set, RELEASE_FILE API-16 1.2.0 | ENV-4 + Codex gpt-6.1-terra | Pass | logs/API-10s.log, screenshots/API-10s/API-10s-refusal.png | Complete 6-lead search, move slot to native for new work, remove only login symlink under test HOME, restart; old search chat reports “Codex App Server isn't signed in” and where to sign in | leads unchanged |
| API-10i | UC-003, AC-004 | instructions | LR: npm test -- tests/agent-instructions.test.ts --maxWorkers=1; tar -xOf 1.2.0 agent.md | ENV-2, 9ba0f15 | Pass | logs/API-10i.log | Both age rules, manifest package digest f15e8594… | No output filter; DEC-019 |
| API-10n | UC-003/005/007/012, AC-003/004/005/007 | native live tool selection and replies | command below | ENV-1+2, real gpt-5.4-mini, controlled Tavily | Fail F-6; AC-004 Pass | logs/API-10n-{excerpt,incomplete,repeat,with-today,question,reverse,transport,tools}.log | reverse: lines 88–109 inputs and empty completions, 161–165 unchanged results, 170–175 diagnostic control. question: output 9 nonempty, 10 and 11 empty. First input ageRule true, tool response contains 2025-11-07 | One initial search incomplete, four complete. The model included lr0003 in all five, not an app failure per DEC-019. Diagnostic-only replays, not a product fix |
| API-18 | regression | typechecks and tracked contract dist | pnpm check:contract-dist; pnpm -C autobyteus-server-ts typecheck; LR npm run typecheck | ENV-1, f8313b9 | Pass | logs/API-18-types.log, API-18-lr-typecheck.log | 3 tracked packages, 0 prod errors, same server test baseline 869/283; LR exit=0 | Current test code |

### API-10n reproduction

From the AB worktree with its built server and the adjacent LR worktree (SDK packages built, LR dependencies installed), put the API-16 tarball in the indicated test-only directory. Use a fresh temporary HOME and TMPDIR. No app or user key is read from the environment: the resolver uses the read-only test vault, the test node stores a synthetic application secret. The live gate spends model usage.

```bash
R=/private/tmp/api789/native
mkdir -p "$R/home" "$R/tmp"
# LR release path: /private/tmp/api789/lr-fresh/release/lead-radar-1.2.0.tar.gz
env -i PATH="$PATH" HOME="$R/home" TMPDIR="$R/tmp" LANG=en_US.UTF-8 \
  AUTOBYTEUS_TEST_VAULT="$HOME/.autobyteus-test/vault" RUN_LIVE_PROVIDER_TESTS=1 \
  node tickets/in-progress/autobyteus-789-lead-radar-chat-order-phone/evidence/api-e2e/scripts/api-10n-real-model.mjs --reverse
```

- The adapter runs LR’s `tests/e2e/live/live-full-run.ts` with the native runtime, real release, synthetic public-post corpus, and an isolated, ephemeral LM Studio-compatible catalog backed by OpenAI (the only installed local LLM is 32 GB). It forwards native messages and tools and returns the original stream. No fixture specifies the answer. The first adapter setting, low effort, returned HTTP 400; the provider required none on this protocol (transport log). All five model samples used none. Judge behavior from the outputs, not the exit code.
- No flag: two runs (incomplete and repeat); `--with-today`: user includes the date; `--question`: asks why, then best fit and rewrite; `--reverse`: oldest first and rewrite, then an isolated replay after teardown. Diagnostics were added incrementally: first input, user boundaries, then stream finish/size counts and the replay. Only the replay changes any text; it cannot change the observed search.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-06 (API-789-01), API-07 (UI-789-01), API-10 | Proven | — |
| AC-002 | Yes | API-06 (API-789-02), API-07 (UI-789-01 ages, "Date unknown"), API-10 (dates delivered) | Proven for the stand-in; real Tavily: open, waiting for DEC-009 (DEC-015) | Only the founder's Tavily key can run the real posts search; DEC-015 says report it as open, not as a pass, failure or accepted risk |
| AC-003 | Yes | API-06 (API-789-06), API-07 (UI-789-01 live re-rank), API-10, API-10n question/reverse | Not Proven across runtimes | Codex, scripted ranking and page update pass. Native F-6: no action on a requested change of order |
| AC-004 | No | API-10i, API-10n, API-10, API-06 | Proven (DEC-019) | Instructions and dated input verified. No app filter: native gpt-5.4-mini delivered the 400-day post, including with today supplied. Codex omitted it. No model-compliance guarantee |
| AC-005 | Yes | API-06, API-07, API-11p, API-05, API-05c, API-10s | Proven on desktop and paired phone | Failure line retained through settle on all five sampled native failures |
| AC-006 | Yes | API-06 (API-789-04), API-07 (UI-789-01), API-10 | Proven | — |
| AC-007 | Yes | API-06 (API-789-05), API-07 (UI-789-01), API-10, API-10n | Not Proven across runtimes | Scripted and Codex pass. On live native F-6 the request did not change the draft |
| AC-008 | Yes | API-06 (API-789-07 and API-17) | Proven | F-1 resolved |
| AC-009 | Yes | API-06 (API-789-08), API-07 (UI-789-01 Stop), API-05 (CONV-04) | Proven | — |
| AC-010 | Yes | API-06 (API-789-09), API-05 (CONV-07) | Proven | — |
| AC-011 | Yes | API-09 native + API-10u real Codex | Proven | F-3 resolved |
| AC-012 | Yes | API-08 including API-80-02 | Proven | F-1 resolved |
| AC-013 | Yes | API-11c, API-12 | Proven | Two apps on each device; 390 and 360 label bounds in preview |
| AC-014 | Yes | API-05/05c, API-07, API-11p, API-14 and API-17 | Proven | SDK panel used by Lead Radar; app isolation via separate probe, pagination fixed; live errors and guide checked |
| AC-015 | Yes | API-06/07/08, API-11a, API-11 initial 59 (screenshots/API-11) | Direct cases pass | MSP-07 New Run, MSP-61 stopped edit/save, MSP-63..65 disabled live then stopped; remaining broad regressions Next Round; AC-015 actions exercised |

## Validation Confidence Scorecard (Mandatory)

Repository basis: implementation evidence, API-01/03/04/05/06/08, SDK and type checks. The final column includes broader real-use evidence, not just successful commands.

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 80% | 50% | Native questions and Codex actions work; actual user commands on native failed | F-6 contradicts AC-003/007 | Rerun both runtimes after correction |
| Changed-boundary execution directness | 90% | 97% | Real worker, bindings, model input and streaming output, owner and phone credentials | only representative workloads | additional models |
| Cross-boundary integration realism and mock gap | 85% | 96% | Live models, real node and 1.1.0 upgrade; dated posts controlled | one native model and protocol, model variability | other native model |
| Environment, configuration, identity, and fixture fidelity | 90% | 90% | Isolated nodes, auth loss, fresh SDK checks, devices | desktop build pending, local SDK tarballs | API-15, release CI |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 96% | Fast first turn, failed turns, idle check, stop, delete, restart and same-run resume | settle timing sampled | repeat under usual workloads |
| User-surface, browser, and desktop-shell confidence | 75% | 90% | Chromium, production phone bundle and wrappers | F-6 exposed on live API, scripted UI exercises action rendering separately | paired live action on corrected agent |
| Durable regression coverage quality and relevance | 90% | 90% | Real cursor, negative, phone, prompt and baseline test changes, full server and Nuxt | phone suite partial; live adherence judged | remaining API-11; guard turn boundaries after correction |

- Overall post-repository: 86% (600/7 rounded). Final: 87% (609/7). Fail: F-6 is material regardless of the average.
- DEC-015 real Tavily coverage (founder key, open), DEC-018 out-of-scope notice and per-model adherence under DEC-019 are not scored as gaps.

## Broader Validation Decision (Mandatory)

- Required: observed streaming, UI state, migrations, runtime restoration and cross-process events cannot be established by component tests or scripted calls alone. API-07/09/10/11p/11c/13 exercised live boundaries. AC-013 also requires both device wrappers; the renderer proof does not cover them. No desktop shell behavior changed. API-10n materially changed the decision: model input and output distinguish model silence from event loss. Desktop packaging still needs API-15.

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: migration 002 (Lead Radar: `target` → `request`, chat columns); the framework's bindings and histories are used directly
- Representative existing data used: a search made by the published 1.1.0 on the base node, and that node's data folder (API-09)
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving it: API-09 (the old search reads as 1.2.0 with `request: "cal.com"`, its order, drafts and conversation)
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: no older production data beyond 1.1.0 sampled; F-3 resolved on both runtimes

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`. API-09 proves the approved upgrade path (AC-011), not a compatibility branch.

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | Notes |
| --- | --- | --- | --- |
| AB `autobyteus-server-ts/tests/e2e/shutdown/busy-application-terminate-fixture.mjs`, `native-standalone-host-fixture.mjs`, `tests/e2e/runtime/fixtures/deepseek-harness-standalone-host-fixture.mjs` | Updated | API-04 | contract "7" (`7bc072f712`) |
| AB `autobyteus-server-ts/tests/e2e/applications/application-agent-conversation.e2e.test.ts` | Added | API-05 | CONV-01..08 incl. new ERROR semantics and background idle check |
| AB `autobyteus-web/tests/e2e/mobile-applications-781-cases.mjs` | Updated | API-11a | MSP-781-3 to the sheet row |
| Lead Radar `tests/e2e/lead-radar.e2e.test.ts` | Updated + Added | API-06 | 1.2.0 request, rules; API-789-01..09 |
| Lead Radar `tests/e2e/lead-radar.ui.e2e.test.ts` | Updated + Added | API-07 | API-33 rewritten, pills scoped, UI-789-01 |
| Lead Radar `tests/e2e/search-deletion.e2e.test.ts` | Updated + Added | API-08 | request; API-789-10 |
| Lead Radar `tests/e2e/upgrade-from-1.1.0.e2e.test.ts` | Added | API-09 | gated on the base server and the 1.1.0 file |
| Lead Radar `tests/e2e/live/live-full-run.ts` | Updated | API-10 | `request`; `LIVE_RUN_CHAT` chat steps |
| Lead Radar `tests/e2e/support/{harness,scripted-model,tavily-stub,corpus,studio-web}.ts` | Updated | API-06..10 | chat helpers, dates, the dev-proxy owner credential |
| AB autobyteus-server-ts/tests/e2e/applications/application-agent-conversation-{codex-failure,claude-background-task}.e2e.test.ts | Added | API-05c, API-13 | opt-in live runtime tests |
| AB autobyteus-web/tests/e2e/mobile-applications-789-cases.mjs, mobile-applications-781-cases.mjs, mobile-shell-probe.mjs | Added and wired | API-11c | 390/360 px labels, choices, help, key state, save |
| AB autobyteus-application-devkit/tests/application-devkit.test.mjs | Updated | API-14 | assert both frontend contract fields = 7 |
| Lead Radar tests/e2e/lead-radar.phone.e2e.test.ts, live/live-upgrade-run.ts | Added | API-11p, API-10u | phone chat and live upgrade |
| Lead Radar tests/e2e/lead-radar.ui.e2e.test.ts, upgrade-from-1.1.0.e2e.test.ts, live/live-full-run.ts | Updated | API-07/09/10 | five failures, assert current instructions, instrument Codex failures |
| Lead Radar `tests/agent-instructions.test.ts` | Added | API-10i | Guard both agent age rules (9ba0f15), no output filter |
| AB autobyteus-application-devkit/tests/application-config-command.test.mjs, application-config-terminal.test.mjs | Updated | API-14e | baseline fixes for standalone prerequisites and PTY |

- No durable test was removed.
- Proportional test-code review required after success.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model inference (API-05..09) | scripted OpenAI-compatible endpoint announced as LM Studio | deterministic tool calls and timing | real model behavior: API-10 and API-10n |
| Tavily | local stand-in with a dated corpus | no Tavily test key (DEC-009, DEC-015) | real dates and real search results |
| Phone | headless Chrome on the phone bundle, paired through Phone Access; real wrappers on simulators for Configure | AC-013 names the simulators | no physical device; chat and Run settings tested through production browser bundle |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| first-turn race probe (Lead Radar `tests/e2e/PROBE-…`) | Yes | removed from the tree; copy kept in `scripts/PROBE-first-turn-race.e2e.test.ts` | done |
| `LR_DEBUG_WS` browser diagnostic, `TEMP-DIAG` lines in API-05 | Yes | removed from the tests | done |
| kept test folders `/private/tmp/api789/lr/tmp/lead-radar-e2e-*`, `lead-radar-upgrade-*`, `/private/tmp/api789/unpack-check` | Yes | deleted by exact name | done |
| nodes, browsers, scripted models, stand-ins | Yes | stopped by each suite's `afterAll` / the live script's `finally` | done |
| base worktree `autobyteus-789-api-e2e-base`, `/private/tmp/api789/lr110-download`, `/private/tmp/api789/lr120-nometa` | Yes | removed after API-09 and API-10u | done |
| API-10n transport, interrupted phone scratch, isolated homes, SDK and desktop clones under /private/tmp/api789 | Yes | port closed, temporary tree removed; scripts and sanitized findings retained | done |
| API-10s probe | Yes | temporary file removed from LR, test node, browser and home cleaned; retained script under evidence | done |
| API-12 test nodes, AVD and simulator | Yes | nodes down, devices deleted; no app installed on a personal device | done |

## Prior failures

All four resolved on rerun: see API-06/08, API-05 and API-09/10u. Round 1 evidence retained in e573930f8a.

## Preliminary Classification (Fail)

**F-6 — API-10n, UC-007/012, AC-003 and AC-007. Local Fix recommended (Lead Radar implementation).** The first search ends with instructions that can be read as prohibiting further calls even in chat. This is separate from the model’s age selection.

- Expected: a completed search accepts follow-ups. For an explicit oldest-first order instead of newest-first, the agent uses rank_leads; for a shorter draft, rewrite_drafts. The user sees the action or at least an answer.
- Observed: API-10n-reverse.log. A completed search with four drafts, two accepted chat messages, both present in the model input. The output for requests 8 and 9 is `{"chars":0,"functions":[],"finish":["stop"]}` in each case. No tool or answer, no changed order or draft. In API-10n-question.log a normal question gets 422 characters, then best-fit and rewrite are silent. No evidence of the app stream discarding a generated call. In the first, incomplete search the model did attempt both tools; do not generalize to all searches.
- Cause evidence: LR `src/backend/services/search-result-service.ts:217` says “The search is complete; do not call any more tools.” This tool result is still in the resumed context (reverse lines 89, 100). `src/agents/lead-radar/agent.md:55` also says “write nothing after it.” The instructions at 59–64 require actions on follow-up. Outside the product, replaying each unmodified input returned the same empty stop; scoping just the two stop clauses to the first turn yielded search_tools for reorder and call_tool for rewrite (170–175). This is evidence for a wording problem, not proof either edit alone works or that a full corrected conversation now succeeds. No alternative reply was fed to the app.
- Rerun after correction: real native and Codex searches through completion, ask for a different order and shorter draft, verify tool selection, changed data and context; retain the age observations per DEC-019. Recheck affected prompt/tool tests. Also complete API-11 and API-15.
- F-5 withdrawn as a product finding. First input and source date are present, including in the run with today's date supplied. The founder and DEC-019 explicitly assign the model's adherence to the model. No application-side age filter or reordering requested.

## Latest Authoritative Result

- Result: **Fail, 87%, API-REV-002**. The only active product finding for failure-origin review is F-6 (AC-003/007). Prior F-1..4 resolved.
- Evidence decisions, 2026-12-12: AC-002 real Tavily open per DEC-015, founder access DEC-009 required before Lead Radar release under DEC-016; no safe key in test vault, no environment key. U-003 native notice accepted outside scope by DEC-018, FU-007. AC-004 app behavior proven under DEC-019; record observations above per model.
- Next: Code Reviewer for focused failure-origin review, not successful-test review. Large/High classification unchanged. Do not release on this result. Next Round: 66 remaining API-11 cases and API-15. Keep FU-005 macOS packing constraint and API-17 documentation notes for Delivery.
- Post-result base notice (SR-012): carry [handoff-base-update-810.md](handoff-base-update-810.md) with F-6. Round 2 evidence at `992cd115a4` predates the 810 integration; it does not prove SDK 0.4.0. The next implementation takes `c76435dee5` or newer, preserves the typed client on contract 7 and runs 810 Step 0. Recheck the SDK overlap, typed examples and starter in API/E2E.
