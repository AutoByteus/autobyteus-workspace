# Implementation Handoff

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review was selected (Large, High) and passed (ARCH-REV-002); the reviewer's rule sent the package here. After code review CRR-001, the revised design (SR-008) passed again (ARCH-REV-003). After API/E2E round 1 (API-REV-001) and its failure-origin review (CRR-003), SR-009 passed (ARCH-REV-004) and the reviewer's rule sent it here.
- Requirements doc: `requirements-doc.md`
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md` (SR-005; SR-006 and SR-007 arrived during implementation; SR-008 answers CRR-001; SR-009 answers CRR-003)
- Design spec (required on every route): `design-spec.md`
- Supplemental task artifacts: `data-contract.md`; `follow-ups.md`; `prototype/memory-homes-prototype.patch` (evidence only, not used as code)
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: `code-review-report.md`, `code-review-revision-record.md` (CRR-001, CRR-003); for CRR-003, `api-e2e-execution-coverage-report.md`, `evidence/API-07-real-clis-across-update.txt`, `evidence/API-08-deepseek-resume.txt`

## Current Implementation Summary

Each application keeps its agents' memory in `applications/<folder>/memory/`, a memory home with the structure of the node's `<data>/memory/`.

- **One lookup** (`agent-memory/store/memory-homes.ts`): the platform home and each application's, resolved by path, by run key (`applications/<folder>/agents/<id>`), or listed. Run layout, discovery, history catalogs, metadata, containment checks, search, catalogs and sync go through it.
- **A run's `memoryDir` is the folder its record is in.** The stored value is not read, and `getStandaloneLocation` no longer takes it (CR-002).
- **Placement** (`agent-memory/services/memory-home-rule.ts`, bound at start by `compositions/application-memory-composition.ts`): a new run goes to the application that started it, else the owner of its definition, else the platform. With `application_memory` not ready, the platform.
- **Prompts:** all five backends get both semantic folders from `AgentSemanticMemory`, with the DEC-002 words for an application run. The platform's text is unchanged.
- **Search** is scoped to the asking run's home inside the query, before the candidate limits. `search_memory` refuses a run without a memory folder.
- **Episodic catalogs** per home. **Memory Sync** scans the folders the composition gives it. **Phone access** opens `applications/<folder>/memory` and `workspace`. **Context files and received files** are contained by home.
- **Migration** `20261227_application_memory_folders` moves existing application memory by renaming folders and holds back `application_memory`. It waits for the two registered migrations that write run folders.
- **Stored paths** (step 7, D-9, IR-003): in every moved run the migration corrects the path fields that name a moved folder by its old place (pictures in the history, attached, received and changed files), so they still reach the model and open (CR-001). Words are not changed. An attempt stopped after the renames is finished by the next one.
- **autobyteus-204 is merged in** (SR-007): it retired the 72 migrations `v1.5.14` shipped, so D-8 and the longer prerequisite list are gone.
- **Texts:** the Global tab tooltip says applications keep their own; GLOSSARY and module documents updated.
- **What a continued conversation is told** (IR-004, SR-009, DEC-005): the documents now say it per runtime; search's and the global folder's scope is corrected where two documents still said "every"; one new test shows what a moved Claude run is given when it resumes. **No product source changed since `2a1320d736`.**

- Implementation cycle: `Rework`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-004` (IR-001 the baseline, IR-002 the SR-007 steps, IR-003 the SR-008 steps, IR-004 the SR-009 steps)
- Related solution revision IDs: `SR-005`, `SR-006`, `SR-007`, `SR-008`, `SR-009` (all implemented)
- Related architecture-review revision IDs: `ARCH-REV-002`, `ARCH-REV-003`, `ARCH-REV-004`
- Related code-review revision IDs: `CRR-001`, `CRR-002` (Pass), `CRR-003`
- Related API/E2E revision IDs: `API-REV-001` (Fail)
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: IR-004: CR-003, CR-004 (CRR-003), AR-012 (Low, architecture review round 4). Earlier: CR-001, CR-002; AR-008 to AR-011

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Large`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: `design-spec.md`; carried by SR-005, ARCH-REV-002, ARCH-REV-003, SR-009 and ARCH-REV-004
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: the change moves persisted user data, now also rewrites path fields in it, and touches every reader of run memory. IR-004 adds only documents and a test; the classification is the ticket's.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001, UC-002, UC-003 | An application's runs, the user's runs of its agents, and shared agents it starts, are in its home | `memory-home-rule.ts`, `agent-run-provisioning-service.ts`, `agent-team-run-manager.ts`, `application-memory-composition.ts` | Done; IMP-05 |
| UC-004, UC-005 | `search_memory` finds only the asking run's home | `agent-tools/memory/*`, `memory-search/memory-search.ts`, `store/memory-search-store.ts`, `semantic/semantic-memory-search.ts`, `embeddings/embedding-index.ts` | Done; unit only (no live embedding model) |
| UC-006, UC-008 | Browse, search, history, open, resume, delete; a removed application's memory stays | `run-folder-discovery.ts`, history catalog and metadata stores, `memory-explorer` services | Done; IMP-05 covers browse, history, open, resume, delete and a removed application |
| UC-007 | Existing application memory moves at the first start, and what its conversations name still reaches the model and opens | `app-data-migrations/migrations/application-memory-folders/` (`stored-run-paths.ts` for step 7), `frozen/application-folders/` | Done; IMP-05 and IMP-19 on data written by the released v1.5.21 build |
| UC-009 | Memory Sync sends application runs as before | `memory-sync/source/memory-sync-folders.ts`, scanner, service | Done; same kind and relative path before and after the move; only the files with a corrected path upload once more |
| UC-010 | A phone opens an application run's file; `db`, logs, runtime stay closed | `node-files/phone-file-access.ts` | Done |
| UC-011 | Platform runs as before | prompt sections, layout | Platform prompt text unchanged |
| UC-012 | Standalone host | `standalone-application-host/start-standalone-application-host.ts` | Same composition, its own data folder |
| UC-013 | An application's agent receives a peer's files | `remote-collaboration/inbound/received-files.ts` | Done |
| UC-001 (REQ-003, AC-003), runs begun before the update | On resume AutoByteus composes and passes the application's folders; what the runtime then shows the model is DEC-005's table | No change in code: each backend composes on restore as before (Antigravity at create only) | Claude: what is passed to the SDK is in IMP-24. Per runtime, with real programs: API-07, API-08 |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

All under `autobyteus-server-ts/src/`:

- `agent-memory/{application-memory-capability.ts, services/memory-home-rule.ts, store/memory-homes.ts, store/definition-folder-name.ts}`
- `compositions/application-memory-composition.ts`, `application-bundles/utils/application-of-definition.ts`
- `app-data-migrations/{migrations/application-memory-folders/, frozen/application-folders/, domain/memory-homes-invalidation.ts}`; in the migration folder, `stored-run-paths.ts` (step 7) and `memory-folders.ts` (the folder helpers it shares with the move)
- `memory-search/`, `agent-episodic-catalog/`, `memory-sync/source/`, `agent-execution/backends/*`

## Important Assumptions

- Only the node's own code writes run records, always into the run's own folder (checked: every `writeMetadata` caller).
- An application's folder name is record A's; an application without a row gets one named by the frozen rule.

## Known Risks

- **An application's conversation begun before the update can go on naming the platform's knowledge folders** (accepted, DEC-005): Claude Code until it compacts the conversation; Antigravity and Grok Build for the whole conversation; DeepSeek Harness gets the old and then the current instructions. What it writes there, the application's new runs do not read. Codex and AutoByteus's own runtime get the current ones; a new conversation is not affected on any runtime.
- **Release note, also** (design spec, "Guidance For Implementation"): an application's conversation on Claude Code, Antigravity, Grok Build or DeepSeek Harness that began before the update can go on writing knowledge to the platform's folder (Claude Code: until it compacts the conversation); start a new conversation to use the application's. An agent of yours that an application uses starts with an empty knowledge folder there; what it learned before stays in its own.
- **A changed instruction does not reach a continued Claude Code conversation until it compacts,** with or without this ticket (FU-008, not urgent). The documents now say so.
- **The new test stops at the SDK:** it shows what AutoByteus passes, not what Claude Code does with it; API-07 is that proof. What Claude Code and the other runtimes do can change with their versions.
- **A platform run's message or Task that names a file in an application run's folder keeps the old path** (design, "From outside"): the file stays, the link says it is not available.
- A shortened semantic or episodic folder that no run record explains stays in platform memory, with a warning.
- A folder that cannot be renamed fails the attempt: `application_memory` stays off and new application runs join platform memory until a later start succeeds (AC-012).
- **Data older than `v1.5.14` is no longer supported** (autobyteus-204's decision by the user); this migration waits only for `20261130_message_sender_marks` and `20261204_application_short_folders`.
- **Release note, for whoever releases:** an application's memory now lies in its own folder; an older version does not see the moved application runs. A corrected file is uploaded once more by Memory Sync.
- **Not run on Windows:** step 7's handling of doubled backslashes is checked by two tests of the pure function only.
- **Module cycle check** (`pnpm check:module-cycles --ticket`, base `23ac2b2fac` after the merge): no new mutual pair. Its three review findings record new one-way edges into the large cyclic groups, and that `application-bundles/utils` now belongs to them at depths 2 and 3 (`application-of-definition.ts` → `team-local-definition-id.ts`). Disposition: these are the placements and imports of the design's dependency table, among them the registry's and the capability readiness's imports of `agent-memory` (the live port for the migration, and the new capability), plus `parseCanonicalApplicationId` in the composition (AR-008). The findings were the same before the merge and are the same at `2a1320d736` (IR-003). Counting type-only imports, at `d938e4bb8f` `src/` has the same mutual module pairs at base and head (61 by my count; the review counted 62).
- **For delivery: author identity on this branch.** The document commits that are not mine (`53fe495df7`, `35e80d16db`, `759628aa90`, `e24e4f7c5f`, `8bc183885f`, `6698fa6b8e`, `e8e06d3bb3`, `8c2eba0524`) carry this computer's default git identity, which holds a computer and account name; `935bf81a3f` (API/E2E round 1) carries a personal address with a computer name too. The repository is public and the base history uses `@localhost` authors; consider rewriting the authors before merging.
- **`application-account-switch` has one failing case**, the same on the base; the seven cases after it fail only because of it (FU-004; an outdated expectation, fixed in autobyteus-979, which reached `personal` after this branch's merge). Neither this ticket nor autobyteus-204 changes the suite.
- **DCM-729 fails now and then** when its whole file runs, the same on the base (FU-006, IMP-13; recorded on autobyteus-827).
- **E2E files that open a secret vault can fail in one long vitest run** with `SECRET_VAULT_LOCKED`, after `autobyteus-busy-agent-message` leaves a vault row in the shared test database; the same on the base (FU-007, IMP-16). Run them without it.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Larger Requirement`
- Reviewed root-cause classification: `Missing Invariant`
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `Refactor Needed Now`
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: the invariant is now held by one lookup and one rule; the memory-root path building and prefix checks outside them are gone (IMP-10). SR-008 adds that a move of stored folders also carries the paths stored inside them; the rule is now in the data migration guideline.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes`
- Notes: no changed source file exceeds 500 effective lines. Largest growth: `episodic-catalog.ts` 289 → 336 (per-home catalogs). `autobyteus-agent-run-backend-factory.ts` is at 491 and did not grow.

## Persisted Data Transition Check (When Applicable)

- Approved decision (`Not Affected`/`Directly Usable — No Migration`/`Discard or Rebuild`/`Migration Required`): `Migration Required`
- Design-spec decision reference: `design-spec.md`, Persisted Data / State Transition Decision; `data-contract.md`
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Step 7 opens only the files the design's table "Stored paths" names, never opens the folders of files a person or another node gave, writes a file only when one of its listed fields names a moved folder, and replaces it in one step keeping its mode and modification time.
- Direct-use evidence or discard/rebuild result, when applicable: `N/A`
- Migration implementation and focused checks, only when `Migration Required`: `20261227_application_memory_folders`; IMP-02/03/14 (F-1 to F-12, second run, waiting prerequisite, failed rename and retry, bytes unchanged, both prerequisites `STARTUP_ONLY`), and real starts on made-up data written by released builds: `v1.5.21` (IMP-05), `v1.5.15-beta.11` (IMP-08, both folder migrations) and `v1.5.14`, the oldest supported version (IMP-15). IR-003 adds F-13 to F-18 and a second run (IMP-18), and step 7 on released data: `v1.5.21` with native runs (IMP-19) and `v1.5.15-beta.11` (IMP-21). No real data or copy of it was used.
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- macOS (Darwin 25.6.0), Node v22.23.1, pnpm 10.28.2. No new dependency.
- The released builds used by IMP-05, IMP-08, IMP-15, IMP-19, IMP-21 and the base comparisons were built from `git archive` exports of the tags in a temporary folder.
- `origin/personal` moved during implementation. It is merged at `23ac2b2fac` (`d938e4bb8f`): the v1.5.21 release and autobyteus-204. Fetched again in IR-003 it is at `6711554fb0` (2026-12-27 13:50 +0100: autobyteus-979, `1.5.22-beta.1` and its records), **not merged**: a trial merge of `2a1320d736` conflicts only in `docs/design-cases.md`, and the base adds no data migration. Delivery takes `personal` before the merge (at `097c173c09` or newer). Fetched again in IR-004 it is still at `6711554fb0`; a trial merge of `433d5ed64e` has the same single conflict.
- The application restarted during the rounds (twice in IR-002, once in IR-003); each check it cut was run again.

## Test Impact Plan

Written before changing code (2026-12-27, at `759628aa90`), from `TEST-CATALOG.md`. Kinds are the numbers under
"Changes that reach other features".

Picked groups:

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `memory` | Memory homes, layout, search scope, semantic memory, episodic catalogs, prompt sections | — |
| `memory-sync` | The scanner takes folders, one of them per application | 1, 6 |
| `agent-runs` | Provisioning places the run; run folder replaces the stored `memoryDir`; five backends | 1, 3, 6, 8 |
| `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime` | Application runs get another semantic memory text | 8 |
| `agent-tools`, `mcp-and-tool-lists` | `search_memory` takes the asker's folder; new description | — |
| `llm-providers` | `embeddings/embedding-index.ts`: `nearest` takes a filter | — |
| `agent-definitions` | `applicationIdOfDefinition` replaces a local rule in the definition service | — |
| `teams` | The team run manager places the run | 1, 6 |
| `orgs`, `collaboration`, `run-history`, `restart-resume`, `work-journal`, `workspaces` | Layout root getters removed; history and reopening read every home | 3, 6 |
| `context-files`, `user-files`, `projects`, `phone`, `node-access` | Where run files are; containment; phone access rules (`node-access` holds `phone-file-access.test.ts`) | 6 |
| `remote-collaboration` | Received files and phone access | 9 |
| `app-runtime`, `app-catalog` | Application folder record, definition ownership, composition at start | 9 |
| `server-lifecycle`, `migrations` | New capability, new migration, two index migrations, both host startups | 9 |
| `web-shell` | One localized message changes in two languages | — |
| `others` | Always | — |
| `app-config`, `app-pages`, `extensions`, `runtime-management` (**added while testing**) | Their E2E tests launch application runs, whose files are now elsewhere. The first plan called these groups unaffected, which was wrong | 6 |

Unaffected areas:

- No build input, packaging, native or phone-app wrapper changes: `build-release`, `android-app`, `ios-app`, `desktop-shell`.
- No change to what a run streams or how a conversation is shown: `streaming`, `conversation-view`, `composer`,
  `background-tasks`, `compaction`, `token-usage`.
- No `autobyteus-ts` or stream-contract change: `ts-llm`, `ts-tools`, `ts-agent`, `ts-memory`, `ts-other`, `stream-contracts`.
- Feature owners not read or changed, with no application run of their own: `agent-packages`, `app-sdks`, `computers`,
  `file-explorer`, `file-shares`, `message-gateway`, `remote-access`, `run-settings`, `runtime-switch`, `settings`,
  `skills`, `terminal`, `updates`.

The whole server unit and integration runs cover the server tests of the unpicked groups as well.

Search (`git grep -l` over test files, `tests/`, `autobyteus-web` specs and probes, `test-support/`):

| Name Or Owner | Command (pattern) | Tests Found |
| --- | --- | --- |
| Layout root getters | `getStandaloneRootDirPath\|getTeamRootDirPath\|getOrgRootDirPath` | `agent-memory-layout`, `agent-semantic-memory`; the `collaborators-to-delegated-runs` tests use a frozen function of the same name (not affected) |
| Layout semantic and episodic methods | `getAgentSemanticMemoryDirPath\|getSemanticRootDirPath\|getGlobalSemanticMemoryDirPath\|getEpisodicRootDirPath\|getAgentEpisodicDirPath` | `agent-memory-layout`, `agent-semantic-memory`, `definition-folder-names`, web `semantic-memory-view-probe.mjs` (check what it matches) |
| `getMemoryRootDirPath` | same | `context-file-local-path-resolver.test.ts` |
| Composer inputs | `semanticMemoryPath\|globalSemanticMemoryPath` | composer, collaboration and semantic prompt tests; provider parity; Claude gating; converter test; live E2E and its harness; two web specs (GraphQL field of the same name: check) |
| `prepareForRun` of semantic memory | `prepareForRun` | `agent-semantic-memory`, `definition-folder-names` (other hits are the provider relay's own method) |
| Run backends over semantic memory | `new AgentSemanticMemory` | five backend factory or bootstrapper tests, semantic search, memory owners, search tool |
| Sync scanner and service | `LocalMemoryExportScanner\|MemorySyncService` | five `tests/unit/memory-sync`, `memory-sync-api.e2e`, two more E2E |
| Search store | `textCandidates\|hasChunk` | `memory-search-store.test.ts` |
| Search and tool | `executeSearchMemoryTool\|searchSemanticMemory\|new MemorySearch(` | search tool, MCP session service, memory search, semantic search, four E2E |
| Stored run folder | `memoryDirOf\|storedMemoryDir`, `AgentRunMetadataStore` with a custom folder | `failed-turn-continuation-composition`, `run-failure-facts`, `status-carriers` |
| Capability readiness object | `application_storage` | server-runtime gate, standalone host lifecycle and delegation, runner, GraphQL migrations, capability readiness |
| `ReceivedFiles` | same | `received-files.test.ts`, `outgoing-*`, engine and Org unit tests, two helpers |
| Provisioning service | `new AgentRunProvisioningService` | three `agent-runs` tests |
| Context file layout | `new ContextFileLayout` | four unit, three integration, one migration test, one E2E, live-E2E harness (constructor unchanged) |
| Episodic catalog | `new EpisodicCatalog\|createEpisodicCatalog` | two unit, two E2E, host lifecycle |
| Memory page subtitle | the English text | `MemoryBrowse.spec.ts`, `semantic-memory-view-probe.mjs` |

Coverage decisions (as done). A search for removed names did not find tests that read a run's files by path; those
were found by running the application E2E files.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `unit/agent-memory/{agent-memory-layout,definition-folder-names,agent-semantic-memory}.test.ts` | `memory` | Needs Update | AC-004 | Methods move to `MemoryHome`; folders by home |
| New `unit/agent-memory/memory-homes.test.ts` | `memory` | Add | AC-001, AC-002 | Homes, run keys, lookup |
| New `unit/agent-memory/memory-home-rule.test.ts` | `memory` | Add | AC-001, AC-002 | The design's rule cases; unbound throws |
| Prompt and backend tests named above | `agent-runs`, runtimes | Needs Update, Add | AC-003, AC-004 | New composer input; application text in all five backends; platform text unchanged byte for byte |
| `unit/memory-search/*`, `unit/agent-tools/memory/search-memory-tool.test.ts` | `memory`, `agent-tools` | Needs Update, Add | AC-005, AC-006, AC-007 | Scope by asker, both directions, two applications |
| `unit/agent-episodic-catalog/*` | `memory` | Needs Update, Add | AC-009 | Catalog and index per home |
| `unit/memory-sync/*` | `memory-sync` | Needs Update, Add | AC-010 | Folders given; application folders scanned; unbound throws |
| `unit/node-access/phone-file-access.test.ts` | `node-access` | Add | AC-010 | `applications/<folder>/memory` open; `db`, logs, runtime closed |
| `unit/context-files/*` | `context-files` | Needs Update, Add | AC-008 | Containment by home; link out refused |
| `unit/remote-collaboration/remote-collaboration/received-files.test.ts` | `remote-collaboration` | Add | UC-013 | Application agent folder accepted; outside every home refused |
| `unit/compositions/{failed-turn-continuation-composition,run-failure-facts}.test.ts`, `unit/agent-execution/turn-failures/status-carriers.test.ts` | `server-lifecycle`, `agent-runs` | Needs Update | AC-008 | The stored folder is no longer authoritative (D-3) |
| Capability literal tests (row above) | `server-lifecycle`, `migrations`, `app-runtime` | Needs Update | AC-012 | `application_memory` added |
| New `app-data-migrations/application-memory-folders/*.test.ts` | `migrations` | Add | AC-011, AC-012 | F-1 to F-12, retries, predecessors classified |
| D-8 cases for earlier migrations run again | `migrations` | Added, then removed (SR-007) | AC-008 | autobyteus-204 retired the migrations they ran |
| `web/components/memory/__tests__/MemoryBrowse.spec.ts`, `web/tests/e2e/memory/semantic-memory-view-probe.mjs` | `memory` | Needs Update | AC-013 | The subtitle gains one sentence |
| New `e2e/app-data-migrations/application-memory-folders-startup.e2e.test.ts` | `migrations` | Add | AC-001, 003, 008, 009, 011 | Real start on data a released build wrote |
| `app-data-migrations/application-short-folders/application-short-folders-migration.test.ts` | `migrations` | Needs Update | - | A frozen file it imports moved to `frozen/application-folders/` |
| `architecture/others/application-database-opens.test.ts` | `others` | Needs Update | - | Its list of places that open a platform database |
| `e2e/agent-definitions/agent-definitions/agent-semantic-memory.e2e.test.ts`, `e2e/runtime/autobyteus-runtime/autobyteus-pinned-media-built-server.e2e.test.ts`, `e2e/runtime/claude-runtime/claude-agent-websocket-interrupt-resume.e2e.test.ts` | `agent-definitions`, `autobyteus-runtime`, `claude-runtime` | Needs Update | AC-004, AC-010 | New scanner and composer inputs |
| `e2e/memory-sync/memory-sync-api.e2e.test.ts` | `memory-sync` | Needs Update | AC-010 | Builds the schema in process, so it binds the sync folders as Studio does |
| `e2e/applications/app-config/application-configuration`, `e2e/applications/app-pages/application-runs-outside-collaboration`, `e2e/runtime/app-config/application-import-codex-launch`, `e2e/run-events/usage-limit-switch-built-server`, `e2e/app-data-migrations/application-short-folders-upgrade`, `integration/application-backend/brief-studio-imported-package` | `app-config`, `app-pages`, `agent-runs`, `migrations`, `app-runtime` | Needs Update | AC-001, AC-008 | They looked for an application run's files in the node's memory |
| New `tests/helpers/memory-folders-on-disk.ts`; `e2e/helpers/built-studio-roots.ts`; `fixtures/application-configuration/build-package.mjs` | test infrastructure | Add, Needs Update | - | Find a run in whichever memory holds it; start another build; start a shared agent |

- Selected to run: IMP-01 to IMP-16 below.

### IR-003 plan (code review CRR-001, SR-008)

Written before changing code (2026-12-27, at `3477e9e52e`). Change: migration step 7 rewrites the path fields a moved
run stores about itself; `storedMemoryDir` leaves `getStandaloneLocation` and its four callers.

| Group | Reason | Kind |
| --- | --- | --- |
| `migrations` | Step 7; the migration tests and the real-start suites | 6, 9 |
| `memory` | Step 7 rewrites what the memory writers wrote; the location service changes | 6 |
| `memory-sync` | A corrected file is longer and is uploaded once more (AR-011) | 6 |
| `context-files`, `user-files`, `collaboration` | The files the stored paths open: attached, changed, received; collaboration composition | 3, 6 |
| `autobyteus-runtime`, `restart-resume` | A resumed moved native run's request keeps its picture (CR-001) | 6 |
| `agent-runs`, `server-lifecycle`, `app-runtime` | The other callers of the location lookup; migrations run at start | 9 |
| `run-history`, `projects`, `remote-collaboration`, `phone` | Named by kinds 6 and 9 | 6, 9 |
| `others` | Always | — |

Unaffected: the other groups. No web, `autobyteus-ts`, contract or prompt source changes in this round.

What runs: the whole server unit run (with `tests/app-data-migrations` and `tests/architecture`) and integration run,
which cover every group above; and the E2E files that reach the changed code: the upgrade suites whose data has
application runs, the built-server picture and context-file suites, Memory Sync, and the suites that reach the location
lookup's callers. Other E2E files of these groups start on fresh data, where step 7 has no run to read, and stand from
IR-002.

To prove, from the words "the pictures and files of a conversation still reach the model and still open"
(requirements, Data Continuity) and CR-001, each for an Agent run and a Team member:

| # | Proof | In process | On released data |
| --- | --- | --- | --- |
| P1 | A picture in the history is in the request that is sent | Add (F-13) | Add: resume after the update |
| P2 | The same for a v1.5.14 history that names `context_files/` | Add (F-14) | — |
| P3 | An attached file opens | Add (F-15) | Add |
| P4 | A received file opens | Add (F-16) | — |
| P5 | A changed file opens | Add (F-17) | — |
| P6 | A stop between rename and step 7, and a write error, are finished by the next attempt | Add (F-18) | — |
| P7 | A second run changes nothing | Add | Kept |
| P8 | Kept content byte for byte, modification times, a user's file with a run file's name; no old-folder string outside the "Kept" rows | Add | Update "files unchanged" |
| P9 | A file written on Windows (doubled backslashes) is not skipped | Add (pure check; no Windows here) | — |
| P10 | Exactly the corrected files upload once more | Update the sync test | — |

As done: every "Add" and "Update" above is built and passed. The in-process cases are in `stored-run-paths.test.ts`
(F-18 is its cases of a stopped and of a failed attempt), P10 in the sync test, the released-data column in the
real-start suite (IMP-19). P2, P4, P5, P6, P9 and P10 are shown in process only.

| Test Path (changed in IR-003) | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| New `app-data-migrations/application-memory-folders/stored-run-paths.test.ts` | `migrations` | Add | AC-008, AC-011, AC-012 | F-13 to F-18, second run, kept content, Windows form; files written by the real recorders |
| `app-data-migrations/application-memory-folders/application-memory-folders-migration.test.ts` | `migrations` | Needs Update | AC-012 | The failure message now names files too |
| `unit/memory-sync/local-memory-export-scanner-application-homes.test.ts` | `memory-sync` | Needs Update | AC-010 | Exactly the corrected files upload once more |
| `e2e/app-data-migrations/application-memory-folders-startup.e2e.test.ts` | `migrations` | Needs Update, Add | AC-008, AC-011 | A native Agent run and a native Team member with a picture, resumed after the update |
| `e2e/helpers/context-file-process-fixture.ts` | test infrastructure | Needs Update | - | Exports its LM Studio stand-in; its three importers ran (IMP-19, IMP-22) |

### IR-004 plan (architecture review round 4, ARCH-REV-004, SR-009)

Written before any edit (2026-12-27, at `433d5ed64e`). Change: what some module and developer documents say (CR-003,
CR-004, AR-012), and one new test. No product source changes, so no name is removed or renamed and no owner changes.

| Group | Reason | Kind |
| --- | --- | --- |
| `claude-runtime` | The new test: what a moved Claude run is given when it resumes | — |
| `others` | Always | — |

Unaffected: every other group, `migrations` included (no file its tests read or run changes). No test reads an edited
document (searched).

What runs: the new test; the same test with the migration left out, to show that it can fail; the server typecheck;
`pnpm check:test-catalog`.

| # | Proof | How |
| --- | --- | --- |
| P1 | A Claude run of an application's agent, begun before the update, is moved and then resumes the same conversation | Real migration on a made-up platform record; the product's own activation; the SDK's `resume` is the record's session |
| P2 | AutoByteus passes the application's two folders, in DEC-002's text, to the SDK | `systemPrompt` holds both sections exactly and names no platform folder; `additionalDirectories` are exactly the two folders |
| — | Not proved: what Claude Code does with them on a resumed conversation | Its own behavior (DEC-005); API-07 is the proof |

| Test Path (changed in IR-004) | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| New `integration/agent-execution/claude-runtime/claude-moved-application-run-resume.integration.test.ts` | `claude-runtime` | Add | AC-003, DEC-002, DEC-005 | No test joined a moved run's record to what the SDK is given |

## Checks Run

Environment for every row: macOS (Darwin 25.6.0), Node v22.23.1, pnpm 10.28.2; server E2E under `env -i` with a temporary `HOME`. Evidence files are in `evidence/`. "Tree" means the working tree that was then committed; what changed after a run is said in its evidence header. `b5128f9341` is the implementation commit; `2fd3fea0e8` adds test-only changes on top of it; `d938e4bb8f` merges `personal` (autobyteus-204).

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence File | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `node ./scripts/typecheck.mjs` (server); after the merge also web `typecheck` | `2fd3fea0e8`, `d938e4bb8f` | server and web source and tests | All | Pass | `IMP-01-server-typecheck.txt` | after the merge: `production errors: 0; test-file errors: 712 in 242 files (baseline 712 in 242 files)` |
| IMP-02 | `pnpm test:unit --maxWorkers=3` | tree of `b5128f9341` | server unit, migration, architecture tests | AC-001 to AC-013 | Fail: 27 of 12,409 in 8 files, all then fixed (IMP-03) | `IMP-02-server-unit.txt` | `27 failed \| 12373 passed` |
| IMP-03 | `pnpm exec vitest run` on every unit and migration test file added or changed (the 8 failing files among them) | tree of `2fd3fea0e8` | new and changed unit and migration tests, F-1 to F-12 (and the D-8 cases, since removed by SR-007) | AC-001 to AC-008, AC-010 to AC-012 | Pass: 45 files, 499 tests; rerun with the merge in IMP-14 | `IMP-03-changed-unit-and-migration-tests.txt` | `45 passed (45)` |
| IMP-04 | `pnpm test:integration:prepare`, `pnpm test:integration --maxWorkers=3`; after the merge the one integration file this ticket changed | tree of `b5128f9341`; `d938e4bb8f` | server integration tests, packaged Brief Studio | AC-001, AC-002 | Pass after a fixture fix (4 failures in one file, that file rerun 5/5); 5/5 again after the merge | `IMP-04-server-integration.txt` | `629 passed`, then `5 passed (5)` |
| IMP-05 | `application-memory-folders-startup.e2e.test.ts` with `APPLICATION_MEMORY_UPGRADE_BASE_APP` = built `v1.5.21` | tree of `b5128f9341`, `2fd3fea0e8`, `d938e4bb8f` | released data through this build: migration, browse, history, open, resume, new run, delete, removed application, second start | AC-001, 003, 008, 009, 011 | Pass: 7 of 7, every run | `IMP-05-real-start-on-v1.5.21-data.txt` | `Scanned 8; migrated 8; skipped 0; failed 0.` |
| IMP-06 | Server E2E of the picked groups, in three parts: 78 files of the memory, sync, history, files, phone, restart and application areas; 48 more files; after the merge the 208 files not run yet | `b5128f9341`, `2fd3fea0e8`; `d938e4bb8f` | built server, scripted runtimes, local CLIs | AC-001, 002, 008 to 011 | Pass, apart from failures that also happen on the base: one account-switch case (FU-004); before the merge 4 context-file cases (FU-005, since repaired) and DCM-729 now and then (FU-006). The 208: 135 files passed, 73 skipped whole (live, Docker, costly), none failing; two of the 135 passed only when run without the busy-message suite (FU-007) | `IMP-06-server-e2e.txt` | `Result: 208 files: 135 passed, 73 skipped whole, none failing.` |
| IMP-07 | web `typecheck`, `guard:localization-boundary`, `audit:localization-literals`, `test:nuxt components/memory localization` | tree of `b5128f9341` | Global tab text, two languages | AC-013 | Pass (one spec asserted the old text; updated, 9/9) | `IMP-07-web-checks.txt` | `[typecheck] PASS`, `9 passed (9)` |
| IMP-08 | `application-short-folders-upgrade.e2e.test.ts` with a built `v1.5.15-beta.11` | `d938e4bb8f` | data from before autobyteus-732 through both folder migrations (autobyteus-204's repair of the suite) | AC-011 | Pass: 2 of 2; before the merge the suite could not run (FU-003) | `IMP-08-short-folders-upgrade.txt` | `Scanned 4; migrated 4; skipped 0; failed 0.` |
| IMP-09 | `pnpm check:test-catalog`; `pnpm check:module-cycles --ticket` | `2fd3fea0e8`, `b5128f9341`; `d938e4bb8f` | test catalog; folder cycles against base `0101ce414a`, after the merge `23ac2b2fac` | Dependency Rules | Pass; three review findings, see Known Risks | `IMP-09-catalog-and-module-cycles.txt` | `OK`; `new reciprocal folder pairs: 0` |
| IMP-10 | `git grep` for the Dependency Rules and removed names; mutual module pairs of `src/` with type-only imports | `b5128f9341`, `d938e4bb8f` | `autobyteus-server-ts/src` | Dependency Rules | Pass | `IMP-10-source-searches.txt` | `(no match)` in every search; `base 61 head 61` |
| IMP-11 | `semantic-memory-view-probe.mjs` (real server, real page, headless Chrome, probe-written data) | tree of `2fd3fea0e8` | Memory page, Global tab tooltip | AC-013 | Pass: 55 of 55 after two failed runs (a stale method call, then a cold page compile also seen on the base) | `IMP-11-memory-page-probe/` | `Pass: 55/55 checks, 0 page errors` |
| IMP-12 | The context-file runtime suite on this branch and on the base; then temporary copies with its stale wait adapted | tree of `2fd3fea0e8`; base `v1.5.21` | context files of Agent and Team runs on the built server | AC-008 | Before the merge: as on the base, 4 of 6 fail; adapted copy 5 of 6 (FU-005). autobyteus-204 repaired the suite: 4 of 4 pass in IMP-15 | `IMP-12-context-file-suite-head-and-base.txt` | `Tests  1 failed \| 5 passed (6)` |
| IMP-13 | DCM-729 alone and in its whole file, on this branch and on the base | tree of `2fd3fea0e8`; base `v1.5.21` | stopping a delegated copy to change its model | — | Intermittent on both; passes alone (FU-006) | `IMP-13-dcm-729-head-and-base.txt` | `10 of 10 rounds passed` |
| IMP-14 | Unit, migration and boundary tests after the merge: this ticket's, the conflict-resolved ones, and autobyteus-204's that import a file of this ticket | `d938e4bb8f` | where the two changes meet | AC-001 to AC-008, AC-010 to AC-012 | Pass: 96 files passed, 1 skipped; 854 tests passed, 1 skipped | `IMP-14-merged-unit-migration-boundary.txt` | `96 passed \| 1 skipped (97)` |
| IMP-15 | E2E after the merge: this ticket's files and the ones autobyteus-204 changed, with old builds of `v1.5.14`, `v1.5.15-beta.11` and `v1.5.21` | `d938e4bb8f` | built server, upgrades from three releases, scripted runtimes | AC-001, 002, 008 to 011 | Pass: 34 files passed, 1 skipped (live computers); 229 tests passed, 15 skipped | `IMP-15-merged-e2e-ticket-and-incoming.txt` | `34 passed \| 1 skipped (35)`; `20261227_application_memory_folders SUCCEEDED` |
| IMP-16 | The busy-message suite and a vault-using suite in one run, on this branch and on the base; the rows in the shared test database after it | `d938e4bb8f`; base `v1.5.21` | test isolation of the shared test database | — | Fails the same on both; the failing files pass without that suite (FU-007) | `IMP-16-shared-test-database-vault-row.txt` | `SECRET_VAULT_LOCKED` in both runs |
| IMP-17 | `node ./scripts/typecheck.mjs`, `pnpm build` (server) | tree of `2a1320d736` | server source and tests | All | Pass | `IMP-17-server-typecheck-and-build.txt` | `production errors: 0; test-file errors: 712 in 242 files (baseline 712 in 242 files)` |
| IMP-18 | `pnpm test:unit --maxWorkers=2`; the new and changed migration and sync tests alone; the new tests with step 7 switched off | tree of `2a1320d736` | server unit, migration, architecture tests | AC-001 to AC-013 | Pass: 1281 files passed, 5 skipped; 11797 tests passed, 9 skipped. Alone: 32 of 32. Step 7 off: 13 of 16 new tests fail | `IMP-18-server-unit.txt` | `1281 passed \| 5 skipped`; `13 failed \| 3 passed` |
| IMP-19 | `application-memory-folders-startup.e2e.test.ts` with a built `v1.5.21`; again with step 7 switched off in the built file | tree of `2a1320d736` | released data with a native Agent run and Team member that hold a picture: move, correction, resume, attached file | AC-001, 003, 008, 009, 011; CR-001 | Pass: 9 of 9. Step 7 off: the two native cases fail (no picture is sent) | `IMP-19-real-start-on-v1.5.21-data-with-native-runs.txt` | `Scanned 10; migrated 10; skipped 0; failed 0.`; `corrected in agents/probe_solo_` |
| IMP-20 | `pnpm test:integration:prepare`, `pnpm test:integration --maxWorkers=2` | tree of `2a1320d736` | server integration tests | AC-001, AC-002 | Pass: 106 files passed, 21 skipped; 624 tests passed, 72 skipped | `IMP-20-server-integration.txt` | `624 passed \| 72 skipped` |
| IMP-21 | `application-short-folders-upgrade.e2e.test.ts` with a built `v1.5.15-beta.11`, twice, the second time keeping its data | tree of `2a1320d736` | both folder migrations on older data | AC-011 | Pass: 2 of 2; this migration `SUCCEEDED`, 4 of 4 moved | `IMP-21-short-folders-upgrade.txt` | `Scanned 4; migrated 4; skipped 0; failed 0.` |
| IMP-22 | 13 built-server E2E files: context files, pinned media, Memory Sync, application conversations, turn failure and account switch | tree of `2a1320d736` | the files stored paths open; the callers of the location lookup (CR-002) | AC-008, AC-010 | Pass: 105 tests passed, 9 skipped (live providers and long timing cases) | `IMP-22-built-server-e2e.txt` | `62 passed \| 7 skipped` |
| IMP-23 | `git grep` for the removed argument and the old wording; `pnpm check:test-catalog`; `pnpm check:module-cycles --ticket` | `2a1320d736` | sources, docs, test catalog, folder cycles | Dependency Rules | Pass: catalog OK (3735 files, 66 groups); no new mutual pair; the same three review findings as before, see Known Risks | `IMP-23-searches-catalog-cycles.txt` | `(no match)`; `OK` |
| IMP-24 | `pnpm exec vitest run` on `claude-moved-application-run-resume.integration.test.ts`; a throwaway copy without the migration | tree of the IR-004 commit (on `433d5ed64e`) | migration, record read, activation, Claude factory, session, SDK client up to `query` | AC-003 (run begun before the update); DEC-002, DEC-005 | Pass: 1 of 1. Without the migration it fails: the platform's folders are passed | `IMP-24-moved-claude-run-resume.txt` | `1 passed (1)`; `1 failed (1)` |
| IMP-25 | `node ./scripts/typecheck.mjs` (server); `pnpm check:test-catalog`; `git grep -niP` for the replaced claims | tree of the IR-004 commit (on `433d5ed64e`) | server source and tests, test catalog, documents | All | Pass | `IMP-25-typecheck-catalog-searches.txt` | `production errors: 0`; `3738 test files in 66 groups`; `(no match)` |

- Base merged in IR-003: `No`. In IR-002: `origin/personal` at `23ac2b2fac` (autobyteus-204), merge commit `d938e4bb8f`; validated before it: `2fd3fea0e8`. Run again then where the two sides met:
  - cheap whole-tree checks: server and web typecheck, test catalog, module cycles, source searches (IMP-01, 09, 10);
  - files resolved by hand, this ticket's tests, and autobyteus-204's tests that exercise this ticket's code: IMP-14 (unit, migration, boundary) and IMP-15 (E2E, with the real starts of IMP-05 and IMP-08);
  - the picked-group E2E files not run before the merge: in IMP-06;
  - the one integration file this ticket changed (IMP-04).
  What stands from before the merge: the E2E files already run that neither side changed, and IMP-02, 03, 07, 11, 12, 13, with the rest of IMP-04.
- **What stands from IR-002 after this round's change:** IMP-05 to IMP-16 for code the change does not reach. IMP-17 to IMP-23 are this round's runs. E2E files that start on fresh data have no run for step 7 to read and were not repeated, apart from those in IMP-22; web checks (IMP-07, IMP-11) stand, no web source changed; the `v1.5.14` upgrade suite stands, its data has no application run.
- **What stands after IR-004:** every earlier result on product source, which has not changed since `2a1320d736`; the test added by IR-004 is new and the documents are read by no test. API/E2E's round 1 results are in its own report.
- Not run in IR-004, and why: no suite beyond the new test (no product source or other test changed); module cycles (no source file changed); any real runtime program (API-07 and API-08 hold those results, and the new test does not claim them).
- Not run in the earlier rounds, and why:
  - Live provider suites (need the test vault or a signed-in CLI): Codex and Claude live application cases, the live router cases UL-16, UL-23 and UL-31, the live Claude turn-failure case, Codex live memory persistence, DeepSeek live, live computers.
  - Meaning search with a real embedding model: covered with fake embeddings in unit tests only.
  - `phone-closed-system-files-docker.e2e.test.ts` (needs a Docker image of this build).
  - Costly gated cases: UL-25/26 routing window, the large-Team turn-failure cost, the two history timing checks.
  - Server E2E files outside the picked groups that start no application run.
  - `RUN_GROK_VERSIONS_E2E` (installs Grok releases) and the other 72 files listed as skipped whole in IMP-06.
  - `scripts/evaluate-memory-search.mjs` (a developer script; only the way it names the asking run changed; needs a real embedding model; syntax checked). `evaluateMemorySearch` itself is covered by its unit test.
  - An isolated desktop instance (AC-008's second verification intent).
  - IR-003: anything on Windows; a resumed moved run with a real model (the request goes to an LM Studio stand-in); received and changed files on released data (in process only, F-16 and F-17); data written before pinning by a released build (in process only, F-14).

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: Memory page, Browse, the Global tab: one sentence added to its tooltip ("Applications keep their own."), in `en` and `zh-CN`. No layout, component or state change.
- Approved UI/UX, interaction, requirement, or design references: REQ-008, AC-013.
- Existing design system, shared components, and adjacent product surfaces reviewed: `MemoryBrowse.vue` (the tooltip is the tab's `title`), the existing localization entries.
- Testing guideline or development / preview instructions and rendered surface used: TESTING.md "Browser probes": `semantic-memory-view-probe.mjs`: the built server, `nuxt dev`, headless Chrome, data the probe writes.
- States, layouts, viewports, and interactions inspected: the Global tab and its tooltip (`en`, the text asserted from the `title` attribute, SMV-071); the probe also covers the page at 1440×900, 1280×800, 1024×768 and 390×844 and in `zh-CN`. I viewed both Global-tab screenshots (`en`, `zh-CN`, 1440×900): nothing broken or shifted.
- Visual or interaction issues found and corrected: none found.
- Check IDs with the supporting evidence, and remaining unverified states or limitations: IMP-07, IMP-11. A native tooltip is not drawn in a headless screenshot, so its text is asserted from the rendered attribute; the `zh-CN` tooltip text is checked by the localization audit, not by a rendered assertion.

## Downstream Coverage Hints / Suggested Scenarios

Each one is reachable by a normal user action.

- An application with its own agent and Team, and a shared agent it starts: run each, then use the Memory page (Browse, Search, an agent that also has platform runs), history, open, resume and delete (AC-008). The union over several memories is where a missed reader would show.
- `search_memory` from an application's agent and from a platform agent for words that exist only on the other side, with a real embedding model (AC-005, AC-006): only fake embeddings were used here.
- Each runtime's prompt for an application run names that application's two semantic folders, and a real model writes there (AC-003). For Codex with `workspace-write`, the writable roots include them (live).
- Update from a released build on data with application runs, then an application launches again (AC-011).
- A phone opens a file of an application run; `applications/<folder>/db`, `logs` and `runtime` stay closed (AC-010).
- Memory Sync between two nodes where the source has application runs, before and after the update (AC-010).
- On data from a released build: an application's agent that was sent a picture, sent or received a file and changed a file outside its workspace, on the native runtime; after the update, open each from the conversation and go on talking about the picture (AC-008, CR-001).

## API / E2E / Executable Coverage Investigation And Execution Still Required

The list below was written before API/E2E round 1. What that round covered and what it still has to run is in `api-e2e-execution-coverage-report.md`; IR-004 changes no product source.

- AC-008 on an isolated instance, through the real Memory page and history list.
- Live runtimes and live embedding search for AC-003, AC-005 and AC-006.
- The Docker phone suite, if a changed image is to be validated.
- Note for planning: tests that read a run's files by path do not show up in a search for removed names. Three application E2E files and one integration fixture failed or were stale only when run. `tests/helpers/memory-folders-on-disk.ts` finds a run in whichever memory holds it.
