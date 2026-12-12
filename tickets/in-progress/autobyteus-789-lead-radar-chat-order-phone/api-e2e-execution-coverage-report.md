# API/E2E Execution Coverage Report — autobyteus-789

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md` (this folder)
- API/E2E revision record: `api-e2e-revision-record.md`, API-REV-003, round 3 (IR-004, CRR-006). Prior failures: API-REV-001 76%, API-REV-002 87%. Progress: `api-e2e-test-progress.md` (CET; use the logs for exact run times).
- Merge: SR-012, [handoff-base-update-810.md](handoff-base-update-810.md), base c76435dee5 merged in 9615304e19. Recheck F-6 first, then the boundaries shared with 810. Reuse earlier results where unchanged, and IMP-23..30 for SDK type tests, server/web baselines, server application/architecture checks, built-ins and Lead Radar unit checks including the two stop clauses. Historical logs: AB e573930f8a, 992cd115a4. Evidence decisions: DEC-015 real Tavily, DEC-018 background wakeup, DEC-019 age adherence.
- Deviations: API-09 and API-10u use the same 1.2.0 build repacked with COPYFILE_DISABLE=1 on macOS (FU-005). Device checks focus on Configure (AC-013); the authenticated production phone bundle covers chat and Run settings. The handset probe was interrupted at runtime handover and completed by groups (API-11). The SDK and desktop preflight used separate clean clones.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-789-api-e2e/tickets/in-progress/autobyteus-789-lead-radar-chat-order-phone/evidence/api-e2e/` (`scripts/`, `logs/`, `screenshots/`), committed in AB `4b99c0e345`.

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
| ENV-8 | AutoByteus `205b517820`, Lead Radar `6d7e094` (IR-004) | macOS ARM64, Node 22.23.1, pnpm 10.28.2, npm 10.9.8 | AB built server; disposable LR clone and regenerated lock with four merged local SDK tarballs still numbered 0.3.0, contract 7, **not** the published 0.3.0. SDK 0.4.0 bump/compatibility row at release. | Isolated HOME and temporary folders. Codex default with login link or gpt-5.4-mini via test vault. API-16 1.2.0 dc4f9a5d…; `LR_COPY=/private/tmp/api789/lr-fresh`. Phone bundle unchanged (only web version changed). |

## Cases

