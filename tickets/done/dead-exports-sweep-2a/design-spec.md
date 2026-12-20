# Design Spec · Round 32 · Dead-exports sweep part 2a

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–002, REQ-001–003, AC-001–003, DEC-001–005). Task autobyteus-143.
- Evidence: investigation-notes.md E1–E13. Design: SR-002, 2026-12-20 UTC, Solution Designer.
- Authorities: design-principles.md (17), repository `DESIGN.md` (rule 11; rule 12 checked: not triggered, E13), ticket-scope.md; Round 30 FU-001 (`tickets/done/fastify-limit-to-config/follow-ups.md`).

## Current-State Read

- Of Round 30's 73 flags (E2): 59 exports are used only inside their file (E5); 4 declarations are not used at all (E4); `isAgentToolMcpRunSessionId` is called only by a test, with 2 private constants only it uses (E6); 9 are production-used values tests also assert against (E6).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** 29 source files and 1 test file edited: 59 keywords, 5 short blocks, 1 test trimmed; 61 insertions, 98 deletions (SD-01, corrected trial `69c0216434`).
- **architectural_risk: Low.** No behaviour; emitted JS loses only `export` keywords and code production never calls (E10); the typecheck proves no importer remains (E9); nothing stored; no build input (E13); no folder edge changes (E8).
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported |
| --- | --- | --- | --- |
| E1, E2 | Round 30 FU-001, flag tool | 73 heuristic flags in 3 folders | The sweep's part 2a (DEC-001) |
| E3–E6 | repo-wide grep, reads | 59 + 4 + 1 removable; 9 production-used | REQ-001, DEC-002, DEC-003 |
| E7 | grep | No production path validates run session ids with the removed function | DEC-002 |
| E8–E10 | SD-01 | Pairs unchanged; typecheck baseline; JS as expected | Shape confirmed |
| E11 | flag tool on trial | Only the 9 kept names left | REQ-003 |
| E12 | SD-01 | 4 Brief Studio failures from the unbuilt package, identical on base | AC-003 |

## Data Contract

- None changes. Persisted data: **Not Affected**.

## Intended Change

All under S = `autobyteus-server-ts`; line numbers are the base's; every other line stays. The exact diff is the corrected trial `69c0216434` in `evidence/SD-01-measure.log` ("Corrected trial diff"; the first "Trial diff" there left two blank-line defects).

