# Implementation Handoff — autobyteus-940 Install an application by one absolute path

_Test Impact Plan written before any code change (base `959f3da568`, head `72577ccc08`). The other sections are filled after implementation._

## Test Impact Plan

Picked groups: every group whose feature the change touches, and every group the catalog names for this kind of change.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-catalog` | Installing an application: command service, path check, refusals, packages store, listing e2e, listing probe | — |
| `app-pages` | The Applications page's install dialog, its page prop, the upload client and the upload route's test | — |
| `node-access` | A route is removed; route permission table test; `ownerRefusal.ts` loses its REST branch | 3 (behavior removed) |
| `workspaces` | `nativeFolderConsumers.spec.ts` lists this dialog's Browse… | 3 (behavior removed) |
| `others` | Always | — |

Cross-cutting kinds checked: 3 (behavior removed: route, file button, Browse…, refusal field) applies. 5 (shared GraphQL types): `ImportApplicationPackageInput` only gains optional fields and only the import mutation reads it; its users are the dialog, the devkit and e2e folder imports, which keep sending today's shape. 7 (shared test infrastructure): `listing-harness.ts` changes only its file-install helper; its callers are the two listing e2e files.

Unaffected areas: the groups not picked, gathered under one reason each.

- No code, contract or stored data they read changes (no run, agent, team, memory, runtime, project or migration code is touched): every other group.

Search: every name the change removes or renames, and every owner it changes.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `application-package-files`, `registerApplicationPackageFileRoutes`, `uploadFile` | `git grep` over tests and `test-support/` | route test; `node-route-permissions.test.ts`; `listing-harness.ts` and both `application-listing*.e2e.test.ts` |
| `installPackageFile`, `InstalledPackageFile`, `applicationName` (error field) | `grep -rn` in server tests | `application-package-command-service-archive.test.ts`, route test |
| `validateApplicationPackageRoot` messages | `git grep` for its four old messages | none assert them |
| `installFile`, `applicationPackageFileClient`, `ApplicationPackageFileError`, `application-file-*` / `application-folder-*` test IDs, `applicationsPage.file.*` / `.folder.*` keys | `grep -rn` over `autobyteus-web` | dialog spec, `applicationPackagesStore.spec.ts`, client spec, `applications-recovery.spec.ts`, `nativeFolderConsumers.spec.ts`, `application-listing-probe.mjs` P08/P09 |
| `isOwnerRefusal` `status` branch | `grep -rn isOwnerRefusal` | `ownerRefusal.spec.ts` |
| Owner: `registerRestRoutes` loses `applicationPackages` | `grep -rn registerRestRoutes` in tests | none |

Coverage decisions: the picked groups' tests and the search's hits. A new test goes into its group's folder.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `S/tests/unit/application-packages/application-import-path.test.ts` | app-catalog | Add | REQ-003, AC-004 | One case per row of the path check, and an unreadable folder |
| `S/tests/unit/application-packages/application-package-command-service-archive.test.ts` | app-catalog | Needs Update | AC-001, AC-002 | `installPackageFile` becomes private: drive it through `importApplicationPackage` (consent, replace, busy, folder) |
| `S/tests/unit/application-packages/application-package-command-service.test.ts` | app-catalog | Needs Update only if it fails | UC-004 | Folder branch, mocks the registry; same input |
| `S/tests/unit/api/graphql/types/app-catalog/application-packages-resolver.test.ts` | app-catalog | Needs Update | AC-001, AC-002 | Two new fields and the `application` extension |
| `S/tests/unit/api/rest/app-pages/application-package-files-route.test.ts` | app-pages | Stale / Remove | AC-008 | The route is removed |
| `S/tests/unit/node-access/node-route-permissions.test.ts` | node-access | Needs Update | AC-008 | Drop the removed route's row |
| `S/tests/e2e/applications/helpers/listing-harness.ts` and `application-listing.e2e.test.ts`, `application-listing-lifecycle.e2e.test.ts` | app-catalog | Replace (file cases) | AC-001, AC-002, AC-004, AC-006, AC-008 | Files installed by path; over-100 MiB file at a path; phone refusal of a file import; route gone |
| `W/components/applications/__tests__/ApplicationInstallDialog.spec.ts` | app-pages | Replace | AC-001, AC-002, AC-004, AC-007, AC-008 | New dialog |
| `W/stores/__tests__/app-catalog/applicationPackagesStore.spec.ts` | app-catalog | Needs Update | AC-001, AC-002 | Import returns an outcome; `installFile` goes |
| `W/services/applications/__tests__/applicationPackageFileClient.spec.ts` | app-pages | Stale / Remove | AC-008 | Client removed |
| `W/pages/__tests__/app-pages/applications-recovery.spec.ts` | app-pages | Needs Update | AC-007 | Reinstall focuses the path field |
| `W/components/folderPicker/__tests__/workspaces/nativeFolderConsumers.spec.ts` | workspaces | Needs Update | AC-008 | Its row for this dialog goes |
| `W/utils/__tests__/node-access/ownerRefusal.spec.ts` | node-access | Needs Update | — | The REST cases go |
| `W/tests/e2e/app-catalog/application-listing-probe.mjs` P08, P09 | app-catalog | Needs Update | AC-001..AC-004, AC-008 | Type the path; assert no file button and no Browse… |
| `S/tests/e2e/**` suites that import a folder through the mutation | several | Still Valid | UC-004, UC-007 | Same required fields, same folder branch |

- Selected to run: see Checks Run.
