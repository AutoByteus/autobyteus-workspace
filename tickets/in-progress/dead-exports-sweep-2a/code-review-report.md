# Code Review Report — autobyteus-143 / Task 98 Round 32 `dead-exports-sweep-2a`

## CRR-002: API/E2E Failure-Origin Review of API-REV-001 (API-02, API-02b) (latest authoritative result)

### Failure Context

- **Trigger:** API-REV-001 failed (92.50%) only on API-02 and API-02b. These are the separately enabled gated run of `tests/integration/projects/project-task-index-status-load.integration.test.ts`:
  - command: `RUN_PROJECT_INDEX_STATUS_LOAD=1 TEST_STATUS_LOAD_PROJECTS=4 TEST_STATUS_LOAD_TASKS=50`, under `env -i`, with `--maxWorkers=2`;
  - API-02 ran it on the reviewed tree `36b7702df1` (product commit `863d1a9a0f`), API-02b on the base `1b4121f8d3`.
- **Everything else passed:**
  - the ordinary selection of 98 files: 976 tests, 1 gated;
  - MCP lifecycle, JSON-RPC and integrations GraphQL: 8/8;
  - cycles (API-07): 76/220/254, 0 new pairs;
  - AC-001 and AC-002 proven.
- **Observed on both trees, with the same frames:**
  - `beforeAll` (`:50`) calls `reset()` (`:33`), which calls `getProjectTaskService()`. That throws "The process ProjectTaskService is created by the composition (composeCollaboration)." at `src/projects/services/project-task-service.ts:471`.
  - `afterAll` (`:83`) then throws `Cannot read properties of undefined (reading 'index')`, because `fake` was never set.

### What I Checked

- **The scenario is not this ticket's.** The test covers the Settings status poll of project embeddings (QR-001). This ticket changes no file under `src/projects`, the test itself, or `tests/helpers/task-run-resources.ts`.
- **The one shared file has no effect.** The only touched file the test imports is `src/config/app-config-provider.ts`. Its change narrows one export, and its emitted JavaScript is identical (IMP-05). The failure happens in the projects getter, not in configuration.
- **The cause is older than the base.**
  - The getter has thrown before composition since `6107590026` (2026-11-17, autobyteus-500 FU-011), which is an ancestor of `1b4121f8d3`.
  - The test was last changed in `fc2be1fc89` (2026-11-11), before that. Its `reset()` was written when the getter created the instance on demand.
  - The test builds its own `ProjectTaskService`, so calling the process getter there is stale setup. The unit test next to it uses `freshProcessTaskService` instead.
- **The two runs match.** Same inputs, `git diff` of the test empty, same errors and frames.

### Classification

- **Origin:** a pre-existing problem unrelated to this change. It is a stale gated test fixture that a product refactor broke on the base.
- **Not** an implementation defect, not a review gap, and not caused by this change. Source review could not have caught it: the ticket does not reach that code.
- **AC-003 holds.** The affected default suites pass, and this load test stays skipped by default (its existing gate). The gated run is out of this ticket's scope.
- **Follow-up:** **FU-003, urgent**, because the test fails on the base commit. It records the fix and the cause behind it: a gated suite runs in no routine gate, so a refactor broke it unseen, as with Round 21's contract stories.
- **Routing:** return to `/api_e2e_engineer` to record API-02 and API-02b as out of scope (FU-003). No test change on this ticket. Urgent FU-003 goes to `/solution_designer`.

CRR-001 below is unchanged and still the source review result.

## CRR-001: Implementation Review of IR-001

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1.
- **Scope:** `Full Review` of `1b4121f8d3..eb40535e22` outside this ticket's folder: commit `863d1a9a0f`, 29 source files and 1 test, +61 −98. Its content is exactly the corrected trial `69c0216434`.
- **Trigger:** the user's standing rule (DEC-005) requires an independent code review, even though Small/Low work would normally go straight to API/E2E.
- **What I read:**
  - Ticket documents: `requirements-doc.md` (DEC-001–005), `design-spec.md`, `investigation-notes.md`, ARCH-REV-001 (Pass 10, no findings), `follow-ups.md` (FU-001, FU-002, SR-003), `implementation-handoff.md`, and the evidence IMP-02 (cycles), IMP-05 (emitted JS) and IMP-07 (tests).
  - Code:
    - the full diff, with every deletion hunk read
    - every name that lost its `export`: 64 distinct names, which includes the deleted declarations. I searched the whole repository for each, excluding tickets, logs, Markdown and `frozen/`.
    - `featured-catalog-items-setting.ts` after the change: which exports remain and where the now-private functions are used