Commands start at the corresponding worktree root; `scripts/`, `logs/` and `screenshots/` in this table are under the evidence folder. Unless stated otherwise, December 12, 2026 on ENV-1. ENV-1..7 belong to the unchanged IR-003 surfaces (see `logs/round2-build.log`); ENV-8 is IR-004. Test-only changes: AB `aeb6f88677`, `d2cf0d95c4`; LR `01b4d07`. Commands in evidence use the same credentials policy and temporary paths; rebuild into fresh scratch folders before replay.

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-IMP-23..30 | SR-012, CR-008 | shared SDK/engine and apps | implementation-handoff.md IMP-23..30 | 9615304e19 and 6d7e094 | Pass (reused) | ../implementation/ir004-merge-*.log and lead-radar-checks-ir004.log | Typed calls with agent-chat, worker and stack report, server, three built-ins, LR typecheck/tests on actual packed SDK, scope of both stop clauses | Independent integration and live reruns below. No repeated broad Nuxt or server run: IR-004 changes the app’s instructions; where 810 meets this ticket, retest the hosts, workers, SDK clients and packed consumers. |
| R-IMP-01..14 | all | unit, integration, components | implementation-handoff.md Checks Run IMP-15..21 supersede the corresponding IMP-01..14 runs; retain the earlier checks for unchanged surfaces | ENV-1/2 | Pass (reused) | ../implementation/ir003-*.log, lead-radar-checks-ir003.log and implementation handoff | IR-003 unit and integration results, memory restore, 43 SDK tests, 254 Lead Radar tests | Only tests and ticket files since IR-003; API-18/16 recheck type effects |
| API-01 | all | web guards | `pnpm -C autobyteus-web guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | ENV-1 | Pass | `logs/API-01-web-guards.log` | `exit 0` three times | once per ticket, round 1, web production source unchanged |
| API-04 | contract 7 clean cut | gated server suites | `scripts/api-04-gated-fixtures.sh`: each gated file with the old fixture (contract 6), then with the fixture set to "7" | ENV-1 | Pass | `logs/API-04-gated-fixtures.log` | with "6": `host exited 92 … Unsupported ui.frontendSdkContractVersion`; with "7": `Tests  2 passed (2)`, `1 passed (1)` | round 1 fixtures committed in `7bc072f712`; same contract and standalone bootstrap |
| API-05 | UC-004..010, UC-015, AC-005/010/014 | app stream and read routes incl. phone, native runtime | `scripts/server-e2e-file.sh tests/e2e/applications/application-agent-conversation.e2e.test.ts` | ENV-1, ENV-8 | Pass 8/8 both | logs/API-05-r3.log, API-05-conversation-r2-final.log | CONV-06 pages 53, 100; CONV-03 three TURN_STARTED/ERROR pairs; CONV-08 two model requests | F-2/F-4 resolved. Also tool events, foreign binding refusals, phone interrupt and reopen, restart with memory. See API-13 for DEC-018. |
| API-05c | UC-005/016, AC-014 | failed Codex turn | `RUN_CODEX_E2E=1 scripts/server-e2e-file.sh tests/e2e/applications/application-agent-conversation-codex-failure.e2e.test.ts` | ENV-1 synthetic invalid login | Pass 1/1 | logs/API-05c-codex-failed-turn-app-stream.log | CONV-C01 TURN_STARTED, ERROR; 401 | No trailing end, read at ERROR contains TURN_FAILURE, idle shutdown after FAILED. First attempt met a concurrent journal write; wait for committed terminal row. |
| API-06 | UC-001..013, UC-016, AC-001..002/005..010 | worker and application | `scripts/lead-radar-suites.sh tests/e2e/lead-radar.e2e.test.ts` | ENV-2, ENV-8 (LR_COPY as above; RELEASE_FILE at lr-fresh/release) | Pass 24/24 both | logs/API-06-r3.log, API-06-lead-radar-real-node.log | API-17 and API-789-01..09; 24 passed | F-1 resolved; fast first turn, dates, source checks, queued message, tool changes, restart, key byte search |
| API-07 | UC-002/004..009/012, AC-002/003/005/006/009 | UI and panel on real node | `SHOTS=… KEEP=1 scripts/lead-radar-suites.sh tests/e2e/lead-radar.ui.e2e.test.ts` | ENV-3; ENV-8 -t UI-789-01 with LR_COPY and RELEASE_FILE as API-06, SHOTS, no KEEP | Pass 8/8 earlier, 1/1 selected at IR-004 | logs/API-07-r3.log (new first X rewritten, approval reset, other 3 unchanged), API-07-r3-before.log (earlier fixture targeted original first), API-07-lead-radar-ui.log, screenshots/API-07/ and API-07-r3/ | UI-789-01-03-working.png activity bar; 06b-failed-turns.png error lines | Sentence, ages, history, steps, Show, re-rank, rewrite, Stop, reload. Five failed turns retained their reasons through settle (risk 6 sampled, not timing guarantee). Vite invalidated optimized deps after install in run 1 (API-07-lead-radar-ui-run1-vite-reoptimize.log); warm rerun. |
| API-08 | UC-013, AC-012 | delete | `scripts/lead-radar-suites.sh tests/e2e/search-deletion.e2e.test.ts` | ENV-2 | Pass 7/7 | logs/API-08-search-deletion.log | API-80-02 and API-789-10; 7 passed | F-1 resolved incl. failed searches; delete after chat or during work |
| API-09 | UC-011, AC-011 | real 1.1.0 migration, native | `RELEASE_FILE=/private/tmp/api789/lr120-nometa/lead-radar-1.2.0.tar.gz scripts/lead-radar-suites.sh tests/e2e/upgrade-from-1.1.0.e2e.test.ts` | ENV-5 | Pass | logs/API-09-upgrade-from-1.1.0.log, API-09-base-build.log | original system prompt false, Another order true, rank_leads | F-3 resolved; contract 6 not loaded; old target, order, drafts and chat kept after upgrade |
| API-10 | UC-003/005/012/015, AC-003/004/006/007 | real Codex | `LR_COPY=/private/tmp/api789/lr-fresh bash scripts/api-10-live-codex.sh` | ENV-8 | Pass | logs/API-10-r3-codex.log; prior API-10-live-codex-chat-r2.log, API-10-live-codex-oldest-first.log | Five leads, four drafts, rank_leads (already newest-first), rewrite_drafts: top 266 → 154 characters with disclosure; no other draft changed | 400-day lr0003 absent. Empty follow-up submission refused, searched again then reported no new match against the fixed corpus. No key echoed. |
| API-10-fail | UC-016 | Codex first turn | `CODEX_AUTH=<synthetic invalid login> INSPECT=1 CHAT="" scripts/api-10-live-codex.sh` | ENV-6 | Pass | logs/API-10-codex-failed-turn-badauth.log | 401, run_failed, TURN_FAILURE, RUN_TERMINATED | Unsupported model alone refused at readiness, not a failed turn |
| API-10u | UC-011, AC-011 | real Codex resume | `scripts/api-10u-live-codex-upgrade.sh` | ENV-5+6 | Pass | logs/API-10u-live-codex-upgrade.log | the same run reopened: true; model quotes “Another order”; rank_leads | New instructions and tools, remembered old leads. No dates in that search, no order change. |
| API-11a | UC-014, UC-017, AC-013 (preview), AC-015 | phone bundle | `scripts/phone-probe.sh build`; `scripts/phone-probe.sh --cases=MSP-07,MSP-13,MSP-59..MSP-74,MSP-781-1..8`; after the rewrite `--cases=MSP-781-3,MSP-781-4` | ENV-4 | Pass | `logs/API-11-build-mobile-web.log`, `logs/API-11a-stale-phone-cases.log`, `logs/API-11a-msp-781-3-4-rewritten.log`, `screenshots/API-11a/` | first run `MSP-781-3 Fail: locator.fill: Timeout` (`#mobile-app-setting-greeting`); after: `MSP-781-3 Pass`, `MSP-781-4 Pass`, `mobile-shell probe: Pass` | 24/26 at first; MSP-781-3 rewritten to the sheet row (toggle, input, Done, the row's value; the key row: value "Not set", lock, nothing to tap). MSP-781-4 depended on it |
| API-02 | UC-014/017, AC-015 | Nuxt | scripts/api-02-web-nuxt.sh | ENV-1 | Pass | logs/API-02-web-test-nuxt.log | 887 files, 7037 passed; 1 file, 3 tests skipped | whole suite, two workers |
| API-03 | all framework | server E2E | scripts/api-03-server.sh, pnpm test:e2e (root), env -i | 8449f8823e | Pass | logs/API-03-{excerpt,full}.log | 713 passed, 979 skipped, 156 files passed, 200 skipped; 2439 s | one file at a time, provider gates separate |
| API-11p | AC-005 | Lead Radar on paired phone | SHOTS=… scripts/lead-radar-suites.sh tests/e2e/lead-radar.phone.e2e.test.ts | ENV-4+2 | Pass | logs/API-11p-lead-radar-phone.log, screenshots/API-11p | PHONE-789-01-03..08: half, tall, reply, Show peek, rerank, closed | Full width 462 px half, 68 px peek, no overflow. First two runs supplied too few scripted drafts for qualifying leads, fixed. |
| API-11c | AC-013 | phone bundle, two applications | scripts/phone-probe.sh --cases=MSP-789-1,MSP-789-2 | ENV-4 | Pass | logs/API-11c-msp-789-cases.log, API-11c-msp-789-facts.json, screenshots/API-11c | All 9 → 7 of 9, focused field, 30 refused at Maximum leads, owner reads saved values | Phone Radar uses Lead Radar fields, plus Phone Probe. 390 and 360 widths. |
| API-11 | AC-013/015 | phone bundle, default IDs | bash scripts/phone-probe.sh; --cases and fresh --output-dir per log, then scripts/api-11-r3-summary.py reconnect files stopped restored dual-wire viewer | ENV-4, ENV-8, web test-only aeb6f88677 | Pass 151 distinct IDs, split | logs/API-11-whole-phone-probe.log, API-11-first-59.json, API-11-{send,apps,stream}.log, API-11-progress.json, API-11-remaining.log, API-11-r3-*.log and API-11-r3-summary.json, screenshots/API-11 | 59 interrupted at MSP-84, 5+10+11 earlier; 66 remaining now pass. No unresolved browser errors. Not a single uninterrupted whole-suite pass. | No live gates MSP-98/106/107. Initial 27 and 83-5 failures and reruns below. |
| API-11 (27) | browser harness | desktop closed tasks | as above, reconnect → files | ENV-8 | Pass after warm-up | logs/API-11-r3-{reconnect,cold-nuxt,files}.log | All nine functional assertions passed; four unknown lines on 27 only: 504 Outdated Optimize Dep twice plus index.vue load and initialization errors. Vite reported two optimizer reloads. Warm case passed with zero unknown errors | TESTING.md cold Nuxt. Kept strict console checks. |
| API-11 (83-5) | baseline harness | two phones Continue vs Switch | as above, restored → dual → dual-wire | ENV-8 | Pass after test fix | logs/API-11-r3-{restored,83-diagnostic,dual,dual-wire}.log, diagnostic patch, API-11-r3-summary.json (concurrentPhones) | Playwright B resolved an unstable button, then it detached. Control only: A sent Continue at …1323; B lost the enabled picker by …1347. A real accepted Continue can beat B’s actionability check. | TESTING.md rule 9 baseline fix: stage both real outgoing frames, release unchanged in both orders. In each: one accepted, one already_continued, exactly one provider continuation and neither card actionable. Last-sample feedback difference: FU-009. |
| API-12 | AC-013 | actual wrappers | scripts/api-12-node.mjs + api-12-ios.sh with api-12-ios.swift tests testPair/testLead/testOther; api-12-android.{sh,mjs}; restart same data with --readback (Android 61582, iOS 61584) | ENV-7 | Pass | logs/API-12-{android-build,android,ios,readback}.log, screenshots/API-12 | Both: labels and help, locked key, choice sheet and 9 site sheet, focused input, Save appears after edits, second app. Android: 30 refused at field, 10 saved. Persisted Professional, Ryan, 7 sites Android / 8 iOS | XCUITest switched from button to generic AX label after two selector misses, Android WebView lacks Playwright Browser.setDownloadBehavior so used CDP. iOS immediate return view can show prior app hint (FU-008); independent GET confirms save |
| API-13 | Known Risk 1 | real Claude vs native | RUN_CLAUDE_E2E=1 scripts/server-e2e-file.sh tests/e2e/applications/application-agent-conversation-claude-background-task.e2e.test.ts | ENV-1 isolated HOME and CLAUDE_CONFIG_DIR, vault | Pass | logs/API-13-claude.log, API-13-native-bgt-01-standalone.log, API-13-base-app-bound-notice-probe.log, API-05-conv08-diagnose*.log | CONV-C02 Bash run_in_background true; false/ATTACHED, autonomous turn returns marker, terminal journal. BGT-01 standalone wakes | Native CONV-08 idle check false then true, but no automatic notice turn: materialized on native app-bound runs, pre-existing; outside Lead Radar’s supported scenarios; accepted by DEC-018; FU-007. Native adds run_bash (API-10n-tools.log); if used in background the work stays open until another message or Stop |
| API-14 | AC-014, QR-004 | SDK verify | scripts/api-14-sdk-release-checks.sh /private/tmp/api789/sdk-clean publish-test then remaining steps individually in job order (commands in log) | ENV-8 fresh clone --no-local --depth 1, isolated HOME, pnpm 10.28.2 installed with npm; child/network concurrency 1/4 | Pass locally | logs/API-14-r3{,-excerpt,-branch}.log | npm 10.9.8 + 11.21.3 × 11 checks; frozen install; 15 contracts, 43 frontend, 14 backend, 116 Devkit, 13 release tests; consistent versions. Starter with npm and pnpm 10.28.2, 11.29.1, 12.29.0, four npm dry runs | No branch verify run returned. Actual publication, tags and signing Not Tested (release jobs). Delivery must confirm verification on the release revision. Round 2 6→7 test update and Corepack workaround in API-REV-002 and logs/API-14-{clean,packed2,excerpt}.log. |
| API-15 | build | desktop macOS unsigned | bash scripts/api-15-fresh-start-desktop.sh /private/tmp/api789/desktop | fresh git clone --no-local --depth 1 at 205b517820, isolated HOME | Pass locally | logs/API-15-r3.log, API-15-r3-excerpt.log | Hygiene and licensing before install. Tracked contract dist only. Frozen install, unsigned build, 401514159-byte dmg, both Prisma binaries, both helpers and “ok: node-pty spawn probe” | No signing, notarization or other operating systems (Not Tested; release runners). |
| API-16 | QR-004, UC-016 | built-ins and LR fresh start | bash scripts/api-16-r3.sh after packing merged SDK; earlier scripts/api-16-apps-fresh-start.sh | ENV-8 and IMP-27/29 | Pass locally | logs/API-16-r3.log, API-16-lr.log, API-16-builtin.log | Four tarballs including contracts override, frozen scratch install (npm ci), release, validate, digest and secrets checks | COPYFILE_DISABLE=1 on macOS (FU-005). Release must replace local dependencies, then run CI against published packages. |
| API-17 | AC-014 | guide | read docs/custom-application-development.md against contract 7, server and SDK READMEs | ENV-1 | Pass | logs/API-17-docs.log | Turn ends, paging, HISTORY_PAGE_EXPIRED, panel send and stop, reopen, idle shutdown | Delivery sync: server application_communication_model.md:45–52 ERROR is sole failure end; three SDK READMEs omit tool events (contracts:119); guide ended includes FAILED, RUN_FAILED also emitted for failed turns |
| API-14e | CLI, real host | Devkit engine configuration | node --test --test-concurrency=1 tests/application-config-{export,command,terminal,lock-wait}.test.mjs in autobyteus-application-devkit | built ENV-1, ENV-8 | Pass 33/33 merged | logs/API-14e-r3.log, API-14e-engine.log, API-14e-pty-control.log, API-14e-engine-rerun.log | First run 30/33 incl. 5 unaffected export/lock; 28/28 command and terminal rerun | Two linked failures in command from signed-out AGY; added scripted fixture to both host starters (terminal already used the fix during first run). PTY control reproduced macOS EIO writing zero bytes after CLI exit: now wait-only steps send nothing. |
| API-10s | AC-005, runtime not signed in | phone, real Codex | copy scripts/API-10s-signed-out.e2e.test.ts into LR tests/e2e for lead-radar-suites.sh; SHOTS set, RELEASE_FILE API-16 1.2.0 | ENV-4 + Codex gpt-6.1-terra | Pass | logs/API-10s.log, screenshots/API-10s/API-10s-refusal.png | Complete 6-lead search, move slot to native for new work, remove only login symlink under test HOME, restart; old search chat reports “Codex App Server isn't signed in” and where to sign in | leads unchanged |
| API-10i | UC-003, AC-004 | instructions | LR: npm test -- tests/agent-instructions.test.ts --maxWorkers=1; tar -xOf 1.2.0 agent.md | ENV-2, 9ba0f15 | Pass | logs/API-10i.log | Both age rules, manifest package digest f15e8594… | No output filter; DEC-019 |
| API-10n | UC-003/005/007/012, AC-003/004/005/007 | native live tool selection and replies | command below | ENV-8, real gpt-5.4-mini, controlled Tavily | Pass F-6 resolved | logs/API-10n-r3-{reverse,question}.log | reverse: input flags true and 2025-11-07 (29), tool responses, lines 211–218: rank_leads corrected its argument then changed order, rewrite accepted. Question lines 322–336: answered, called both tools; top draft 218 → 124 characters, others unchanged | Age observations below. The reverse log truncates drafts at 160 characters: same prefix, not counted as a text change. Question captured full drafts. Compare the lr0003 URL even when its date is missing. No diagnostic replay. |
| API-18 | regression | typechecks and gates | pnpm check:contract-dist; pnpm -C autobyteus-server-ts typecheck; LR npm run typecheck; python3 scripts/check_repository_artifact_hygiene.py and python3 scripts/check_licensing.py | ENV-8 with new tests and staged evidence | Pass | logs/API-18-types-r3.log, API-18-lr-r3.log, API-18-r3-{setup,gates}.log | 3 tracked dist packages, 0 server production errors, tests 860/278 at existing baseline, LR both programs clean, hygiene and licensing passed | Web type gate in API-15 (0 production, 85 test errors in 35 files at baseline). |
| API-19a | SR-012, AC-014 | packed typed examples & starters | bash scripts/api-19-starters.sh | ENV-8 | Pass | logs/API-19-starters.log, API-19-engine-discovery.log | New starter, guide handler/typed query + chat and two negative type expectations, 3/3 tests. Both starter generations build, package and standalone validate on 7, reject 6 | Automatic engine discovery found beta.6 (rejects 7); pin built server via --autobyteus. Existing projects must update SDK, engine and declaration. |
| API-19b | SR-012, AC-009/014 | standalone built server | bash scripts/server-e2e-file.sh tests/e2e/applications/standalone-application-configuration.e2e.test.ts --reporter=verbose | ENV-8, scripted AGY | Pass 2/2 | logs/API-19-host-r3.log | API-27 defaults and API-19: started through backend, first hello/reply, attached reopen, held turn working, interrupted and back to idle, not ended | Ended and restarted history covered on Studio by API-05. |

