# Implementation Handoff — autobyteus-741 (tool-list-vanished-tools)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review selected (Medium / High); ARCH-REV-002 Pass, ARCH-REV-003 addendum Pass. `get_handoff_rules`: Large or High → `/code_reviewer`.
- Requirements doc: `tickets/in-progress/tool-list-vanished-tools/requirements-doc.md` (SR-001, approved)
- Investigation notes: `tickets/in-progress/tool-list-vanished-tools/investigation-notes.md`
- Solution revision record: `tickets/in-progress/tool-list-vanished-tools/solution-revision-record.md` (SR-003)
- Design spec (required on every route): `tickets/in-progress/tool-list-vanished-tools/design-spec.md` (SR-003: wording only over SR-002)
- Supplemental task artifacts: `evidence/repro-741.test.ts` (its assertions turned around into the red-first session-service and backend tests), `follow-ups.md` (FU-001…FU-003, out of scope)
- Design review report: `tickets/in-progress/tool-list-vanished-tools/design-review-report.md` (ARCH-REV-002, ARCH-REV-003 addendum)
- Architecture review revision record: `tickets/in-progress/tool-list-vanished-tools/architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: N/A (initial)

## Current Implementation Summary

- Implementation cycle: `Initial`
- Implementation revision record: `tickets/in-progress/tool-list-vanished-tools/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: SR-003 (design SR-002)
- Related architecture-review revision IDs: ARCH-REV-002, ARCH-REV-003
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Triggering finding IDs: N/A

Commits on `tool-list-vanished-tools` (base `262545ca43`):

| Commit | What |
| --- | --- |
| `e834feb601` | Red-first tests (fail on the base source: IMP-01, IMP-02) |
| `3098fc8587` | The implementation, docs and the updated existing tests |
| `ce87e38d4a` | The AC-006 integration cases' fake secret fields get `referencesOf` |
| `690eaaed10` | The SDK live-list probe retries with a real change |
| (evidence commit) | This handoff, the revision record and `evidence/IMP-*` |

What it does:

- **Signal.** `ConfiguredMcpToolChangeSignal` (new, `src/mcp-server-management/services/configured-mcp-tool-change-signal.ts`): settled = no declared startup load pending and no replacement running; `declareStartupLoad`, `runReplacement(op, {completesStartupLoad})` (notifies in `finally`, success or failure), `notifyChanged`, `subscribe`. A new signal is settled. `NO_CONFIGURED_MCP_TOOL_CHANGES` is the explicit always-settled value for a host that registers none.
- **Writer.** `McpConfigService.toolChanges` is the only writer:
  - `loadAllAndRegister` wraps its whole body (read, sync, reload, its own catch) in one replacement that completes the startup load, so a failing `provider.getAll()` still settles (AR-003);
  - `discoverAndRegisterToolsForServer` runs `registerServer` as a replacement; a disabled server's unregister notifies;
  - `configureMcpServer` (saved disabled) and `deleteMcpServer` notify after the write lock, in a `finally`, only when they unregistered;
  - `moveSecretsToVault` re-registers its servers in one replacement (only when it moved any).
- **Startup declaration.** `server-runtime.ts` calls `getMcpConfigService().declareStartupLoad()` right after `await buildStudioServer(...)`, before restart resume and `scheduleStudioBackgroundTasks()` (pinned by `tests/architecture/studio-start-declares-mcp-startup-load.test.ts`). The in-process E2E host declares nothing and stays settled.
- **Resolution owner.** `AgentToolMcpSessionService.replaceForRun` returns the stored descriptor, without replacing or notifying a stream, when the runtime exposure (`isSameRuntimeAgentToolExposure`), the enabled tools (in order) and the route table (`isSameAgentToolMcpToolRouteTable`, new in `agent-tool-mcp-tool-route.ts`) are the same. Routes are compared by value: static by tool name, configured by registered name and server, application by identity (application, binding, producer) and `declarationSnapshot.fingerprint`.
- **Backends.** The early return on `isSameRuntimeAgentToolExposure` is gone from all five:
  - Claude, AGY: kind from `isSameToolNameSet(before, after)`;
  - Codex, ACP (Grok, DeepSeek harness): `replaceForRun` and the existing `reopenPending` computation;
  - native: always `agent.replaceTools(build(definition, exposureOf(definition)))` (existing instances kept), kind from the names before and after; the `replaceTools` function check stays.
