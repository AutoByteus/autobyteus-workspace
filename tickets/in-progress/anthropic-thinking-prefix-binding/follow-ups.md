# Follow-Ups

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Architecture reviewer, `design-review-report.md` (ARCH-REV-001, Removal verdict) | `RunMemoryFileStore.writeWorkingContextSnapshot` / `writeWorkingContextSnapshotState` (`autobyteus-ts/src/memory/store/run-memory-file-store.ts:453-466`) have no production caller, only tests: dead code, and a third snapshot writer that would skip pinning and pruning if anything used it | `grep -rln writeWorkingContextSnapshot autobyteus-ts autobyteus-server-ts` (frozen migration copies excluded) lists only the file itself and 3 test files, base `2a697882e3` | The file is not touched by this design; it can join this ticket only if the design puts pruning on the store's write path (AR-001) | No | Remove the unused snapshot writer methods of `RunMemoryFileStore` and their tests | Not sent: taken into this ticket by SR-003 (AR-001's fix puts removal on the store's write path), 2026-12-14 |

No other follow-up found at design (2026-12-14). Known items already tracked elsewhere and not repeated here: `autobyteus-ts/src/memory/memory-manager.ts` over the 500-line limit (autobyteus-90's FU-001).