### API-10n reproduction

From the AB worktree with its built server and the API-16 scratch LR clone, run `--reverse`, then `bash scripts/api-10-r3-full-drafts.sh` to remove only truncation in the disposable harness, then `--question` and API-10. Use a fresh temporary HOME and TMPDIR. No app or user key is read from the environment: the resolver uses the read-only test vault, the test node stores a synthetic application secret. The live gate spends model usage.

```bash
R=/private/tmp/api789/native
mkdir -p "$R/home" "$R/tmp"
# LR release path: /private/tmp/api789/lr-fresh/release/lead-radar-1.2.0.tar.gz
env -i PATH="$PATH" HOME="$R/home" TMPDIR="$R/tmp" LANG=en_US.UTF-8 \
  AUTOBYTEUS_TEST_VAULT="$HOME/.autobyteus-test/vault" RUN_LIVE_PROVIDER_TESTS=1 \
  node tickets/in-progress/autobyteus-789-lead-radar-chat-order-phone/evidence/api-e2e/scripts/api-10n-real-model.mjs --reverse
```

- The adapter runs LR’s `tests/e2e/live/live-full-run.ts` with the native runtime, real release, synthetic public-post corpus, and an isolated, ephemeral LM Studio-compatible catalog backed by OpenAI (the only installed local LLM is 32 GB). It forwards native messages and tools and returns the original stream. No fixture specifies the answer. The first adapter setting, low effort, returned HTTP 400; the provider required none on this protocol (transport log). All completed provider probes used none. Judge behavior from the outputs, not the exit code.
- In round 3 the first input has both age rules and the stop instruction scoped to that turn. Synthetic dates reach the model. In reverse it included lr0003 (400 days), and placed the 230-day result before the 400-day result despite the oldest-first request. The app applied the agent’s order exactly. In question it **also included lr0003**, but without its date: compare tool input line 126, submitted date list at 149 (no 2025-11-07), and saved `postedAt: null`. It kept the best-fit order. The app displays what the agent returned (REQ-003); Codex omitted the URL entirely. The initial 12- and 40-day results led both lists. No silent follow-up. Neither these runs nor Codex establish guaranteed model adherence.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-06 (API-789-01), API-07 (UI-789-01), API-10 | Proven | — |
| AC-002 | Yes | API-06 (API-789-02), API-07 (UI-789-01 ages, "Date unknown"), API-10 (dates delivered) | Proven for the stand-in; real Tavily: open, waiting for DEC-009 (DEC-015) | Only the founder's Tavily key can run the real posts search; DEC-015 says report it as open, not as a pass, failure or accepted risk |
| AC-003 | Yes | API-06 (API-789-06), API-07 (UI-789-01 live re-rank), API-10, API-10n question/reverse | Proven | Best-fit request exercised; reverse showed a real order change; one imperfect date ordering by the model as noted above |
| AC-004 | No | API-10i, API-10n, API-10, API-06 | Proven (DEC-019) | Instructions and dated input verified. No app filter: native gpt-5.4-mini delivered the 400-day post, including with today supplied. Codex omitted it. No model-compliance guarantee |
| AC-005 | Yes | API-06, API-07, API-11p, API-05, API-05c, API-10s | Proven on desktop and paired phone | Failure line retained through settle on all five sampled native failures |
| AC-006 | Yes | API-06 (API-789-04), API-07 (UI-789-01), API-10 | Proven | — |
| AC-007 | Yes | API-06 (API-789-05), API-07 (UI-789-01), API-10, API-10n question | Proven | Top text shortened on both runtimes, other drafts unchanged. Decisions checked via real node. |
| AC-008 | Yes | API-06 (API-789-07 and API-17) | Proven | F-1 resolved |
| AC-009 | Yes | API-06 (API-789-08), API-07 (UI-789-01 Stop), API-05 (CONV-04) | Proven | — |
| AC-010 | Yes | API-06 (API-789-09), API-05 (CONV-07) | Proven | — |
| AC-011 | Yes | API-09 native + API-10u real Codex | Proven | F-3 resolved |
| AC-012 | Yes | API-08 including API-80-02 | Proven | F-1 resolved |
| AC-013 | Yes | API-11c, API-12 | Proven | Two apps on each device; 390 and 360 label bounds in preview |
| AC-014 | Yes | API-05/05c, API-07, API-11p, API-14, API-17 and API-19 | Proven | SDK panel used by Lead Radar; app isolation via separate probe, pagination fixed; live errors and guide checked |
| AC-015 | Yes | API-06/07/08, API-11a, API-11 initial 59 (screenshots/API-11) | Proven | MSP-07 New Run, MSP-61 stopped edit/save, MSP-63..65 disabled live then stopped. API-11 full default ID coverage across linked groups |

