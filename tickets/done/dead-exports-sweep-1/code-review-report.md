# Code Review Report — autobyteus-141 / Task 98 Round 31 `dead-exports-sweep-1`

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1.
- **Scope:** `Full Review` of `4452aedf72..d8effd1892` outside this ticket's folder: commit `e89e94aae0`, 18 server files, +28 −61. It makes 28 exports local, removes 3 uncalled MCP reset functions and the 3 `static resetInstance()` methods only they called, and deletes the orphan `imported-memory-explorer-adapter.ts`.
- **Trigger:** the user's standing rule (DEC-006) requires an independent code review, even though Small/Low work would normally go straight to API/E2E.
- **What I read:**
  - Ticket documents: `requirements-doc.md` (DEC-001–006), `design-spec.md`, `investigation-notes.md` (E1–E12), ARCH-REV-001 (Pass 9.89, AR-001/002 Low wording, fixed in SR-003), `follow-ups.md` (FU-001, FU-002), `implementation-handoff.md`, and the evidence IMP-02 (cycles), IMP-05 (emitted JS) and IMP-09 (architecture, NAS-80 on the base).
  - Code:
    - the full diff
    - for each of the 28 names, the 6 reset functions and methods, and the deleted file's path: every reference in the repository, excluding tickets, historical logs and `frozen/`
    - the singletons that remain (`instance` and `getInstance()` in the three gateway classes, and `getMemoryHubConnectionInfoService`)
- **Classification:** Small / Low. Confirmed: dead-code removal only, with no behavior, test, migration or build input change.

### Use Cases And Behavior Basis

- **UC-001, the confirmed lists from Rounds 27 (FU-003), 28 (FU-002) and 29 (FU-001).**
  - Each of the 28 names is now referenced only in its own file. The only match elsewhere is that the web has its own `AccessCodeFields` and `CreatedAccessCode`, which it declares itself rather than importing from the server.
  - The reset functions `resetMcpGatewayMethodDispatcherForTests`, `…ToolCatalogForTests` and `…ToolExecutorForTests` have no caller anywhere, tests included. Their `resetInstance()` methods had no other caller, so both go (DEC-002). Each class keeps its private `instance` and `getInstance()`.
  - The adapter file had no importer, static or dynamic.
  - `MemoryHubConnectionInfoService` is no longer exported. It is still reached through `getMemoryHubConnectionInfoService()`, and no caller names its type.
  - `resetMemoryHubConnectionInfoServiceForTests` stays, because tests use it. That follows the Round 27 FU-002 pattern decision (DEC-003).
- **The dependency graph.**
  - The cycle check (IMP-02) goes from 77/221/255 to 76/220/254, with 0 new pairs and `review: no finding`.
  - Deleting the adapter removed its imports of agent-memory, so the `agent-memory <-> memory-sync` pair is gone at all three depths.
- **UC-002, behavior unchanged** (IMP-05).
  - 8 files emit identical JavaScript: the 4 composition files and the 4 node-access type files.
  - The other 9 files differ only in 7 `export` keywords and the 6 deleted blocks. The adapter is deleted.
  - Build and declaration emit are clean.
- **Tests.**
  - All 22 unit and integration files listed in AC-003 pass, 226 tests in total.
  - Server typecheck: 0 production errors; 845 in 274 test files, the baseline. Web: 85 in 35.
  - The catalog, licensing, hygiene, secret and web-guard checks pass.
  - The architecture suite has 85 passes and 1 failure, the NAS-80 failure, which is identical on the base (IMP-09) and owned by autobyteus-827 B.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | An exported function (`getMemoryHubConnectionInfoService`) now returns a class that is not exported | Reject | No caller needs to name the type, and declaration emit keeps the class locally. Exporting it again, if ever needed, is one word |
| C-2 | `resetMemoryHubConnectionInfoServiceForTests` and other `…ForTests` hooks remain | Reject | Tests call them. They belong to Round 27 FU-002's decision about the pattern across the repository (DEC-003) |
| C-3 | **FU-001's urgency (challenged).** `node-access-model.e2e.test.ts` fails NAS-07, NAS-11 and NAS-29 on the base in this container, because the suite reads the real `/.dockerenv` and NA-4 admits every arrival in a container. The row is marked "Not urgent" | Reject as a finding of this ticket; **recommend upgrading the follow-up to urgent** | `ticket-scope.md` marks urgent "a test that also fails on the base commit: while it is red, it hides the next regression in what it tests". Every validation by this team runs in this container, so those three refusal scenarios are red in every run here, and a real regression in them would look like the known failure. The lower-level refusal tests named in SR-003 reduce that risk but do not cover the end-to-end path the suite checks. The fix is small: the suite should set its container fact to false. It is not this ticket's code, so it does not affect this review's result |
| C-4 | FU-002 (the stale doc comment in `runs-in-container.ts`) | Reject (follow-up accepted) | That file is not touched, and the comment is wrong only as documentation |

### Structural Checks

- **Runtime correctness (category 1): Pass.** The emitted output changes only by removals that nothing reaches.
- **Data contract (category 2): Pass.** None. Persisted data: Not Affected.
- **Spines (category 3): Pass.** Unchanged. The singletons keep their getters.
- **Ownership (category 4): Pass.** Each name is now visible only to its owner file.
- **Dependencies (category 5): Pass.** The orphan file is removed, and with it an extra pair (`agent-memory <-> memory-sync`). Nothing is added.
- **Interfaces, files and naming (categories 6–8): Pass.** The public surface is smaller, and every remaining export has a user outside its file.
- **Legacy and cleanup (categories 9–10): Pass.** This is the cleanup recorded in the earlier rounds, done in full.
- **Tests and readiness (category 11): Pass.**
  - No test changed.
  - API/E2E still owns E10's four e2e files: node-access-model, memory-sync-api, projects-graphql and project-task-boundaries.
  - It should record node-access-model on both the candidate and the base `4452aedf72`. Only the identical NAS-07, NAS-11 and NAS-29 failures (DEC-005, FU-001) are expected.

Source size: removals only (−61 +28).

### Review Scorecard

All 11 categories score 10. Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added. FU-001: I recommend the Solution Designer mark it urgent (C-3). FU-002 stands.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational). `/solution_designer` for the FU-001 urgency recommendation.