- **Classification:** Small / Low. Confirmed: dead-surface removal only.

### Use Cases And Behavior Basis

- **UC-001, Round 30 FU-001's list in config, credential-proxy and agent-tools/mcp.**
  - The `export` keyword was removed from 59 declarations.
  - Ten names also appear outside their files, in the web, the electron shell and two `.mjs` scripts: `parseFeaturedCatalogItemsSetting`, `FeaturedCatalogItem*`, `parseScopedLogLevelOverrides`, `ScopedLogLevelOverride`, `DESKTOP_EMBEDDED_NODE_ENV` and `assignmentName`. I opened each of those files: every one declares its own copy and none imports the server's.
  - The now-private `parseFeaturedCatalogItemsSetting` and `createFeaturedCatalogItemsSetting` are still used by the two exports that remain (`:155`, `:160`), and `server-settings-service` imports only those exports.
- **Deleted declarations.**
  - `AgentToolMcpDefinitionProvider`, `McpTextContent` and `createDefaultFeaturedCatalogItemsSetting` have no reference anywhere.
  - `resetDesktopEmbeddedNodeForTests` has no caller, including tests. It is deleted like Round 31's resets (DEC-003); the `…ForTests` hooks that tests do call stay.
  - `isAgentToolMcpRunSessionId` and its two private constants were used only by tests. DESIGN.md rule 11 says production keeps nothing only tests use (DEC-002).
- **The test change.**
  - Only the predicate's direct assertions and its import are removed, and the case name is renamed to match.
  - The derivation stays pinned by its exact expected values, the trimmed input and the length of 50, and the empty-input refusal is unchanged. No other test was touched.
- **UC-002, behavior unchanged** (IMP-05).
  - 17 files emit identical JavaScript.
  - The other 12 differ only in 20 `export` keywords and the five deleted statements listed above.
  - Build and declaration emit pass.
- **Tests.**
  - 88 of the 98 AC-003 paths ran: 894 passed and 1 was skipped by its existing load gate.
  - Server typecheck: 0 production errors; 845 in 274 test files, the baseline. Web: 85 in 35.
  - The optional `--noUnusedLocals` probe finds nothing in the touched files. Its 55 findings elsewhere are identical on the base (FU-002).
  - The architecture suite has 85 passes, and only NAS-80 fails, as on the base (827 B).
  - The cycle check is unchanged at 76/220/254, with 0 new pairs and no finding.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | Ten names appear in other packages | Reject | Each is a separate declaration (web, electron shell, scripts), and none imports the server's. Any duplication between server and web existed before this ticket and is not changed here |
| C-2 | Test assertions were removed | Reject | They tested a predicate production never calls (rule 11). The behavior production does use, the derivation, keeps all its assertions |
| C-3 | Removing the session-ID format pattern means nothing validates route session IDs | Reject | The pattern was used only by the test-only predicate. Production never validated with it, so nothing in production changes |
| C-4 | 16 more unused-export flags in the subfolders are left for later (FU-001) | Reject (follow-up challenged and accepted) | The round's scope is Round 30 FU-001's list. The subfolders were missed by the earlier scan, which looked only at top-level files (SR-003). Each flag needs the same search across the whole repository, which is its own round in the sweep's series. The ticket works without it |
| C-5 | 55 unused locals in files that are not touched (FU-002) | Reject (follow-up accepted) | They are identical on the base, the probe is optional, and the files are not touched |

### Structural Checks

- **Runtime correctness (category 1): Pass.** The emitted output changes only by removing code that nothing reaches.
- **Data contract (category 2): Pass.** Setting keys and formats are unchanged. Persisted data: Not Affected.
- **Spines (category 3): Pass.** Unchanged.
- **Ownership (category 4): Pass.** Each name is now visible only to its owner, and the nine exports that tests use keep production values (DEC-003).
- **Dependencies (category 5): Pass.** No edges changed.
- **Interfaces, files and naming (categories 6–8): Pass.** A smaller public surface, and the renamed test case states its real subject.
- **Legacy and cleanup (categories 9–10): Pass.** This is the cleanup recorded earlier, done for this part's list.
- **Tests and readiness (category 11): Pass.** API/E2E still owns the remaining 10 API and WebSocket paths in IMP-00 (`--maxWorkers=2`) and its own choice of tests. The Brief Studio package and server worker are built.

Source size: removals only.

### Review Scorecard

All 11 categories score 10. Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added. FU-001 and FU-002 stand, and I challenged both (C-4, C-5).

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
