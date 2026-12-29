# Design Spec · Round 35 · Dead-exports sweep part 4

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001, revised by SR-003 (UC-001–004, REQ-001–004, AC-001–004, DEC-001–007). Task autobyteus-152.
- Evidence: investigation-notes.md E1–E16. Design: SR-003 (SR-002 with AR-001 and AR-002 resolved), 2026-12-23 UTC, Solution Designer.
- Authorities read: design-principles.md (17; 8, 10); `DESIGN.md` (rules 11, 12); `TESTING.md` (server test isolation, typecheck gate); ticket-scope.md; Round 34's design and follow-ups.

## Current-State Read

- 32 flags: 22 names need no `export`, 1 function is never called, 9 names are used outside their file only by tests (E2, E3).
- Beyond the flags: fields nobody reads, options nobody sets, a branch that never runs, and a method, a promise and an option that serve only tests (E4–E8).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** 20 source files (+33/−94) and 8 test files (+143/−124).
- **architectural_risk: Low.** Emitted JavaScript loses only what nothing in production uses (AC-002). No stored data, contract, build input or folder pair changes (E12).
- **Escalation trigger:** any difference in emitted JavaScript other than AC-002's, or a fault of SD-05 that the new tests miss.
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Observation | Decision supported |
| --- | --- | --- |
| E2–E4 | Every name and member with its exact references | Steps 1–3 |
| E5–E8 | What the flag tool cannot see | Steps 4–7, DEC-003 |
| E9 | Each remaining hit has a reader or a reason | Whole-file check |
| E10, E11 | Same errors; same faults caught | REQ-002, REQ-003 |
| E12, E13 | Checks and 45 suites | Shape confirmed |
| E15 | What the architecture review found | Steps 6, 7, 8 |

## Data Contract

- Nothing changes. Persisted data: **Not Affected**.

## Intended Change

`evidence/SD-01-trial.diff` is the exact change. O = `S/src/agent-org-definition`, P = `S/src/agent-package-definitions`.

1. Drop `export` from 22 declarations:
   - `P/monitor/agent-package-layout.ts`: `PackageLayoutPath`, `locateInPackageLayout`
   - `P/monitor/agent-package-folder-watcher.ts`: `PackageFolderWatchState`
   - `P/changes/agent-package-definition-change-hub.ts`: `AgentPackageDefinitionChangeConnection`
   - `P/providers/agent-folder-reader.ts`: `isAgentFolderName`
   - `P/providers/definition-folder-presence.ts`: `PresentDefinitionFolder`
   - `P/providers/agent-team-folder-reader.ts`: `TEAM_DEFINITION_FILES`
   - `P/domain/definition-avatar-file.ts`: `DefinitionAvatarRead`
   - `P/domain/definition-avatar-address.ts`: `DEFINITION_AVATAR_ROUTE_PREFIX`
   - `P/domain/agent-package-definition-types.ts`: `DefinitionLoadIssueCode`
   - `P/services/agent-package-definition-store.ts`: `AgentPackageDefinitionEntry`
   - `P/services/agent-package-definition-reloader.ts`: `DEFAULT_SETTLE_QUIET_MS`, `DEFAULT_SETTLE_CAP_MS`, `PackageRegistrationListener`, `AgentPackageDefinitionReloaderOptions`
   - `O/providers/agent-org-definition-node-reader.ts`: `orgRevisionFor`
   - `O/providers/agent-org-definition-config.ts`: `AgentOrgDefinitionConfigMember`, `AgentOrgDefinitionConfigFile`, `AgentOrgDefinitionConfigParseError`
   - `O/utils/org-md-parser.ts`: `OrgMdFields`, `OrgMdParseError`
   - `O/services/agent-org-definition-service.ts`: `AgentOrgAdmissionEntry`
2. Delete `isAgentOrgOwnedAgentDefinitionId` with its comment.
3. Round 34's follow-ups:
   - `OrgMdParseError` takes only the message; the three throws pass only the message. `code` stays (DEC-004).
   - `kind` leaves the `DefinitionFolderReader` interface and the three readers.
   - `AgentOrgDefinitionService.reloadAgentPackageDefinitions` goes.