1. Drop the leading `export ` (declaration kept) of these 59:
   - `src/config/app-config-provider.ts:4` `AppConfigBootstrapOptions`;
   - `src/config/desktop-embedded-node.ts:2` `DESKTOP_EMBEDDED_NODE_ENV`;
   - `src/config/environment-assignment-lines.ts:1` `assignmentName`, `:4` `linesWithEndings`, `:7` `splitLineEnding`;
   - `src/config/featured-catalog-items-setting.ts:3` `FEATURED_CATALOG_RESOURCE_KINDS`, `:5` `FeaturedCatalogResourceKind`, `:7` `FeaturedCatalogItem`, `:13` `FeaturedCatalogItemsSetting`, `:18` `FeaturedCatalogItemsParseOptions`, `:22` `FeaturedCatalogItemsParseResult`, `:63` `createFeaturedCatalogItemsSetting`, `:85` `parseFeaturedCatalogItemsSetting`;
   - `src/config/logging-config.ts:5` `ScopedLogLevelOverride`, `:65` `resolvePinoLogLevel`, `:88` `parseScopedLogLevelOverrides`;
   - `src/config/media-default-model-settings.ts:10` `MEDIA_DEFAULT_MODEL_KINDS`, `:19` `MediaDefaultModelSetting`;
   - `src/config/streaming-content-flush-interval-setting.ts:6` `MIN_STREAMING_CONTENT_FLUSH_INTERVAL_MS`, `:7` `MAX_STREAMING_CONTENT_FLUSH_INTERVAL_MS`;
   - `src/config/task-execution-idle-shutdown-setting.ts:5` `DEFAULT_TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_MS`, `:6` `MIN_TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_MS`, `:7` `MAX_TASK_EXECUTION_IDLE_SHUTDOWN_GRACE_MS`;
   - `src/credential-proxy/credential-proxy-forwarder.ts:23` `ForwardRequest`, `:95` `UpstreamCredential`;
   - `src/credential-proxy/delivery-definitions.ts:26` `IntegrationDeliveryRoute`, `:29` `TokenCheck`, `:63` `GitHubDeliveryOrigins`;
   - `src/credential-proxy/integration-activity-log.ts:11` `IntegrationActivityRecord`;
   - `src/credential-proxy/integration-catalog.ts:20` `IntegrationSource`, `:33` `IntegrationEntry`;
   - `src/credential-proxy/integration-connection-service.ts:18` `IntegrationConnectionErrorCode`;
   - `src/credential-proxy/integration-import-outcomes.ts:9` `IntegrationCatalogErrorCode`, `:34` `ImportTarget`;
   - `src/credential-proxy/integration-manifest.ts:17` `INTEGRATION_ID_PATTERN`;
   - `src/credential-proxy/integration-run-access.ts:6` `IntegrationRunIdentity`;
   - `src/credential-proxy/run-pass-registry.ts:8` `GrantedProviderRelays`, `:25` `NodePassHolder`, `:27` `PassHolder`;
   - `src/agent-tools/mcp/agent-tool-mcp-adapter.ts:38` `AgentToolMcpConfiguredMcpCollisionPolicy`;
   - `src/agent-tools/mcp/agent-tool-mcp-catalog.ts:35` `AgentToolsMcpToolDefinition`, `:42` `AgentToolMcpSessionToolExposure`, `:49` `AgentToolMcpCallAvailability`;
   - `src/agent-tools/mcp/agent-tool-mcp-session.ts:19` `AgentToolMcpTransport`, `:61` `AgentSessionExecutionCapabilities`, `:67` `CollaborationMemberSessionExecutionCapabilities`, `:116` `AgentToolMcpSessionResolveFailureReason`;
   - `src/agent-tools/mcp/agent-tool-mcp-tool-executor.ts:8` `ExecuteAgentToolMcpCallInput`;
   - `src/agent-tools/mcp/agent-tool-mcp-tool-route.ts:9` `AgentToolMcpStaticAdapterToolRoute`, `:14` `AgentToolMcpConfiguredMcpToolRoute`, `:18` `AgentToolMcpApplicationToolRoute`, `:20` `AgentToolMcpToolRoute`, `:39` `cloneAgentToolMcpToolRoute`;
   - `src/agent-tools/mcp/agent-tools-mcp-method-dispatcher.ts:15` `AgentToolsMcpDispatchResult`, `:19` `AgentToolsMcpMethodDispatchInput`;
   - `src/agent-tools/mcp/agent-tools-mcp-operation-result.ts:7` `createAgentToolsMcpSuccessOperationResult`, `:13` `createAgentToolsMcpErrorOperationResult`;
   - `src/agent-tools/mcp/agent-tools-mcp-session-streams.ts:4` `AGENT_TOOLS_MCP_STREAM_KEEPALIVE_INTERVAL_MS`;
   - `src/agent-tools/mcp/mcp-effective-tool-result-projector.ts:12` `McpEffectiveToolResultProjection`.
2. Delete these, each with one adjacent blank line, so exactly one blank line still separates the declarations around it (as on the base) and no file ends in a blank line:
   - `src/config/desktop-embedded-node.ts:12` `resetDesktopEmbeddedNodeForTests`;
   - `src/config/featured-catalog-items-setting.ts:74–83` `createDefaultFeaturedCatalogItemsSetting`;
   - `src/agent-tools/mcp/agent-tool-mcp-definition-provider.ts:14–16` type `AgentToolMcpDefinitionProvider`;
   - `src/agent-tools/mcp/agent-tools-mcp-result-mapper.ts:25–28` type `McpTextContent` (`JsonRpcResponse` and `McpContent` stay one blank line apart);
   - `src/agent-tools/mcp/agent-tool-mcp-run-session-id.ts:26–28` `isAgentToolMcpRunSessionId`, and `:5–8` `SHA256_BASE64URL_LENGTH` and `RUN_SESSION_ID_PATTERN` (the blank line between the prefix constant and the next declaration stays).
