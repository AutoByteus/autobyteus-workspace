# Design Spec · Round 37 · Dead-exports sweep part 6

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–005, REQ-001–004, AC-001–004, DEC-001–010). Task autobyteus-161.
- Evidence: investigation-notes.md E1–E13. Design: SR-002, 2026-12-30 UTC, Solution Designer.
- Authorities read: design-principles.md (8, 10, 17, 19); `DESIGN.md` (rules 11, 12); `TESTING.md`; `TEST-CATALOG.md`; ticket-scope.md; Round 36's design, architecture reviews and follow-ups.

## Current-State Read

- 35 flags: 23 names nobody outside their file uses, 12 only tests use (E1).
- Beyond the flags: values nobody reads (E3), branches that cannot run (E4), needless optional parameters (E5), test-only options and methods (E6), two lists written twice (E7).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** 34 source files (+139/−471), 39 test files (+243/−200), 1 doc. Many files, but each edit is a removal in place; no new module and no new owner.
- **architectural_risk: Low.** Emitted JavaScript loses only what production does not use (AC-002). No stored data, contract, build input or folder pair changes (E9).
- **Escalation trigger:** any difference in emitted JavaScript other than the listed removals, or a fault of SD-05 that the base's tests catch and the new tests miss.
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Observation | Decision supported |
| --- | --- | --- |
| E1, E2 | Every flagged name with its references | Steps 1–4 |
| E3–E6 | What the flag tool cannot see | Steps 1–4, DEC-003, DEC-004, DEC-006 |
| E7 | Two lists that are copies | Steps 2, 4 |
| E8 | Each remaining hit has a reader or a reason | Whole-file check |
| E9–E12 | Gates, suites, faults on purpose | REQ-002, REQ-003 |

## Data Contract

- Nothing changes. Persisted data: **Not Affected**.

## Intended Change

`evidence/SD-01-trial.diff` is the exact change. S = `autobyteus-server-ts`.

1. **`S/src/application-packages`**
   - `types.ts`: the two const arrays become one union type; the import input loses `sourceKind` (GraphQL keeps the field; its mapper no longer passes it on). Ten names lose `export`. The three `…_SOURCE_KIND` constants become the literals the types already check.
   - Registry service: the snapshot is `{ packages }`. `diagnostics`, `refreshedAt`, their builder, sorter and disk checks go (DEC-006). The standalone host's fixed snapshot follows.
   - Registry store: no JSON function parameters, `config` required, upserts return nothing. Root settings store: `getAppRootDir` required, null branch gone (FU-007). Materializer: no process instance, no `try` around `existsSync`.
   - Command service: `definitionChanges` required, `withBusy` returns nothing, the unreachable source-kind check goes. `restorePackageRecord` takes a record, not null. `moveToPending` returns nothing.
   - Listing: `isRunnableHere` goes; `readApplicationListingSource()` reads `process.env` itself, as production did.
   - Root summary: the counter knows its one file name, `application.json`.
2. **`S/src/update-notifications`**
   - Pass, scheduler and notification service use `Date.now()`, `new Date()`, `Math.random()` and `setTimeout` directly; the `now`, `random` and `timers` options go. The timer is still `unref`ed, so it never keeps the process alive.
   - The pass uses `UPDATE_NOTIFICATION_KINDS` instead of its own copy; the constant's comment says that its order is the order of work.
   - Settings service: the two runtime-policy options go. `recordOutcome` returns nothing; a report that does not fit its record is still logged.
   - Three `resetInstance` go; eight names lose `export`.
