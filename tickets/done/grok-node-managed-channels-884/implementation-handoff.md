# Implementation handoff — autobyteus-884

## Upstream Artifact Package

- [handoff.md](handoff.md) → [requirements](requirements-doc.md), [investigation](investigation-notes.md), [history](solution-revision-record.md), [design](design-spec.md), [review](design-review-report.md) and [rounds](architecture-review-revision-record.md). Independent review required and passed (ARCH-REV-006, SR-008). [Folder and Node probe](evidence/no-previous-version-prototype.txt), [managed copies](evidence/managed-copies.txt), [review checks](evidence/arch-rev-002-checks.txt), [follow-ups](follow-ups.md). No separate UI design.
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-node-managed-channels-884`, branch `codex/autobyteus-884-grok-node-managed-channels`. Original common base 150b52b217; integrated origin/personal 673baca1f7. Initial implementation 127a5beb90..8d285a3fa8. IR-002 through d5ea0fe881. IR-003: `8eadfab1ee..4a30371c3e`. Local commits, not pushed.

## Current Implementation Summary

**[IR-004](implementation-revision-record.md), integration Local Fix.** [Delivery DR-001](release-deployment-report.md) returned a conflicted ticket merge after [CRR-004/005](code-review-revision-record.md) and [API-REV-003](api-e2e-execution-coverage-report.md) passed on the pre-merge branch. Requirements SR-009 (DEC-015 evidence only), design SR-008 and ARCH-REV-006 unchanged. Integrated `origin/personal` at 673baca1f7 into the ticket in eda121ce6c. No change to the target.

- Kept the incoming asynchronous sign-in / API key choice and this ticket’s single active version, channel, Switch and failed-start protection. Regenerated the client. See [integration plan and results](#ir-004-integration-plan-and-results) for the resolutions and the unrelated failed scenario guard FU-006.
- 4ac3a41ebc addresses CR-003–005: removed the unused NODE_INSTALL_COMMANDS import, corrected computers.md to say “before old folders are removed”, deleted “going back” from the catalog. No change to installer behavior. SR-009 documents f154a6dea4 and Delivery records 350b02d267 are separate from the merge.
- Return to independent source review, then API/E2E for intersecting checks. No target merge, push, live validation, publication or deployment in this round.

**IR-003 baseline, revised scope:** requirements SR-007 (DEC-012, DEC-013), design SR-008 (DEC-014, AR-009), [ARCH-REV-006](design-review-report.md) Pass. Replaces the earlier store, rollback action and client contract. User-approved removal for all five runtimes, not a local patch to IR-002. CRR-003 passed IR-002 after CR-001/002 and APIF-001; [API-REV-002](api-e2e-execution-coverage-report.md#api-rev-002-cases) is a checkpoint, not a pass. DR N/A. REQ-011 still requires one beta after validation and merge.

- Store tests and impact 6614eb7324 → installer, state, status, resolver and server units 03442bd20e. One program path per runtime. A replacement keeps its files on disk while agents could still need them, not as a selectable version. Pinned Node cleanup follows those folders. A failed start still restores the working version and skips the bad one.
- Web and translations 5d7a771792 → client generation and docs aa38fcb49d → status comment 4a30371c3e. No previous-version operation, fields, controls or announcements. API/E2E supplied 9a8fb125bc, its two container test files, not executed in implementation.
- Preserved: xAI install and channel rules, installer timeouts, copy invalidation on the status service (IR-002), and fixes for Grok's failed prompts and compaction triggers.

## Routing Classification

**Medium / High confirmed; Code Review.** Same owners and responsibilities as “Task Size And Architectural Risk” in the design. Changes are localized to the image and installers, their existing row contract, and two Grok/ACP turn paths. The system level and existing stores affect all image nodes. No escalation trigger observed in implementation checks. No direct-route self-review applies. Source review is independent of the pending executable checks.

## Reviewed Behavior Implementation Trace

| UC | Actual path and result | Checks / remaining evidence |
| --- | --- | --- |
| 001 | Dockerfile.monorepo uses xAI's unified installer in a scratch home, copies the native agent-host as /usr/local/bin/grok, verifies path/ELF/version; system-level.json = 4. Smoke rejects npm or wrong channel. Temporary computers still use the image. | IMP-05/06/27; API-02 exercised arm64; both-architecture release job still due. |
| 002 | AgentRuntimeNodeInstalls → runtime-newest-version (active launcher, only trailing [unified] means unified) → catalog homeScript → runtime-package-install. Exact version, dedicated home and temp, only the real file inside it kept. Update reads the channel again; a missing install gets unified. RuntimeProcessOperation signals the installer group on stop/timeout; timeout beats stale output. EN and zh-CN name xAI. | IMP-60/64/74; unchanged installer controls IMP-04/18. Recheck NI-02/07/09 against integrated status. |
| 003 | Removed for all five. NodeInstallsState drops the old reference and skips not tagged failedCheck. Only skippedVersionOf(kind) remains on the port. No suppression of a version the owner once left. The API and clients now ask only for skippedVersion { version }. No return operation in the row, manager, announcements or translations. | IMP-38 → 39, 40, 42–46, 60/62/64/74. AC-005 passed before integration; recheck merged API and container. |
| 004 | open resolves the one catalog path. Missing program → image; newer image beats the store even after a failed download of that version. A temporarily unreadable active image stays in use. Copy change → recheckChangedCopy (CR-002). The old folder survives adoption and goes next start or next install. Replaced Codex or dsh keeps its Node even through a pin change. | IMP-39/60 include status races, released state and AR-009. Repeat AC-006 on integrated package (05c-i2 before merge); AC-016 covered by units. |
| 005 | Agents still use the shim, not a path chosen by the vendor. Sign-in remains outside the installer home. | API-04a used the real launcher with stand-in model; signed-in turn unproven. |
| 006 | grok-build-prompt-signals → prompt_completed → AcpTurnPrompts.promptEnded → AcpAgentSession.turnFailure. Only a matching running agent prompt sets this failure. Wait for outstanding replies; use ACP reason, agent result or explicit missing-reason text. Client rejection remains separate. | IMP-09→10/17, API-03b exercised HTTP 400 with local model. |
| 007 | Grok profile recognizes /compact alone or followed by whitespace; messageSent records it per request. Converter keeps the running prompt's trigger through end/abandonment. Without a start, use the prompt; without either, manual. | IMP-09→10/17, API-03b/e exercised both versions. |
| 008 | Grok strategy and node catalog use grok-release-channels. User installs keep the vendor check, local command and remote instruction. | IMP-04/11b/60/64; user installation untouched. |
| 009 | Existing status-service refusals and mutation → node startSwitchChannel. Stage the offered version even if tried before. Only explicit Switch may retry a skip. switchArgv/switchCommand nullable; node has no command. | IMP-39/40/42, IMP-60/64/74. NI-07/09 passed before integration; repeat on integrated package. |
| 010 | Delivery follows RELEASE.md to publish and check one beta after merge. No product code change. | AC-014/015 pending; see release handoff below. |

Scope Guardrail: **Yes**. Relative to the refreshed target, no change to accounts, launch settings, streaming or the installer policy of user installs. Changes to persisted state, GraphQL and Settings limited to the approved removal. Key references updated: Docker README, GLOSSARY, agent_runtimes, settings, grok_build_runtime and agent_memory and update_notifications.

## Assumptions and risks

- xAI's scripts and version formats are those observed in the investigation. Both scripts use GROK_CHANNEL=stable internally; the script URL selects the release line. An offer can disappear before install; failure keeps the old copy and the status re-check refreshes the offer.
- RK-001: no evidence for a signed-in Grok 2.x turn in a Docker node. State that in delivery. RK-002/FU-001: ~292 MB per copy, ~700 MB during installation, separate ~375 MB per 2.x runtime under /root/.grok may accumulate. No cleanup here. FU-002: retire 1.x only once stable changes.
- Existing containers need recreation with the level-4 image to take the new package. Preserve the root home, data and Chromium volumes. No container, user's Grok, account, API key, paid call, release or deployment used for these checks.
- SR-008 impact: an older app queries removed fields and cannot show a new node’s Agent Runtimes page. Update them together. FU-003 (transient startup status) and FU-004 (pin change without replacing a runtime folder) remain independent follow-ups. IR-004: see FU-005 on container suite input and FU-006 on missing scenario names.

## Task Design Health Assessment Implementation Check

Behavior Change and Bug Fix; assessment matched. Boundary/ownership of channel rules, local source/stop/trigger defects and missing invariants for prompt failure and image identity. Refactor Needed Now: extracted shared Grok facts and newest-version reading; catalog source variant owns vendor-specific settings. Existing queue, shim, operation, status, ACP and UI owners remain. IR-003 removes the unneeded action and its state instead of hiding it. Folder lifetime is decided in the command queue and Node cleanup reads store folders; no new state or owner. No design challenge or deviation.

**Graph disposition** (IMP-16, IMP-26, IMP-34, IMP-54): accept both depth 2 and depth 3 reports of the one value import from agent-runtime-installs/agent-runtime-install-catalog to grok/grok-release-channels. Catalog consumes vendor facts and policy; the latter imports only runtime-version, not the installer. Membership unchanged (243/276); no new reciprocal pair. Matches the architecture review. IR-002 and IR-003 introduce no further edge. IMP-54 ticket mode: origin/personal 37759a4616, common base 150b52b217, HEAD 4a30371c3e.

## Legacy / Compatibility Removal Check

- Removed the older npm location and all lookups, seenImage, previous, wentBack, RuntimeCopies, the previous-version operation, refusal and client mutation, fields and skip-reason enum, button/helpers/announcements, localized copy, demo entry and obsolete assertions. Searched the implementation, generated client, tests and docs. Only the released-state input test names the old reason. No compatibility branch, migration or retained npm fixture. Removed the unused versionOf helper. Automatic recovery after a failed start is intentional.
- No responsibility or module moves. No principle exceptions. IR-003 largest handwritten production file: status service 454 nonblank lines, node installer 358. Largest production file delta 144 changed lines (44 added, 100 removed). Generated GraphQL regenerated from the schema. No contract package changed in IR-003. Integrated status service 459 lines; row 311, manager 163, catalog texts 83 each. No additional legacy path.

## Persisted Data Transition Check

**Discard — approved, no migration**, design “Persisted Data / State Transition Decision”. DEC-012 accepts loss of obsolete program files, not accounts, settings or chats. DEC-013 gives up saved prior versions. Read the active copy and only failed checks; the next atomic write drops other fields and includes the failedCheck tag on disk only. The shim uses the ordinary missing-program rule. Prune at install entry and startup, sparing the active program the shim started with; defer private Node cleanup when a replaced Node-runner folder remains. IMP-39 checks released JSON, missing program, survival across one start, normal update eligibility and skip clearing.

## Environment Or Dependency Notes

Darwin arm64, Node 22.23.1, pnpm 10.28.2 (web-directory preview 10.28.1). Checks used env -i, PATH, disposable HOME/TMPDIR and Corepack cache, low priority. No real CLI. Frozen offline install without lifecycle scripts; unrelated app devkit bin warnings. Server prepare built shared packages and generated Prisma. Nuxt prepare required before first component run. Untracked SDK dist outputs (including frontend SDK from the demo in IR-004) moved out after checks; run `pnpm -C autobyteus-server-ts prepare:source` before server tests if required. Do not stage those dist folders.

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

### IR-004 impact decision before integration (867516839f, MERGE_HEAD 673baca1f7)

Delivery DR-001 Local Fix after IR-003, CRR-004/005 and API-REV-003 (5952c3f077; changes since that validation were ticket records only). Medium / High unchanged. DESIGN.md rules 9, 11 and 12; TESTING.md “After a base refresh”. Initial three-way comparison against 150b52b217: 193 own, 899 upstream, 22 overlaps, five conflicts. Exact post-merge sets and results belong under Checks Run.

Re-expanded catalog (65 groups, 3667 files) and searched tests and fixtures for AgentRuntimeInstaller, AgentRuntimeStatusService, RuntimeCopies, previousVersion, use-previous, usePrevious, wentBack, AgentRuntimeAuth, auth-changed, readAuth, AgentRuntimeRow, NodeInstallsState, AgentRuntimesManager, skippedVersion, AgentRuntimeInstallMode, NODE_INSTALL_COMMANDS, migration order and NAS-80. Keep the prior group choices; add these impact decisions to IR-003:
- **Needs Update** runtime-management resolver test only: await incoming auth-bearing rows; assert version-only skip and refusal, no return action. **Rerun** that test plus status/service, copy races, strategy, node installer, launch and authentication, available-runtime and notification units (runtime-management, grok-runtime, updates, agent-tools, node-access), Settings/AgentRuntimesManager and notification components (settings, updates). Check both languages, chooser and Switch together. Preserve both sides of the production contract.
- **Rerun** others, node-access, migrations and build-release: source schema comparison, NAS-80 guard after 306d6d04e7, registry order, setup guard and demo coverage. Check generated contracts and rebuilt web demo, web boundaries, strict graph and all cheap gates. **Still Valid** other prior group results not reached by incoming edits. No catalog regrouping; CR-005 only removes obsolete wording.
- **API/E2E after review**: rerun intersecting actual runtime GraphQL, incoming available-runtime/notification/auth callers, real Grok pair (disposable keyring setup changed), node-package/adoption/status paths and demo build if not run in implementation. Real CLI only env -i, throwaway home, stand-in model. No live Computers, private GitHub, Codex relay, founder containers, installed CLI, accounts, keys or paid use. Check merged setup of excluded tests by inspection only.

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
| IMP-37 | server prepare:source | 8eadfab1ee | shared builds, ORM | Pass; generated Prisma Client 5.22.0. |
| IMP-38 | Vitest store, channels, files | 6614eb7324 | new contract against IR-002 | Expected red: 23 failed, 28 passed (including old state shape, obsolete restart behavior and pin cleanup). |
| IMP-39 | Vitest runtime installs, status, automation, resolver, notifications | 03442bd20e | AC-002–006/008/012/016 | Pass; 156/156 across 13 files. Includes pre/post-switch failures, released state, active image, both private Node cases, scheduled/page ordering and failed-update notification. |
| IMP-40 | Nuxt AgentRuntimesManager + NotificationCenter.automation | 5d7a771792 | AC-005/008/012 | Pass; 38/38; no actions after Switch in either window, skip text, Update refusals. |
| IMP-41 | Tailwind CSS local build | 5d7a771792 | preview styles | Pass, 133ms. |
| IMP-42 | Vite Vue preview, offline Chromium | 5d7a771792 | AC-005/008/011/012 | Pass; both widths, keyboard and post-Switch zero buttons. Four screenshots below. |
| IMP-43 | web codegen:local | 5d7a771792 | server build and web operations | Pass; bootstrap smoke and Generate outputs. Result committed aa38fcb49d. |
| IMP-44 | pnpm -C autobyteus-server-ts typecheck | aa38fcb49d | production and tests | Pass; 0 production errors; 840 test diagnostics in 272 files, at baseline. |
| IMP-45 | mobileBuildChecks.spec.ts | 4a30371c3e | demo operation coverage | Pass, 8/8. |
| IMP-46 | web-generated-graphql-current.test.ts | 4a30371c3e | web codegen:check via TESTING.md source-schema runner | Pass, 1/1; byte comparison and changed-schema negative control. |
| IMP-47 | guard:web-boundary | 4a30371c3e | Settings | Pass. |
| IMP-48 | guard:localization-boundary | 4a30371c3e | Settings | Pass. |
| IMP-49 | audit:localization-literals | 4a30371c3e | Settings | Pass, zero unresolved findings. |
| IMP-50 | pnpm check:test-catalog | 4a30371c3e | all groups | Pass; 3666 files, 65 groups. |
| IMP-51 | python3 scripts/check_licensing.py | 4a30371c3e | repository | Pass; 10050 scanned. |
| IMP-52 | python3 scripts/check_repository_artifact_hygiene.py | 4a30371c3e | repository | Pass; 127198 scanned. |
| IMP-53 | node autobyteus-web/scripts/typecheck.mjs | 4a30371c3e | Nuxt, Electron, build, cross-package types | Pass; 0 production errors; 85 test diagnostics in 35 files, at baseline. |
| IMP-54 | pnpm check:module-cycles --ticket | 4a30371c3e | imports | Pass, no new reciprocal pair. Two depth reports accepted above. |
| IMP-55 | git diff --check, tracked name sweep, file lengths | 4a30371c3e | IR-003 removal and limits | Clean; only two old-value hits, both lines in the released-state test. Max 454. |
| IMP-56 | uptime | 4a30371c3e | iOS demo build preflight | Deferred: 37.09 one-minute load vs TESTING.md limit 20. No demo build result. |
| IMP-57 | tsc shared types, runtime dependency check | 867516839f + 673baca1f7 | integrated prerequisites | Pass; SDK types and runtime-deps OK. |
| IMP-58 | single-file Vitest schema emitter | same → eda121ce6c | buildGraphqlSchema from source | Pass; schema printed; temporary emitter removed. |
| IMP-59 | web codegen:local --schema-file | same → eda121ce6c | merged operations and schema | Pass; Generate outputs, committed generated/graphql.ts. |
| IMP-60 | server Vitest, 15 files | 4ac3a41ebc | node and user installs, channels, failed checks, copy ordering, notifications, resolver | Pass; 201/201. |
| IMP-61 | server Vitest, 8 files | 4ac3a41ebc | sign-in, relay fixtures, available runtimes and tools | Pass; 84/84. |
| IMP-62 | server Vitest, 5 files | 4ac3a41ebc | web-generated-graphql-current, registry, isolation, node-access | **18 pass, 1 fail**: codegen:check passed, 6 order and 8 isolation checks pass; missing NAS-83–89 (FU-006). |
| IMP-63 | upstream git show / grep / diff | 4ac3a41ebc vs 673baca1f7 | cause of IMP-62 | Same guard and contract, zero matching ID references upstream. |
| IMP-64 | Nuxt Vitest, 6 files | 8a4745f398 | manager/auth/locales, vault, Settings, updates, notifications | Pass; 80/80. |
| IMP-65 | mobileBuildChecks.spec.ts | 330e22b698 | source demo operations | Pass; 8/8. |
| IMP-66 | three integration sets, diff and name checks | 330e22b698 | DR-001 overlaps | 193 / 899 / 22; five conflicts resolved. Old reason only in released-state input test. |
| IMP-67 | prepare-demo-web.sh --build | 330e22b698 | compiled iOS demo | Pass; 278 operations, 13M DemoWeb. Resolves IMP-56 deferral. |
| IMP-68 | pnpm check:module-cycles | 330e22b698 | integrated strict | Pass; two advisory reports accepted below. |
| IMP-69 | pnpm check:contract-dist | 330e22b698 | tracked contracts | Pass; all three match. |
| IMP-70 | node autobyteus-server-ts/scripts/typecheck.mjs | 330e22b698 | server types | Pass; production 0, tests 840 in 272 files at baseline. |
| IMP-71 | web nuxt prepare | 330e22b698 | normal app after demo | Pass; types generated. Existing store auto-import warnings. |
| IMP-72 | node autobyteus-web/scripts/typecheck.mjs | 330e22b698 | app, Electron, build, cross-package | Pass; production 0, tests 85 in 35 files at baseline. |
| IMP-73 | Tailwind component CSS | 330e22b698 | render setup | Pass; 132ms. |
| IMP-74 | isolated Vite Vue / headless Chrome preview, Darwin arm64 2026-12-21 | 330e22b698 | AC-005/008/011/012 with auth | Pass; keyboard, two widths, both locales. See screenshots below. |
| IMP-75 | guard:web-boundary | 330e22b698 | web imports | Passed. |
| IMP-76 | guard:localization-boundary | 330e22b698 | locale boundary | Passed. |
| IMP-77 | audit:localization-literals | 330e22b698 | integrated copy | Pass; zero unresolved. |
| IMP-78 | pnpm check:test-catalog | 330e22b698 | catalog after CR-005 | Pass; 3667 files / 65 groups. |
| IMP-79 | python3 scripts/check_licensing.py | 330e22b698 | licensing | Pass; 10108 scanned. |
| IMP-80 | python3 scripts/check_repository_artifact_hygiene.py | 330e22b698 | hygiene | Pass; 127579 scanned, longest path 200. |

### IR-004 integration plan and results

Pre-merge API evidence: **5952c3f077**, only ticket records through **867516839f**. Merge **eda121ce6c** (parents 867516839f and 673baca1f7, 125 incoming commits); CR cleanups **4ac3a41ebc**. The next two commits through 330e22b698 only record FU-006. [IMP-66: exact lists and removed-name check](evidence/IMP-66.txt) records 193 own (150b52b217 → 867516839f), 899 incoming (867516839f → eda121ce6c), 22 both (intersection plus every resolved file). No second merge. **391 checks passed, 1 upstream guard failed** in IMP-60–62/64–65. The setup and gates are separate.

1. **Cheap gates:** IMP-62 (source-schema runner for codegen:check), IMP-68–72, IMP-75–80. Serialized checks with one Vitest worker. Used package type gate scripts directly to avoid duplicate builds under load: shared types freshly rebuilt (IMP-57/67), existing Prisma client for unchanged schema, refreshed Nuxt types (IMP-71). No baseline change. IMP-68 strict against fetched origin/personal 673baca1f7 (also base), HEAD 330e22b698: exit 0. Accept both depth reports for the same catalog → Grok release-channel import as in IMP-54; vendor facts have no installer dependency. No membership change (243/277 on this target), no new reciprocal pair.
2. **Both sides:** five resolutions. The resolver test awaits rows and checks only `{version}` for failed starts, with AGENT_RUNTIME_VERSION_SKIPPED still enforced. AgentRuntimeRow emits auth-changed, not use-previous. English and Simplified Chinese keep the account/key choices and failed-check text, not the old action or intentional skip. Generated graphql.ts came from merged source schema and web operations, not a side selection. Reviewed automatic merges: server types/status and GraphQL, query and web types preserve auth, nullable Switch command and the narrower skip; manager refreshes after auth changes. Tests and demo keep vault coverage, not the old action. GLOSSARY, TESTING, Docker README, runtime and settings docs retain both changes. See IMP-57–60/62/64–67 and the rendered check below.
3. **Ticket cases meeting incoming changes:** IMP-60 tests installs, update and failed-start rules, status and APIF-001 with both page and background reads. The copy recheck still invalidates stale notifications without stranding a sign-in check. IMP-64 covers role, language and Switch. API/E2E owns package, node, real-line and actual GraphQL checks below; pre-merge API passes are not integrated proof.
4. **Incoming cases meeting ticket changes:** IMP-60/61 cover status, auth fixtures, available runtimes, tools and notifications; IMP-64 covers vault, Settings and updates. IMP-62 includes NAS-80 after 306d6d04e7: no longer missing. The same guard now reports NAS-83–89. IMP-63 finds those shared Key Vault rules in the incoming contract (f5001aa506), no IDs in its three scanned trees; neither contract nor guard changed here. This is a coverage assertion, not evidence that access is granted incorrectly. [FU-006](follow-ups.md) sent separately; outside #884’s scope, not patched or waived. No claim that the architecture suite is green.
5. **Execution inputs:** no lock/dependency, TS/Vitest/Nuxt configuration, Prisma schema/SQL migration, server tests/setup or web E2E fixture change. Script/version edits do not change the test environments. Incoming presentation and team stream contracts rebuilt (IMP-69). The real Grok pair uses the disposable vault/keyring helpers and resets auth mode alongside #884 prompt and compaction assertions. Retest it. Other live-home, Anthropic stream and mixed delegation helpers do not drive these cases. Inspected shared setup in the three excluded live suites: Computers retains vault setup and system-level guidance; private GitHub and Codex relay retain level mount and disposal alongside incoming setup. No live execution.
6. **Lists:** app-data registry extended upstream (label-saved-keys, not a Prisma change): order and isolation tests IMP-62. No phone case-ID changes. IMP-65/67 confirm source and compiled demo operations. IMP-78 covers catalog wording; no new group.

**Reuse boundary:** unaffected earlier unit results, e.g. timeout controls and Grok prompt-state logic, stand at their original commits. Reuse API-REV-003 for untouched native installer/layer facts, not old package behavior where status, auth, schema or test setup changed. IMP-60/61 cover the intersecting 05s cases, IMP-67 supersedes 07d. No broad suite rerun. Use rebuilt outputs for integrated checks.

### Earlier implementation rounds

IR-003: diff from 8eadfab1ee rechecked against the impact plan. 156 server + 38 web + 8 mobile source checks + 1 current-schema check passed. IMP-39/40/42/46 supersede earlier results on changed behavior. The final source edit after IMP-44 was a comment only. No baseline changes. Focused checks ran serially at low priority, including single-worker tests at high load. IMP-53 used existing Nuxt setup and IMP-44 shared dependencies instead of a duplicate prerequisite build. **Deferred then, completed by IMP-67:** `autobyteus-ios/scripts/prepare-demo-web.sh --build` at safe load, because the demo operation allowlist changed. Source coverage is not compiled coverage. No API/E2E execution, Docker, real Grok, integration or release in this round.

IR-002: `git diff --name-only a62b1548d1..d5ea0fe881` contains only the status service, its composition, agent-runtime-status-node-installs.test.ts, agent_runtimes.md and settings.md. The new tests use the copy-change call made by the composition in each revision. IMP-30 supersedes the corresponding IMP-04 rows; totals are not additive. The typechecks invoke the same project gate scripts directly, serially with low priority, reusing IMP-28 shared preparation and the existing Nuxt setup instead of running duplicate builds on a busy machine. No change to a type baseline. No release, merge, or live checks in this round.

IR-001: the initial level check supplied the expected new hash before setting level 4. A first local preview setup refused localStorage on a blank document; IMP-15 uses an intercepted synthetic origin instead. Later IR-001 changes after IMP-13 were docs/comments, naming the server version source type, a disposable fixture and limiting the server installer environment. No executable web or schema change. 8d285a3fa8 is comments/docs only. `git diff --check 127a5beb90 b172141629` clean for IR-001; `git diff --check a62b1548d1 d5ea0fe881` clean for IR-002. Earlier receipts already have trailing whitespace in six upstream evidence files; not altered.

IR-001 base merged: **No**. At IMP-26 origin/personal had advanced to 60e7d2903e (99 commits past common base). Integration must retain intervening work including the key-vault changes. Overlap includes GraphQL runtime types, generated web client, settings/runtime docs and AgentRuntimesManager tests. Regenerate after integration; recheck the intersecting runtime contract and UI, type gates and integrated graph. Reuse unchanged results, not duplicate broad runs.

## Frontend Rendered-Result Check

IR-004, IMP-73/74: checked the integrated AgentRuntimeRow and UpdateChecksCard in a component preview with project styles and translations, a synthetic “Work” key label and local event handlers. No secrets, real account or saved settings; external traffic blocked. Enter selected API key and emitted auth-changed. The active choice, billing text and xAI contact remained visible. A busy runtime disabled Switch; once idle, Enter switched to unified. A later failed start showed the skipped version but no version actions. Click/Space toggled checks off and on. No clipping, overflow or page errors. Captures end below contacts.

- EN remote, 1080px: [unified and key selected](evidence/IMP-74-en-result.png), [failed-start skip wraps cleanly](evidence/IMP-74-en-skipped.png).
- zh-CN own, 442px: [focused full-width Switch](evidence/IMP-74-zh-CN-offer.png), [unified](evidence/IMP-74-zh-CN-result.png), [failed-start skip](evidence/IMP-74-zh-CN-skipped.png). Labels stack without colliding with account controls.

IR-003: reviewed the existing Settings row, manager, shared components and bilingual copy. IMP-40 tests the manager and page description. For IMP-42 used the project Vue components AgentRuntimeRow and UpdateChecksCard side by side for inspection only, Tailwind, project translations, synthetic stores/actions and blocked external traffic. No user desktop or connected backend.

- EN remote 1080×1350: [offer](evidence/IMP-42-en-offer.png) and [result](evidence/IMP-42-en-result.png). Keyboard focus visible; no command or extra actions. Version, unified status and sign-in aligned after Switch.
- zh-CN own 442×1350: [offer](evidence/IMP-42-zh-CN-offer.png) and [result](evidence/IMP-42-zh-CN-result.png). Stacked labels and full-width button before; no stray controls after. Contacts wrap and include xAI. Captures cropped to the contacts.
- Both: busy disables Switch; with idle count, Enter emitted Switch; after fixture success the actions area contained zero buttons. Click/Space toggled checks off/on. No clipping, overflow or focus issue observed. IMP-15 is historical, not evidence for the revised UI.

## Downstream Coverage Hints / Executable Work Still Required

1. **Code Reviewer**: review DR-001 integration, the five resolutions, the interactions in IMP-66 and CR-003–005. Compare eda121ce6c with both parents and 4ac3a41ebc with the merge; see IMP-62/63 for FU-006. No independent review or executable sign-off is claimed here.
2. **API/E2E after review**: use `pnpm -C autobyteus-server-ts prepare:source` before server checks (05v). From [API-REV-003](api-e2e-execution-coverage-report.md#api-rev-003-cases), rebuild the integrated package for affected checks. Recheck 03f (both real CLI lines, throwaway home/keyring, stand-in model), 06b/j (runtime GraphQL, busy refusal) and the incoming available-runtime GraphQL, auth and notification cases that use the changed row. Check 06d only where newly reached; do not repeat IMP-62/63 on unchanged inputs.
3. **Image and install proof**: DEC-011/SR-005 applies. Cover the affected 04a/b/04c2 paths (including NI-02, NI-07 and separate NI-09), fresh 05a and one 05c-i2 previous-image recreation on test volumes (AC-006/008: launcher and settled row agree, no click or stale notification, test sign-in file unchanged). For NI cases, set NODE_INSTALLS_CONTAINER_IMAGE to the documented older tag (FU-005); that fixture is distinct from the actual preceding image for AC-006. Reassess 06k/l and unsigned desktop 07b where touched; reuse unaffected results, not stale builds.
4. No live Computers, private GitHub, Codex relay, user containers, installed Grok, accounts, API keys or paid use for integration. Real Grok only under `env -i` and a throwaway home. RK-001 (signed-in Docker turn) remains unproven.
5. **Delivery**: both-architecture pre-merge Server Docker Release `build_only` is required and publishes nothing. It is not the beta. DEC-015 confirms no hold for #884, #888 is not a condition. Only Delivery’s routine RELEASE.md beta checks may use signed-in Claude, Codex and Grok under the plan quota, without modifying the user’s programs, settings or data. Installs, sign-ins, Switch and updates use disposable homes.

## Release handoff for Delivery — REQ-011, SR-004 as revised through SR-009

- **AC-014:** After validation, merge into `personal` and successful release checks, publish **one beta** containing #884, with every artifact required by RELEASE.md, including both Docker architectures. Follow the guide for any failed check or job; report anything missing. No stable release, deployment, change to live containers or installation on the user's machines.
- **Release notes:** Under changes, state that **Use previous version** was removed for all agent runtimes. Delivery must include this section in the ticket's `release-notes.md`:

  > ## What you need to do
  > If you already run AutoByteus in Docker, recreate each existing container once with the new image to get Grok 2.x and newer server versions. Keep the existing root-home, data and Chromium volumes. Your Grok sign-in stays in place; the old Grok 1.x is gone. Update the app and your nodes together: an older app cannot show the Agent Runtimes page of a new node.

- **AC-015:** Verify the **published** beta in throwaway containers with test-owned volumes only. A fresh node must run Grok 2.x and show “Up to date on the unified channel” without Switch. Recreate a node from the preceding image using the beta image and the same test volumes. Confirm 2.x is active there too; no retained 1.x expected. Never use `autobyteus-server-0`, `-1` or `-2`. Record these checks separately from the pre-merge smoke.