## Validation Confidence Scorecard (Mandatory)

Repository basis: implementation evidence, API-01/03/04/05/06/08, SDK and type checks. The final column includes broader real-use evidence, not just successful commands.

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 95% | All critical in-scope criteria directly exercised; prompt-only correction needed actual live follow-ups, now answered and acted on | results depend on model choices beyond the app contract | extra runtime samples |
| Changed-boundary execution directness | 93% | 98% | Same conversation through worker, real HTTP routes in two hosts, stream, model and persisted read; paired phone isolation | representative histories, not every ordering | longer real histories |
| Cross-boundary integration realism and mock gap | 86% | 96% | Live native and Codex supplement controlled inputs, real node and 1.1.0 upgrade | native inference uses compatible transport; synthetic public posts | another native transport |
| Environment, configuration, identity, and fixture fidelity | 90% | 96% | Isolated homes, auth loss, fresh SDK consumers including both contract refusals, clean desktop and wrappers | no release credentials or published 0.4.0 locally | release jobs and published consumer |
| Failure, edge-case, lifecycle, and recovery evidence | 94% | 96% | Fast first turn, failed turns and settle, idle shutdown, stop, delete, restart and same-run resume | settle timing sampled | longer-running sampled failures |
| User-surface, browser, and desktop-shell confidence | 80% | 95% | Live UI updates and exact changed card in Chromium, production phone bundle, iOS/Android wrappers for Configure, packaged terminal spawned | devices emulated, no physical handsets; live model and rendered cases separate | physical device smoke |
| Durable regression coverage quality and relevance | 95% | 96% | Stale fixtures corrected, real cursor and route tests, order-dependent rewrite and phone race assertions, all 151 default phone IDs, broad server and Nuxt results reused | split probe sessions, language-model compliance not a deterministic assertion | one uninterrupted phone run when appropriate |

