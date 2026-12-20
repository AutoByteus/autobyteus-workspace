# Investigation Notes · autobyteus-143 (Task 98 Round 32) · dead-exports-sweep-2a

## Investigation Meta

- Date: 2026-12-20 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-2a`, branch `codex/dead-exports-sweep-2a`, created right after `git fetch origin personal` from origin/personal `1b4121f8d3233d59e9ac5a3583717741a30ada62` (includes Round 31). `node_modules` installed (`--ignore-scripts`); server not yet prepared.
- S = `autobyteus-server-ts`.
- Authorities: solution-designer SKILL.md, ticket-scope.md, design-principles.md (17: no dead code), repository `DESIGN.md` (rule 11: production keeps nothing only tests use; rule 12), `TESTING.md` ("In-repository applications"). Source of the items: `tickets/done/fastify-limit-to-config/follow-ups.md` FU-001 (Round 30, the 73 flags).

## Initial Request And Clarifications

- **User:** standing direction for Task 98 ("you decide … follow the same approach and do it slowly and steady").
- **Task autobyteus-143** (part of 98), IN_PROGRESS, created by /project_task_manager from my measured proposal (pasted 2026-12-20; log attached, copied here as `evidence/SD-01-measure.log`). Its constraint: "the only test change allowed is removing the assertions of the one deleted function (no other expect changed or skipped)". Done when: merged on personal; verified (typecheck at baseline; touched files' tests green apart from the known failures, with the Brief Studio package built as in Round 30, or the recorded reason; module-cycle counts re-measured); ticket and worktree/branch cleaned; follow-ups recorded. The Project Task Manager asks for the receipt and the follow-ups file at merge.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | **Why this round.** Round 31 E1 still holds on this base: no remaining depth-1 pair is cut by moving one file. The dead-exports sweep goes on; part 2a takes Round 30 FU-001's flag list, which a heuristic tool produced (`/tmp/r30-dead.sh`: an export no other file imports = UNUSED-EXPORT; imported only by tests = TEST-ONLY) and which this round verifies item by item. | rank scan (Round 31 SD-01), SD-01 |
| E2 | **The 73 flags** (SD-01 "Flags", the tool rerun on this base over `S/src/config`, the `S/src/credential-proxy` root files and `S/src/agent-tools/mcp`): 63 UNUSED-EXPORT, 10 TEST-ONLY, in 29 source files (8 config, 9 credential-proxy, 12 agent-tools/mcp). The list is the one Round 30 FU-001 recorded. | tool run (SD-01) |
| E3 | **Repo-wide verification of the 63 UNUSED-EXPORT:** `git grep -w` of each name over the repository (S, `autobyteus-web`, `scripts/`, `test-support/`, `applications/`, other packages) finds no import of any of them. The only other hits are other packages' own same-named declarations: web `DESKTOP_EMBEDDED_NODE_ENV`, `FEATURED_CATALOG_*`, `ScopedLogLevelOverride`, `parseScopedLogLevelOverrides`; a local `assignmentName` in scripts/test-support. Each is declared there, not imported from S. | git grep (SD-01) |
| E4 | **Fully dead (no use even inside their file), 4:** `S/src/config/desktop-embedded-node.ts:12` `resetDesktopEmbeddedNodeForTests` (a `…ForTests` hook no test calls); `S/src/config/featured-catalog-items-setting.ts:74–84` `createDefaultFeaturedCatalogItemsSetting`; `S/src/agent-tools/mcp/agent-tool-mcp-definition-provider.ts:14–16` type `AgentToolMcpDefinitionProvider`; `S/src/agent-tools/mcp/agent-tools-mcp-result-mapper.ts:25–28` type `McpTextContent`. Outside `tickets/` their names occur only at these declarations. | git grep (SD-01, this base) |
| E5 | **The other 59 UNUSED-EXPORT** are used inside their own file (types, constants and functions the file's exported surface is built from); only their `export` keyword is unused. | tool, reads (SD-01 trial diff) |
| E6 | **TEST-ONLY, 10:** 9 are used by production code in their own file: `serializeFeaturedCatalogItemsSetting` (featured-catalog-items-setting.ts:164), `DEFAULT_IMAGE_MODEL_IDENTIFIER` (media-default-model-settings.ts:32), `DEFAULT_SPEECH_MODEL_IDENTIFIER` (:42), `DEFAULT_VIDEO_MODEL_IDENTIFIER` (:47), `DEFAULT_STREAMING_CONTENT_FLUSH_INTERVAL_MS` (streaming-content-flush-interval-setting.ts:30), `parseCallerPath` (credential-proxy-forwarder.ts:84), `createGitHubDeliveryDefinition` (delivery-definitions.ts:133), `parseIntegrationFolder` (integration-manifest.ts:173), `isLoopbackHostHeader` (agent-tools-mcp-local-access.ts:27): production values and functions tests also assert against (kept; the tests follow the code, as Round 31 E9). The tenth, `S/src/agent-tools/mcp/agent-tool-mcp-run-session-id.ts:26–28` `isAgentToolMcpRunSessionId`, has no production caller: only `S/tests/unit/agent-tools/mcp/agent-tool-mcp-run-session-id.test.ts` (:4, :16, :21, :22) calls it, so it is production code only tests use (DESIGN.md rule 11). Its two private constants `SHA256_BASE64URL_LENGTH` (:5) and `RUN_SESSION_ID_PATTERN` (:6–8) are used only by it. | grep (SD-01) |
| E7 | **What the removed validator did not do:** no production path validates a run session id with `isAgentToolMcpRunSessionId`; deriving ids stays in `deriveAgentToolMcpRunSessionId` (tested by the same file's derivation vectors and its empty-input test, kept). Removing it changes no request handling. | grep, read |
| E8 | **Measured** (SD-01, throwaway worktree `/tmp/exp-r32`, trial `efdca8c334` on `1b4121f8d3`): 30 files changed, 61+/100−. That trial left two blank-line defects (result-mapper, featured-catalog); corrected trial `69c0216434`: 61+/98−, typecheck and cycle check unchanged (SD-01 "Correction"). Cycle check `--ticket`: totals 76/220/254 (unchanged), 0 new pairs, 0 removed, **review: no finding**. This round removes no import edge between folders. | run (SD-01) |
| E9 | **Typecheck and declaration emit** (SD-01): production 0; tests at baseline (845 in 274); PASS. Declaration emit (`tsconfig.build.json`) exit 0. | run (SD-01) |
| E10 | **Emitted JavaScript** (SD-01 "Emitted JS", `ts.transpileModule`, ESNext/ES2022, comments removed, per modified source file): 17 files identical (type-only changes); the others differ only by the dropped `export` keyword of value declarations and by the deleted `resetDesktopEmbeddedNodeForTests`, `createDefaultFeaturedCatalogItemsSetting`, `isAgentToolMcpRunSessionId` and its two constants. No other line differs. | run (SD-01) |
| E11 | **Whole-file check after the cut:** the flag tool rerun on the trial over the same folders reports exactly the 9 kept TEST-ONLY names of E6, no UNUSED-EXPORT; no declaration became unused after the deletions (no `noUnusedLocals` in S, so checked by hand: each removed function's helpers were the two constants of E6, removed with it). | tool run, read (SD-01) |
| E12 | **Tests** (SD-01): every test file under `S/tests/` that imports a touched module (98 files, listed in `evidence/SD-01-test-files.txt`), `--maxWorkers=2`: 95 passed, 2 failed, 1 skipped; 972 tests passed, 4 failed. The 4 are `tests/integration/application-backend/brief-studio-agent-tool-mcp.integration.test.ts` (1) and `brief-studio-imported-package.integration.test.ts` (3); on the base the same two files fail with the same 4 tests: `ENOENT … stat '/tmp/exp-r32/applications/brief-studio/dist/importable-package'`: the Brief Studio importable package is not built in that checkout (TESTING.md "In-repository applications"; same cause as Round 30). | run on trial and base (SD-01) |
| E13 | **Build inputs and docs:** none of the deleted names appears in `docker/`, `scripts/`, any `package.json` or any `.md` outside `tickets/`. The env var value `AUTOBYTEUS_DESKTOP_EMBEDDED_NODE` is unchanged (only the constant's `export` goes). DESIGN.md rule 12 not triggered. | git grep |

## Persisted Data And State Facts

- Nothing stored changes.

## Supplemental Artifact Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-01-measure.log` | Flags, verification, trial diff, cycle check, typecheck, declaration emit, emitted JS per file, tests on trial and base; the blank-line correction and the corrected trial diff | Evidence only |
| `evidence/SD-01-test-files.txt` | The 98 test files of E12 | Evidence only |

## Assumptions, Unknowns And Risks

- None. `export` keywords nothing imports and code nothing in production calls; the typecheck proves no importer remains.

## Requirement Implications

- 29 source files and 1 test file edited; no behaviour change.

## Notes For Architecture Design

- Dead surface (principle 17, rule 11) recorded by Round 30 FU-001; this round consumes that list. Other folders' flags (the rest of the sweep) are not part of it.
