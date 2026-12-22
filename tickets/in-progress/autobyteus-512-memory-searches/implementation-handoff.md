# Implementation Handoff — autobyteus-512

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected (`Medium` / `High`) and passed: ARCH-REV-002 on SR-004, no open findings.
- Requirements doc: [requirements-doc.md](requirements-doc.md)
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Solution revision record: [solution-revision-record.md](solution-revision-record.md)
- Design spec (required on every route): [design-spec.md](design-spec.md)
- Supplemental task artifacts: [tool-description.txt](tool-description.txt); `evidence/` (design evidence)
- Design review report: [design-review-report.md](design-review-report.md)
- Architecture review revision record: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Triggering rework report, revision record, or evidence, when applicable: N/A

## Current Implementation Summary

`search_memory` now also searches the asking agent's own and the global semantic memory. It answers in two groups, `semantic` first and `episodic` after it, and takes an optional `memory_type`. The episodic group is as before except that its notes say "in episodic memory". The description is `tool-description.txt` word for word (checked: identical, 1,572 characters).

- Implementation cycle: `Initial`
- Implementation revision record: [implementation-revision-record.md](implementation-revision-record.md)
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: SR-003, SR-004
- Related architecture-review revision IDs: ARCH-REV-002
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Triggering finding IDs: N/A

Branch `codex/autobyteus-512-memory-searches` in `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-512-memory-searches`; base `origin/personal` @ `4f85e08da4`. Commits after the design (`d2a36835e0`):

| Commit | Content |
| --- | --- |
| `a4f00d9c9d` | Extracted snippet, alternation and heading rules; `search` renamed to `searchEpisodicMemory` (it does not typecheck alone: one type name is corrected in the next commit) |
| `77adfe7696` | `memory-search/semantic/` and `searchSemanticMemory` |
| `a7390c0189` | `asking-agent`, the two groups, `memory_type`, the description |
| `551a16be0c` | Docs and glossary |
| `c4a51296db` | The architecture guard lists the new in-memory database open (last code or test commit) |

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: design-spec.md, classification and risk rationale (line 23)
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: 16 source files (+467 / -109); every agent on every runtime gets a new result shape and argument; the change adds a path to semantic documents, limited to two folders.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | One search gives lessons and past work apart | tool → `memory-tool-manifest.ts` → `askingAgentOf` → `searchSemanticMemory` and `searchEpisodicMemory` at the same time → `{semantic, episodic}` | Done. AC-007's live run is not done |
| UC-002 | Find a rule in own or global semantic memory | `semantic-memory-search.ts`, `document-sections.ts`, `section-text-match.ts` | Done. Words always; meaning only with the model on disk; `coverage` by the design's state table |
| UC-003 | Node-wide recall as before | `memory-search-service.ts` (uses the extracted snippet and alternation) | Preserved: AC-004 comparison (IMP-02) |
| UC-004 | Search one memory only | `memory_type` in `memory-tool-contract.ts`; the other search is not called | Done. `episodic` alone does not look up the asking run |
| UC-005 | Memory page unchanged | GraphQL → `searchEpisodicMemory` | Preserved. The page builds its own strings from `wordsNotFound` and never shows the server's `note`; no web file changed |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

Under `autobyteus-server-ts/`:

- `src/agent-tools/memory/`: `memory-tool-manifest.ts`, `memory-tool-contract.ts`, `asking-agent.ts` (new)
- `src/memory-search/`: `memory-search.ts`, `semantic/` (new, 3 files), `search/snippet.ts` and `alternate.ts` (new), `domain/memory-search-models.ts`
- `src/utils/markdown-headings.ts` (new), used by `agent-execution/prompt/markdown-heading-containment.ts`
- `docs/modules/` (`memory_search.md`, `agent_memory.md`, `agent_tools.md`, `embeddings.md`, `README.md`), root `GLOSSARY.md`

## Important Assumptions

- A tool call always comes from an active run (all runs are created in `AgentRunManager`, and MCP sessions only for runs). A run that is not active gets `MEMORY_SEARCH_FAILED`, "Agent run '<id>' is not active."; `memory_type: "episodic"` needs no run.
- `limit` bounds the episodic runs only; `semantic` is always at most 5 documents.

## Known Risks