3. `tests/unit/agent-tools/mcp/agent-tool-mcp-run-session-id.test.ts`: the import becomes `import { deriveAgentToolMcpRunSessionId } from "../../../../src/agent-tools/mcp/agent-tool-mcp-run-session-id.js";`; remove the assertion at :16 and the two at :21–23; rename the second test "rejects empty canonical input". Nothing else in the file changes (Task constraint).

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| The 8 config files of steps 1–2 | `export` dropped (23); 2 functions deleted | REQ-001 |
| The 9 credential-proxy files of step 1 | `export` dropped (16) | REQ-001 |
| The 12 agent-tools/mcp files of steps 1–2 | `export` dropped (20); 2 types, 1 function and 2 constants deleted | REQ-001, DEC-002 |
| `tests/unit/agent-tools/mcp/agent-tool-mcp-run-session-id.test.ts` | Assertions of the deleted function removed (step 3) | REQ-001, DEC-002 |

Deliberately left alone (Keep): E6's 9 production-used exports; every `…ForTests` hook a test calls (Round 27 FU-002, autobyteus-135); flags in other folders (later parts); other packages' same-named declarations. Follow-ups: FU-001 (not urgent): the subfolders of these folders have 16 flags (SD-02), left for a later part of the sweep (SR-003 corrects SR-002's "no flags").

## Terminology

- No new word.

## Use Cases And Production Paths (Mandatory)

- UC-002: config parsing (featured catalog items, logging levels, media default models, streaming flush interval, idle shutdown grace, env assignment lines, the desktop-embedded flag), the credential proxy (forwarder, delivery definitions, integration catalog, activity log, connection service, run access, pass registry), the agent-tools MCP endpoint (catalog, sessions, routes, dispatcher, results, streams): every call path unchanged; only declarations' visibility and code production never calls change.

## Task Design Health Assessment (Mandatory)

- Change posture: cleanup (principle 17, rule 11). Root cause: exports and helpers left after their users went, or made public by default. Refactor needed now: yes, the recorded sweep.

## Spines / Ownership Map

- Unchanged. Each module's public interface shrinks to what others use.

## Ownership Overlap Check (Principle 10)

- Not applicable: nothing gains or moves a responsibility.

## Existing Capability / Subsystem Reuse Check

- No new code.

## Dependency Rules

- No import edge is added or removed between folders (E8).

## Interface Boundary Mapping / Check

- Every removed export has no importer (E3, typecheck E9). Other packages keep their own same-named declarations.

## Empty Indirection Check (Principle 8)

- Not applicable.

## Folder Boundary Check

- 0 new pairs; review: no finding; 0 removed (E8).

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: as Intended Change; no replacement, no re-export.
- Dead code after the cut in the touched files: none (E11).

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Keep `isAgentToolMcpRunSessionId` because a test covers it | Production keeps nothing only tests use (rule 11); its test proves nothing about the node (DEC-002) |
| Keep `resetDesktopEmbeddedNodeForTests` for the …ForTests decision | No test calls it: dead, not part of the pattern question (DEC-003; as Round 31's three) |
| Drop `export` from the 9 production-used TEST-ONLY names and change their tests | Changes tests that assert production values; the Task allows no other test change (DEC-003) |

## Change / Refactor Sequence

1. One commit: steps 1–3.
2. Cycle check (commit first) with its review block; AC-001 greps; typecheck; declaration emit; emitted-JS comparison; the tests of AC-003.

## DESIGN.md Rule 12 Obligations

- Not triggered (E13). No fresh-start proof (DEC-004).

## Key Tradeoffs / Risks

- None.

## Design Walk (Mandatory)

- UC-001: greps as AC-001 (measured on the trial: 59 names declared once and not exported, the 7 deleted names gone from S/src and S/tests); 76/220/254, 0 new pairs, no review finding (SD-01).
- UC-002: JS as AC-002; 972 tests pass; the 4 Brief Studio failures are the unbuilt package's, identical on base (SD-01).

## Guidance For Implementation

- Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared` (from `autobyteus-server-ts`). Build Brief Studio's importable package as TESTING.md "In-repository applications" says before the application-backend integration tests. The cycle check reads committed trees: commit first, then `node scripts/module-cycles/check.mjs --ticket`.
- Emitted JS: `ts.transpileModule` with `module: ESNext`, `target: ES2022`, comments removed.
- No `noUnusedLocals` in S: after the deletions, check by hand that no declaration in a touched file became unused.
- No user nodes or real data; no release, publish, version or tag. Do not touch `codex/user-file-stale-etag`, its worktree, autobyteus-142's worktree `node-access-e2e-container-host`, or `app-data-migrations/frozen/`. Never commit `dist/` (stage by path).