4. `parseOrgMd(content, filePath: string)`: the path is required, and the first message always names it.
5. Unread fields: `kind`, `folder` and `isFolderRoot` leave the store entry; `orgDir` leaves the org-owned source paths (the local constant stays, it builds `definitionDir`).
6. `createAgentPackageDefinitions` takes only `appConfig`. `composeAgentPackageDefinitionFeed` (`S/src/compositions/`) loses `createParentFolderWatch`; the watcher keeps that option for its unit test (DEC-005).
7. Test-only production code:
   - the store loses `getDefinition`;
   - the watcher loses `whenReady`, the entry's `ready` with its four assignments and the two listeners that only settled it, and the `catchUpDelayMs` option and field. `scheduleCatchUp` uses `PACKAGE_CATCH_UP_DELAY_MS` directly. The other `ready` and `error` listeners stay as they are;
   - the reloader loses `settleQuietMs`, `settleCapMs` and `isRootPresent` with the three fields behind them. It uses `SETTLE_QUIET_MS` (1000) and `SETTLE_CAP_MS` (3000) directly, and the function that looks at the disk is now `isRootPresent`. `Math.max(cap, quiet)` goes: 3000 is more than 1000.
8. Tests:
   - `getDefinition(kind, id)` becomes `getEntry(kind, id)?.definition` in five files. "Has a definition" is `toBeTruthy()`, because `undefined` would pass `not.toBeNull()`. Where the entry itself is gone the case now says so: `expect(store.getEntry(…)).toBeNull()` (7 places). Where an entry stays with only an issue, `?.definition` must be `null`.
   - `FakeReader`'s `kind` is private: only the fake uses it.
   - `agent-org-owned-definition-correlation.test.ts` no longer expects `orgDir`.
   - `agent-package-folder-watcher.test.ts`: `queuedWorkDone` moves to file level and also works without a root. It replaces the four `whenReady` calls that waited before checking that nothing happened. The other six waited only for the fake's `ready`, which no assertion needs; they go, with the `readyOnCreate` option of the fakes. The quiet-period case uses `PACKAGE_CATCH_UP_DELAY_MS`.
   - `agent-package-definition-reloader.test.ts`: every case runs on a fake clock, with a real temporary package folder; "missing" is that folder removed. "caps the settle window…" now stops the clock and checks the announcement before the last read, because that read applies everything by itself and hid a missing cap.
   - `package-auto-refresh.integration.test.ts`: `watchesReady()` waits for the real chokidar watches. A pass-through spy on `chokidar.watch` collects them, so production's own watch factory and options still run. It fails when no real watch is open. `start()` skips it for the case that injects a failing factory. `afterEach` restores the spy.

## Change Scope (Mandatory)

- The 28 files of SD-01. No doc names a removed member (E3, `git grep` over `S/docs`, `docs`, `autobyteus-web/docs`). No rule file, no build input, no `typecheck-baseline.json` change.
- Left alone nearby: the TEST-ONLY exports (DEC-002), FU-001 to FU-004.

## Terminology

- UNUSED-EXPORT: nothing outside the file names it. TEST-ONLY: only tests name it outside the file.

## Use Cases And Production Paths (Mandatory)

- UC-002: a read → definition service → `reloader.applyPendingChanges()` → folder reader → `store.apply` → `store.getEntry` or `listFolderRoots`. The entry now holds only what the services read.
- UC-003: a file event → watcher → `reloader.markFolderChanged` → settle window → reload → announcement; and `ready` → 300 ms → `reconcilePackageFolder`. The same listeners, in the same order. Studio never passed a delay.
- UC-004: GraphQL → `AgentOrgDefinitionService` → `FileAgentOrgDefinitionProvider` → transaction → `parseOrgMd` and the config parser on the staged copy → the error's `code` and message in `graphError`. The checks run before the Org's folder is replaced, as today.

## Task Design Health Assessment (Mandatory)

- Smaller interfaces show what the modules really offer. No refactor is needed for this change.
- `isAgentFolderName` repeats `isDefinitionFolderName`: old, harmless, not caused here → FU-002.

## Spines / Ownership Map

- Unchanged. The reloader stays the store's only writer.