- Overall post-repository: 89% (623/7). Broader proof required, including real model behavior after the stop instruction, renderer interaction, phone wrappers, upgrade and fresh packaging. Final: 96% (672/7). Lowest category 95%.
- DEC-015 leaves the real Tavily observation open for founder access (DEC-009), not a pass, failure or accepted risk. Score excludes that user-only part, the pre-existing unsupported background scenario under DEC-018, and model adherence under DEC-019.

## Broader Validation Decision (Mandatory)

Required and executed. API-07/09/10/10n/11/11p/11c/12/13/14/15/19 add evidence over scripted component and repository checks. IR-004 reached a real native follow-up instead of the earlier empty completion; Codex still acted. The UI now proves that after changing the order, a shorter draft replaces the same top card and leaves all others unchanged. No desktop shell behavior changed. No additional local broad run is expected to change the result. A real posts search remains mandatory **before Lead Radar release**.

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
| AB `autobyteus-web/tests/e2e/mobile-turn-failure-cases.mjs` | Updated | API-11 | aeb6f88677 baseline: stage competing Continue submissions at the socket; check both actual results. |
| AB `autobyteus-server-ts/tests/e2e/applications/standalone-application-configuration.e2e.test.ts` | Updated | API-19b | Add standalone route case on existing fixture with optional agent and simulated CLI. |
| AB `autobyteus-server-ts/tests/e2e/shutdown/busy-application-terminate-fixture.mjs`, `native-standalone-host-fixture.mjs`, `tests/e2e/runtime/fixtures/deepseek-harness-standalone-host-fixture.mjs` | Updated | API-04 | contract "7" (`7bc072f712`) |
| AB `autobyteus-server-ts/tests/e2e/applications/application-agent-conversation.e2e.test.ts` | Added | API-05 | CONV-01..08 incl. new ERROR semantics and background idle check |
| AB `autobyteus-web/tests/e2e/mobile-applications-781-cases.mjs` | Updated | API-11a | MSP-781-3 to the sheet row |
| Lead Radar `tests/e2e/lead-radar.e2e.test.ts` | Updated + Added | API-06 | 1.2.0 request, rules; API-789-01..09 |
| Lead Radar `tests/e2e/lead-radar.ui.e2e.test.ts` | Updated + Added | API-07 | API-33 rewritten, pills scoped, UI-789-01, first-after-reorder identity and unchanged drafts (01b4d07) |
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

