# Design Spec · Round 36 · Dead-exports sweep part 5

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001, revised by SR-003 (UC-001–005, REQ-001–004, AC-001–005, DEC-001–008). Task autobyteus-159.
- Evidence: investigation-notes.md E1–E13. Design: SR-003 (SR-002 with AR-001 to AR-003 resolved), 2026-12-29 UTC, Solution Designer.
- Authorities read: design-principles.md (17; 8, 10); `DESIGN.md` (rules 11, 12); `TESTING.md`; `TEST-CATALOG.md`; ticket-scope.md; Round 35's design and follow-ups.

## Current-State Read

- 30 flags: 21 names nobody outside their file uses, 9 only tests use (E1).
- Beyond the flags: unread fields (E3), branches that cannot run (E4), needless optional parameters (E5), test-only options and methods (E6), one rule written twice (E7).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** 24 source files (+126/−337), 27 test files (+280/−278), 2 docs, 1 number in the typecheck baseline. Many files, but each edit is a removal in place; no new module and no new owner.
- **architectural_risk: Low.** Emitted JavaScript loses only what production does not use (AC-002). No stored data, contract, build input or folder pair changes (E9). The one path with real logic in the edit, unpacking an archive, keeps its commands and order and has its own faults (M01–M03).
- **Escalation trigger:** any difference in emitted JavaScript other than the listed removals, or a fault of SD-05 that the new tests miss.
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Observation | Decision supported |
| --- | --- | --- |
| E1, E2 | Every flagged name with its references | Steps 1–4 |
| E3–E6 | What the flag tool cannot see | Steps 1–5, DEC-003, DEC-004 |
| E7 | Two copies of one rule | Step 6 |
| E8 | Each remaining hit has a reader or a reason | Whole-file check |
| E9–E12 | Gates, 168 suites, live import, faults on purpose | REQ-002, REQ-003 |

## Data Contract

- Nothing changes. Persisted data: **Not Affected**.

## Intended Change

`evidence/SD-01-trial.diff` is the exact change. S = `autobyteus-server-ts`.

1. **`S/src/agent-packages`**
   - `types.ts`: the four const arrays become plain union types; `AgentPackageSourceKind` and `AgentPackageUpdateStatus` lose `export`; `defaultBranch` and `installedRevision` of an install result are required.
   - Installer: no `extractArchiveImpl`, `platform`, `spawnImpl` or command list. `extractTarGzArchive` is private: on Windows `tar.exe`, and `tar` only when `tar.exe` does not exist; elsewhere `tar`. Rollback no longer asks `replacementActive`. A replacement holds the three fields its caller reads, `commit` and `rollback`.
   - Service: `getInstance()` takes nothing, `resetInstance()` goes, an import always records `UP_TO_DATE` with the installer's branch and commit. The option `packageFolderWatchStatus` with its type and field goes; a private method asks the process's folder watcher, as the default did.
   - Registry store: without `findPackageByRootPath` and the two JSON function parameters; its writers return nothing; `sourceMetadata` is required.
   - Root settings store: `getAppRootDir` is required. Mappers: `record` and `autoRefresh` are required. `PackageEditCapture`: no `readers`, no `now`.
2. **`S/src/collaboration-definition-admission`** and its readers
   - `mutationOwner`, `expectedFamily`, `ownerAction`, `sourceClass` (unavailable result; Team and Org admission entries), and `subjectKind`, `markdownPath`, `configPath` of a registered source go. `DefinitionSourceDescriptor.sourceClass` stays: it is read.
   - The unavailable result always has its `definitionId`.
   - `commit` requires `expectedRevision` (`null` means "must not exist yet") and returns nothing.
   - `AgentTeamDefinitionService.getInstance()` takes nothing.
   - `S/src/api/graphql/types/definition-problems.ts`: `?? ""` and two needless exports go. The GraphQL schema keeps both types.
