# Implementation Handoff — autobyteus-512

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected (`Medium` / `High`); SR-005 passed it (ARCH-REV-003), with one Low finding, AR-006, to fix in passing.
- Requirements doc: [requirements-doc.md](requirements-doc.md)
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Solution revision record: [solution-revision-record.md](solution-revision-record.md)
- Design spec (required on every route): [design-spec.md](design-spec.md)
- Supplemental task artifacts: [tool-description.txt](tool-description.txt); `evidence/` (design evidence)
- Design review report: [design-review-report.md](design-review-report.md)
- Architecture review revision record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Triggering rework report, revision record, or evidence, when applicable: SR-005 (Ryan changed whose documents are searched) and ARCH-REV-003

## Current Implementation Summary

`search_memory` answers in two groups, `semantic` first and `episodic` after it, and takes an optional `memory_type`. With SR-005, `semantic` searches the semantic memory documents of **every agent on the node** and the global ones, ordered by match, and each result names its `owner` in words instead of `scope`. Nothing needs to know who asks, so `asking-agent.ts` is gone. The episodic group is as SR-004 built it. The description is `tool-description.txt` joined into one paragraph (checked: identical, 1,921 characters).

- Implementation cycle: `Rework`
- Implementation revision record: [implementation-revision-record.md](implementation-revision-record.md)
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: SR-005 (on SR-004)
- Related architecture-review revision IDs: ARCH-REV-003
- Related code-review revision IDs: CRR-001, CRR-002 (they judged SR-004)
- Related API/E2E revision IDs: API-REV-001 (it judged SR-004)
- Related delivery revision IDs: N/A
- Triggering finding IDs: AR-006

Branch `codex/autobyteus-512-memory-searches` in `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-512-memory-searches`; base `origin/personal` @ `4f85e08da4`. The SR-004 build and its review and validation commits end at `4a9e9b5df2`. This round, after `95ca176655`:

| Commit | Content |
| --- | --- |
| `cb13906198` | `agentFolders`, `definitionIdOf`, `MemoryOwners` and their tests |
| `621930a405` | The search over all folders, `owner`, the tool, the description, `asking-agent.ts` removed; unit and E2E tests |
| `e0c21c3904` | AR-006: the Model Router template |
| `fe20ca175f` | Docs and glossary |
| `dd39e06de2` | The definition-lookup guard lists memory search's default (last code or test commit) |

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: design-spec.md, classification and risk rationale
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: this round 11 source files (+166 / -86); the branch 18 (+548 / -110). Every agent on every runtime now reads every agent's lessons through the tool, and the result shape changed.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | One search gives lessons and past work apart | tool → `memory-tool-manifest.ts` → `searchSemanticMemory(query)` and `searchEpisodicMemory` at the same time → `{semantic, episodic}` | Done. AC-007's live run is not done |
| UC-002 | Find a lesson in any agent's or the global semantic memory, and see whose it is | `AgentSemanticMemory.agentFolders()` → `semantic-memory-search.ts` (one collection `semantic-memory`) → `memory-owners.ts` for the returned results | Done. At most 5, one per document; ordered by match alone |
| UC-003 | Node-wide recall of past work as before | `memory-search-service.ts` | Preserved: not changed in this round (IMP-17) |
| UC-004 | Search one memory only | `memory_type` in `memory-tool-contract.ts`; the other search is not called | Done |
| UC-005 | Memory page unchanged | GraphQL → `searchEpisodicMemory` | Preserved; no web or GraphQL file changed |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

`owner`, as implemented:

| Folder | `owner` |
| --- | --- |
| global | `Everyone (shared by all agents)` |
| an agent's | the definition's `name`; `Name (Team name)` or `Name (Org name)` |
| definition gone or unreadable | the definition ID as the folder says it (unreadable is logged, `MEMORY_OWNER_DEFINITION_UNREADABLE`) |
| shortened folder name, or a name that does not decode, with no listed definition | the folder name |

## Key Files Or Areas

Under `autobyteus-server-ts/`:

