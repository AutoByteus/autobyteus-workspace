# Implementation Handoff — autobyteus-882

## Upstream Artifact Package

[Handoff](handoff.md) · [Approved requirements](requirements-doc.md) SR-001 · [Investigation](investigation-notes.md) · [Design](design-spec.md) SR-002 · [History](solution-revision-record.md).
The [isolated probe](probes/grok-channels-probe.sh) and [observations](evidence/grok-channels-probe-20261220.txt) inform the tests. No separate UI spec. Design review/report and architecture revision N/A (direct); no rework trigger.

## Current Implementation Summary

Initial · [IR-001](implementation-revision-record.md) · SR-001/002. ARCH-REV, CRR, API-REV, DR and findings: N/A.
The newest version stays the version the installer can install. The row can also say which channel that is and describe a manual alternative. The alternative cannot be selected by Update or by a background pass.

## Routing Classification

**Medium / Low, confirmed** ([design classification](design-spec.md#task-size-and-architectural-risk)). One strategy owns the extra public read, existing owners carry the result, and the sole GraphQL client changes alongside its server. No new action, storage, vendor settings, permissions, coordination or deployment boundary. Direct API/E2E; lightweight implementation self-review completed below. No escalation trigger.

## Reviewed Behavior Implementation Trace

| UC | Actual path and result | Checks |
| --- | --- | --- |
| 001, 002 | Open / Check again → checkAgentRuntimes → check → UserInstalls → Grok strategy. A nonblank own channel is retained, and only stable or alpha triggers a public unified read. Compare to own latest, not installed. AgentRuntimeUpdates → AgentRuntimes query → AgentRuntimeRow keeps Update tied to own latest. | IMP-01–04,07 |
| 003, 004 | Missing/blank channel skips fetch. Unknown channel is named without fetch. A failed own check clears both facts and latestVersion; successful retry restores them. Removal clears them too. | IMP-02,03 |
| 005 | Grok's newerUnified isolates HTTP, timeout and unusable answer failures. Only the note is absent, even after prior success. | IMP-02,03 |
| 006 | updateAgentRuntime → UserInstalls.startUpdate → existing updateArgv; still just grok update. No switch mutation or button. | IMP-02,03,07 |
| 007 | checkInBackground → same checkNewest → row with note. listUpdateStates stays unchanged. Real notification service sees no notification or automation candidate for a newer alternative alone. | IMP-02 |
| 008, 009 | Other strategies and AgentRuntimeNodeInstalls return their usual versions, both extra fields null. npm stays the node source for Grok. | IMP-02,03 |
| 010 | AgentRuntimeRow uses the same node-access distinction as the sign-in hint. Remote wording, selectable command and vendor link in English and Chinese. | IMP-03,05,07 |

Scope Guardrail respected: yes. Implementation checks are not executable validation sign-off.

## Key Files Or Areas

- 3f675ad8ea: server runtime-management/agent-runtimes types, ports, strategies, UserInstalls, status service; runtime-management/agent-runtime-installs node installer; api/graphql/types/agent-runtimes.ts. Unit coverage and scripted CLI/source fixtures.
- 552ad1183f: web types, query and generated/graphql.ts, AgentRuntimeRow.vue, en/zh-CN catalogs and AgentRuntimesManager.spec.ts.
- d84bb0d968: GLOSSARY.md, server docs/modules/agent_runtimes.md, web docs/settings.md.

## Important Assumptions

The vendor names a channel on 1.x and may omit it on 2.x.

## Known Risks

An extra request can delay the Grok result by the existing 10 s source timeout. An executable override appears literally in the displayed command. The user decides whether to run it. Signed-in switching and signed-in 2.x runs were not exercised; see [FU-001/002](follow-ups.md) for node installs and live coverage.

## Task Design Health Assessment Implementation Check

Bug Fix / Shared Structure Looseness / Refactor Needed Now, matched. The reproduction lost the channel at the bare string return. All strategies and both installers now return NewestVersionReading; a single generation-guarded checkNewest replaces both comparison blocks. Foreground sign-in still proceeds independently. Design impact: N/A.

## Legacy / Compatibility Removal Check

- Self-review: compared changed owners and consumers with DS-001/002. Read both success/failure paths, sign-in timing, clearing, generation checks, update argv, notification inputs, node registry reads, GraphQL nullability, generated diff and page states. Only the strategy knows the channel rules. The query carries the four display fields; the service never passes them to an installer action.
- No compatibility union, adapter, retained duplicate or dead item in scope. No new unrelated dead code finding. Shared structures remain tight. Checked exported declarations against production references. Shared principles reapplied; no deviation. Largest hand-written production file: status service 462 nonblank lines, largest production delta 54 lines. Generated GraphQL refreshed by the existing generator; no manual edits.

## Persisted Data Transition Check

Not Affected ([decision](design-spec.md#persisted-data--state-transition-decision)). In memory only; no DTO persistence, schema migration or fallback.

## Environment Or Dependency Notes

Darwin arm64, Node 22.23.1, pnpm 10.28.2 at workspace root, 2026-12-20. Frozen install, server prebuild and Nuxt prepare. The first collection attempts before full setup lacked axios, then the Prisma client; workspace install and Prisma generation fixed setup before IMP-01. Codegen used codegen:local --schema-file with buildGraphqlSchema and the same printSchema as the architecture check. No running app required.
Checks marked clean used a fresh temporary HOME/TMPDIR and env -i with PATH and Corepack cache only (plus explicit test flags). No account, private artifact, installed runtime, vendor call, live app, paid call, release or deployment. Test fixtures never need real credentials.

## Test Impact Plan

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

Environment above. Exact command arguments appear in the named receipts under evidence/; the clean wrapper is equivalent to env -i PATH=… HOME=<temp> TMPDIR=<temp> COREPACK_HOME=<cache>. Raw logs and transient fixture scripts under /tmp/imp882-work/ on this machine. Only the recorded excerpts and synthetic preview images are needed. No base merge; base origin/personal d206c7f151. Server sources unchanged since 3f675ad8ea, UI and generated code unchanged since 552ad1183f.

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

Inspected the adjacent status, install link, sign-in hints and action controls against the normative UI table in SR-001. Used a single-component Settings page fixture in headless Chrome (TESTING.md fixture-page approach, not the full app probe). Vite with project Vue plugin, actual Manager, Row, composable, locale catalogs, icons and Tailwind, synthetic Apollo and node stores. Browser networking blocked; the external link was inspected, not followed.

- Own window: 1152 px current, 980 px with own update too. Compared to a channel-less row. The neutral note stays under the status and the only update target is 1.x. Clicked Update and verified the normal UpdateAgentRuntime mutation.
- Remote: 390 px English and 360 px Chinese, stacked. Long executable override wraps, link focus ring visible via Tab, triple-click selection matches full command at all widths. Check again hides the previous note and disables itself while checking.
- No visual defect requiring further changes. Temporary preview setup needed a synthetic origin for locale storage and fresh responses on each poll, not changes to the product. Not a verification of native or packaged rendering.

## Downstream Coverage Hints And Executable Validation Still Required

- **Outstanding gate:** pnpm -C autobyteus-web typecheck. Shared machine load remained over the TESTING.md limit at final checks. IMP-13 is a narrow alternative, not a pass for this gate.
- API/E2E owns scripted GraphQL (including updating the harness selection/type for its assertions), end-to-end page/phone coverage, broader selected and others groups, demo build and applicable fresh-start checks for generated/**. No integrated server, mobile build, packaged app or API/E2E run here.
- Set the fake's grok-channel file to stable or alpha **only with the vendor stub installed**; none or missing simulates no channel. Set grok-latest to control the own latest. Server installVendorSourceStub().answers.grok accepts status/body; GROK_UNIFIED_URL is in the recorded requests. The browser fixture uses sources.grok. Assert separate latestVersion and newerChannel, no extra GET on unnamed channel, own-only Update, and failure/recovery.
- Real signed-out 1.x before/after and 2.x checks: use the probe and the design's isolation rules. Any real Grok and its server must use env -i and fresh test-owned homes, paths and data. Never use the founder's installs, account, private screenshots, running app or ~/.grok. No paid calls, release or deployment. No real switch requested.