3. **`S/src/tool-list-updates`**: the retry option goes; the delays (1, 5, 15, 60 s, the last repeats) are a private constant. The label goes (DEC-005). `shouldContinue` is required. Three names lose `export`.
4. **Other services**
   - `getInstance()` of `AgentDefinitionService` and `SkillService` takes nothing. `resetInstance` goes from `SkillService`, `SkillSourceService`, `McpConfigService` and `MediaStorageService`. `SkillService` builds its loader and disabled-skills store itself. Two needless `??` go (E4).
   - `MediaStorageService` loses two methods nobody calls, the `targetRoot` arguments, and branches that cannot run. The folder is chosen from the fields the constructor already has. `listMediaFiles` takes `page` and `limit` as its route always gives them.
   - `package-edit-capture.ts` uses `AGENT_PACKAGE_DEFINITION_KINDS` (FU-004).
5. **Tests** (no new production code for them; DEC-003)
   - Clocks: update tests fake `Date` or the timers and spy on `Math.random`. Node policy: a mock of the policy module. Listing source: `vi.stubEnv`.
   - New helper `tests/helpers/forget-process-instance.ts` (DEC-007) replaces `resetInstance()` in 15 test files.
   - An outcome that does not fit is now read from its log line, the only thing production does with it.
   - New case for the retry of the tool list record (E12). Registry store cases read the stored record back instead of the returned one.
   - Three unused names in edited test files go.
6. **Docs:** two lines of `S/docs/FILE_RENDERING_AND_MEDIA_PIPELINE.md` (E13). No rule file changes.

## Change Scope (Mandatory)

- The files of SD-01.
- Left alone nearby: the ten TEST-ONLY exports (DEC-002), the options of DEC-004, FU-001 to FU-006.

## Terminology

- UNUSED-EXPORT: nothing outside the file names it. TEST-ONLY: only tests name it outside the file.

## Use Cases And Production Paths (Mandatory)

- UC-002: GraphQL → `ApplicationListingService` or `ApplicationPackageCommandService` → `withBusy` → archive installer (download, checksum, stage, `<root>.new`) → catalog transition (swap, root setting, record; rollback restores all three) → `definitionChanges`. Same calls in the same order. `ApplicationBundleService` reads the snapshot's `packages`, as before; it makes its own diagnostics for a broken application.
- UC-003: `UpdateCheckScheduler` → `UpdatePass.run` → owners' check and update methods → `UpdateNotificationService.recordOutcome` → store → change feed. Studio's composition never passed a clock, a random source or a timer.
- UC-004: definition or MCP change → `ToolListUpdateService` → notice through `postUserMessage` → `SeenToolNamesStore.write`, retried while the folder is missing.
- UC-005: the package update → `PackageEditCapture.readTree` in the same kind order; REST and agent output → `MediaStorageService.storeMediaAndGetUrl`: the same folder and name for every input it accepts.

## Task Design Health Assessment (Mandatory)

- Smaller interfaces show what the modules really offer. No refactor is needed for this change.

## Spines / Ownership Map

- Unchanged.

## Ownership Overlap Check (Principle 10)

- The kinds of update notifications now have one list. The kinds of definitions a package has have one list in the files this round touches; an older copy stays in `S/src/api/rest/definition-avatars.ts:17` (follow-ups.md FU-007; corrected by the Implementation Engineer, ARCH-REV-001 AR-002).
- "What is wrong with an application" has one owner, the catalog's diagnostics: it reports a broken application inside a package folder it can read. The registry had a second, unread answer. Nobody is told when a package folder is missing or unreadable (follow-ups.md FU-003; corrected by the Implementation Engineer, ARCH-REV-001 AR-001).

## Existing Capability / Subsystem Reuse Check

- `AGENT_PACKAGE_DEFINITION_KINDS` and `UPDATE_NOTIFICATION_KINDS` are reused (step 2, 4).

## Dependency Rules

- `package-edit-capture.ts` imports a constant from a folder it already imports from. 0 new folder pairs (E9).

## Interface Boundary Mapping / Check

- `ApplicationPackageRegistryService.getRegistrySnapshot()`: packages only. `UpdatePass`, `UpdateCheckScheduler`, `UpdateNotificationService`: neighbours only, no clock. `MediaStorageService`: `storeMediaAndGetUrl`, `listMediaFiles`, `deleteMediaFile` and the two folder reads.

