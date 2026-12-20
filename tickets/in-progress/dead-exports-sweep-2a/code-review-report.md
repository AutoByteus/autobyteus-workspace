# Code Review Report — autobyteus-143 / Task 98 Round 32 `dead-exports-sweep-2a`

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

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
