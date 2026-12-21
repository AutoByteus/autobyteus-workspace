# Implementation handoff — autobyteus-884

## Upstream Artifact Package

- [handoff.md](handoff.md) → [requirements](requirements-doc.md), [investigation](investigation-notes.md), [history](solution-revision-record.md), [design](design-spec.md), [review](design-review-report.md) and [rounds](architecture-review-revision-record.md). Independent architecture review required and passed (ARCH-REV-003, SR-003). [Restart probe](evidence/seen-image-prototype.txt), [managed copies](evidence/managed-copies.txt), [review checks](evidence/arch-rev-002-checks.txt), [follow-ups](follow-ups.md). No separate UI design.
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-node-managed-channels-884`, branch `codex/autobyteus-884-grok-node-managed-channels`. Common base 150b52b217; target origin/personal. Initial implementation 127a5beb90..8d285a3fa8. Current code through d5ea0fe881. Local commits, not pushed.

## Current Implementation Summary

**SR-004 delivery update (601f2c9614):** The user requires **one beta after validation and merge into `personal`**, including verification of the published image (UC-010, REQ-011, DEC-010). This replaces the earlier no-release instruction. Design SR-003 and ARCH-REV-003 still stand. This is a handoff addendum, not another implementation round.

Rework **[IR-002](implementation-revision-record.md), Local Fix**. Requirements SR-004, design SR-003, ARCH-REV-003. CRR-001's pass was superseded by CRR-002 Fail following API-REV-001 (APIF-001); DR N/A. See [review](code-review-report.md), [review history](code-review-revision-record.md), [validation report](api-e2e-execution-coverage-report.md), [validation history](api-e2e-revision-record.md) and [API-05p](probes/api-status-at-adoption.ts). Review `a62b1548d1..d5ea0fe881` (257eed8752 regression, d5ea0fe881 repair); all API/E2E commits retained.

- CR-002: the composition routes the installer's copy change to `AgentRuntimeStatusService.recheckChangedCopy` instead of treating it as a scheduled pass. The service clears old channel facts and starts the same scope of check in a new generation immediately. Obsolete version, channel and account reads cannot write or finish. Checks with accounts still read them; a background or idle copy refresh reads versions only. Ordinary background checks still skip busy rows. The state is per runtime, with no delay, retry or Grok branch.
- CR-001: Settings documentation now includes xAI in the node's contact list as the localized card already does. Server docs distinguish copy signals from scheduled checks.

IR-001 includes AR-007. Grok comes from xAI, Update follows the active copy, and Switch works on nodes using the existing controls. The node records the last image version it saw. Failed Grok prompts no longer disappear behind successful replies, and compaction uses the running command.

## Routing Classification

**Medium / High confirmed; Code Review.** Same owners and responsibilities as “Task Size And Architectural Risk” in the design. Changes are localized to the image and installers, their existing row contract, and two Grok/ACP turn paths. The system level and existing stores affect all image nodes. No escalation trigger observed in implementation checks. No direct-route self-review applies. Source review is independent of the pending executable checks.

## Reviewed Behavior Implementation Trace

| UC | Actual path and result | Checks / remaining evidence |
| --- | --- | --- |
| 001 | Dockerfile.monorepo uses xAI's unified installer in a scratch home, copies the native agent-host as /usr/local/bin/grok, verifies path/ELF/version; system-level.json = 4. Smoke rejects npm or wrong channel. Temporary computers still use the image. | IMP-05/06/27; API-02 exercised arm64; both-architecture release job still due. |
| 002 | AgentRuntimeNodeInstalls → runtime-newest-version (active launcher, only trailing [unified] means unified) → catalog homeScript → runtime-package-install. Exact version, dedicated home and temp, only the real file inside it kept. Update reads the channel again; a missing install gets unified. RuntimeProcessOperation signals the installer group on stop/timeout; timeout beats stale output. EN and zh-CN name xAI. | IMP-04/07/11b/15/17/18/30. API-04a, 05i before the status change. |
| 003 | startUsePrevious swaps copies through the shim and checks the chosen version; copy lookup uses the existing npm location when necessary. Reopening retains the selection through a second rollback in both sequences. | IMP-07/17, cases A/B. |
| 004 | reconcileCommand replaces a store copy only with a newer, unskipped, unseen image version; switchTo retains seenImage during operations. On an unreadable active image, clear it for retry (AR-007); if already on a store copy, keep it. Copy change → composition → recheckChangedCopy → fresh installed version, channel and latest (CR-002). | IMP-07/17 cases A–C, IMP-29→30. API-05c/05i adoption rerun required. |
| 005 | Agents still use the shim, not a path chosen by the vendor. Sign-in remains outside the installer home. | API-04a used the real launcher with stand-in model; signed-in turn unproven. |
| 006 | grok-build-prompt-signals → prompt_completed → AcpTurnPrompts.promptEnded → AcpAgentSession.turnFailure. Only a matching running agent prompt sets this failure. Wait for outstanding replies; use ACP reason, agent result or explicit missing-reason text. Client rejection remains separate. | IMP-09→10/17, API-03b exercised HTTP 400 with local model. |
| 007 | Grok profile recognizes /compact alone or followed by whitespace; messageSent records it per request. Converter keeps the running prompt's trigger through end/abandonment. Without a start, use the prompt; without either, manual. | IMP-09→10/17, API-03b/e exercised both versions. |
| 008 | Grok strategy and node catalog use grok-release-channels. User installs keep the vendor check, local command and remote instruction. | IMP-04/11b; user installation untouched. |
| 009 | Existing status-service refusals and mutation → node startSwitchChannel. Reuse an equal previous copy, otherwise stage and check the offered version. Only explicit Switch may retry a skip. switchArgv/switchCommand nullable across server, GraphQL, generated types, web and helper; node has no command. Existing AgentRuntimeRow works in either window. | IMP-04/07/11b/14/15/17/30. API-04a, 05i before the status change. |
| 010 | Delivery follows RELEASE.md to publish and check one beta after merge. No product code change. | AC-014/015 pending; see release handoff below. |

Scope Guardrail: **Yes**. No change to accounts, launch settings, stream/storage schema, installer policy of user installs, or the UI action layout. Key references updated: Docker README, GLOSSARY, agent_runtimes, settings, grok_build_runtime and agent_memory.

## Assumptions and risks

- xAI's scripts and version formats are those observed in the investigation. Both scripts use GROK_CHANNEL=stable internally; the script URL selects the release line. An offer can disappear before install; failure keeps the old copy and the status re-check refreshes the offer.
- RK-001: no evidence for a signed-in Grok 2.x turn in a Docker node. State that in delivery. RK-002/FU-001: ~292 MB per copy, ~700 MB during installation, separate ~375 MB per 2.x runtime under /root/.grok may accumulate. No cleanup here. FU-002: retire 1.x only once stable changes.
- Existing containers need recreation with the level-4 image to take the new package. Preserve the root home, data and Chromium volumes. No container, user's Grok, account, API key, paid call, release or deployment used for these checks.

## Task Design Health Assessment Implementation Check

Behavior Change and Bug Fix; assessment matched. Boundary/ownership of channel rules, local source/stop/trigger defects and missing invariants for prompt failure and image identity. Refactor Needed Now: extracted shared Grok facts and newest-version reading; catalog source variant owns vendor-specific settings. Existing queue, shim, operation, status, ACP and UI owners remain. No design challenge or deviation.

**Graph disposition** (IMP-16, IMP-26, IMP-34): accept both depth 2 and depth 3 reports of the one value import from agent-runtime-installs/agent-runtime-install-catalog to grok/grok-release-channels. Catalog consumes vendor facts and policy; the latter imports only runtime-version, not the installer. Membership unchanged (243/276); no new reciprocal pair. Matches the architecture review. IR-002 introduces no import edge. IMP-34 ticket mode: origin/personal 37759a4616, common base 150b52b217, HEAD d5ea0fe881.

## Legacy / Compatibility Removal Check

- No new compatibility wrapper or old install path. Removed npm Grok acquisition, engine and environment special cases, old private offer logic and node switch refusal. Existing copy location is approved data, not a second installer. No known dead code left in changed product areas; no new out-of-scope dead code or follow-up. API-REV-001 moved NI-02's npm slowdown to Claude.
- Shared design guidance reapplied; distinct homeScript source, offer types mirrored once per boundary. No principle exceptions. IR-002 replaces duplicate check setup with one generation boundary and uses a scope in place of a boolean. No fallback or storage change. Largest touched handwritten production files: agent-runtime-status-service 477 nonblank lines before and after, acp-agent-session 439 nonblank lines, agent-runtime-node-installs 411, converter 320. Largest production delta 108 lines changed. Generated GraphQL output is regenerated, not handwritten; no line growth.

## Persisted Data Transition Check

**Directly Usable — No Migration**, design “Persisted Data / State Transition Decision”. Optional seenImage remains absent for an unreadable/missing field. Existing active and previous 1.x executables remain usable in place via the catalog's earlierEntry, selected by file existence by the same resolver for checking and running. No format switch or migration. IMP-07/17 exercise the old state and both copy positions.

## Environment Or Dependency Notes

Darwin arm64, Node 22.23.1, pnpm 10.28.2 (web-directory preview 10.28.1). Checks used env -i, PATH, disposable HOME/TMPDIR and Corepack cache, low priority. No real CLI. Frozen offline install without lifecycle scripts; unrelated app devkit bin warnings. Server prepare built shared packages and generated Prisma. Nuxt prepare required before first component run. The two untracked application SDK dist outputs were moved out after checks; run `pnpm -C autobyteus-server-ts prepare:source` before server tests if required. Do not stage those dist folders.

## Test Impact Plan

IR-001, before production changes at 127a5beb90. Approved requirements and design SR-003. TEST-CATALOG.md → pnpm --silent test-catalog:files for all 65 groups (3,664 files). Searched all listed paths and shared helpers for RuntimeInstallSource, AgentRuntimeInstallEntry, PackageInstallRequest, createPackageInstaller, startPackageInstall, node-installs, RuntimeProcessOperation, startSwitchChannel, RuntimeNewerChannel, switchArgv, switchCommand, newerUnified, AGENT_RUNTIME_INSTALL_CATALOG, installEnvironment, @xai-official/grok, grok-native, runtimesNode, AcpTurnPrompts, messageSent, promptEnded, prompt_completed, interpretGrokTurnCompleted, GrokCompaction, AcpSessionUpdateConverter, system-level.json, /usr/local/bin/grok, GROK_HOME. Also checked image users, compaction, status/turn and release consumers.

| Picked groups | Reason and decision |
| --- | --- |
| runtime-management, grok-runtime, acp-runtime, updates, settings, build-release, others | Primary paths. Replace old npm and no-channel expectations; update exact state, catalog, request and nullable GraphQL types, generated web types, Docker checks, contact list, failure effect. Add channel and old-layout restart cases, isolated installer failures and stopping, queued own failures and compaction trigger controls. Keep strategy/user Switch, status, busy, package and general rules. |
| autobyteus-runtime, claude-runtime, codex-runtime, antigravity-runtime, deepseek-runtime, runtime-switch, app-config, run-settings | Catalog 1/3/10; shared store, availability, process controls and ACP. Keep unchanged profile/strategy, login, relay and launch expectations; replace Grok npm concurrency partner with Claude. |
| agent-runs, streaming, run-history, teams, orgs, collaboration, app-runtime, phone, conversation-view, background-tasks, compaction, token-usage, memory, restart-resume | 3/4, turn ends/errors and trigger. Keep reader/stream/ledger assertions, other compaction triggers, interruptions and usage. Update real Grok test for failure and manual triggers. |
| computers, projects, server-lifecycle, migrations, remote-collaboration, node-access, desktop-shell, skills, agent-tools, mcp-and-tool-lists, remote-access | 5/7/9, node, container test dependencies, managed-launch and deployment path. Keep unrelated launcher/home and all stored-data assertions. Update four container suites, shared level test support, Computers fixture guidance; extend node suite incl. NI-02 Claude download, Switch and managed launcher. |

API/E2E owns executable API/E2E changes and runs (including container suites, tests/support fixtures, real versions, TESTING.md); implementation handles source, unit tests, Docker smoke script and contract types. All remaining hits in picked groups still valid. No product change to AutoByteus release channels or production sign-in. No paid calls.

Unpicked: composer, memory-sync, work-journal, agent-definitions, agent-packages, context-files, user-files, file-explorer, workspaces, terminal (no editing, workspace, file, journal or package behavior); app-catalog, app-pages, app-sdks, extensions, llm-providers, ios-app, android-app, web-shell, message-gateway, ts-llm, ts-tools, ts-agent, ts-memory, ts-other, stream-contracts (no platform app, SDK, provider library, shell, gateway or stream schema change).

### Search and decisions

Searched listed files (24 matching catalog paths before changes) and helper trees with the names above (`rg -l` over the file list and direct searches of tests and support code). Decisions apply to every other picked or matched test as Still Valid unless named below. Checked the diff against the plan; both new files in runtime-management. IMP-20 confirms 3,666 files. No catalog regrouping.

| Files or cases | Group | Decision / criteria |
| --- | --- | --- |
| agent-runtime-node-installs, node-installs-files, node-installs-fixtures, fake-node-installer, status-node-installs | runtime-management | Needs Update: exact state, request, new source, Switch and running refusal, AC-002–006/012. |
| grok-node-channels, home-script-install | runtime-management | Add: active and previous old layouts, change and rollback, unreadable image, home isolation, errors and stop; AC-002–006/012–013, QR-001. |
| runtime-process-operation, user-installs | runtime-management | Needs Update: group and command boundaries, AC-008/013. Strategy, status, node policy, automation and resolver checks Still Valid. |
| AgentRuntimesManager, UpdateChecksCard | runtime-management, updates | Needs Update: local/remote transitions, bilingual contacts AC-008/011/012. |
| acp-turn-prompts, acp-grok-turn-replay, grok-build-prompt-signals, grok-build-session-profile | acp-runtime, grok-runtime | Needs Update: prompt flag/terminal result and regression cases AC-009/010. Existing recorded traffic, compaction, converter, skills and general input checks Still Valid. |
| test_server_docker_cli_latest_defaults and server_docker_cli_smoke | build-release | Replace npm assertions with native and unified, AC-001. Existing dsh layer, package contents, wait and release tests Still Valid. |
| agent-runtimes-e2e-harness | runtime-management | Needs Update: type only, null switchCommand. Existing user GraphQL scenarios Still Valid. |
| Node container test, other three container suites, Computers and real Grok pair | runtime-management, server-lifecycle, projects, collaboration, computers, grok-runtime | API/E2E: Replace NI-02 slowdown target; Add mount helper, failure step and cases; Needs Update for system level and AC-001–010/012. Existing computer records checks Still Valid. See below. |

### IR-002 impact decision before changes (a62b1548d1)

Local Fix for CRR-002 / APIF-001, CR-002 and CR-001. `git diff --name-only 8d285a3fa8..a62b1548d1` shows validation work (TESTING.md, tests/e2e, tests/support) and ticket records only. Leave those changes intact. Same picked groups; focused search `rg -l 'AgentRuntimeStatusService|checkInBackground|agent-runtime-status-composition|setCopiesChangedListener' autobyteus-server-ts/tests` and inspection of the status fixture, installer, composition, update pass and resolver. No removal or owner change.

- **Add / Rerun** (runtime-management, updates, server-lifecycle; UC-004, AC-006/008): reproduce API-05p under page and scheduled checks in agent-runtime-status-node-installs. Include late results and notification observation. Rerun the affected part of IMP-04 (status, node status, automation, resolver), plus notification, rollback and composition controls. The background pass, install listener and sign-in contracts stay valid. CR-001 is a documentation correction, no display change.
- **Rerun** the two type gates (IMP-12/19, 13), catalog, licensing, artifact and ticket graph gates (IMP-20, 24–26). Rebuild only the prerequisites. **Still valid** for unchanged paths: IMP-01/02 setup, IMP-03/04 unaffected strategies, installers and process tests, IMP-05–10, IMP-11/11a/11b, IMP-14–18, IMP-21–23, IMP-27. Failures remain historical, not passes. No UI, GraphQL schema, image, contract package, ACP, or install implementation change. API/E2E owns the changed-path executable reruns including adoption, status/automation and notifications.

### IR-003 impact decision before changes (8eadfab1ee)

SR-005–008 / ARCH-REV-006. Re-expanded all 65 groups (3,666 files) via `pnpm --silent test-catalog:files`. Searched the entire list plus shared helpers and production paths for usePrevious / use-previous / USE_PREVIOUS / UseAgentRuntimePreviousVersion, previousVersion, copiesOf, RuntimeCopies, skippedVersion, skip reasons, wentBack, WENT_BACK, seenImage, earlierEntry, programOf, isGoingBack, goBackFailed, AgentRuntimeInstaller, AgentRuntimeStatusService, AGENT_RUNTIME_INSTALL_CATALOG and NodeInstallsState. Same groups as IR-001; change is to the shared install store, status contract, notifications and Settings, not the turn or image implementation.

- **Needs Update** (runtime-management, settings, updates): agent-runtime-node-installs (retain install/failure/start/pin tests; exact state), node-installs-files, grok-node-channels, agent-runtime-status-node-installs, fake-node-installer, user-installs, agent-runtimes-resolver, agent-runtime-rollback-notifications, AgentRuntimesManager and NotificationCenter.automation. **Stale / Remove** only returning to a kept version and its skip/notification/UI paths, including six obsolete Grok cases named in the design. **Replace** the image selection and prune expectations. **Add** released state, skip clearing, missing program, unreadable image, deferred folder and Node retirement (also when the pin changes) and post-update row controls. AC-002–006/008/012/016.
- **Needs Update** by API/E2E: node container NI-02/04/06/07/08 and grok-node-installs helper for the reduced API, new-image selection and persistence; **Stale / Remove** NI-03 and old npm fixture. No validation execution before review. Existing agent-runtimes and notification E2E requests otherwise **Still Valid**.
- **Still Valid**: all other hits and picked tests including node policy, ordinary status and automation, update composition and IR-002 copy invalidation (rerun adjacent controls); mixed-task-delegation and real-user-kind-mcp-server hits concern unrelated previous values. Reuse unchanged IR-001/002 image/build, process, channel parser, installer environment, localization contacts and ACP results. Rerun affected units, preview, typechecks, GraphQL generation/check, web boundaries, catalog, licensing, artifact and ticket graph checks. No new group.
- **Plan extension, 5d7a771792:** TESTING.md GraphQL rules also pick ios-app and web-shell (demo operation list; no iOS source changes), build-release (mobileBuildChecks) and others (web-generated-graphql-current). **Needs Update** demo unreachable list. **Still Valid / Rerun** source checks, generated client check and iOS demo build, no change to mobile behavior or iOS-specific test logic. API/E2E supplied 9a8fb125bc, including **Add** NI-09 for independent stable automatic update/refusals. No group moves.

## Checks Run

The evidence file for each ID is `evidence/<ID>.txt`; its header includes date, actual command (including file names/filters), commit, environment and local full output path. Same environment throughout as above. Reproductions and superseded attempts retained. IR-001 results: **305 server** (181 runtime/installer, 85 turn/compaction, 39 adjacent controls), **39 web**, **45 Python** unit checks passing, counting each case once. No API/E2E or image-build sign-off.

| ID | Command / target | Commit | Criteria and code | Result / evidence detail |
| --- | --- | --- | --- | --- |
| IMP-01 | pnpm install offline frozen | 127a5beb90 | workspace setup | Pass; +1695. |
| IMP-02 | server prepare:source | 127a5beb90 | shared builds, ORM | Pass; Generated Prisma Client (v5.22.0). |
| IMP-03 | Vitest grok-node-channels | c983047624 | AC-002–006/012 before production edits | Fail expected: 12/12 incl. request to npm and restart cases. |
| IMP-04 | Vitest installer directory, status, automation, strategy, process, user, resolver | 119a736370 | AC-002–006/008/012–013 | Fail: 178 pass, two fixtures failed. Reconciliation had replaced the unreadable launcher; npm test still expected Grok env. Fixed the setup and stale assertion; affected files repeated below. |
| IMP-05 | node scripts/server-package/check-system-level.mjs | 6038b946d5 | AC-001 system part | Pass; System level 4, c56265a2…. |
| IMP-06 | python3 -m unittest CLI defaults, dsh, package release | 6038b946d5 | AC-001 layer and packaging | Pass; 45, no Docker. |
| IMP-07 | Vitest grok-node-channels + node-installs-files | 25b1af6a81 | AC-002–006/012 | Pass; 25 including new image assertion. |
| IMP-08 | web codegen:local | 25b1af6a81 | AC-008/012 server schema → web | Pass; Generate outputs. |
| IMP-09 | Vitest replay and signals, filtered | 076a81f8d7 | AC-009/010 before turn fixes | Fail expected: 11 failed, 3 passed, 26 filtered; TURN_COMPLETED vs ERROR and auto vs manual. |
| IMP-10 | Vitest replay, prompts, signals, Grok profile and compaction, converter | aed133d8bb | AC-009/010 | Pass; 85/85 in six files. |
| IMP-11 | web test:nuxt two specs | 35cf23cf52 | AC-008/011/012 | Fail before collection: missing .nuxt/tsconfig.json. |
| IMP-11a | web exec nuxt prepare | 35cf23cf52 | prepare | Pass; Types generated in .nuxt. |
| IMP-11b | web test:nuxt same pair | 35cf23cf52 | AC-008/011/012 | Pass; 29 row and 10 card tests. |
| IMP-12 | server typecheck | 35cf23cf52 | all source + test contracts | Pass; 0 production, 840 test diagnostics at baseline. |
| IMP-13 | web typecheck | 35cf23cf52 | AC-008/011/012 and cross-package | Pass; 0 production, 85 test diagnostics at baseline. |
| IMP-14 | web codegen:check | 7a5dadc997 | AC-008/012 | Pass; autobyteus-web/generated/graphql.ts is current. |
| IMP-15a | Tailwind CLI, isolated component fixture | 7a5dadc997 | AC-008/011/012 styles | Pass; Done in 116ms. |
| IMP-15 | Vue/Vite + headless Chrome, keyboard + pointer | 7a5dadc997 | AC-008/011/012 | Pass; see rendering below, “no Switch or overflow” twice. |
| IMP-16 | pnpm check:module-cycles --ticket | 7a5dadc997 | imports | Pass; no new reciprocal folder pair, disposition above. |
| IMP-17 | Vitest installer directory, ACP session, provider turns, joined input, DeepSeek and neutrality | 7a5dadc997 | AC-002–010/012–013, adjacent profiles | Pass; 111/111 including 72 installer repeats after fixture and type cleanup. |
| IMP-18 | Vitest home-script-install + node-installs-files | 4de5735244 | AC-002/004/012–013, QR-001 | Pass; 20/20 with installer no longer inheriting server environment; synthetic secret absent. |
| IMP-19 | server typecheck | 4de5735244 | final production + tests | Pass; 0 production, 840 test diagnostics in 272 files at baseline. |
| IMP-20 | pnpm check:test-catalog | 4de5735244 | test placement | Pass; 3666 test files in 65 groups. |
| IMP-21 | web guard:web-boundary | 4de5735244 | AC-008/011/012 web | Pass. |
| IMP-22 | web guard:localization-boundary | 4de5735244 | AC-011 | Pass. |
| IMP-23 | web audit:localization-literals | 4de5735244 | AC-011 | Pass; zero unresolved findings. |
| IMP-24 | python3 scripts/check_licensing.py | 4de5735244 | repository | Pass; 10048 tracked files scanned. |
| IMP-25 | python3 scripts/check_repository_artifact_hygiene.py | 4de5735244 | repository | Pass; 127139 tracked files scanned. |
| IMP-26 | pnpm check:module-cycles --ticket | 4de5735244 | final product imports | Pass; both review lines accepted above. |
| IMP-27 | python3 -B synthetic smoke parser inputs | 8d285a3fa8 | AC-001 version guard | Pass; one positive, three negatives. |
| IMP-28 | server prepare:source | a62b1548d1 | shared builds, ORM after API checks | Pass; generated Prisma Client v5.22.0. |
| IMP-29 | Vitest node status, filter “image adoption” | 257eed8752 | API-05p before fix | Fail expected; 3 failed, 11 filtered. Both paths showed 1.0.106 and updateAvailable. Late response test also failed. |
| IMP-30 | Vitest status, node status, resolver, rollback, automation, update pass and composition | d5ea0fe881 | CR-002, AC-006/008 with AC-002/003/012 controls | Pass; 84/84, seven files. Four adoption tests: page and scheduled version races, stale account/channel and clearing an old offer before the new channel arrives. |
| IMP-31 | pnpm check:test-catalog | d5ea0fe881 | placement | Pass; 3666 files, 65 groups. |
| IMP-32 | python3 scripts/check_licensing.py | d5ea0fe881 | repository | Pass; 10050 scanned. |
| IMP-33 | python3 scripts/check_repository_artifact_hygiene.py | d5ea0fe881 | repository | Pass; 127184 scanned. |
| IMP-34 | pnpm check:module-cycles --ticket | d5ea0fe881 | imports | Pass; no new reciprocal pair. Two depth reports accepted above. |
| IMP-35 | node autobyteus-server-ts/scripts/typecheck.mjs | d5ea0fe881 | status service, composition, server tests | Pass; 0 production errors; 840 test diagnostics in 272 files, at baseline. |
| IMP-36 | node autobyteus-web/scripts/typecheck.mjs | d5ea0fe881 | Nuxt, Electron, build, cross-package types | Pass; 0 production errors; 85 test diagnostics in 35 files, at baseline. |

IR-002: `git diff --name-only a62b1548d1..d5ea0fe881` contains only the status service, its composition, agent-runtime-status-node-installs.test.ts, agent_runtimes.md and settings.md. The new tests use the copy-change call made by the composition in each revision. IMP-30 supersedes the corresponding IMP-04 rows; totals are not additive. The typechecks invoke the same project gate scripts directly, serially with low priority, reusing IMP-28 shared preparation and the existing Nuxt setup instead of running duplicate builds on a busy machine. No change to a type baseline. No release, merge, or live checks in this round.

IR-001: the initial level check supplied the expected new hash before setting level 4. A first local preview setup refused localStorage on a blank document; IMP-15 uses an intercepted synthetic origin instead. Later IR-001 changes after IMP-13 were docs/comments, naming the server version source type, a disposable fixture and limiting the server installer environment. No executable web or schema change. 8d285a3fa8 is comments/docs only. `git diff --check 127a5beb90 b172141629` clean for IR-001; `git diff --check a62b1548d1 d5ea0fe881` clean for IR-002. Earlier receipts already have trailing whitespace in six upstream evidence files; not altered.

IR-001 base merged: **No**. At IMP-26 origin/personal had advanced to 60e7d2903e (99 commits past common base). Integration must retain intervening work including the key-vault changes. Overlap includes GraphQL runtime types, generated web client, settings/runtime docs and AgentRuntimesManager tests. Regenerate after integration; recheck the intersecting runtime contract and UI, type gates and integrated graph. Reuse unchanged results, not duplicate broad runs.

## Frontend Rendered-Result Check

IR-002 changes server row freshness and documentation, not the web component, interaction or text. The existing stable and unified views below still apply. IMP-30 checks the actual status and notification facts that drive those views. The startup race needs confirmation through the real node API, not a second preview with supplied status.

REQ-004/009 and DS-005 reuse Settings components; no new interaction spec. Reviewed AgentRuntimesManager and row layout, shared update controls, contact copy and both locales. Used TESTING.md Nuxt component checks plus a local Vite preview of the actual AgentRuntimeRow and UpdateChecksCard with project Vue, Tailwind and translations, synthetic stores/actions and requests blocked. No user desktop process involved. The two components are shown together for inspection, not a proposed combined page.

- [1080×1350 EN remote, before](evidence/IMP-15-en-offer.png): stable line and unified offer separate, visible keyboard focus, no command, xAI listed. [442×1350 zh-CN own, after](evidence/IMP-15-zh-CN-result.png): stacked row, channel, previous action, wrapped contacts including xAI. Screenshots cropped at the contacts. Inspected both transitions at both widths.
- Busy disabled Switch. After clearing the count, Enter on Switch emitted the action; fixture response changed channel and removed Switch. Click/Space toggled background checks off and on. No overlap, clipping, horizontal overflow or in-scope visual defect. IMP-11b covers additional checking/failed and user-install states. IMP-15 does not prove a connected server switch.

## Downstream Coverage Hints / Executable Work Still Required

1. **Code Reviewer**: delta review of IR-002 (APIF-001, CR-002 and CR-001), not a new design. No deployment or signed-in run is authorized.
2. **API/E2E after review**: use the durable 05p equivalent in agent-runtime-status-node-installs.test.ts ("image adoption") and real 05c/05i, then status, automatic update and install controls. The historical diagnostic [api-status-at-adoption.ts](probes/api-status-at-adoption.ts) mimics the previous composition: if replayed separately, the event at `const changed` must call `service.recheckChangedCopy(GROK)`. Calling `checkInBackground` there would simulate an ordinary scheduled pass, not the current copy-change event. Keep the original incident evidence. Require one settled row without another click.
3. Preserve validation tests in 1c458d10e1..25e0ae5271 and use the [API-REV-001 rerun plan](api-e2e-execution-coverage-report.md#next-round-cleanup-and-delivery-constraints). Pending work includes 03f, integration/architecture and shared-status controls (06c/d/j–m), 07 fresh unsigned build and independent high-risk test review. Do not repeat unrelated checks. AC-006 storage passed separately; AC-008 requires confirmation after IR-002. Earlier 03b/c/d runs were partial; see 03e and the criterion-specific evidence rather than treating those suites as full passes.
4. Integration: no base merge in this round. At IMP-34, target 37759a4616 was 100 commits beyond the common base. The other side adds `readAuth` to the status service and changes the common fixture; preserve that work and recheck intersecting row, sign-in and GraphQL coverage after integration. Regenerate the client for integrated schema changes.
5. Delivery: carry RK-001 and the Task Manager answers in [handoff.md](handoff.md). The pre-merge Server Docker Release `build_only` run for both architectures is required and publishes nothing. It is not the beta. No paid calls, user Grok, accounts, credentials or live containers. Use only disposable homes and env -i for real CLI tests, with stand-in model.

## Release handoff for Delivery — SR-004

- **AC-014:** After validation, merge into `personal` and successful release checks, publish **one beta** containing #884, with every artifact required by RELEASE.md, including both Docker architectures. Follow the guide for any failed check or job; report anything missing. No stable release, deployment, change to live containers or installation on the user's machines.
- **Release notes:** Delivery must include this section in the ticket's `release-notes.md`:

  > ## What you need to do
  > If you already run AutoByteus in Docker, recreate each existing container once with the new image to get Grok 2.x and newer server versions. Keep the existing root-home, data and Chromium volumes. Your Grok sign-in stays in place.

- **AC-015:** Verify the **published** beta in throwaway containers with test-owned volumes only. A fresh node must run Grok 2.x and show “Up to date on the unified channel” without Switch. Recreate a node from the preceding image with a stored Grok 1.x copy using the beta image and the same test volumes. Confirm 2.x is active and 1.x is kept as the previous version. Never use `autobyteus-server-0`, `-1` or `-2`. Record these checks separately from the pre-merge smoke.