3. **`S/src/personal-settings`**: three `export` keywords, `isListField` with its type, `records()` and the `filePath` getter go.
4. **`S/src/skill-update-notices`**
   - The watcher takes only `createWatch`; 1000 and 3000 ms are private constants. `Math.max(cap, quiet)` goes: 3000 is more than 1000. `watchedFolders()` and the `logger` option go; it writes to `console` as before.
   - `createSkillUpdateNotices` loses the two settle options, the retry option and the `tracker` member. The tracker uses its delays (1, 5, 15, 60 s, the last repeats) directly.
   - The seen-versions `write` requires `shouldContinue`.
   - The metadata label `skill_update_notice` goes (DEC-005). Seven more names lose `export`. The class comment of `RunSkillTracker` moves from above a type to the class.
5. **Tests** (no new production code for them; DEC-003)
   - GitHub: `githubArchiveResponse` (in the existing `tests/e2e/helpers/github-head-read-stub.ts`) answers with a real `.tar.gz`, so the real extraction runs. Three Windows cases use a scripted `tar.exe` on a temporary PATH; the third is new: a failing `tar.exe` is not retried.
   - `AgentPackageService.getInstance` is mocked with a spy that returns a built service, instead of `getInstance(deps)` and `resetInstance()`.
   - Clock: watcher cases run on a fake clock with 1000 and 3000 ms. The capture test fakes only `Date`. Cases that watch real files wait for the production times. The case "a record waits for the runtime to create the memory folder" steps a fake clock through 1, 5, 15 and 60 s, then one more 60 s, so it proves that the retry repeats (AR-002).
   - Watched folders are read from the fake watches still open. New helper `tests/helpers/tracked-skill-run.ts` waits for the tracker's own promise through a pass-through spy.
   - Removed: the case "uses 1000/3000 by default" (every clock case now proves it) and the transaction-only link case (merged into the registered Team save, the way production gets there).
   - One expectation follows the real installer: `UP_TO_DATE` after an import (E12).
   - The live import test gets a config with today's names; `typecheck-baseline.json` shrinks by one error.
6. **One folder-name rule** (Round 35 FU-002): `AgentFolderReader` uses `isDefinitionFolderName` and `listDefinitionFolderNames(roots, "agents")`; its copies go.
7. **Docs:** "injectable for tests" goes from `S/docs/modules/skill_update_notices.md` and `agent_package_definitions.md`. No rule file changes.

## Change Scope (Mandatory)

- The 54 files of SD-01.
- Left alone nearby: the five TEST-ONLY exports (DEC-002), the options of DEC-004, FU-001 to FU-005.

## Terminology

- UNUSED-EXPORT: nothing outside the file names it. TEST-ONLY: only tests name it outside the file.

## Use Cases And Production Paths (Mandatory)

- UC-002: GraphQL → `AgentPackageService.importAgentPackage` / `updateAgentPackage` → `GitHubAgentPackageInstaller` (download → `tar` → check → move, or replace with backup) → `PackageEditCapture` on an update → registry and root settings stores. Same calls in the same order; the replacement is either committed or rolled back, as today.
- UC-003: GraphQL → definition service → file provider → `DefinitionPackageTransaction.commit` (all providers already pass `expectedRevision`); `definitionProblems` → `DefinitionAdmissionService.scan` → the same fields as today.
- UC-004: file event → `SkillFolderWatcher` → settle window → `SkillUpdateNoticeService` → `RunSkillTracker` → notice on the next message. Studio's composition never passed a time.
- UC-005: `AgentPackageDefinitionReloader` → `AgentFolderReader.listFolderIds` → `listDefinitionFolderNames`: the same loop, moved.

## Task Design Health Assessment (Mandatory)

- Smaller interfaces show what the modules really offer. No refactor is needed for this change.

## Spines / Ownership Map

- Unchanged.

## Ownership Overlap Check (Principle 10)

- "A folder name can be a definition folder" and "which folders of a kind exist" now have one owner, `definition-folder-presence.ts`.
- The time of an import check is written by the service only, as before.

## Existing Capability / Subsystem Reuse Check

- The folder-name rule is reused (step 6). `tar` for the test archive is already a dependency of `S`.

## Dependency Rules

- `agent-folder-reader.ts` imports a neighbour in its own folder instead of `../domain`. 0 new folder pairs (E9).

## Interface Boundary Mapping / Check

