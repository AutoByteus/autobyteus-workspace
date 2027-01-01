# Design Spec · autobyteus-162

- Status: Ready (SR-003). Approval basis: requirements-doc.md, Approved (SR-001). S = `autobyteus-server-ts`.
- Authorities read: design-principles.md, DESIGN.md (rules 1, 4, 9, 11), TESTING.md. Neither rule file changes.
- The whole change is in `evidence/SD-01-trial.diff`, except the docs.

## Current State And Health

- Three causes, all a missing question to the owner of the fact:
  - the folder install never asks the registry whether the folder is installed (E1);
  - a reload never asks whether the package folder can be read; the scan answers "no applications" (E2);
  - a removal asks only the live catalog which applications the package had, not the storage owner (E10).
- Design health: the owners are right. `ApplicationPackageCommandService` decides install state; `ApplicationCatalogTransitionService` is the one place both reloads pass. No restructuring.
- Persisted data: `Not Affected`.

## Contract

| Message | Change |
| --- | --- |
| `importApplicationPackage(source: folder, replace: false)` on an installed folder | Error `APPLICATION_ALREADY_INSTALLED`, `extensions.application { packageId, name }`; `name` is the package's display name (the folder's name). The code and fields exist; only a file sent them so far |
| The same with `replace: true` | The package list, as every install |
| `reloadApplicationPackage`, folder gone or unreadable | Error `APPLICATION_PACKAGE_REFUSED`, text of the path check |
| `POST …/backend/reload`, the same, for an application the catalog lists | 409 `{ detail, code }`. Before: 200 with the application gone. An application the catalog does not list (restart without the folder): 200 `QUARANTINED`, unchanged |

Example: `{ "message": "my-apps is already installed.", "extensions": { "code": "APPLICATION_ALREADY_INSTALLED", "application": { "packageId": "application-local:%2Fsrv%2Fmy-apps", "name": "my-apps" } } }`

## Spines

| ID | Use case | Path |
| --- | --- | --- |
| DS-001 | UC-001, UC-002 | Dialog → GraphQL → `importApplicationPackage` → `installFolder`: folder readable? → registry: whose folder is it? → contents valid? → busy → not agreed: question / agreed: `reload(installed)` → transition `reload` → card "Replaced" |
| DS-002 | UC-007 | … → `installFolder` → not installed → transition `import`; its rollback removes only what it added |
| DS-003 | UC-003 | Card Reload → `reloadApplicationPackage` → busy → transition `reload` → `requirePackageFolder` → refused, or stop → stage → commit |
| DS-004 | UC-004 | REST → `reloadAndReenter` → `requirePackageFolder` → refused (409), or as today |
| DS-005 | UC-005 | Remove → transition `remove`: no folder check; the package's applications = those of the live catalog + the stored ones → commit → what is gone loses keys, link trust, computers |

## Owners And Files

| File (S/src unless named) | Change |
| --- | --- |
| `application-packages/services/application-import-path.ts` | New `requireApplicationPackageFolder(root)`: the path check on the root, `applications/` exists, the path check on `applications/`. It owns the words for a path that cannot be read |
| `application-packages/utils/application-package-root-summary.ts` | The "no 'applications' folder" text names the folder, and is an `ApplicationPackageError` (`APPLICATION_PACKAGE_REFUSED`) |
| `application-packages/services/application-package-registry-service.ts` | New `findRegistryEntryByRootPath` |
| `application-packages/services/application-package-command-service.ts` | `importFolderPackage` becomes `installFolder(root, replace)`; `reload(target)` is shared by Reload and Replace; `rootAdded` guards the rollback, as `installStaged` does |
| `application-bundles/services/application-bundle-service.ts` | New `requirePackageFolder(packageId)`. Unused code of E7 goes |
| `application-orchestration/services/application-catalog-transition-service.ts` | Both reloads call `requirePackageFolder` first, inside the exclusive lane and before anything is stopped. A removal also counts the package's stored applications |
| `application-orchestration/domain/application-catalog-transition-plan.ts` | `oldInvalidApplicationIds` becomes `oldUnlistedApplicationIds`: it now holds more than the invalid ones |
| `api/rest/application-route-error.ts` | `ApplicationPackageError` → 409 |
| `application-packages/{types,application-package-error}.ts` | Comments |
| web `ApplicationInstallDialog.vue`, `applicationsPage.ts` (en, zh-CN), `applicationPackagesStore.ts` | The question's text without "from a file"; the folder's name when it holds several applications; comments |
| `S/tests/fixtures/outside-container-node.mjs` | New preload that hides `/.dockerenv` from one suite's built server, as `tests/setup/user-install-node.mjs` hides the image marker |