## Empty Indirection Check (Principle 8)

- Removed: `isRunnableHere`, `serializeUpdateNotificationChangeMessage`'s export, the timer wrapper, the `now()` methods, `pathExists`.
- `ApplicationPackageRegistryService` still passes its upserts on to the store; it is the one owner the command service talks to, unchanged.

## Folder Boundary Check

- 0 new pairs; review: no finding (E9).

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: as Intended Change. No replacement, no re-export.
- Whole-file check of the touched source files, the rest of the three folders and the edited test files on the final tree, all scans run; every hit is ruled on in E8.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Keep the clock, random, timer, retry or environment options because tests use them | DESIGN.md rule 11 |
| Keep `resetInstance()` for the tests of three services | Same rule; the helper does it without production code |
| Show the registry's unread messages to the user instead of removing them | A change of behaviour. The catalog already reports a broken application |
| Keep the check on `sourceKind` "to be safe" | GraphQL refuses every other value first; the type now says so |
| Remove the neighbour options too | Tests really replace those objects (DEC-004) |
| Remove `ingested_context` with its writer | Deleting from it is a REST behaviour, and a user's old files may be there |

## Change / Refactor Sequence

1. One commit: `git apply evidence/SD-01-trial.diff`.
2. Checks: AC-001 flags, scans and unused names; cycle and test-catalog checks (commit first); typecheck gate; emitted JavaScript; the suites of SD-03.

## Test Groups

- Picked from TEST-CATALOG.md: `app-catalog`, `app-runtime`, `updates`, `runtime-installs`, `agent-packages`, `skills`, `mcp-and-tool-lists`, `running-agent-updates`, `user-files`, `agent-definitions`, `team-org-definitions`, and `others` for the architecture checks. SD-03 is their server part, with every suite that names a touched file or uses an edited helper.
- No test moves to another group. The implementer writes the Test Impact Plan and the group evaluation.

## DESIGN.md Rule 12 Obligations

- Not triggered: only `.ts` sources, tests and one module doc change (DEC-009).

## Key Tradeoffs / Risks

- `forgetProcessInstance` reaches a private static field. It throws when the field has another name, so a rename cannot make a test pass by accident.
- The random delay of a pass is now fixed in tests by a spy on `Math.random`, which must be set before the pass is built.

## Design Walk (Mandatory)

- Measured on the trial: UC-001 by AC-001; UC-002 by faults A01–A81 and the application suites with a built server; UC-003 by U01–U34 and the update e2e; UC-004 by T01–T08; UC-005 by D01–D07, K01–K03 and the package, skill, MCP and media suites. Where a fault gets past the tests on both sides, the emitted JavaScript shows the line unchanged (SD-02, section 7).

## Guidance For Implementation

- Setup is done in this worktree: install, `prepare:shared`, `test:integration:prepare`; pnpm is at `PATH=/tmp/pnpmbin:$PATH`. The local branch `trial-r37-local` holds the trial for comparison: never push it, delete it at the end.
- Suites, from `S`: `env -i PATH="$PATH" HOME=<empty folder> NODE_OPTIONS=--max-old-space-size=5000 node node_modules/vitest/vitest.mjs run --no-watch --maxWorkers=2 $(cat <ticket>/evidence/SD-03-test-files.txt)`. About 18 minutes; expect 214 files passed, 25 skipped and, in a container, one failed: `extension-agent-kit-application-runs`, as on the base (E10). The first output comes after about 40 s.
- Scans: `<tools>` and their arguments are in investigation-notes.md and at the top of SD-02.
- Constraints: one heavy job at a time; no user node or real data; no real provider call; no release or tag; never commit `dist/` (stage by path); do not touch `codex/user-file-stale-etag`, its worktree or `app-data-migrations/frozen/`; run `PATH=/root/.local/bin:$PATH scripts/check_secrets.sh origin/personal..HEAD` before any push and look for PASS.