- `SkillFolderWatcher`: `onSettledChange`, `syncWatchedFolders`, `close`. `SkillUpdateNotices`: `service`, `watcher`, `close`. `PersonalSettingsStore`: `get`, `write`. `AgentPackageRegistryStore`: reads by ID and by source; writers without a result.

## Empty Indirection Check (Principle 8)

- Removed: `extractArchive` and `getInstance`'s pass-through arguments. `isCommandNotFound` is a named check used once; it keeps the fallback readable.

## Folder Boundary Check

- 0 new pairs; review: no finding (E9).

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: as Intended Change. No replacement, no re-export.
- Whole-file check of the 24 touched source files and their neighbours on the final tree, all scans run; every hit is ruled on in E8.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Keep the settle, retry, clock, platform or extraction options because tests use them | DESIGN.md rule 11 |
| Keep short times for the cases that watch real files | Only a production option could set them. Waiting 1 s per change costs seconds and checks the real times |
| Keep `resetInstance()` because sibling services have one | Same rule; the siblings are FU-003 |
| Remove `createWatch` and `logger` too | They stand for file events and the console (DEC-004) |
| Keep the branch "import without a revision" to be safe | The installer cannot return without one; the type now says so |

## Change / Refactor Sequence

1. One commit: `git apply evidence/SD-01-trial.diff`.
2. Checks: AC-001 flags, scans and unused names; cycle and test-catalog checks (commit first); typecheck gate; emitted JavaScript; the 168 suites; the live import.

## Test Groups

- Picked from TEST-CATALOG.md: `agent-packages`, `team-org-definitions`, `agent-definitions`, `running-agent-updates`, `skills`, `github-connection`, `updates`, and `others` for the architecture checks. SD-03 is their server part, with every suite that names a touched file or uses an edited helper.
- No test moves to another group. The implementer writes the Test Impact Plan and the group evaluation.

## DESIGN.md Rule 12 Obligations

- Not triggered: only `.ts` sources, tests, docs and a test baseline change (DEC-007).

## Key Tradeoffs / Risks

- The Windows extraction is proven here with a changed platform name and a scripted `tar.exe`, not on Windows. The base had no better proof.
- Tests that unpack a real archive need `tar` on the machine, as the product does.
- The skill-notice integration suite waits for real 1 s windows and is some seconds slower.
- On macOS, "notices a SKILL.md edit end to end" now edits as soon as the watch is ready; it used to wait 700 ms. It edits an existing file, which chokidar watches on its own, so it should be safe. If it ever fails on a Mac, look here first (reviewer's note).

## Design Walk (Mandatory)

- Measured on the trial: UC-001 by AC-001; UC-002 by M01–M04, M10, M15, M16, the GraphQL suites and the live import; UC-003 by M11, M12, M14; UC-004 by M05–M09 and N01–N03; UC-005 by M13.

## Guidance For Implementation

- Setup is done in this worktree: install, `prepare:shared`, `test:integration:prepare`; pnpm is at `PATH=/tmp/pnpmbin:$PATH`. The local branch `trial-r36-local` holds the trial commit for comparison: never push it, delete it at the end.
- Suites, from `S`: `env -i PATH="$PATH" HOME=<empty folder> NODE_OPTIONS=--max-old-space-size=5000 node node_modules/vitest/vitest.mjs run --no-watch --maxWorkers=2 $(cat <ticket>/evidence/SD-03-test-files.txt)`. About 8 minutes; expect 162 files passed, 6 skipped; the first output comes after about 40 s.
- Live import, from `S`: the same with `RUN_GITHUB_AGENT_PACKAGE_E2E=1` and the one file `tests/integration/agent-definition/agent-packages/github-agent-package-import.integration.test.ts`. It reads a public repository without a key.
- Scans: `node <tools>/scan-….cjs <absolute S> <commit before the change>` after committing; `<tools>` is in investigation-notes.md.
- Constraints: one heavy job at a time; no user node or real data; no release or tag; never commit `dist/` (stage by path); do not touch `codex/user-file-stale-etag`, its worktree or `app-data-migrations/frozen/`; run `PATH=/root/.local/bin:$PATH scripts/check_secrets.sh origin/personal..HEAD` before any push and look for PASS.
