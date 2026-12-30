# Implementation Handoff · autobyteus-162 · application-folder-reinstall

## Test Impact Plan

Written before the change. S = `autobyteus-server-ts`, W = `autobyteus-web`.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `app-catalog` | Folder install, Replace, Reload refusal, removal: command service, registry, bundle service | 3 |
| `app-runtime` | Catalog transition service and plan; `POST …/backend/reload` and the shared REST error mapping | 1 (the transition now requires `listApplicationIds` and `requirePackageFolder`), 3 (200 → 409) |
| `app-config` | Removal of a gone folder takes keys (API-31); the transition's secret integration suite | 1, 3 |
| `app-pages` | Install dialog text and name; `resolveUiAsset` loses `relativePath` | 3 |
| `extensions` | The container suite gets a preload | — |
| `others` | Every ticket | — |

Unaffected areas: the groups not picked.

- No changed name, contract or owner reaches their tests (search below): every other group of `TEST-CATALOG.md`.

Search: `git grep -lE '<names>' -- '*.test.ts' '*.spec.ts' '*.test.mjs' S/tests test-support W/tests` (ticket folders are not test files).

| Name Or Owner | Tests Found outside the picked groups |
| --- | --- |
| `new ApplicationCatalogTransitionService(`, `new ApplicationPackageCommandService(`, `new ApplicationBundleService(` | None |
| `removeApplicationPackage`, `runPackageTransition` | `search-memory-owners.e2e.test.ts` (`memory`), `phone-list-surface.e2e.test.ts` (`node-access`), `application-memory-folders-*.e2e.test.ts` (`migrations`, need a released build) |
| `reloadApplicationPackage`, `backend/reload`, `reloadAndReenter` | `phone-list-surface.e2e.test.ts`, `node-route-permissions.test.ts` (route list), `application-devkit.test.mjs` (its own fake node) |
| "not an application package", `APPLICATION_ALREADY_INSTALLED`, `APPLICATION_PACKAGE_REFUSED`, `replaceText` | None |
| `resolveUiAsset`, `oldInvalidApplicationIds`, `removedApplicationIds`, `getCatalogSnapshot(<arg>)`, `findRegistryEntryBy*`, `sendApplicationRouteError` | None |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `ALL-162-01`, `ALL-162-02` (lifecycle E2E) | `app-catalog` | Add | AC-001, AC-002, AC-004 to AC-006, AC-008 | No case installed a folder twice or moved one |
| Unit cases of the folder install and of `requireApplicationPackageFolder` | `app-catalog` | Add | REQ-001 to REQ-004, AC-007 | Same |
| Three transition-service cases | `app-runtime` | Add | REQ-004, REQ-005 | Same |
| Install-dialog case | `app-pages` | Add | AC-003 | Same |
| `API-31` | `app-config` | Needs Update | AC-008 | Its last part asserted the deletion of keys on Reload (DEC-005) |
| Stand-ins that lack the new methods or still pass removed fields | `app-catalog`, `app-runtime`, `app-config`, `app-pages` | Needs Update | — | Required inputs |
| Container suite | `extensions` | Needs Update | AC-009 | Preload `tests/fixtures/outside-container-node.mjs` |
| All other tests of the picked groups and the search's hits | the groups above | Still Valid | UC-007 | Behaviour is unchanged |

- Selected to run: the server files of `app-catalog`, `app-runtime`, `app-config`, `app-pages` and `others`, the container suite, the search's server hits, and the web specs of the same groups.

### Group Evaluation

To be filled when the tests are in place.