**Dependencies:** two new imports. Totals stay 75/217/248, 0 new pairs.
- `application-bundle-service.ts → application-import-path.ts`: that folder pair exists.
- `application-catalog-transition-service.ts → application-bundles/utils/application-bundle-identity.ts`. `check.mjs` lists it as a new edge inside the existing cyclic group (depth 2 and 3). **Disposition: accepted.** The file has no imports, so no import cycle can pass through it, and orchestration already imports two other folders of application-bundles (`domain`, `services`). It owns the ID format; splitting the ID anywhere else would copy that knowledge.

## Decisions And Rejected Alternatives

- **The check sits in the transition owner, not in Reload's command.** The single-application reload does not pass the command. One check covers both.
- **`scanBundleRoot` keeps answering `[]`.** It reads all packages at start and on every staging; an error there would let one missing folder stop the others (DESIGN.md rule 7).
- **Replace is not remove plus install.** That would delete the keys (DEC-003).
- **The registry is asked by folder, not by record ID.** This also finds a root set only through `AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS`, and the folder AutoByteus keeps for a list or file install; Replace then reads that package again. Before, choosing such a folder removed its root.
- **The registry is asked before busy is taken,** because busy needs the package's ID. If another install of the folder finished in between, adding the root fails and the guard keeps that install.
- **The filter by package sits in the transition, not in the storage owner** (the reviewer's fix had it there). Storage keeps one plain list of its applications and does not learn about packages.
- **Only a removal asks for the stored applications.** A reload that did would delete the keys of applications the catalog does not list for another reason.
- **No global hiding of `/.dockerenv`.** Other suites check what a node does in a container.

## Docs

- `S/docs/modules/applications.md`: "Gone versus invalid" (a package folder that cannot be read refuses the reload; its applications are not gone), "Package Source Presentation" (Replace of a folder).
- `S/docs/modules/application_listing.md`: the import row ("the two answers are for a file"), who decides install state, the error-code paragraph.
- `S/docs/modules/application_orchestration.md` and `application_backend_api_gateway.md`: `backend/reload` answers 409; the first also says what a removal forgets.
- `autobyteus-web/docs/applications.md`: "Install from file or folder".
- `docs/custom-application-development.md`: the lines on removed keys, and "When the user installs a new version".
- `GLOSSARY.md`: "Gone application": its own folder, in a package folder that can be read.

## Tests

- New: `ALL-162-01`, `ALL-162-02` (lifecycle suite), four unit cases of the folder install, three of `requireApplicationPackageFolder`, three of the transition, one web case.
- Changed: `API-31` (its last part asserted the deletion of keys, DEC-005) and stand-ins that lack the new methods.
- Left to API/E2E: the dialog in a browser (AC-003), and the unreadable folder as a user who is not root (AC-007).

## Change Scope

- The files above, their tests and docs. Deliberately left alone: the scan, `reload`'s `rollbackSource`, agent packages, the path identity of folder installs (a link to a folder is another install, as today).
- Follow-ups: FU-001 to FU-003.

## Walk

- UC-001: dialog → question → Replace → same package ID, so the same data and keys (SD-03 ALL-162-01).
- UC-002: `validatePackageRoot` throws before busy; nothing changes (ALL-162-01).
- UC-003, UC-004: refused at the first line of the lane; folder back → works (ALL-162-02, API-31).
- UC-005: API-31 without a restart; ALL-162-02 with one: the catalog lists nothing, the storage owner names the application, the key goes. UC-006: API-31. UC-007: existing suites. UC-008: 4 of 4.

## Classification

- `task_size: Small`. About 120 lines of source in 10 server files and 4 web files; owners stay.
- `architectural_risk: Low`. No stored shape, no new contract field, no new module pair. The one rule change keeps keys that were deleted before; thirteen faults put into the change were all caught.
- Escalate if the check would have to move into the scan, or if a folder install's identity had to change.