- No durable test was removed. The table is cumulative for proportional review; new round 3 changes are the standalone case, the MSP-83-5 harness and the UI-789-01 top-card assertion.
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
| API-10n transport, interrupted phone scratch, regenerated LR copy, isolated homes, SDK and desktop clones under /private/tmp/api789, local SDK dist dirs | Yes | ports closed, owned scratch removed including both clones, DMG and transient SDK outputs; scripts and sanitized findings retained | done |
| API-10s probe | Yes | temporary file removed from LR, test node, browser and home cleaned; retained script under evidence | done |
| API-12 test nodes, AVD and simulator | Yes | nodes down, devices deleted; no app installed on a personal device | done |

## Prior failures

Round 1 F-1..4 resolved on rerun: see API-06/08, API-05 and API-09/10u. Round 1 evidence retained in e573930f8a.

## F-6 resolution (earlier failure evidence)

**Round 2 F-6 — API-10n, UC-007/012, AC-003 and AC-007. CR-008 resolved by IR-004.** The first search previously ended with instructions that could be read as prohibiting further calls even in chat. This is separate from the model’s age selection.

- Expected: a completed search accepts follow-ups. For an explicit oldest-first order instead of newest-first, the agent uses rank_leads; for a shorter draft, rewrite_drafts. The user sees the action or at least an answer.
- Observed: API-10n-reverse.log. A completed search with four drafts, two accepted chat messages, both present in the model input. The output for requests 8 and 9 is `{"chars":0,"functions":[],"finish":["stop"]}` in each case. No tool or answer, no changed order or draft. In API-10n-question.log a normal question gets 422 characters, then best-fit and rewrite are silent. No evidence of the app stream discarding a generated call. In the first, incomplete search the model did attempt both tools; do not generalize to all searches.
- Cause evidence before IR-004: LR `src/backend/services/search-result-service.ts:217` says “The search is complete; do not call any more tools.” This tool result is still in the resumed context (reverse lines 89, 100). `src/agents/lead-radar/agent.md:55` also says “write nothing after it.” The instructions at 59–64 require actions on follow-up. Outside the product, replaying each unmodified input returned the same empty stop; scoping just the two stop clauses to the first turn yielded search_tools for reorder and call_tool for rewrite (170–175). This is evidence for a wording problem, not proof either edit alone works or that a full corrected conversation now succeeds. No alternative reply was fed to the app.
- Round 3: see API-10n and API-10 above. Without any replay, both native runs selected the requested tools after completion. Question verifies the shorter draft and reverse verifies the order change. Codex still calls both tools.
- F-5 withdrawn as a product finding. First input and source date are present, including in the run with today's date supplied. The founder and DEC-019 explicitly assign the model's adherence to the model. No application-side age filter or reordering requested.

