# Implementation handoff — autobyteus-884

## Upstream Artifact Package

- [handoff.md](handoff.md) → [requirements](requirements-doc.md), [investigation](investigation-notes.md), [history](solution-revision-record.md), [design](design-spec.md), [review](design-review-report.md) and [rounds](architecture-review-revision-record.md). Independent architecture review required and passed (ARCH-REV-003, SR-003). [Restart probe](evidence/seen-image-prototype.txt), [managed copies](evidence/managed-copies.txt), [review checks](evidence/arch-rev-002-checks.txt), [follow-ups](follow-ups.md). No separate UI design or rework report.
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-node-managed-channels-884`, branch `codex/autobyteus-884-grok-node-managed-channels`. Common base 150b52b217; target origin/personal. Review changes since 127a5beb90 (architecture handoff) through 8d285a3fa8 (implementation including comments; last behavior change 4de5735244). Local commits, not pushed.

## Current Implementation Summary

**SR-004 delivery update (601f2c9614):** The user requires **one beta after validation and merge into `personal`**, including verification of the published image (UC-010, REQ-011, DEC-010). This replaces the earlier no-release instruction. Design SR-003 and ARCH-REV-003 still stand. This is a handoff addendum, not another implementation round.

Initial [IR-001](implementation-revision-record.md), requirements SR-004, design SR-003, ARCH-REV-001–003. CRR / API-REV / DR and prior implementation findings: N/A. Includes the remaining architecture note AR-007. Grok comes from xAI, Update follows the active copy, and Switch works on nodes using the existing controls. The node records the last image version it saw. Failed Grok prompts no longer disappear behind successful replies, and compaction uses the running command.

## Routing Classification

**Medium / High confirmed; Code Review.** Same owners and responsibilities as “Task Size And Architectural Risk” in the design. Changes are localized to the image and installers, their existing row contract, and two Grok/ACP turn paths. The system level and existing stores affect all image nodes. No escalation trigger observed in implementation checks. No direct-route self-review applies. Source review is independent of the pending executable checks.

## Reviewed Behavior Implementation Trace

| UC | Actual path and result | Checks / remaining evidence |
| --- | --- | --- |
| 001 | Dockerfile.monorepo uses xAI's unified installer in a scratch home, copies the native agent-host as /usr/local/bin/grok, verifies path/ELF/version; system-level.json = 4. Smoke rejects npm or wrong channel. Temporary computers still use the image. | IMP-05/06/27; both real architectures still needed. |
| 002 | AgentRuntimeNodeInstalls → runtime-newest-version (active launcher, only trailing [unified] means unified) → catalog homeScript → runtime-package-install. Exact version, dedicated home and temp, only the real file inside it kept. Update reads the channel again; a missing install gets unified. RuntimeProcessOperation signals the installer group on stop/timeout; timeout beats stale output. EN and zh-CN name xAI. | IMP-04/07/11b/15/17/18. Container pass outstanding. |
| 003 | startUsePrevious swaps copies through the shim and checks the chosen version; copy lookup uses the existing npm location when necessary. Reopening retains the selection through a second rollback in both sequences. | IMP-07/17, cases A/B. |
| 004 | reconcileCommand replaces a store copy only with a newer, unskipped, unseen image version; switchTo retains seenImage during operations. On an unreadable active image, clear it for retry (AR-007); if already on a store copy, keep it. | IMP-07/17, including both C cases; real image + existing volume pending. |
| 005 | Agents still use the shim, not a path chosen by the vendor. Sign-in remains outside the installer home. | Fixture and isolation checks only. Launcher + stand-in model still required; signed-in turn unproven. |
| 006 | grok-build-prompt-signals → prompt_completed → AcpTurnPrompts.promptEnded → AcpAgentSession.turnFailure. Only a matching running agent prompt sets this failure. Wait for outstanding replies; use ACP reason, agent result or explicit missing-reason text. Client rejection remains separate. | IMP-09→10/17, real-agent HTTP 400 still needed. |
| 007 | Grok profile recognizes /compact alone or followed by whitespace; messageSent records it per request. Converter keeps the running prompt's trigger through end/abandonment. Without a start, use the prompt; without either, manual. | IMP-09→10/17, real versions still needed. |
| 008 | Grok strategy and node catalog use grok-release-channels. User installs keep the vendor check, local command and remote instruction. | IMP-04/11b; user installation untouched. |
| 009 | Existing status-service refusals and mutation → node startSwitchChannel. Reuse an equal previous copy, otherwise stage and check the offered version. Only explicit Switch may retry a skip. switchArgv/switchCommand nullable across server, GraphQL, generated types, web and helper; node has no command. Existing AgentRuntimeRow works in either window. | IMP-04/07/11b/14/15/17. Node run pending. |
| 010 | Delivery follows RELEASE.md to publish and check one beta after merge. No product code change. | AC-014/015 pending; see release handoff below. |

Scope Guardrail: **Yes**. No change to accounts, launch settings, stream/storage schema, installer policy of user installs, or the UI action layout. Key references updated: Docker README, GLOSSARY, agent_runtimes, settings, grok_build_runtime and agent_memory.

## Assumptions and risks

- xAI's scripts and version formats are those observed in the investigation. Both scripts use GROK_CHANNEL=stable internally; the script URL selects the release line. An offer can disappear before install; failure keeps the old copy and the status re-check refreshes the offer.
- RK-001: no evidence for a signed-in Grok 2.x turn in a Docker node. State that in delivery. RK-002/FU-001: ~292 MB per copy, ~700 MB during installation, separate ~375 MB per 2.x runtime under /root/.grok may accumulate. No cleanup here. FU-002: retire 1.x only once stable changes.
- Existing containers need recreation with the level-4 image to take the new package. Preserve the root home, data and Chromium volumes. No container, user's Grok, account, API key, paid call, release or deployment used for these checks.

## Task Design Health Assessment Implementation Check

Behavior Change and Bug Fix; assessment matched. Boundary/ownership of channel rules, local source/stop/trigger defects and missing invariants for prompt failure and image identity. Refactor Needed Now: extracted shared Grok facts and newest-version reading; catalog source variant owns vendor-specific settings. Existing queue, shim, operation, status, ACP and UI owners remain. No design challenge or deviation.

**Graph disposition** (IMP-16, IMP-26): accept both depth 2 and depth 3 reports of the one value import from agent-runtime-installs/agent-runtime-install-catalog to grok/grok-release-channels. Catalog consumes vendor facts and policy; the latter imports only runtime-version, not the installer. Membership unchanged (243/276); no new reciprocal pair. Matches the architecture review.

## Legacy / Compatibility Removal Check

- No new compatibility wrapper or old install path. Removed npm Grok acquisition, engine and environment special cases, old private offer logic and node switch refusal. Existing copy location is approved data, not a second installer. No known dead code left in changed product areas; no new out-of-scope dead code or follow-up. NI-02's npm slowdown belongs to the container suite update below.
- Shared design guidance reapplied; distinct homeScript source, offer types mirrored once per boundary. No principle exceptions. Largest touched handwritten production files: acp-agent-session 439 nonblank lines, agent-runtime-node-installs 411, converter 320. Largest production delta 108 lines changed. Generated GraphQL output is regenerated, not handwritten; no line growth.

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

## Checks Run

The evidence file for each ID is `evidence/<ID>.txt`; its header includes date, actual command (including file names/filters), commit, environment and local full output path. Same environment throughout as above. Reproductions and superseded attempts retained. Final results: **305 server** (181 runtime/installer, 85 turn/compaction, 39 adjacent controls), **39 web**, **45 Python** unit checks passing, counting each case once. No API/E2E or image-build sign-off.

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

The initial level check supplied the expected new hash before setting level 4. A first local preview setup refused localStorage on a blank document; IMP-15 uses an intercepted synthetic origin instead. Changes after IMP-13 were docs/comments, naming the server version source type, a disposable fixture and limiting the server installer environment. No executable web or schema change. 8d285a3fa8 is comments/docs only. `git diff --check 127a5beb90 HEAD` clean for implementation. Earlier receipts already have trailing whitespace in six upstream evidence files; not altered.

Base merged: **No**. At IMP-26 origin/personal had advanced to 60e7d2903e (99 commits past common base). Integration must retain intervening work including the key-vault changes. Overlap includes GraphQL runtime types, generated web client, settings/runtime docs and AgentRuntimesManager tests. Regenerate after integration; recheck the intersecting runtime contract and UI, type gates and integrated graph. Reuse unchanged results, not duplicate broad runs.

## Frontend Rendered-Result Check

REQ-004/009 and DS-005 reuse Settings components; no new interaction spec. Reviewed AgentRuntimesManager and row layout, shared update controls, contact copy and both locales. Used TESTING.md Nuxt component checks plus a local Vite preview of the actual AgentRuntimeRow and UpdateChecksCard with project Vue, Tailwind and translations, synthetic stores/actions and requests blocked. No user desktop process involved. The two components are shown together for inspection, not a proposed combined page.

- [1080×1350 EN remote, before](evidence/IMP-15-en-offer.png): stable line and unified offer separate, visible keyboard focus, no command, xAI listed. [442×1350 zh-CN own, after](evidence/IMP-15-zh-CN-result.png): stacked row, channel, previous action, wrapped contacts including xAI. Screenshots cropped at the contacts. Inspected both transitions at both widths.
- Busy disabled Switch. After clearing the count, Enter on Switch emitted the action; fixture response changed channel and removed Switch. Click/Space toggled background checks off and on. No overlap, clipping, horizontal overflow or in-scope visual defect. IMP-11b covers additional checking/failed and user-install states. IMP-15 does not prove a connected server switch.

## Downstream Coverage Hints / Executable Work Still Required

1. **Code review first**, including AR-007, removal, use of previous on explicit retry, group signalling, isolation, two turn paths and the graph disposition. Then API/E2E makes its independent selection and owns remaining executable tests, support code and TESTING.md. These were not run as implementation checks.
2. Follow design “Guidance For Implementation”. Add HTTP 400 to tests/support/grok-local-model.ts and own-prompt failure, joined/next input and manual /compact to grok-build-real-versions.e2e.test.ts for 1.x + 2.x. Local model only. Use env -i and disposable homes, no credentials. Check the nullable node offer and user command, idle/busy, ordinary and automatic Update, Switch and unchanged sign-in fixture with the actual launcher.
3. Add tests/support/docker-node-system-level.ts and wire agent-runtime-node-installs-container, running-runs-docker-node, github-private-repository-docker-node and codex-login-token-relay-docker plus Computers image setup and TESTING.md. Only for tests independent of the changed system part, mount a disposable read-only level file (from system-level.json) over /opt/autobyteus/system-level on older :beta. In NI-02 slow Claude's npm download, not Grok. Exercise a stale stable_version, stable Update, Switch, one-file store and clean staging, previous, restart, Switch again, agent tool and answer.
4. Separately test an actual image from this branch (not a mount substitute): native 2.x, no npm or Switch, old npm volume adoption, both rollback paths and restarts. Smoke both architectures. Before merge delivery must arrange the nonpublishing Server Docker Release `build_only` run per RELEASE.md. This pre-merge run is not the beta. Never use the user's Grok, auth files, shell key, paid providers or autobyteus-server-0/-1/-2. Keep RK-001 and the Task Manager answers in [handoff.md](handoff.md) with the final result.

## Release handoff for Delivery — SR-004

- **AC-014:** After validation, merge into `personal` and successful release checks, publish **one beta** containing #884, with every artifact required by RELEASE.md, including both Docker architectures. Follow the guide for any failed check or job; report anything missing. No stable release, deployment, change to live containers or installation on the user's machines.
- **Release notes:** Delivery must include this section in the ticket's `release-notes.md`:

  > ## What you need to do
  > If you already run AutoByteus in Docker, recreate each existing container once with the new image to get Grok 2.x and newer server versions. Keep the existing root-home, data and Chromium volumes. Your Grok sign-in stays in place.

- **AC-015:** Verify the **published** beta in throwaway containers with test-owned volumes only. A fresh node must run Grok 2.x and show “Up to date on the unified channel” without Switch. Recreate a node from the preceding image with a stored Grok 1.x copy using the beta image and the same test volumes. Confirm 2.x is active and 1.x is kept as the previous version. Never use `autobyteus-server-0`, `-1` or `-2`. Record these checks separately from the pre-merge smoke.