- **Tool list updates.** `ToolListUpdateService`:
  - new dependency `configuredMcpTools: Pick<ConfiguredMcpToolChangeSignal, "isSettled">`;
  - `onConfiguredToolsChanged()` counts the change synchronously (`configuredToolChanges += 1`), then requests the same coalesced pass as `onDefinitionsChanged()` (both through `requestPass`);
  - per run `resolvedAtChange` (null until the first re-resolution) and `applyChain`; `applyNow` reads `at` before the definition read; a missing definition sets `resolvedAtChange = at`; a read or apply failure leaves it unchanged;
  - `isConfirmed` = settled and `resolvedAtChange === configuredToolChanges`; `announceableDiff` returns null for a diff with removals that is not confirmed; used by `takePreface` and `deliverIfBusy`; the seen record is untouched while a removal is held;
  - `deliverIfBusy` after every apply, whatever the kind (`inFlight` prevents duplicates);
  - `trackRun` re-resolves the run once after it is in `runs`, before tracking settles; the `tracking` entry and the release check stay until that ends (the reviewer's note).
- **Wiring.** `createToolListUpdates` subscribes both signals and ends both at close; `createPlatformNoticeSources` takes `configuredMcpTools`; Studio passes `getMcpConfigService().toolChanges`, the standalone host `NO_CONFIGURED_MCP_TOOL_CHANGES`.

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: `design-spec.md` § Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: 18 production files changed, one new; each edit small; no API, route or stored-shape change. The risk is as the design says: a new event source and lifecycle state in the tool-list pass, and a shared contract change on all five runtimes. None of the design's escalation triggers occurred: application routes are identified by identity plus fingerprint; every runtime takes a re-resolved list as described; a restored run's first input waits only on its own re-resolution, never on MCP registration (AR-001 b, AC-003 cases).
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-001 (AC-001) | A run restored before the startup load gets the configured MCP tools when the load ends | `McpConfigService.loadAllAndRegister` → `runReplacement(…, {completesStartupLoad})` → `createToolListUpdates` listener → `ToolListUpdateService.onConfiguredToolsChanged` → pass → `AgentRun.applyDefinitionTools` → backend (no early return) → `replaceForRun` (Claude/AGY/Codex/ACP) / `replaceTools` (native) | Done. Tests: backend cases per runtime ("re-resolves an unchanged definition against the tools available now"), session-service case, integration AC-003/AC-004 |
| BEH-002 (AC-003, AC-004) | A restored run's removal is held while not settled; after settling nothing (tool back) or a confirmed removal | `ToolListUpdateService.takePreface` / `deliverIfBusy` → `announceableDiff` → `isConfirmed`; `server-runtime.ts` `declareStartupLoad` | Done. Integration: AC-003/AC-004, AC-004 alternate, AR-001 a/b/c |
| BEH-003 (AC-002, AC-005) | Re-discovery, enable + discover, move to vault reach running agents; "Now available" when the list grew | `discoverAndRegisterToolsForServer` / `moveSecretsToVault` → `runReplacement` → pass | Done. Unit (McpConfigService): re-discovery also on failure, move as one replacement; integration AC-005. Import: `importMcpServerConfigs` saves each entry through `configureMcpServer` (an entry imported as disabled whose server was registered is unregistered and notified) and registers no tools itself; an imported server's tools arrive through the discover mutation or the next startup load, both replacements |
| BEH-004 (AC-007) | Preserved: a pass with nothing new changes nothing for the run | `replaceForRun` no-op check; native kind from names; `diffToolNames` | Done. Session-service case (same record object, no notify), backend "unchanged" cases, integration BEH-004 and AC-005 "no notice for a save without tool changes" |
| BEH-005 (AC-006) | A server disabled or deleted: running agents lose its tools and hear "No longer available" | `configureMcpServer` / `deleteMcpServer` / disabled discovery → `notifyChanged` → pass | Done. Unit (McpConfigService) and integration "McpConfigService to running agents" (real `McpConfigService` + real tool-list updates + real `AgentRun`) |
| REQ-007 (AC-008) | Restart resume and the running-run restorer do not wait for MCP registration | `server-runtime.ts` order unchanged; the declaration is a flag set, no await | Done. Architecture test pins the order |
| REQ-008 (AC-009) | Red first; suites | IMP-01, IMP-02 red; IMP-03…IMP-10 | See Checks Run |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. FU-001…FU-003 untouched.

## Key Files Or Areas

- `autobyteus-server-ts/src/mcp-server-management/services/configured-mcp-tool-change-signal.ts` (new), `mcp-config-service.ts`
- `autobyteus-server-ts/src/server-runtime.ts`
- `autobyteus-server-ts/src/agent-tools/mcp/agent-tool-mcp-session-service.ts`, `agent-tool-mcp-tool-route.ts`
- `autobyteus-server-ts/src/agent-execution/backends/{claude,codex,acp,antigravity,autobyteus}/…` (+ `agent-run-backend.ts` contract comment)
- `autobyteus-server-ts/src/tool-list-updates/services/tool-list-update-service.ts`, `tool-list-updates.ts`
- `autobyteus-server-ts/src/compositions/platform-notice-sources.ts`, `build-studio-server.ts`; `src/standalone-application-host/start-standalone-application-host.ts`
- `GLOSSARY.md` (§ Configured MCP Tools), `autobyteus-server-ts/docs/modules/tool_list_updates.md`
- Tests: `tests/unit/mcp-server-management/services/{configured-mcp-tool-change-signal,mcp-config-service-tool-changes}.test.ts` (new), `tests/architecture/studio-start-declares-mcp-startup-load.test.ts` (new), `tests/unit/agent-tools/mcp/agent-tool-mcp-session-service.test.ts`, `tests/unit/agent-execution/backends/{immediate-tool-list-apply,codex/codex-tool-list-reopen,acp/acp-tool-list-reopen}.test.ts`, `tests/integration/tool-list-updates/tool-list-update-service.integration.test.ts`, `tests/integration/agent-tools/mcp/agent-tools-mcp-routes.integration.test.ts`, `tests/helpers/agent-tool-mcp-run-sessions-stub.ts`

## Important Assumptions

- The reviewer's optional suggestion (ARCH-REV-003: `buildStudioServer` returns the `McpConfigService`) is not adopted: SR-003 keeps `getMcpConfigService().declareStartupLoad()` in `server-runtime.ts` and `getMcpConfigService().toolChanges` in `build-studio-server.ts`, as its dependency edges record.
- A run's first re-resolution happens for **new** runs too (DS-006 says "each newly tracked run"). For a new run nothing changes unless the registry changed between its activation and its tracking; then it hears the truth ("Now available").
- `applyChain` swallows a rejected step for later steps (`next.catch(() => undefined)`); `applyNow` itself catches read and apply failures, so this only guards an unexpected throw (for example from `getStatusSnapshot`).

## Known Risks

- RSK-001 (design): a slow or hanging MCP server keeps the tools unsettled up to the MCP timeouts; removal notices, including definition-change removals, wait that long.
- RSK-002 / FU-003: a tool call during a re-registration window fails (unchanged here).
- The native backend now rebuilds the run's tools on every pass (`build` + `replaceTools`, existing instances kept). Cost is a resolution per tracked run per pass; passes happen on definition saves and configured-tool changes only.
- A busy run whose notice post failed is offered it again on the next apply (`deliverIfBusy` after every apply). The existing busy-run integration case now sees two posts for one save (the save requests a second, coalesced pass); both carry the same notice and it stays pending until delivered.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: bug fix with a limited refactor
- Reviewed root-cause classification: `Missing Invariant`, with `Duplicated Policy Or Coordination`
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `Refactor Needed Now` (the early return removed from five backends; "did anything change" moved into `replaceForRun`)
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: the five early returns were the only users of `isSameRuntimeAgentToolExposure` in the backends; after removal the backends' stored exposures had no reader and were removed (below).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 7): `Yes`. Each of the following was read only by the removed early return:
  - `CodexAgentRunContext.runtimeToolExposure`, its constructor input and the bootstrapper's argument;
  - ACP `toolExposure`, `AcpAgentRunBackendInput.agentTools.exposure` and `PreparedRun.exposure` in its factory;
  - AGY `toolExposure`, `AgyAgentToolsBinding.exposure` and the factory's `launch(…, exposure, …)` parameter;
  - native `toolExposure`, `AutoByteusRunTools.exposure`, `createBackendFromAgent(…, runtimeToolExposure)` and `buildAgentConfig`'s `runtimeToolExposure` result field;
  - the test helpers `stubAgyAgentTools` and `stubAutoByteusRunTools` lose their `exposure` fields.
  The `isSameRuntimeAgentToolExposure` imports are gone from the backends; the function stays exported and is used by `replaceForRun`.
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes`. Non-empty lines:
  - `tool-list-update-service.ts` 368 (was 331);
  - `mcp-config-service.ts` 375;
  - `build-studio-server.ts` 500 (was 499): the wiring joins `configuredMcpTools` and `integrationRunAccess` on one line so the file does not pass 500;
  - `autobyteus-agent-run-backend-factory.ts` 490 (shrank).
- Notes: `NO_CONFIGURED_MCP_TOOL_CHANGES` is an explicit value for a host that registers none (Principle 13), not a default.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: § Persisted Data / State Transition Decision
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: `seen_tool_names.json` shape, reader and writer unchanged; only the moment of writing changes (an unconfirmed removal is not recorded). Integration AC-003 reads the record unchanged while the removal is held.
- Migration implementation and focused checks, only when `Migration Required`: N/A
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- All runs under `env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR="$TMPDIR"`, after `pnpm -C autobyteus-server-ts prebuild` (the TESTING.md setup step; without it two files fail on `Cannot find module '.prisma/client/default'`).
- Isolated data only: temp folders; no founder run, MCP configuration or personal setting was read or touched.
- Untracked `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` are build output of `prepare:shared`, not committed.

## Checks Run

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts exec vitest run` the 7 new/changed test files | `e834feb601` (base source) | macOS, env -i | session service, five backends, McpConfigService, start path | AC-001, AC-002, AC-006, AC-007, AR-002, AR-003 | Pass (red as expected) | `evidence/IMP-01-red-first-base.log` | `Failed Tests 14`; the integration file fails at import (no signal module on base) |
| IMP-02 | The integration file against the fixed tree with `src/tool-list-updates` from base | pre-`3098fc8587` tree | macOS, env -i | `ToolListUpdateService` | AC-003, AC-004, AC-005, AR-001 a/b/c, BEH-004 | Pass (red as expected) | `evidence/IMP-02-red-integration-base-service.log` | `Tests  8 failed \| 12 passed (20)`; BEH-004 case passes (preservation) |
| IMP-03 | `vitest run` the targeted files (signal, McpConfigService, session service, backends, architecture, both integration files) | `690eaaed10` | macOS, env -i | all changed source | AC-001…AC-008 | Pass | `evidence/IMP-03-targeted-final.log` | `Tests  126 passed (126)` |
| IMP-04 | `pnpm -C autobyteus-server-ts test:unit` | tree that became `3098fc8587` | macOS, env -i | whole server | REQ-008 | Pass but one: tracked-imports (new file untracked then; Pass in IMP-05) | `evidence/IMP-04-unit-suite-excerpt.log` | `Tests  1 failed \| 9967 passed \| 9 skipped (9977)`; the failure lists `configured-mcp-tool-change-signal.js` |
| IMP-05 | `vitest run tests/architecture` | `690eaaed10` | macOS, env -i | start-path order, tracked imports, all architecture checks | AR-002, AC-008 | Pass | `evidence/IMP-05-architecture-final.log` | `Tests  77 passed (77)` |
| IMP-06 | `test:integration:prepare && test:integration` | `ce87e38d4a` | macOS, env -i | whole server integration | REQ-008 | Pass but one: the SDK live-list probe (fixed in `690eaaed10`, IMP-07) | `evidence/IMP-06-integration-suite.log` | `Tests  1 failed \| 569 passed \| 72 skipped (642)`; the failure is `lets the official SDK client receive tools/list_changed and re-list` |
| IMP-07 | `vitest run tests/integration/agent-tools/mcp/agent-tools-mcp-routes.integration.test.ts`, 3 times | `690eaaed10` | macOS, env -i | Agent Tools MCP routes, live list | AC-007 | Pass (3 of 3 runs; the third in IMP-03) | `evidence/IMP-03-targeted-final.log` | `✓ tests/integration/agent-tools/mcp/agent-tools-mcp-routes.integration.test.ts (14 tests)` |
| IMP-08 | `pnpm -C autobyteus-server-ts typecheck` | `690eaaed10` | macOS, env -i | server src and tests | — | Pass | `evidence/IMP-08-typecheck-server.log` | `production errors: 0; test-file errors: 924 in 291 files (baseline 924 in 291 files)`; `[typecheck] PASS` |
| IMP-09 | `pnpm -C autobyteus-web typecheck`; `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | `690eaaed10` | macOS, env -i | web (unchanged) | TESTING.md "anything" row | Pass | `evidence/IMP-09-web-checks.log` | `exit <script>: 0` for all four; `test-file errors: 85 in 35 files (baseline 85 in 35 files)` |
| IMP-10 | `pnpm test:e2e` (whole server E2E suite) | `690eaaed10` | macOS, env -i | whole server in-process | REQ-008, NTS-E2E-004 | Pass: every test passed. One file's `afterAll` hook timed out under the full run's load. That file and the native tool search file were rerun alone and pass | `evidence/IMP-10-e2e-suite.log` | `Tests  656 passed \| 900 skipped (1556)`; the hook failure is `gemini-3-8-catalog-http … Hook timed out in 10000ms`; the rerun shows `✓ NTS-E2E-001…005` |
| IMP-11 | Search of the gated suites for exact tool lists and the removed early return | `690eaaed10` | macOS | tests/e2e, tests/integration, tests/real-release | REQ-008 | Pass (nothing stale) | `evidence/IMP-11-gated-suite-search.md` | § Assessment |

Existing tests updated because they asserted the removed early return or the older timing (TESTING.md row "A behavior removed or replaced"):

- `immediate-tool-list-apply.test.ts`:
  - AGY "same list": `replaceForRun` is now called each time; the kind is `unchanged`;
  - native: renamed to "gives the agent the definition's tools on every apply…"; `build` and `replaceTools` are called each time and instances are kept;
  - Claude: `applyToolExposure` is called each time.
- `tool-list-update-service.integration.test.ts`:
  - the coalescing and "released" cases count from after the re-resolution at tracking;
  - the busy-run case accepts the second, coalesced pass re-posting the still-pending notice.
- `agent-tools-mcp-routes.integration.test.ts`: the SDK probe's retries are real changes.

- Base merged this round: `No`
- Not run, and why:
  - the gated live suites (`live-tool-list-updates`, `codex-standalone-send-message-global-routing`, `search-memory-default-tool-live`'s live part, …) need real providers; the search (IMP-11) finds nothing stale;
  - a real Studio start with real MCP servers (API/E2E).

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: server-only change; the notice row the web shows is unchanged.

## Downstream Coverage Hints / Suggested Scenarios

- A real Studio start with a configured MCP server (an isolated `mcps.json` with a local stdio test server) and a restored run whose definition lists its tool. The run should get the tool after the load, with no "No longer available". Test the Claude/AGY/native runtimes (at once) and Codex/ACP (next turn start).
- A slow MCP server (its initialize delayed): the restored run's first input says nothing about the tool, and the seen record keeps it.
- On the Tools page, re-discover a server: a running agent gets "Now available" only when its list grew. Then disable or delete the server: "No longer available".
- A definition save during an unsettled window: the removal is held until settled (RSK-001).

## API / E2E / Executable Coverage Investigation And Execution Still Required

- Executable validation of the scenarios above, through the real Studio start path and real MCP servers, with isolated data.
- The gated live suites, if API/E2E decides real-provider proof is needed.
