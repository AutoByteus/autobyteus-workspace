# Implementation Handoff — autobyteus-882

## Upstream Artifact Package

[Handoff](handoff.md) · [Approved requirements](requirements-doc.md) SR-005 · [Investigation](investigation-notes.md) · [Design](design-spec.md) SR-004 · [History](solution-revision-record.md).
The [isolated probe](probes/grok-channels-probe.sh) and [observations](evidence/grok-channels-probe-20261220.txt) inform the tests. The UI table is in the requirements. Architecture review N/A (direct).

## Current Implementation Summary

[IR-002](implementation-revision-record.md) replaces the local manual-only alternative in IR-001. Trigger: the user's request for one click via Solution Designer (Requirement Gap SR-003 and revised design SR-004, d29fddc2ee). No review findings or reports; ARCH-REV, CRR, API-REV and DR: N/A.

**Switch to 2.0.25** on the desktop's own node asks the server to run Grok's switch once. The server obtains the command from its own channel reading, checks the installed version after it runs and refreshes the row. A remote window gets the command instead of the button. Update, notifications and automatic updates continue to follow the installed channel.

**Delivery update (SR-005, 97591aaf51):** The user approved one new beta after validation and merge into `personal`, plus verification of the published beta. This replaces the earlier release restriction. Software scope, SR-004 design, IR-002 and the API/E2E checks for AC-001–014 are unchanged. See [delivery instructions](#delivery-after-merge).

## Routing Classification

**Medium / Low, confirmed** ([design classification](design-spec.md#task-size-and-architectural-risk)). Existing strategy, process runner, refusal rules, row operation, client and verification. Only an explicit user action can request the additional operation. No new automatic action, permission model, persistent state, vendor configuration writer or deployment boundary. Direct API/E2E after lightweight self-review; no escalation trigger.

## Reviewed Behavior Implementation Trace

| UC | Actual path and result | Checks |
| --- | --- | --- |
| 001, 002 | Open / Check again → checkAgentRuntimes → check → UserInstalls → Grok strategy. A nonblank own channel is retained, and only stable or alpha triggers a public unified read. Compare to own latest, not installed. AgentRuntimeUpdates → AgentRuntimes query → AgentRuntimeRow keeps Update tied to own latest. Offers Switch separately where the window can update. | IMP-15–17,20 |
| 003, 004 | Missing/blank channel skips fetch. Unknown channel is named without fetch. A failed own check clears both facts and latestVersion; successful retry restores them. Removal clears them too. | IMP-15,16 |
| 005 | Grok's newerUnified isolates HTTP, timeout and unusable answer failures. Only the offer disappears, even after prior success. | IMP-15,16 |
| 006 | updateAgentRuntime → UserInstalls.startUpdate → existing updateArgv; still just grok update. | IMP-15,16,20 |
| 007 | checkInBackground → same checkNewest → row with note. listUpdateStates stays unchanged. Reconciliation and the automatic update pass never treat a newer alternative as an update. | IMP-15,16 |
| 008, 009 | Other strategies and AgentRuntimeNodeInstalls return their usual versions, both extra fields null. npm stays the node source for Grok. No offer means no switch. | IMP-15,16 |
| 010 | A remote window on a user-installed runtime shows selectable command text from GraphQL, no link or button. | IMP-16,18,20 |
| 011 | Manager → useAgentRuntimes → switchAgentRuntimeChannel(runtimeKind) → status service requires idle, installed, no active agents and a current offer. No offer or a check in progress: AGENT_RUNTIME_NO_NEWER_CHANNEL. UserInstalls executes the server's switchArgv through runVendorCommand. Success requires exit 0 and a newer version. runChange handles progress, result and recheck. The localized row announces outcomes including quick refusals and allows retry when the offer returns. | IMP-14–21 |

Scope Guardrail respected: yes. Implementation checks are not executable validation sign-off.

## Key Files Or Areas

- 3f675ad8ea → 4a6e341e42: server runtime-management/agent-runtimes types, ports, strategies, UserInstalls and status service; runtime-management/agent-runtime-installs node installer; api/graphql/types/agent-runtimes.ts. Unit coverage and scripted CLI/source fixtures.
- 552ad1183f → 3a078f9e85: web types, query, mutation, generated/graphql.ts, demo operation inventory, AgentRuntimeRow.vue, AgentRuntimesManager.vue, presentation, composable, en/zh-CN catalogs and AgentRuntimesManager.spec.ts. 5544672581 drops one unreferenced type alias.
- d84bb0d968 → abeb3fc266: GLOSSARY.md, server docs/modules/agent_runtimes.md, web docs/settings.md.

## Important Assumptions

The vendor names a channel on 1.x and may omit it on 2.x. There is no account preflight: Grok makes the sign-in and organization decision.

## Known Risks

The optional source may delay the Grok result by the existing 10 s timeout. An executable override appears literally in the remote command. Signed-in switching and signed-in 2.x runs were not exercised; see [FU-001/002](follow-ups.md) for node installs and live coverage.

## Task Design Health Assessment Implementation Check

Bug Fix / Shared Structure Looseness / Refactor Needed Now, matched. The reproduction lost the channel at the bare string return. All strategies and both installers now return NewestVersionReading; a single generation-guarded checkNewest replaces both comparison blocks. Foreground sign-in still proceeds independently. The explicit switch and Update share the same vendor command runner and verification rule. No further design impact.

## Legacy / Compatibility Removal Check

- Self-review against SR-004: traced success, failure, stale reads, refresh, absent offer, active agents, sign-in, exact argv, notification and automatic inputs, node registry reads, GraphQL nullability and inputs, generated diff, localized page states and keyboard actions. Only the Grok strategy names the target channel. The mutation takes runtime kind only; no executable, version, flags, channel or command from the client.
- Removed the temporary infoUrl, vendor link and manual-only local copy. No compatibility union, adapter, parallel service or obsolete display path. Export/use search found the unused AgentRuntimesState alias; removed it. No unrelated dead code finding. Rechecked project design principles and file sizes: largest authored production file 477 nonblank lines (status service); largest authored production delta 74 lines against base. Generated GraphQL refreshed by the existing generator; no manual edits.

## Persisted Data Transition Check

Not Affected ([decision](design-spec.md#persisted-data--state-transition-decision)). In memory only; no AutoByteus persistence, schema migration or fallback. Only Grok's own explicit command changes its installation.

## Environment Or Dependency Notes

Darwin arm64, Node 22.23.1, pnpm 10.28.2 at workspace root (preview logged 10.28.1 under web), 2026-12-20. Frozen install, server prebuild and Nuxt prepare. The first collection attempts before full setup lacked axios, then the Prisma client; workspace install and Prisma generation fixed setup before IMP-01. Codegen used codegen:local --schema-file with buildGraphqlSchema and the same printSchema as the architecture check. No running app required.
Checks marked clean used a fresh temporary HOME/TMPDIR and env -i with PATH and Corepack cache only (plus explicit test flags). Implementation checks used no account, private artifact, installed runtime, vendor call, live app or paid call. They did not publish or deploy anything. Test fixtures never need real credentials.

## Test Impact Plan

### IR-002 change plan (SR-003/004, before editing d29fddc2ee)

Retain group selection below. Cross-cuts 3, 5 and 7 also cover the Switch operation, button and fake, and the unreachable Settings mutation list for the mobile demo (build-release, ios-app, web-shell). Searched all catalog files with rg -l for infoUrl, newerChannel, switchCommand, removed About texts, AgentRuntime{Operation,Installer,StatusService,NodeInstalls,Row,NewerChannel}, UserInstalls, useAgentRuntimes, manager, presentation, mutations, queries, catalogs, CLI, Grok strategy, previous-version/update actions and guard helpers, unreachable-operations (39 hits, only mobileBuildChecks additional to the 107 below). No new catalog folder needed. Self-review search: rg AgentRuntimesState across the repository (excluding tickets) found just the unused type export; Stale / Remove, no test reads it.

| Case | Group | Decision | AC | Reason |
| --- | --- | --- | --- | --- |
| agent-runtime-strategies and status fixtures, agent-runtimes-resolver and fake-node-installer | runtime-management | Needs Update | 001,008,011,013 | Server owns argument array, resolver derives command, new installer method |
| AgentRuntimesManager manual-only assertions, local and remote | runtime-management | Replace | 001–002,009–010 | Short note and one-click switch locally, command remotely, remove link assertions |
| Service, installer, resolver and page switch behavior | runtime-management | Add | 010–013 | User-only action, guard order, once, progress and announcement, unchanged-version failure, retry and re-check |
| Automated check and ordinary update with alternate channel | runtime-management, updates | Add | 007,014 | Never run the switch through notifications or automation |
| CLI fixture; downstream browser/GraphQL scenarios | runtime-management, #7 users | Needs Update | 001,009–013 | Script switch success and signed-out refusal, API/E2E owns executable journeys |
| NotificationCenter.automation.spec.ts runtime fixture | updates | Needs Update | 008,014 | IMP-23 found missing channel and newerChannel in the typed Claude row. Set both null. Notification assertions remain valid. |
| mobileBuildChecks, read-only cases, node rollback, other search hits and remaining previously selected cases | All above | Still Valid | 003–008,014 | Add unreachable demo operation to settings inventory, not demo behavior. No contract change to ordinary update, sign-in or node actions. |

### IR-001

Planned on e6d7042db2 before editing code. TEST-CATALOG.md → pnpm --silent test-catalog:files (all 65 group IDs; includes gated files).

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| runtime-management, grok-runtime | Own-channel truth, newest reading, row, port, GraphQL and fixtures | 3, 5, 7 |
| codex-runtime, claude-runtime, antigravity-runtime, deepseek-runtime | Strategy return type; shared fakes | 3, 7 |
| updates | Background check, notification and automatic action boundary | 3, 7 |
| settings, web-shell, node-access, phone | Page, locale catalogs, remote and narrow presentation | 5 |
| app-config, app-pages, llm-providers, run-settings, projects, run-history | Scripted CLI or shared server runtime helper users; not changing availability/registration/readiness (#10) | 7 |
| build-release, ios-app, others | Generated schema/demo guards, whole-tree checks | 5 |

Unaffected groups (including keyword-only matches):

- No agent execution, switching, messages, credentials, tools or prompts: autobyteus-runtime, acp-runtime, runtime-switch, agent-runs, streaming, conversation-view, composer, background-tasks, compaction, token-usage, agent-tools, mcp-and-tool-lists, skills, memory, memory-sync, work-journal, agent-definitions, agent-packages, teams, orgs, collaboration, restart-resume, stream-contracts.
- No filesystem, session, network or host setup changes: context-files, user-files, file-explorer, workspaces, terminal, computers, remote-access, remote-collaboration, extensions, migrations, server-lifecycle, android-app, desktop-shell, message-gateway.
- No application launch, SDK or library change: app-catalog, app-runtime, app-sdks, ts-llm, ts-tools, ts-agent, ts-memory, ts-other.

| Name or owner | Command | Tests found |
| --- | --- | --- |
| No removed names. Changed strategies, installer and status owners, GraphQL, settings and fixtures | rg -l across catalog paths for readLatestVersion, readNewestVersion, AgentRuntime{Status,Strategy,Installer,NodeInstalls,Row,Updates}, UserInstalls, agent-runtime-{status-service,types,installer,strategy,node-installs,installs}, user-installs, agentRuntimes / AgentRuntimes / agent-runtimes, latestVersion, AGENT_RUNTIMES and checkAgentRuntimes variants. Also rg across all sources for both port methods and agent-runtimes-{fake-cli,e2e-harness,vendor-sources}. | Port hits below; helpers include non-test fixtures. Remaining hits include available runtimes, run status, application setup, update notices and reads of unrelated latestVersion fields. |

| Case | Group | Decision | AC | Reason |
| --- | --- | --- | --- | --- |
| agent-runtime-strategies own and other sources, user-installs passthrough | runtime-management | Needs Update | 003,008 | All ports now return readings |
| Grok scripted stable/alpha, no channel, failed, same/older and unknown source in strategy suite | runtime-management | Add | 001–004,006 | Red first; isolate all GETs and assert argv |
| agent-runtime-status-service, agent-runtime-update-automation, agent-runtimes-resolver, available-agent-runtimes-service, status-fixtures, fake-node-installer | runtime-management | Needs Update | 001–008 | Replace bare string answers; node-installs-fixtures throwing stub still valid |
| Row clears on failure/removal, recovers; background facts exclude other version; node nulls | runtime-management, updates | Add | 005,007,008 | Exercise both paths |
| AgentRuntimesManager fixture and status assertions | runtime-management | Needs Update | 008 | Nullable facts on every row |
| Local/remote, own update, localized, hidden during checks, no action | runtime-management | Add | 001–005,009,010 | DOM/component cases |
| Agent runtimes fake CLI, server harness and browser source fixture | runtime-management + #7 users | Needs Update | 001–006 | Control named/absent channel, never contact vendor |
| Scripted GraphQL and browser journeys incl. source failures, isolated real CLI | runtime-management | Add | 001–010 | API/E2E owns executable cases |
| Existing scripted sign-in, availability, notification/rollback, app, run and model tests; other strategy, resolver, schema and locale checks; remaining picked cases and search hits | All above | Still Valid | 006–010, regressions | Same launch and own-version actions, availability and notification contracts. No change to unrelated run statuses, SDK models, settings navigation or delivery guards. No case replaced or removed. |

Selection: IMP-01–13. The all-catalog search covered 3,660 files (107 path hits). In particular the runtime page probe uses both shared fakes, while application/model probes can share the CLI without stubbing vendor sources. The shared CLI now names no channel unless a test sets grok-channel; the page probe sets stable and provides a unified response. The extra setup lines in its createFakes are fixture data only.

## Checks Run

Environment above. Exact command arguments appear in the named receipts under evidence/; the clean wrapper is equivalent to env -i PATH=… HOME=<temp> TMPDIR=<temp> COREPACK_HOME=<cache>. Raw logs and transient fixture scripts under /tmp/imp882-work/ir2/ on this machine. Only the recorded excerpts and synthetic preview images are needed. No base merge; base origin/personal d206c7f151.

### IR-002 — current

The server is unchanged since 4a6e341e42. After the UI tests the only web changes were documentation, an unused type deletion (no callers) and the separate notification test fixture. IMP-26 checks all web types after both edits; IMP-27 replaces the notification portion of IMP-16. No baseline file changed. 181 automated tests across IMP-15/16/17/19 with IMP-27 counted in place of its original 11. No downstream suites counted here.

| ID | Command / steps | Commit | Code and criteria | Result | Receipt and marker |
| --- | --- | --- | --- | --- | --- |
| IMP-14 | Clean server Vitest, status service -t "switches only on request" | d29fddc2ee + reproduction | AC-011 | Fail (expected red) | IMP-14-switch-red.txt: service.startSwitchChannel is not a function |
| IMP-15 | Clean server Vitest, nine files per receipt, one worker | 4a6e341e42 | Strategies, installers, foreground/background, resolver, rollback, automation, fake disposal; AC-001–008,011–014 | Pass | IMP-15-server.txt: 130 passed |
| IMP-16 | Clean web test:nuxt manager, read-only composable, catalogs, notification center, one worker | 3a078f9e85 | Row, updates, state changes, remote copy, locales AC-001–005,008–014 | Pass | IMP-16-page.txt: 42 passed; see IMP-27 |
| IMP-17 | Clean server Vitest web-generated-graphql-current | abeb3fc266 | Generated schema and client | Pass | IMP-17-graphql.txt: 1 passed |
| IMP-18 | Web guard:web-boundary, guard:localization-boundary, audit:localization-literals (clean) | abeb3fc266 | UI boundaries and AC-010 | Pass | IMP-18-web-guards.txt: both Passed; zero unresolved findings |
| IMP-19 | Clean NUXT_TEST=true web Vitest mobileBuildChecks.spec.ts | abeb3fc266 | Source operation coverage, including mutation inventory; not demo build | Pass | IMP-19-demo.txt: 8 passed |
| IMP-20 | Headless Chrome component preview and interactions below | abeb3fc266 | AC-001,002,009–013 | Pass | IMP-20-render.txt: one Switch, distinct Update, exact remote selection, blocked key; ten IMP-20-*.png screenshots |
| IMP-21 | Run fake switch in throwaway HOME twice; inspect exit and version check | abeb3fc266 | CLI fixture AC-011,012 | Pass | IMP-21-switch-fake.txt: refusal 1, retry 0, 1.0.116 → 2.0.25, channel absent |
| IMP-22 | Clean pnpm -C autobyteus-server-ts typecheck | 5544672581 | Server source, consumers, tests | Pass | IMP-22-server-types.txt: 0 production; test baseline matched (848 in 275 files) |
| IMP-23 | Clean pnpm -C autobyteus-web typecheck (IMP-10 resumed) | 5544672581 | All four web projects | Fail, corrected at 05c0f679f7 | IMP-23-web-types.txt: TS2739 in NotificationCenter.automation.spec.ts; added the two null fields to Claude fixture |
| IMP-24 | pnpm check:test-catalog; python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py | 5544672581 | Test map, source tree; no new paths in later fixture edit | Pass | IMP-24-project.txt: 3,660 test files; all exit=0 |
| IMP-25 | pnpm check:module-cycles --ticket | 5544672581 | Committed sources; later fixture edit has no changes to imports | Pass | IMP-25-cycles.txt: 0 new reciprocal folder pairs, no finding |
| IMP-26 | Clean pnpm -C autobyteus-web typecheck | 05c0f679f7 | All four web projects, including cross-package tests | Pass | IMP-26-web-types-fixed.txt: 0 production; test baseline matched (85 in 35 files) |
| IMP-27 | Clean web test:nuxt NotificationCenter.automation.spec.ts --run --maxWorkers=1 | 05c0f679f7 | Corrected fixture; notification actions AC-008,014 | Pass | IMP-27-notifications.txt: 11 passed |

### IR-001 — history

See 9adfc722dd for the complete original handoff. Do not treat the manual-only UI, original schema or deferred typecheck below as current. IMP-02's runtime-version and available-agent-runtimes-service cases and IMP-11's source stub behavior were unchanged.

| ID | Command / steps | Commit | Code and criteria | Result | Receipt and marker |
| --- | --- | --- | --- | --- | --- |
| IMP-01 | Clean server Vitest, agent-runtime-strategies -t "reports stable" | e6d7042db2 + reproduction | Old Grok, AC-001 | Fail (expected red) | IMP-01-red.txt: expected '1.0.116' to deeply equal |
| IMP-02 | Clean server vitest run --no-watch --maxWorkers=1, eleven files per receipt | 3f675ad8ea | Strategies, installers, foreground/background, resolver, availability, notification/rollback, fake disposal; AC-001–008, QR-001 | Pass | IMP-02-server.txt: 164 passed |
| IMP-03 | Clean web test:nuxt manager, read-only composable, catalogs --run --maxWorkers=1 | 552ad1183f | Row, updates, state changes, remote copy, locales AC-001–005,008–010 | Pass | IMP-03-page.txt: 29 passed |
| IMP-04 | Clean server Vitest web-generated-graphql-current | d84bb0d968 | Generated schema and client, negative control | Pass | IMP-04-graphql.txt: 1 passed |
| IMP-05 | Web guard:web-boundary, guard:localization-boundary, audit:localization-literals (clean) | d84bb0d968 | UI boundaries and AC-010 | Pass | IMP-05-web-guards.txt: both Passed; zero unresolved findings |
| IMP-06 | Clean NUXT_TEST=true web Vitest mobileBuildChecks.spec.ts | d84bb0d968 | Source operation coverage, not demo build | Pass | IMP-06-demo.txt: 8 passed |
| IMP-07 | Isolated headless Chrome component preview below | d84bb0d968 | AC-001,002,009,010 | Pass | IMP-07-render.txt and IMP-07-{wide,compact,remote,narrow}.png: matching width/scroll and keyboard focus |
| IMP-08 | pnpm check:test-catalog; python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py | d84bb0d968 | Test map, source tree | Pass | IMP-08-project.txt: 3,660 test files; all exit=0 |
| IMP-09 | Clean pnpm -C autobyteus-server-ts typecheck | d84bb0d968 | Server, consumers, tests | Pass | IMP-09-server-types.txt: 0 production; 848 existing test errors in 275 files, baseline matched |
| IMP-10 | Clean pnpm -C autobyteus-web typecheck | d84bb0d968 | Web incl. cross-package tests | Not run — deferred | IMP-10-load.txt: machine above 20; run downstream before acceptance |
| IMP-11 | Isolated fake CLI and both vendor fixtures with real fetch replaced by a throw | d84bb0d968 | Scripted channel controls, AC-001/003 | Pass | IMP-11-fixtures.txt: stable, alpha, absent, 2.0.25 and 503 |
| IMP-12 | pnpm check:module-cycles --ticket | d84bb0d968 | Committed sources; target/base origin/personal d206c7f151 | Pass | IMP-12-cycles.txt: new reciprocal folder pairs: 0; no warnings |
| IMP-13 | Web tsc --project on the six files in the receipt, strict with Nuxt alias | d84bb0d968 | Type, presentation, operation, generated output, catalogs | Pass | IMP-13-focused-types.txt: exit=0 |

## Frontend Rendered-Result Check

Inspected against the normative UI table in SR-003. Vite component fixture in isolated headless Chrome with the real Manager, Row, composable, project Vue plugin, locale catalogs, icons and Tailwind. Mocked Apollo and window/node stores, external network intercepted. IMP-20 records actions and visible text. Not the full browser probe or a packaged desktop.

- Desktop local, English (1152 px) and Chinese (375 px): compared status, note and actions with adjacent controls. No extra link, dialog or command by the button. Tab focused Switch. Enter sent one switch, displayed progress with the command and latest line, then a refusal with unchanged version and the vendor's message. Clicked retry. Success announced both versions; the refreshed row no longer offered Switch.
- 980 px: ordinary Update remained distinct and sent its own mutation. At 1100 px with agents running, the reason was visible and Enter on the blocked button sent nothing.
- Remote 390 px English and 360 px Chinese: no button. Selected the exact text of the command; even the long executable wrapped within the row. No visual or interaction defect required another iteration.

## Downstream Coverage Hints And Executable Validation Still Required

- API/E2E owns scripted GraphQL (update the harness selection/type and mutation for its assertions), end-to-end page/phone coverage, broader selected and others groups, demo build and applicable fresh-start checks for generated/** including unsigned desktop build. No integrated server, mobile build, packaged app or API/E2E run here. IMP-26 closes the deferred Nuxt gate. Run the server prebuild when needed to regenerate untracked SDK dist outputs.
- Set the fake's grok-channel file to stable or alpha **only with the vendor stub installed**; none or missing simulates no channel. Set grok-latest to control the own latest. Server installVendorSourceStub().answers.grok accepts status/body; GROK_UNIFIED_URL is in the recorded requests. The browser fixture uses sources.grok. Assert separate latestVersion and newerChannel, no extra GET on unnamed channel, own-only Update, and failure/recovery.
- Scripted grok-switch defaults to refusal; succeed moves the current/latest version to grok-unified-version (default 2.0.25) and clears the named channel. To assert progress, set grok-switch-finish to wait before starting a success and then write complete. Assert one switch command on explicit action, no automatic switch.
- Real signed-out 1.x before/after, refusal and 2.x checks: use the probe and the design's isolation rules. Any real Grok and its server must use env -i and fresh test-owned homes, paths and data. Never use the founder's installs, account, private screenshots, running app or ~/.grok. No signed-in switch or paid calls.

## Delivery After Merge

Please carry UC-012 / REQ-008 (DEC-008) to Delivery. The pre-merge unsigned build is not verification of the published beta.

- **AC-015:** After validation, merge into `personal` and successful release checks, Delivery publishes **one new beta** containing this change under [RELEASE.md](../../../RELEASE.md). Record the checks and artifacts in the release report. Follow the guide for any failed check or job and report what is missing.
- **AC-016:** Download the published macOS beta and start it with isolated throwaway data, home and Grok 1.x. In Settings → Agent Runtimes, verify “Up to date on the stable channel”, the newer unified version note and the Switch button. If starting the beta safely is impossible, document the limitation and show that the released code includes the change.
- No stable release, deployment, installation over the founder's app, live data change, access to the founder's account or `~/.grok`, or paid calls.