- Accepted in review: after the user switches the embedding model, the next semantic search loads the new model and the embedding layer deletes the old model's vectors, journal cards included. Now written in `memory_search.md`.
- A new or changed folder is matched by words only until the background indexing covers it; `coverage` says so. The first search of a folder does not wait.
- Meaning matching has been run only with the fake embedding model here, and the installed real model is English.
- AC-007 (a fresh agent, a similar job, the real tool) is still open.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Behavior Change`
- Reviewed root-cause classification: `No Design Issue Found`
- Reviewed refactor decision: the three extractions and one rename, now
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: One thing the design did not name: `application-database-opens.test.ts` requires every bare `new DatabaseSync(` to be listed with a reason. The in-memory word index is now listed; it opens no file.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (no flat result fields beside the groups; no alias for `search`)
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (`interleave` and `toSearchMemoryToolResult` are gone)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within size guardrails: `Yes` (largest touched source file has 182 non-blank lines; no delta above 220)
- Notes: none

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Directly Usable — No Migration`
- Design-spec decision reference: design-spec.md, Persisted Data / State Transition Decision
- Implementation follows the approved decision: `Yes`
- Direct-use evidence: documents and journals are only read. The only new stored data are derived vectors in two new collection kinds, `semantic-memory/<folder name>` and `semantic-memory-global`.
- Migration implementation: N/A
- Deviation: `None`

## Environment Or Dependency Notes

- No dependency change. The worktree was set up with `pnpm install --frozen-lockfile`, `prepare:source` and `test:integration:prepare`; the untracked `dist/` folders that leaves are not committed.
- My shell carries the running app's `AUTOBYTEUS_*` variables. Server unit and integration tests strip them; E2E ran under `env -i`.

## Test Impact Plan

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `memory` | The memory search, its tool and its live check | — |
| `agent-tools` | `search_memory`'s argument, result and description | A behavior removed or replaced: the flat result shape |
| `agent-runs` | The heading rule moved under the prompt composer | A runtime's system prompt |
| `others` | Always | — |

Unaffected areas:

- No runtime adapter, exposure list or tool name changed: `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime`, `runtime-management`, `runtime-switch`, `mcp-and-tool-lists`, `skills`.
- No web, desktop, phone or demo file and no GraphQL schema change: `conversation-view`, `composer`, `run-settings`, `app-catalog`, `app-runtime`, `app-config`, `app-pages`, `app-sdks`, `settings`, `updates`, `phone`, `ios-app`, `android-app`, `desktop-shell`, `web-shell`, `file-explorer`, `terminal`, `workspaces`, `extensions`, `message-gateway`, `computers`, `context-files`, `user-files`.
- No stored format or run data change: `memory-sync`, `work-journal`, `run-history`, `restart-resume`, `migrations`, `compaction`, `token-usage`, `background-tasks`, `projects`, `teams`, `orgs`, `collaboration`, `agent-definitions`, `agent-packages`, `remote-collaboration`, `streaming`.
- No `autobyteus-ts` or stream contract change: `ts-llm`, `ts-tools`, `ts-agent`, `ts-memory`, `ts-other`, `stream-contracts`.
- No admission, provider, credential, build or release change: `node-access`, `remote-access`, `server-lifecycle`, `llm-providers` (its embedding code is called, not changed; its Model Router texts stay true, C-9), `build-release`.

Search:

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `MemorySearch.search` (renamed) | `git grep` for the method and `getMemorySearch()` over tests, scripts, web | `memory-search.test.ts`, `memory-search-evaluation.test.ts`, `search-memory-tool.test.ts` |
| Note texts "in your memory" | `git grep` | the server tests above; web strings and specs are the page's own and stay |
| `toSearchMemoryToolResult`, `containAuthoredMarkdownHeadings` | `git grep` | `carpenter-prompt-composer.test.ts` |
| `search_memory` (result shape) | `git grep` outside the module | `search-memory-default-tool-live` (asserts run IDs only), `usage-limit-switch-built-server` (success and ID containment only), tool-list tests including `model-routing-delegation` (names only) |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `tests/unit/memory-search/semantic-memory-search.test.ts` (18 cases) | `memory` | `Add` | AC-001, 002, 003, 008, 009; REQ-007; QR-001 | The new search |
| `tests/unit/agent-tools/memory/search-memory-tool.test.ts` | `agent-tools` | `Replace` | AC-001, 004, 005, 009 | Two groups, `memory_type`, asking agent, both entry forms |
| `tests/unit/memory-search/memory-search.test.ts`, `memory-search-evaluation.test.ts` | `memory` | `Needs Update` | AC-004 | Rename and note words |
| `tests/architecture/others/application-database-opens.test.ts` | `others` | `Needs Update` | — | New in-memory open |
| `carpenter-prompt-composer.test.ts` | `agent-runs` | `Still Valid` | — | Heading behavior unchanged |
| `search-memory-default-tool-live.e2e.test.ts`, `memory-search-graphql.e2e.test.ts`, `work-journal-neutral-vocabulary.e2e.test.ts` | `memory` | `Still Valid` | AC-010 | Run as they are |

- Selected to run: IMP-01 to IMP-09. I ran the whole server unit suite (the heading rule sits under every backend's prompt), not only the picked groups.

## Checks Run

Evidence files are under `evidence/implementation/`. Environment: macOS arm64, Node 22.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts typecheck` | `c4a51296db` | host | server src and tests | — | `Pass` | IMP-01-server-typecheck.txt | `production errors: 0; test-file errors: 773 in 265 files (baseline 773 in 265 files)` |
| IMP-02 | Temporary capture test: 15 fixed queries on one fixture index, before and after | before `d2a36835e0`, after `a7390c0189` | host, fake embeddings | past-work search and the tool's episodic group | AC-004 | `Pass` | IMP-02-ac004-diff.txt, -before.json, -after.json, -capture.ts.txt | `identical (no difference)` once the note words are mapped back |
| IMP-03 | `pnpm -C autobyteus-server-ts test:unit --no-watch`, then the one fixed file | `551a16be0c`; rerun `c4a51296db` | host | all server unit, architecture, app-data-migration, work-journal | AC-001..005, 008, 009 | `Pass` except FU-001 (red on the base) | IMP-03-server-unit.txt | `11333 passed`, `2 failed`: one fixed (`2 passed` on rerun), one NAS-83…89 |
| IMP-04 | `pnpm check:module-cycles --ticket` | `c4a51296db` | host | module graph | — | `Pass` | IMP-04-module-cycles.txt | `new reciprocal folder pairs: 0`; two review items, both accepted in design-review-report.md (Dependency Graph Verdict): `memory-search/semantic` joins its parent's group, `agent-tools/memory -> agent-execution/services` |
| IMP-05 | Integration files of `agent-tools/mcp`, `agent-runs`, tool-list updates, native backend factory | `c4a51296db` | host | tool schema and lists, run manager | AC-010 | `Pass` | IMP-05-integration.txt | `71 passed (71)` |
| IMP-06 | Three memory E2E files, scripted AGY, under `env -i` | `c4a51296db` | real server, isolated data, fake embeddings | tool through MCP, GraphQL search | AC-010 | `Pass` | IMP-06-memory-e2e.txt | `10 passed (10)` |
| IMP-07 | Temporary E2E case: documents in own, global and another agent's folder; call with both, `semantic`, `episodic`, `all` | `c4a51296db` | as IMP-06 | the real wiring from run to folders | AC-001, 002, 005 | `Pass` | IMP-07-semantic-real-server.txt, -case.ts.txt | two results (`own`, `global`), nothing of the other agent; `memory_type must be semantic or episodic.` |
| IMP-08 | `nuxi prepare`, web typecheck, boundary and localization guards | `c4a51296db` | host | web and cross-package tests | — | `Pass` | IMP-08-web-gates.txt | `[typecheck] PASS`, three guards passed |
| IMP-09 | licensing, artifact hygiene, `pnpm check:test-catalog` | `c4a51296db` | host | repository | — | `Pass` | IMP-09-repository-checks.txt | `3674 test files in 65 groups, 717 folder lines; OK` |

- Base merged this round: `No`
- Not run, and why: `test:integration` as a whole and the other E2E folders (not reached by this change); every paid live suite; AC-007's live run; anything with the real embedding model (all left to API/E2E). No fresh-start build: no build input changed.

## Frontend Rendered-Result Check (When Applicable)

Not Applicable: no web or desktop file changed, and the Memory page shows its own strings and never the server's `note`.

## Downstream Coverage Hints / Suggested Scenarios

- AC-007: one live run with a real runtime and the real tool, a similar job and no path in the prompt.
- AC-010: the tool's listing with the new `memory_type` enum on the other runtimes, the native AutoByteus runtime (tool search and its provider schema) included. Only scripted AGY ran here.
- With the real embedding model: a meaning match in a semantic document; `coverage` going from "not ready yet" to none; no download on a node without the model.
- IMP-07's case can become a durable one in `search-memory-default-tool-live.e2e.test.ts`, which the design names for the live check. I left that file unchanged.

## API / E2E / Executable Coverage Investigation And Execution Still Required

All API/E2E coverage investigation, durable E2E changes, live-provider runs and sign-off. Nothing here is released or deployed; both need Ryan's word.
