# Investigation Notes · autobyteus-162

- Authorities read: requirements-engineering.md, design-principles.md, ticket-scope.md, finding-the-cause.md, handoff.md, DESIGN.md, TESTING.md.
- Workspace: `/home/autobyteus/workspace/.codex/worktrees/application-folder-reinstall`, branch `codex/application-folder-reinstall`, base origin/personal `9e355bd872`, target `personal`.
- S = `autobyteus-server-ts`. Line numbers are of the base.

## Initial Request And Clarifications

- **Task autobyteus-162, DONE WHEN:** "A second install of the same folder is refused and the installed application stays, also after a restart; Reload names the missing folder; each has a test that fails before and passes after; the container test passes or skips with its reason; merged on `personal`, cleaned up, follow-ups recorded. Expected Small."
- **CONSTRAINTS:** "No release or tag from this Task. Do not touch the user's running agents or real data; do not restart or update a running node."
- **Ryan, 2026-12-30, in this conversation:** "You have to analyze whether this is the correct behavior from my opinion. Because since you're installing a new application, right, I think removing the existing and putting the new there is the right approach from my opinion. … because if you're installing a new one, why do you still keep the old one, right?"

- **Ryan, 2026-12-30, later,** after I had told him that the same application from a different folder stays a separate install: "I think if you're installing a new version of the same application, of course it's replaced, right? … do we have another option? I don't think so, of course it's replaced."

## Evidence

| ID | Finding | How established |
| --- | --- | --- |
| E1 | `importFolderPackage` (`S/src/application-packages/services/application-package-command-service.ts:287`) has no check for an install that is there. `addAdditionalRootPath` throws "Application package already exists." inside the transition, and the import's rollback removes that root and the record. The installs from the list (`:145`) and from a file (`:180`) do check. | Reproduced on a built server: SD-02, "second install"; 161 API-09 |
| E2 | A package folder that is gone is read as a package without applications: `scanBundleRoot` (`S/src/application-bundles/providers/file-application-bundle-provider.ts`) returns `[]` on any read error. The transition commits the empty catalog, and `forgetGoneApplications` deletes the keys, link trust and computers. Reload answers "ok". The same with only `applications/` missing, and through `POST …/backend/reload`. | Reproduced: SD-02, "reload missing" (vault 1 → 0), "reload B (gone)" |
| E3 | 161's API-03 got "transition and rollback failed" for the same action. I could not reproduce that error in three sequences (both folders gone, after a restart, with a file install beside them); the deeper cause of that text is **not known**. It arises inside the transition, after the point where the change refuses, so a missing folder no longer reaches it. | Tried, not reproduced |
| E4 | A healthy application's reload is not affected by another package's missing folder. | Reproduced: SD-02, "reload healthy A" |
| E5 | The container suite fails in `beforeAll`: the Computer Engine never becomes `installed`. `roleUnavailableReason` (`S/src/extensions/domain/extension-availability.ts:21`) gives `container` when `/.dockerenv` exists (`S/src/server-addressing/runs-in-container.ts`). With that file hidden from the built server, all 4 cases pass in this container. So the cause is confirmed. | Run: SD-03 |
| E6 | Agent packages: `importLocalPathPackage` (`S/src/agent-packages/services/agent-package-service.ts:263`) adds the root before its `try`, so a second install is refused and the first stays. | Read |
| E7 | Unused in the touched files: the parameter `registrySnapshot` of `ApplicationBundleService.getCatalogSnapshot` (no caller passes it), the field `removedApplicationIds` of its prepared slice, `relativePath` in the answer of `resolveUiAsset`, and `lifecycle` in `application-catalog-transition-secrets.integration.test.ts`. | The rounds' scans on the trial; `tsc --noUnusedLocals` |
| E8 | The web needs no new question: `questionOf` (`autobyteus-web/stores/applicationPackagesStore.ts:50`) turns `APPLICATION_ALREADY_INSTALLED` with an `application` into the Replace question, whatever the source, and the dialog sends `replace: true` and marks the card. Two things fit only a file: the text "is already installed from a file", and the name (the first application's, wrong for a folder with several). | Read; web test |
| E9 | `getRegistrySnapshot` always restores the built-in package's folder with `applications/` (`BuiltInApplicationPackageMaterializer.ensureMaterialized`), so the folder check needs no exception for it. | Read |
| E10 | After a restart without the folder, Remove answers "ok" and the key stays in the vault: "gone" is computed from the live catalog, which no longer lists the application. The stored applications are known to `ApplicationStorageLifecycleService.listApplicationIds()`. | Reproduced by the architecture review (AR-002); the revised `ALL-162-02` covers it |
| E11 | With only `applications/` missing, `backend/reload` answered 500: `validateApplicationPackageRoot` threw a plain `Error`. | Reproduced by the architecture review (AR-001) |
| E12 | An application ID holds its package ID, and that names the source (folder path, list entry, file). | Read: `S/src/application-bundles/utils/application-bundle-identity.ts` |
| E13 | The reviewer's one test failure (a conversation `ORPHANED` after a restart) did not come back in 12 runs, 5 of them under heavy load; its trigger is **not known**. The path exists without this change: at start, `AgentRunService.resolveAgentRun` (`S/src/agent-execution/services/agent-run-service.ts:225`) answers `null` for any restore error and logs nothing, and `ApplicationOrchestrationRecoveryService.resumeApplication` then marks the conversation `ORPHANED` for good. | SD-04 round 2; read |

## Supplement Inventory

| File | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-01-trial.diff` | The change, built and tested, without the docs | Basis for the implementation |
| `evidence/SD-02-before.txt` | The node before the change | Final |
| `evidence/SD-03-tests-old-and-new.txt` | Tests on the old and the new source | Final |
| `evidence/SD-04-checks.txt` | Suites, typecheck, cycles | Final |
| `evidence/AR-01-probe-fix.diff` | The reviewer's fix for AR-001 and AR-002 | Taken into SD-01, with one difference (design-spec.md) |
| `evidence/SD-05-faults.txt` | Thirteen faults put into the change; each fails a test | Final |

## Unknowns

- The cause of API-03's text (E3).
- Windows and macOS were not run. The change uses `fs.stat` and `opendir` through code that runs there today.