## Ownership Overlap Check (Principle 10)

- Full reload: `AgentDefinitionService.reloadAgentPackageDefinitions` is now the only service method for it.
- "A folder name can be a definition folder" has two copies in `P/providers` (FU-002).

## Existing Capability / Subsystem Reuse Check

- Tests reuse `syncPackageFolders`, which already waits for queued work. No new production code.

## Dependency Rules

- No import edge is added or removed between folders (E12).

## Interface Boundary Mapping / Check

- `DefinitionFolderReader`: `listFolderIds`, `readFolder`. Store entry: `id`, `definition`, `issue`, `location`. Watcher: `syncPackageFolders`, `getPackageFolderWatchStatus`, `close`, `stopForProcessExit`, and the three process-instance functions.

## Empty Indirection Check (Principle 8)

- Nothing is added.

## Folder Boundary Check

- 0 new pairs; review: no finding (E12).

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: as Intended Change. No replacement, no re-export.
- Whole-file check of the 20 touched source files on the final tree, all scans run, every hit ruled on in E9:
  - unused names: none;
  - exports: only the TEST-ONLY names;
  - members: 17 hits, all with a reader;
  - literal fields: 12 hits, all read;
  - arguments and options: 14 hits; defaults that run, or no branch;
  - conditions: 5 guards, none claimed dead.
- The 8 test files: no unused name; the test-file scan shows only fixture fields, defaults and stubs.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Keep `getDefinition`, `whenReady` or the reloader's three options because tests use them | DESIGN.md rule 11: "A test depends on it" is never a reason to keep code |
| Delete `code` from the parse errors, as the scan suggests | The client gets it (DEC-004) |
| In the integration test, inject a watch factory instead of the spy | Production's own factory and its options would no longer be tested |
| In the integration test, wait for nothing and rely on the catch-up | A change before `ready` is found by the catch-up, not by a file event, so the suite would no longer prove real delivery |
| Merge `isAgentFolderName` into `isDefinitionFolderName` here | It is live code, not dead code (FU-002) |

## Change / Refactor Sequence

1. One commit: `git apply evidence/SD-01-trial.diff`.
2. Checks: AC-001 greps, flag tool and scans; cycle check (commit first); typecheck gate; unused names; emitted JavaScript; rebuild the server; the 44 suites.

## DESIGN.md Rule 12 Obligations

- Not triggered: only `.ts` sources and tests change (DEC-006).

## Key Tradeoffs / Risks

- The integration test depends on production opening its watches with `chokidar.watch`. If that changes, `watchesReady` would have nothing to wait for and the catch-up would hide it. So it fails when no real watch is open (M6 in SD-05: 13 cases fail).
- The reloader's unit test now reads the real disk while the clock is faked. Its cap case therefore waits in real time for the announcement. The suite passed 10 of 10 repeats.

## Design Walk (Mandatory)

- Measured on the trial: UC-001 by AC-001; UC-002 and UC-003 by AC-002, the 45 suites and SD-05 (faults in the watcher and in the reloader); UC-004 by SD-06 and the Org suites.

## Guidance For Implementation

- Setup is done in this worktree: install, `prepare:shared`, `test:integration:prepare`; pnpm is at `PATH=/tmp/pnpmbin:$PATH`. The server `dist/` was built from the trial, which is reverted: rebuild after applying the change.
- Suites, from `S`: `env -i PATH="$PATH" HOME=<empty folder> TMPDIR=<temp> RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=$PWD/tests/fixtures/agy-failure-cli.mjs node node_modules/vitest/vitest.mjs run --no-watch --maxWorkers=2 $(cat <ticket>/evidence/SD-03-test-files.txt)`. Without the gate, two suites skip silently: check the passed count (433 as root on `7c1708ef9f`).
- Scans, from anywhere: `node <tools>/scan-….cjs <absolute S> <commit before the change>` after committing; `<tools>` is in investigation-notes.md.
- Constraints: one heavy job at a time; no user node or real data; no release or tag; never commit `dist/` (stage by path); do not touch `codex/user-file-stale-etag`, its worktree or `app-data-migrations/frozen/`; run `scripts/check_secrets.sh origin/personal..HEAD` before any push.