## Latest Authoritative Result

- **Pass, 96%, API-REV-003.** F-1..4 and F-6 resolved. No remaining in-scope implementation failure. Large/High, proportional durable test-code review required. Not a release decision.
- **Open before Lead Radar release:** real Tavily date coverage and search, per DEC-009/015/016. No safe test credential in the vault. Founder access needed; no provider keys taken from the environment. The app supplied the age instructions and received dates. Variation in including a 400-day-old post is a model decision (DEC-019), not an application defect.
- Known Risk 1: materialized on native app-bound runs, pre-existing; outside Lead Radar’s supported scenarios; accepted by DEC-018; FU-007. The agent has run_bash; no supported flow needs background shell work. A background command can leave that run working until the next message or Stop. Other follow-ups include FU-005 (macOS packing), FU-008 (Configure summary), FU-009 (standalone failure feedback).
- Carry SR-012 and API-17 to delivery: contract-6 projects must declare 7 with the corresponding engine/SDK. Apply the 0.4.0 bump and compatibility row at release, confirm branch verification and published consumer, and sync documentation including the single ERROR turn end in application_communication_model.md. No tag, release, publication or deployment in validation.

## Round 4 working record

Accepted CRR-008, IR-005, SR-013 for the DR-001 rerun. API-REV-003 remains the prior decision until the focused rerun is scored. No release action.