- `src/memory-search/`: `semantic/memory-owners.ts` (new), `semantic/semantic-memory-search.ts`, `memory-search.ts`, `domain/memory-search-models.ts`
- `src/agent-memory/`: `services/agent-semantic-memory.ts`, `store/agent-memory-layout.ts`
- `src/agent-tools/memory/`: `memory-tool-manifest.ts`, `memory-tool-contract.ts`; `asking-agent.ts` removed
- `src/built-in-agents/templates/model-router/agent.md` (**AR-006; not in the design's change list**): "; no one else reads it" removed
- `docs/modules/` (`memory_search.md`, `agent_memory.md`, `agent_tools.md`, `embeddings.md`), root `GLOSSARY.md`

## Important Assumptions

- Every direct folder under `semantic/` is an agent's, whoever made it, as the design says; a linked folder is not followed.
- `limit` bounds the episodic runs only; `semantic` is always at most 5 documents.

## Known Risks

- Each search reads every semantic document on the node; the cost grows with them. Not measured on a large node.
- The relevance rule now applies over all folders together, so a weaker meaning match in one folder drops out when another has a much better one.
- An Org's direct agent is not in the list of definitions, so if its folder name were ever shortened (very long org and agent names), `owner` would be the folder name. Noted in the design review.
- AC-007 (a fresh agent, a similar job, the real tool) is still open. It opens a file in another agent's folder, outside the folders a run is prepared with, so approvals should be watched.
- Meaning matching has been run only with the fake embedding model.
- Accepted in review: after the user switches the embedding model, the next semantic search loads the new model and the old model's vectors are deleted, journal cards included.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Behavior Change`
- Reviewed root-cause classification: `No Design Issue Found`
- Reviewed refactor decision: none further for SR-005
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes, where the code says more than the design:
  - `SemanticMemorySearch` also gets `memoryDir`, to name an item by its document's path inside the memory folder without composing semantic paths itself.
  - `definitionIdOf` returns null for a name that does not decode as well as for a shortened one (the reviewer's note on `100%`).
  - `application-framework-boundaries.test.ts` lists every ambient definition lookup; `memory-search.ts` is added with its reason. The lookup happens at a search, after a host has bound its process instance.
  - Module cycles (IMP-12): exit 0, no new reciprocal pair. Disposition of the listed edges: `memory-search -> agent-definition/services` and `memory-search/semantic -> agent-definition/services` accepted in the design review; `memory-search/semantic -> agent-definition/domain` is a type-only import of the model those lookups return, accepted for the same reason; the others are IR-001's, accepted before.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (no `scope` beside `owner`)
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (`asking-agent.ts`, so CR-001 is gone; `DOCUMENT_SECTION_MAX_CHARACTERS` is no longer exported, CR-002, the only change to `document-sections.ts`)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within size guardrails: `Yes` (largest is 176 non-blank lines; no delta above 220)
- Notes: none

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Directly Usable — No Migration`
- Design-spec decision reference: design-spec.md, Persisted Data / State Transition Decision
- Implementation follows the approved decision: `Yes`
- Direct-use evidence: documents and journals are only read; no folder is created. The only new stored data are derived vectors in the collection `semantic-memory`. SR-004's per-folder collections were never released.
- Migration implementation: N/A
- Deviation: `None`

## Environment Or Dependency Notes

- No dependency change. The untracked `dist/` folders from preparing the worktree are not committed.
- `origin/personal` is now `c13b29eb61`, 105 commits past the base, not merged. Only `GLOSSARY.md` changed on both sides, and `git merge-tree` merges it clean.
- The server's built `dist/` in this worktree makes `server-package-contents.test.ts` fail (FU-003, autobyteus-894).
- My shell carries the running app's `AUTOBYTEUS_*` variables. Server unit and integration tests strip them; E2E ran under `env -i`.

## Test Impact Plan

Updated for SR-005 before its code was changed. SR-005 replaces two behaviors this branch already had: semantic results
came from the asking agent's own and the global folder only, and each said `scope`.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `memory` | The memory search, its owners, the semantic folders and both `search_memory` live checks | A behavior removed or replaced: own-and-global only |
| `agent-tools` | `search_memory`'s result and description; asking-agent is removed | A behavior removed or replaced: the `scope` field |
| `agent-definitions` | The built-in Model Router's template text (AR-006); the search now reads definitions | — |
| `llm-providers` | `model-router-tools.test.ts` reads that template | — |
| `agent-runs` | The heading rule moved under the prompt composer (IR-001; unchanged since) | A runtime's system prompt |
| `others` | Always | — |

Unaffected areas:

- No runtime adapter, exposure list or tool name changed: `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime`, `runtime-management`, `runtime-switch`, `mcp-and-tool-lists`, `skills`.
- No web, desktop, phone or demo file and no GraphQL schema change: `conversation-view`, `composer`, `run-settings`, `app-catalog`, `app-runtime`, `app-config`, `app-pages`, `app-sdks`, `settings`, `updates`, `phone`, `ios-app`, `android-app`, `desktop-shell`, `web-shell`, `file-explorer`, `terminal`, `workspaces`, `extensions`, `message-gateway`, `computers`, `context-files`, `user-files`.
- No stored format or run data change: `memory-sync`, `work-journal`, `run-history`, `restart-resume`, `migrations`, `compaction`, `token-usage`, `background-tasks`, `projects`, `teams`, `orgs`, `collaboration`, `agent-packages`, `remote-collaboration`, `streaming`.
- No `autobyteus-ts` or stream contract change: `ts-llm`, `ts-tools`, `ts-agent`, `ts-memory`, `ts-other`, `stream-contracts`.
- No admission, provider, credential, build or release change: `node-access`, `remote-access`, `server-lifecycle`, `build-release`.

Search:

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `scope` on a semantic result; "own and global" | `git grep` over sources, tests and docs | `semantic-memory-search.test.ts`, `search-memory-tool.test.ts`, `search-memory-default-tool-live`, `search-memory-member-runs` |
| `askingAgentOf`, `asking-agent` (removed) | `git grep` | `search-memory-tool.test.ts` (stubs `AgentRunManager`, asserts "is not active") |
| `searchSemanticMemory` (signature) | `git grep` | `search-memory-tool.test.ts`, `semantic-memory-search.test.ts` |
| Collections `semantic-memory/…`, `semantic-memory-global` | `git grep` | `semantic-memory-search.test.ts` |
| "no one else reads it" | `git grep` | none assert it; `model-router-tools.test.ts` reads the file |
| `AgentSemanticMemory`, the definition folder name rule | `git grep` | `definition-folder-names.test.ts`, `agent-semantic-memory.test.ts`, `agent-memory-layout.test.ts`, backend factory tests (unchanged methods) |
| `MemorySearch.search` (renamed, IR-001), note texts, extractions | `git grep` (IR-001) | `memory-search.test.ts`, `memory-search-evaluation.test.ts`, `carpenter-prompt-composer.test.ts` |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `tests/unit/memory-search/semantic-memory-search.test.ts` | `memory` | `Needs Update` | AC-001, 002, 003, 008, 009, 011; QR-001 | Every agent's documents, `owner`, one collection; "another agent's document is not found" is replaced by its opposite |
| `tests/unit/memory-search/memory-owners.test.ts` | `memory` | `Add` | AC-002 | `owner` for each member kind from the real definition service, and each fallback |
| `tests/unit/agent-memory/definition-folder-names.test.ts`, `agent-semantic-memory.test.ts` | `memory` | `Needs Update` | AC-002, QR-001 | `agentFolders`, `definitionIdOf` |
| `tests/unit/agent-tools/memory/search-memory-tool.test.ts` | `agent-tools` | `Needs Update` | AC-001, 004, 005, 009; REQ-006 | `owner`, no asking agent, the new description |
| `search-memory-default-tool-live.e2e.test.ts` | `memory` | `Needs Update` | AC-001, 002, 005, 010 | It asserts another agent's document is never found |
| `search-memory-member-runs.e2e.test.ts` | `memory` | `Needs Update` | AC-002, 010 | It asserts exactly own and global per member kind, with `scope` |
| `tests/unit/memory-search/memory-search.test.ts`, `memory-search-evaluation.test.ts` | `memory` | `Still Valid` | AC-004 | Episodic code unchanged |
| `tests/unit/model-routing/model-router-tools.test.ts`, `tests/unit/built-in-agents/` | `llm-providers`, `agent-definitions` | `Still Valid` | — | They do not assert the removed words |
| `application-database-opens.test.ts`, `carpenter-prompt-composer.test.ts` | `others`, `agent-runs` | `Still Valid` | — | No new database open; heading behavior unchanged |
| `application-framework-boundaries.test.ts` | `others` | `Needs Update` | — | Found by the suite, not by the name search: it lists every file that looks up the definition service, and `memory-search.ts` is one now |
| `memory-search-graphql.e2e.test.ts`, `work-journal-neutral-vocabulary.e2e.test.ts` | `memory` | `Still Valid` | AC-010 | Run as they are |

- Selected to run: the whole server unit suite, the integration files of IMP-05, the memory E2E files, module cycles, web gates and repository checks (see Checks Run).

## Checks Run

Evidence files are under `evidence/implementation/`. Environment: macOS arm64, Node 22. IMP-01 and IMP-03 to IMP-09 judged the SR-004 code and are replaced by the rows below (IR-001 keeps their record).

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-10 | `pnpm -C autobyteus-server-ts typecheck` | `fe20ca175f` | host | server src and tests | — | `Pass` | IMP-10-server-typecheck.txt | `production errors: 0; test-file errors: 773 in 265 files (baseline 773 in 265 files)` |
| IMP-11 | `pnpm -C autobyteus-server-ts test:unit --no-watch`, then the fixed file | `fe20ca175f`; guard rerun `dd39e06de2` | host | all server unit, architecture, app-data-migration, work-journal | AC-001..005, 008, 009, 011 | `Pass` except FU-001 and FU-003 (both outside this change) | IMP-11-server-unit.txt | `2 failed \| 11336 passed`; guard rerun `26 passed (26)`; FU-001 NAS-83…89; FU-003 `5 passed (5)` without `dist/` |
| IMP-12 | `pnpm check:module-cycles --ticket` | `dd39e06de2` | host | module graph | — | `Pass` | IMP-12-module-cycles.txt | `new reciprocal folder pairs: 0` |
| IMP-13 | Integration files of `agent-tools/mcp`, `agent-runs`, tool-list updates, native backend factory | `dd39e06de2` | host | tool schema and lists, run manager | AC-010 | `Pass` | IMP-13-integration.txt | `71 passed (71)` |
| IMP-14 | licensing, artifact hygiene, `pnpm check:test-catalog` | `fe20ca175f` | host | repository | — | `Pass` | IMP-14-repository-checks.txt | `3676 test files in 65 groups, 717 folder lines; OK` |
| IMP-15 | Four memory E2E files, scripted AGY, under `env -i`; includes every member kind and a restored run | `dd39e06de2` | real server, isolated data, fake embeddings | the tool through MCP, owners from real definitions, GraphQL search | AC-001, 002, 005, 010 | `Pass` | IMP-15-memory-e2e.txt | `15 passed (15)`; `MR-03: … every agent's documents with their owners` |
| IMP-16 | web typecheck, boundary and localization guards | `dd39e06de2` | host | web and cross-package tests | — | `Pass` | IMP-16-web-gates.txt | `[typecheck] PASS`, three guards passed |
| IMP-17 | Description compared with `tool-description.txt`; diff of the past-work code since `c4a51296db` | `dd39e06de2` | host | the contract; search, pipeline, store, index, work journal | AC-004 | `Pass` | IMP-17-description-and-past-work.txt | `identical to tool-description.txt: True`; `(no difference)` |
| IMP-02 (reused) | Past-work results before and after, 15 fixed queries | before `d2a36835e0`, after `a7390c0189` | host, fake embeddings | past-work search and the tool's episodic group | AC-004 | `Pass` | IMP-02-ac004-diff.txt | `identical (no difference)`; reused because IMP-17 shows that code unchanged |

- Base merged this round: `No`
- Not run, and why: `test:integration` as a whole and the other E2E folders (not reached); every paid live suite; AC-007's live run; anything with the real embedding model (all left to API/E2E). No fresh-start build: no build input changed.

## Frontend Rendered-Result Check (When Applicable)

Not Applicable: no web or desktop file changed.

## Downstream Coverage Hints / Suggested Scenarios

- AC-007: one live run with a real runtime and the real tool, a similar job where another agent's lesson fits, no path in the prompt; watch for an approval prompt when it opens that file.
- A real runtime through `search-memory-default-tool-live.e2e.test.ts`: it now expects all three planted documents with their owners. Only scripted AGY ran here.
- With the real embedding model: a meaning match in another agent's document; `coverage` going from "not ready yet" to none; no download on a node without the model.
- A node with many semantic documents: how long one search takes.

## API / E2E / Executable Coverage Investigation And Execution Still Required

API/E2E coverage investigation, live-provider runs and sign-off for SR-005. Ryan asked for a beta release after the merge (DEC-010); nothing was released, deployed or changed on a live node.
