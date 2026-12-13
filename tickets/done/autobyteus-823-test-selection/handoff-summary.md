# Handoff Summary: autobyteus-823

## What Was Delivered

- **A test catalog** (`TEST-CATALOG.md`): every test belongs to one of 65 feature groups, `others` included.
- **Tests moved into their groups' folders**: 1,155 test files and one snapshot, with their paths rewritten. No test changes what it asserts.
- **Two commands**: `pnpm check:test-catalog` (seconds) refuses a test outside a group's folder; `pnpm test-catalog:files <group>…` lists a group's files with the command family that runs each.
- **One owner for the Studio services object in server tests**.
- **TESTING.md**: the catalog is the map for choosing tests, each role records its plan, and engineers keep the catalog true.
- **Role skills and templates** (`autobyteus-agents`, pull request #237): the implementation engineer records a Test Impact Plan, API/E2E picks the groups on its own, and the code reviewer checks placement.

No product behavior changes. No release was made or is needed.

## How To Use It

- After adding or moving a test: `pnpm check:test-catalog`.
- To run a group: `pnpm test-catalog:files <group>`, then the command TESTING.md "Test layers" gives for each key.

## For Branches Opened Before This Change

Every open branch meets the moves. Edits to moved files merge by rename detection. After merging `personal`, run `pnpm check:test-catalog` and move each refused test into its group's sub-folder. Also run both typechecks: the check cannot see a broken relative import.

Trial merges of the two branches that need care (`evidence/delivery/DEL-11-trial-merges-792-708.txt`; heads as they were on 2026-12-13):

- **autobyteus-792** (`codex/autobyteus-792-windows-computer-engine` `69453a66e6`): on `personal` without this ticket it merges cleanly. With it: 4 conflicts and 8 test files the check refuses.
  - Content conflicts: `components/chat/__tests__/workspaces/ChatWorkspaceMenu.nativeFolder.spec.ts`, `components/settings/__tests__/extensions/ExtensionsManager.spec.ts`, `services/__tests__/node-access/api.credentialRefusal.spec.ts` (all under `autobyteus-web/`).
  - `autobyteus-web/scripts/__tests__/npm-before.spec.ts`: 792 deletes it, this ticket moved it to `build-release/`. Keep 792's deletion.
  - Refused, to be moved into a group's folder (all under `autobyteus-web/`): `components/folderPicker/__tests__/nativeFolderConsumers.spec.ts`, `components/windowsSetup/__tests__/WindowsSetup.spec.ts`, `electron/application/__tests__/startWindowsNode.spec.ts`, `electron/application/__tests__/windowsIpc.spec.ts`, `electron/windows/__tests__/windowsSetup.spec.ts`, `electron/windows/__tests__/windowsStorage.spec.ts`, `electron/windows/__tests__/wslHost.spec.ts`, `stores/__tests__/windowsSharedFoldersStore.spec.ts`.
- **context-file-cases-708** (held head `delivery/context-file-cases-708-round-2` `79395ea203`): its 6 conflicts are the same with or without this ticket, and the check passes. One import breaks silently: `autobyteus-server-ts/tests/e2e/runtime/context-files/context-file-storage-runtime.e2e.test.ts:344` must import `../../../fixtures/…` instead of `../../fixtures/…`.

## Verified

- Every acceptance criterion (AC-001 to AC-012) is proven by the implementation and API/E2E evidence. API/E2E final confidence is 94%. The table is in `release-deployment-report.md`, "Verification".
- On the merged tree: the catalog, licensing, hygiene and module-cycle checks, both typechecks at their baselines, and 267 work-journal tests pass.
- The desktop release workflow built all five targets from the ticket branch, publishing nothing (run `49161333819`, `success`).

## Not Tested

- The live provider suites. The server ones are blocked on the base: the live preflight fails there (FU-008).
- The phone live-order cases (MSP-106, MSP-107): paid real models.
- The iOS, Android and Linux Go tests were not run. Their commands were checked against the build's source sets by reading.
- The packaged app was not launched; no product behavior changed.
- The final replay (94.4% of past tickets' tests found) ran on the catalog before the iOS and Android groups and the `Code:` path fixes were added.

## Open Follow-ups

`follow-ups.md`. Urgent and already sent: FU-001 (autobyteus-827), FU-002 (autobyteus-828), FU-008 (autobyteus-829), FU-012 and FU-013. Not urgent and not yet sent: FU-003, FU-005, FU-006, FU-007, FU-009, FU-010, FU-011, FU-014, FU-015, FU-016, FU-017. FU-004 is withdrawn.

## Rollback

Revert the ticket's merge commit on `personal`. It touches tests, test tooling, the settings that find them (package scripts, `tsconfig`, `nuxt.config.ts` ignore list, typecheck baselines), documents and source comments; no data or release is affected. A branch that merged the moves in the meantime would need its tests moved back.
