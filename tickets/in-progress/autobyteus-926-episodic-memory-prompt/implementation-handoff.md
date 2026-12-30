# Implementation handoff: autobyteus-926

## Upstream Artifact Package

Ticket `autobyteus-926-episodic-memory-prompt`, branch `codex/autobyteus-926-episodic-memory-prompt`; target `origin/personal`. [Direct handoff](handoff-implementation.md), commit `049ad65143`. User-approved [requirements](requirements-doc.md) and [design](design-spec.md) (design approval not required), [investigation](investigation-notes.md), [solution history](solution-revision-record.md) SR-002. Supplements, architecture review report and revision record, triggering rework: N/A.

## Current Implementation Summary

Initial baseline [IR-001](implementation-revision-record.md), SR-002. ARCH-REV, CRR, API-REV, DR and triggering findings: N/A. Test plan `ec2d02a8d3`; source, tests and module docs `e7b3b1df72`. Paths below are in `autobyteus-server-ts` unless noted.

## Routing Classification

- `task_size=Medium`, `architectural_risk=Low` confirmed against [Task Size And Architectural Risk](design-spec.md#task-size-and-architectural-risk). Direct API/E2E, no independent review. Lightweight implementation self-review: yes. No escalation trigger.
- Nine source files: a single store path calculation, one file metadata lookup, one required internal input and its five callers, one shared rendering path. No catalog content, permissions, session policy, persistence or public contract change.

## Reviewed Behavior Implementation Trace

| UC | Approved outcome | DS-001 production path | Result |
| --- | --- | --- | --- |
| UC-001 | One exact section after optional Project, before Semantic Memory | `src/agent-execution/backends/`: AutoByteus factory → native composer; Codex thread and Claude session bootstrappers, AGY factory and ACP factory (Grok Build/DeepSeek Harness) → shared composer. All supply `episodicCatalogOfRun`'s path. `buildSharedCarpenterPromptSections` validates and calls `renderEpisodicMemorySection`. | Exact approved wording and position; all five backends name the application's catalog rather than the node's. Codex create/restore checked. IMP-03, 04, 09. |
| UC-002 | No section and no new whitespace | The same call chain passes null for no file/home; no array element is added, so the existing separator, headings and native suffix remain unchanged. | Exact prompt snapshots unchanged, insertion-only equality and all five absence cases pass. IMP-03, 04, 06. |

Within Scope Guardrail: **Yes**.

## Key Files Or Areas

- `src/agent-episodic-catalog/store/episodic-catalog-store.ts` exports `episodicCatalogFileOf` for both writer and new `services/run-episodic-catalog.ts`. The latter calls `MemoryHomes.ofPath` and stats only that catalog; it neither reads the file nor asks for the catalog service.
- `src/agent-execution/prompt/carpenter-prompt-{composer,sections}.ts` own the order and text. A non-null relative path is refused. No change to semantic access lists or `search_memory`.
- Updated `docs/modules/{agent_execution,agent_memory,agent_episodic_catalog,prompt_engineering}.md`. No project rule edits.

## Important Assumptions And Known Risks

- The gate is file presence **at composition**, not run count or pending refresh. No folder or unknown home → null, missing file → quiet null, other lookup failures → `EPISODIC_CATALOG_NOT_TOLD` with definition and reason, then null. Kept the default homes lookup inside the try rather than in a default parameter: `AppConfig.getMemoryDir()` ensures its directory with `mkdirSync`, which can throw. The optional argument has the same typed call contract.
- ACP carries the result in `PreparedRun`, sampling near the end of preparation before the last acceptance check, after preparing skills/tools. Existing conversation-specific reuse of instructions on AGY, Claude and Grok is unchanged. No promise of a refresh within an already running conversation.
- No new execution privileges. Knowing a path is distinct from approval to read it. Live instruction delivery still requires independent validation.

## Task Design Health Assessment Implementation Check

Feature; **No Design Issue Found**, **No Refactor Needed**. Matches the design: yes. No Design Impact. Rechecked DESIGN.md rules 1, 3–6 and 11: no history traversal, extra state or test-only production hooks. Each backend uses the run's own config. Composer has no filesystem or catalog-service dependency.

## Legacy / Compatibility Removal Check

No compatibility mechanisms or old in-scope behavior retained. Dead code check: removed the unused private-package `getClaudeSessionBootstrapper` and its cached singleton in the touched bootstrapper. Repository search excluding ticket archives found no caller, dynamic reference or test; the local barrel's star export is not the package entry (`src/index.ts`); the provider builder constructs the class directly with its collaborators. Preserved the constructor, used by production and tests. No other dead code found; no follow-ups. Shared types remain tight. Shared principles reapplied; no principle deviations. IMP-09: largest source is 493 non-empty lines (native factory); no delta exceeds 27 lines.

## Persisted Data Transition Check

**Not Affected** ([design](design-spec.md#data-contract-persisted-data)). Existing writer and path retained; no migration, persisted format or compatibility branch. No deviation.

## Environment Or Dependency Notes

Darwin arm64, Node 22.23.1, pnpm 10.28.2, worktree-local dependencies. `pnpm install --frozen-lockfile --offline --child-concurrency=1 --network-concurrency=1` succeeded (unbuilt devkit bin and disabled @google/genai build warnings). Targeted prerequisites: `pnpm -C autobyteus-server-ts exec prisma generate --schema ./prisma/schema.prisma` and `pnpm -C autobyteus-application-sdk-contracts exec tsc -p tsconfig.build.json`. Server unit tests run serially against isolated Vitest data. No live gate, provider key, running app or user data involved.

## Test Impact Plan

Initial selection against `9ed7d842ee...049ad65143` before source changes: only the approved package is new. Used `pnpm --silent test-catalog:files` with all group IDs from TEST-CATALOG.md. Scope: a first start sees no catalog; a later start or continued run that composes instructions can see an existing catalog for that definition. An application can use the same definition in its own home. No timing assumptions, waiting for refresh or cross-home lookups.

| Group(s) | Reason | Catalog rule |
| --- | --- | --- |
| memory, agent-runs | File discovery, section, shared and native composition in run preparation | 1, 8 |
| autobyteus-runtime, claude-runtime, codex-runtime, antigravity-runtime, acp-runtime, grok-runtime, deepseek-runtime | Instructions delivered by five backends (ACP covers two runtimes) | 8 |
| teams, collaboration, claude-runtime | Direct composer calls and Claude live helper, role-specific prompts | 1, 3, 7 |
| app-runtime, app-config, migrations | Application instructions and moved application runs | 8; prompt reader search |
| projects, agent-definitions, agent-packages, skills, runtime-accounts | Project, package, memory, skills and account tests inspect composed output | Prompt reader search |
| running-agent-updates, streaming, run-history | Codex configuration and prompt presence used as readiness evidence | 1; prompt reader search |
| others | Repository checks | Always |

Unaffected groups (including name collisions): runtime-availability, agent-runtimes-page, runtime-installs, runtime-switch, run-settings, background-tasks, compaction, token-usage, agent-tools, mcp-and-tool-lists, memory-sync, work-journal, team-org-definitions, orgs, run-list, restart-resume, context-files, user-files, media-tools, file-explorer, workspaces, file-shares, terminal have no changed lifecycle, tool, storage, access or settings rule. No API, transport or infrastructure change for app-catalog, app-pages, app-sdks, computers, evaluation-instances, node-access, secrets, remote-access, nodes, remote-collaboration, extensions, integrations, github-connection, llm-providers, model-routing, embeddings, settings, person-profile, updates, server-lifecycle, message-gateway, stream-contracts or build-release. No renderer or core library change for conversation-view, composer, phone, ios-app, android-app, desktop-shell, web-shell, ts-llm, ts-tools, ts-agent, ts-memory, ts-other.

| Name or owner | Search over tests, snapshots, fixtures and test-support (including gated files) | Result |
| --- | --- | --- |
| Composer, inputs, section helpers | `rg` for composeSharedCarpenterPrompt, composeNativeAutoByteusPrompt, CarpenterPromptComposerInput, carpenter-prompt-sections, absoluteFolderOrNull, getClaudeSessionBootstrapper, cachedClaudeSessionBootstrapper, semanticMemory:, episodicCatalog: | Seven direct composer files below; no use of private path validator or unused internal Claude singleton getter (removed). Other episodicCatalog options are catalog-service dependencies, not this field. |
| Store, lookup and backend owners | `rg` for EpisodicCatalogStore, EPISODIC_CATALOG_FILE_NAME, episodic-catalog-store, agent-run-backend-factory, bootstrapper, applicationSemanticSections | Store, refresh, naming, runtime tests below. No exported name removed or renamed. |
| Existing prompt | `rg` for promptOf, processedSystemPrompt, carpenterSystemPrompt, systemPrompt, baseInstructions, _meta.rules, heading matches, Project, Agent Identity, Semantic Memory, agent.md reads, READ_AGENT_PROMPT, codex-thread-start-instructions.jsonl, claude-live-agent-harness | Readers below. Handwritten/null instructions in transport, journal, core and SDK fixtures, CLI grant front matter, prompt token counts and UI source labels don't read the composed text. |

| Case(s), by unique test stem or folder | Group | Decision | AC | Reason |
| --- | --- | --- | --- | --- |
| run-episodic-catalog, episodic-memory-prompt-section | memory | Add | 001, 002, 004 | Real store files, definition and home isolation, absent folder, warning on failed lookup; exact insertion, refusal and byte equality on both paths |
| agent-episodic-catalog/, agent-memory/{definition-folder-names,agent-semantic-memory,memory-homes} | memory | Still Valid | 001, 002, 004 | Writer, naming, lookup and semantic folders |
| carpenter-prompt-composer, semantic-memory-prompt-section, collaboration-prompt-sections, member-collaboration-instruction-provider-parity, claude-session-tool-gating | agent-runs, memory, collaboration, teams, claude-runtime | Needs Update | 002, 003 | Explicit null at direct calls. Preserve exact existing snapshots and checks. |
| autobyteus-, agy- and acp-agent-run-backend-factory, codex-thread-bootstrapper, claude-session-bootstrapper, application-memory-prompt helper | five backend groups | Needs Update | 003, 004 | Add real file present/absent cases to application fixtures, keep semantic-only access assertions |
| claude-agent-run-backend-factory-restore-check; agent-run-prompt-fallback, brief-package-team-prompt, claude-moved-application-run-resume, autobyteus-agent-run-backend-factory (offline integrations) | claude-runtime, agent-runs, app-runtime, autobyteus-runtime | Still Valid | 003, 004 | Other factory and composed-prompt readers including restore |
| claude-agent-websocket-interrupt-resume, claude-live-agent-harness | claude-runtime | Needs Update | 002, 003 | Supply null in direct fixtures; API/E2E runs these and createClaudeLiveAgentHarness callers (auth marker, background task, monitor, streaming and self-started turns; live compaction only per TESTING.md) |
| collaboration-prompt-wording | collaboration | Needs Update (API/E2E) | 003 | collaborationPart slices to Semantic Memory; stop before Episodic Memory too for agents used repeatedly. |
| agent-semantic-memory (SM-05) | agent-definitions | Needs Update (API/E2E) | 001, 003 | The same Scout's second Project run currently asserts Project directly adjacent to Semantic Memory. Verify catalog availability before starting the second run, then assert correct path and unchanged semantic text. |
| agent-semantic-memory-live, configured-skill-on-demand-loading, search-memory-member-runs, grok-build-runtime-replay, application-import-codex-launch, application-memory-folders-{startup,two-nodes}, runtime-accounts-graphql, agent-package-definitions-live-refresh, daily-assistant-collaborator, project-run-history, projects-left-navigation-probe | Reader groups above | Still Valid; API/E2E check exact cuts against real catalog state | 001–004 | Check first-run Project/semantic adjacency, heading lists, captured rules, application paths and endings. Do not loosen existing sections. |
| delegator-view-follows-child, team-tab-subtree-messages, own-stream-turns-read-once, background-step-stop-own-view, history-list-read-timing | collaboration, teams, streaming, projects, run-history | Still Valid | 003 | promptOf readiness (API/E2E) |
| Other runtime cases including DeepSeek, workspace-skill-link-regression, mid-run-workspace-skills; remaining picked tests and search hits | As above | Still Valid | 003 | No change to session policy, API, core, skills, manual prompts, access roots or UI. API/E2E covers gated launchers and real instructions. |
| All others group | others | Still Valid | General | Project gates; broader harness and probe runs to API/E2E |

Selected local checks: focused server units and offline integrations listed above, both typechecks, catalog, licensing, artifact hygiene, ticket module cycles, web guards and secret gate. No fresh-build trigger, GraphQL or shared contract delta planned.

### Group Evaluation

Reread the complete file lists with `pnpm --silent test-catalog:files agent-runs memory collaboration teams autobyteus-runtime acp-runtime antigravity-runtime codex-runtime claude-runtime`. No moves or new groups. The new tests exercise existing memory behavior in the catalog and memory prompt folders.

| Group | Files before → after | Verdict and reason |
| --- | --- | --- |
| memory | 81 → 83 | Still one feature: per-home agent memory; two new tests cover catalog discovery and its prompt view. |
| agent-runs | 128 → 128 | Still one feature: run lifecycle, including initial instruction construction. |
| collaboration | 159 → 159 | Still one feature: working with other agents; existing role snapshots retain their purpose. |
| teams | 84 → 84 | Still one feature: Team runs, including parity of member instructions. |
| autobyteus-runtime | 27 → 27 | Still one feature: native runtime; factory checks the resulting system prompt. |
| acp-runtime | 17 → 17 | Still one feature: shared ACP protocol; the factory checks session rules. |
| antigravity-runtime | 63 → 63 | Still one feature: AGY runtime including its capsule. |
| codex-runtime | 58 → 58 | Still one feature: Codex runtime including thread start and restore. |
| claude-runtime | 62 → 62 | Still one feature: Claude session creation, reuse and input; direct fixtures still supply the initial prompt. |

## Checks Run

All checks below on **e7b3b1df72**, Darwin arm64, Node 22.23.1. Exact commands/scripts are at the top of each file in [evidence/](evidence/); Vitest excerpts omit the repetitive test DB migration list. No base merged. Initial plan and all earlier checks still stand; no subsequent product changes. These are implementation checks, not API/E2E sign-off.

| ID | Command / code exercised | AC | Result | Evidence; look for |
| --- | --- | --- | --- | --- |
| IMP-01 | `pnpm check:test-catalog`, `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py` | Gates | Pass | [gates](evidence/IMP-01-gates.txt): 3792 files, 81 groups, consistent licensing, hygiene passed |
| IMP-02 | `pnpm check:module-cycles --ticket` | Dependencies | Pass | [cycles](evidence/IMP-02-cycles.txt): 0 new reciprocal pairs, 3 reviews below |
| IMP-03 | Vitest: entire prompt folder + run-episodic-catalog | 001, 002, 004 | Pass | [prompt](evidence/IMP-03-prompt.txt): 65/65, 5 files |
| IMP-04 | Vitest: five backend factories/bootstrappers, both application catalog states | 003, 004 | Pass | [backends](evidence/IMP-04-backends.txt): 147/147, 5 files |
| IMP-05 | Vitest: semantic memory, definition folder names, memory homes | 002, 004 | Pass | [homes](evidence/IMP-05-catalog.txt): 43/43, 3 files. Shell globs for catalog files did not expand from repo root; those files ran explicitly in IMP-07. |
| IMP-06 | Vitest: Claude restore check and session gating, workspace links, mid-run skills, Team member parity | 002, 003 | Pass | [callers](evidence/IMP-06-callers.txt): 40/40, 5 files |
| IMP-07 | Vitest: six pre-existing catalog store, renderer, builder and refresh files | 001, 004 | Pass | [store](evidence/IMP-07-store.txt): 27/27 |
| IMP-08 | `pnpm -C autobyteus-web` guard:web-boundary, guard:localization-boundary, audit:localization-literals | Gates | Pass | [guards](evidence/IMP-08-web-guards.txt): zero unresolved findings; Node module-type warning only |
| IMP-09 | `git diff --check` and Python exact comparison to SR-002, caller inventory, size | 001–003 | Pass | [verified](evidence/IMP-09-verified.txt): “Approved template and documented wording match”; two draft issues described below |
| IMP-10 | TypeScript API, syntactic and semantic diagnostics of changed files only, server test config with local core source paths | 001–004 | Pass | [types](evidence/IMP-10-types.txt): “Checked files: 24 files outside baseline: 0”; production zero |
| IMP-11 | Vitest: agent-provider-composition-boundaries | 003 | Pass | [providers](evidence/IMP-11-architecture.txt): 13/13 |
| IMP-12 | Vitest: application-framework-boundaries | 004 | Pass | [applications](evidence/IMP-12-application.txt): 26/26 |
| IMP-13 | `sysctl -n hw.ncpu; uptime` | Load preflight | Heavy builds deferred | [load](evidence/IMP-13-load.txt): 34.41 on 10 cores, limit 20 |

Module-cycle dispositions (ticket target and base `origin/personal` at `9ed7d842ee`): depth 1 (81 members), accepted catalog → config for the configured root at call time. Depth 2 (249), accepted the same and backends → catalog service for the designed per-run lookup. Depth 3 (281), accepted the config edge and each of the five backend-specific edges for the same reasons. Membership unchanged in all three groups. No reverse import into the backends or new reciprocal pair.

IMP-09 drafts: initial [diff check](evidence/IMP-09-contract.txt) caught a trailing blank after this plan's unfinished Group Evaluation (filled here); [inventory](evidence/IMP-09-source.txt) included a historical source excerpt under root tickets. Excluded root and nested ticket archives and reran the source check. No code change.

**Not run here:** the 1-minute load was above twice the CPU count throughout build opportunities (TESTING.md, machine load). Used narrow checks instead of starting builds. Full server/web typechecks (both build dependencies) and the prepared offline integrations remain required; IMP-10 is not a substitute. No API/E2E, live or wider harness sign-off. No affected build inputs, GraphQL schema or shared contracts. No release.

## Frontend Rendered-Result Check

Not Applicable: backend instruction text only; no rendered frontend or user interaction change.

## Downstream Coverage Hints / Suggested Scenarios

- AC-003: In a test-owned home start a fresh agent, verify no heading, let a normal run yield its catalog, then start the same definition again in that home. Inspect what the runtime actually received and open the referenced catalog as the test to confirm the correct definition and journal. Use the existing on-disk catalog readiness signal before starting the second run, not a sleep. This is the ordinary return to an agent with earlier work.
- Preserve exact existing prompt guarantees. In particular SM-05 and collaborationPart noted in the plan are repeated-run checks to review, not production exceptions. `configured-skill-on-demand-loading`'s fresh definition still has no catalog. Recheck the gated instruction capture in `agent-semantic-memory-live`.
- AC-004: the same definition can have runs both inside an application and on the node. Only the application's file counts there. Our five backend fixtures checked both application states, plus unchanged Claude and Codex semantic access lists.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Independent group pick and validation per TESTING.md, including the system-prompt and required-input rows, real run evidence, gated and browser readers above, applicable real CLI coverage and remaining `others` checks. Reuse IMP-01–12 for unchanged code. When the machine permits, run `pnpm -C autobyteus-server-ts typecheck`, `pnpm -C autobyteus-web typecheck`, `pnpm -C autobyteus-server-ts test:integration:prepare` then the focused integrations in the plan. A skipped gate is not a pass. No changes to permissions, prompt wording, stored catalogs or project rules.
