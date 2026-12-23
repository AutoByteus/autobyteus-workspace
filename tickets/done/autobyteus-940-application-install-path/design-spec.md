# Design Spec — autobyteus-940 Install an application by one absolute path

Paths: `S` = `autobyteus-server-ts`, `W` = `autobyteus-web`. Lines are at base `959f3da568`.

## Solution And Approval Basis

- Current solution revision ID: SR-004 (answers ARCH-REV-001)
- Approved requirements baseline: SR-002, approved by Ryan on 2026-12-23 (quote in `requirements-doc.md`)
- Behavior-defining supplements: none
- User approval of the design: Not required
- Design status: Ready
- Investigation notes: `investigation-notes.md` in this folder
- Authorities read (2026-12-23): `design-principles.md`, repository `DESIGN.md`
- Conflicts between project and general principles: none

## Current-State Read

The dialog has two ways in. A folder path goes to GraphQL `importApplicationPackage({ sourceKind: LOCAL_PATH, source })`, and `importLocalPathPackage` links the folder in place. A file is uploaded as bytes to `POST /rest/application-package-files`, and `installPackageFile` stages, checks and copies it. The node can therefore already read a path and already install a package file; nothing joins the two. A file path is refused by `validateApplicationPackageRoot` (`S/src/application-packages/utils/application-package-root-summary.ts:29`).

## Task Size And Architectural Risk

- Task size: Medium. One server command, one dialog and store, removal of one route and one client, tests and docs, all within existing owners.
- Architectural risk: High. A contract between the web app and the node changes, a route is removed, and the consent to install unchecked code moves into the node's answer. The devkit, published separately on npm, calls the same mutation.
- Escalation trigger: a stored record would have to change, or the devkit's call would no longer work as it is.

## Architecture Investigation Evidence

| Source | Observation | Decision Supported |
| --- | --- | --- |
| `evidence/contract-prototype-output.txt` (Measured: throwaway patch on a real built node, walk in `contract-prototype-walk.ts.txt`) | File without consent -> `APPLICATION_FILE_NOT_CHECKED`; with consent -> installed as `FILE` with its name; second version -> `APPLICATION_ALREADY_INSTALLED` with `application { packageId, name }` in the GraphQL extensions; `replace` -> replaced; broken archive refused | The whole contract |
| `autobyteus-application-devkit/src/development/studio-application-client.ts:79` (Read) | The published devkit sends `{ sourceKind: 'LOCAL_PATH', source: <folder> }` | Keep the mutation and its required fields; add only optional ones |
| `S/src/application-packages/services/application-package-command-service.ts:165-191` | `installPackageFile` already does staging, busy, replace, rollback | Reuse it; only where the bytes come from changes |
| `S/src/application-packages/application-package-error.ts:16`, `S/src/api/rest/application-package-files.ts:45` | `applicationName` is passed on many refusals and read only by the upload route | Becomes `application`, set only where it is read |
| `S/src/api/graphql/types/workspace.ts:126` | Precedent: a GraphQL refusal with an extra extension the web reads | Same mechanism |
| `evidence/architecture-review-module-cycles.txt` (Measured by the reviewer) | The path check in `utils/` closes the cycle `utils -> installers -> listing -> utils`; in `services/` the checker has no finding | The path check lives in `services/` |
| Files and folders with mode 000 on this Mac (Measured, `investigation-notes.md`) | `stat` succeeds; opening them fails with `EACCES` | The path check opens what it found |
| `W/utils/ownerRefusal.ts` and its callers (Read) | Only the upload client's error brings a REST `status`. The listing, packages and extensions stores pass it GraphQL errors only | The `status` branch goes with the upload |

## Change Scope

- In scope: UC-001 to UC-006 and REQ-008. The import command and its GraphQL input, the refusal's extra field, the dialog, its store, removal of the upload route and client, their tests and the documents that describe them.
- Derived consumers: `W/generated/graphql.ts` (regenerate). `registry.json`, the application catalog and the cards read the same `FILE` record as before.
- Deliberately left alone: the listing's install, update and reinstall (only their unread name argument goes); the devkit's code; the folder pickers of other dialogs; the page's toolbar button and its text; the phone app; TESTING.md and RELEASE.md.
- `DESIGN.md`: only the stale words "the package file upload" go (rule 9, line 150). No rule changes.
- Follow-ups: None.

## Terminology

- **Unchecked file:** an application file whose origin AutoByteus has not checked, which is every file that does not come from the signed listing. This is the dialog's existing wording "Not checked by AutoByteus".

## Use Cases And Production Paths

| UC ID | Status | Current Production Path | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | New | Refused | DS-001, asks DS-002 once, then installs | DS-001, DS-002 |
| UC-002 | New | Upload route only | DS-001, asks DS-002 twice (unchecked, replace) | DS-001, DS-002 |
| UC-003 | Changed | `validateApplicationPackageRoot` messages | DS-001 ends at the path check, or in the installer for a broken file | DS-001 |
| UC-004 | Passing through | GraphQL import -> link in place | DS-001, folder branch, unchanged after the path check | DS-001 |
| UC-005 | Removed | Upload route; Browse… | None | - |
| UC-006 | Changed | Card -> dialog, focus on the file button | Card -> dialog, focus on the path field, then as UC-001 and UC-002 | DS-001, DS-002 |
| UC-007 | Passing through | `autobyteus-app dev` imports a folder through the same mutation | Unchanged | DS-001 |

## Task Design Health Assessment

- Change posture: Feature, with the removal of the path it replaces
- Current design issue found: No. The command service already owns both installs; the transport chose between them before the node could look.
- Structural triggers: *Several kinds or forms* (a file or a folder behind one path): one owner decides, the node's path check. *Data contract*: below. *Legacy cleanup*: the upload route goes with its client.
- Deliberate deviations: None
- Root cause classification: No Design Issue Found
- Refactor needed now: No

## Data Contract

GraphQL `importApplicationPackage(input)`. It returns the node's package list, as today.

| Message | Field | Meaning | Written By | Read By |
| --- | --- | --- | --- | --- |
| `ImportApplicationPackageInput` | `sourceKind` | `LOCAL_PATH`: a path on the node | dialog, devkit | command service |
| | `source` | One absolute path on the node, of a folder or of a `.tar.gz` / `.tgz` file | dialog, devkit | path check |
| | `acceptUncheckedFile` (optional Boolean) | The owner has agreed to install a file AutoByteus has not checked | dialog | command service |
| | `replace` (optional Boolean) | The owner has agreed to replace the application already installed from a file | dialog | command service |
| Refusal extensions | `code` | Two codes are questions: `APPLICATION_FILE_NOT_CHECKED` (new) and `APPLICATION_ALREADY_INSTALLED`. All others are reasons | command service | store |
| | `application { packageId, name }` | Only with `APPLICATION_ALREADY_INSTALLED` from a file: what would be replaced | command service | dialog (question text, "Replaced" mark) |

- Text of `APPLICATION_FILE_NOT_CHECKED`: `<file name> is not from the list, so AutoByteus has not checked it. Install it only if you trust who sent it.` The dialog shows its own words; other callers of the mutation read this one.
- Missing optional fields mean `false`. A folder ignores both.
- Removed: `POST /rest/application-package-files`. No version compatibility is kept (DESIGN.md rule 9); the devkit does not use that route.
- Stored data: unchanged.

Example, second version of an installed application:

```json
{ "input": { "sourceKind": "LOCAL_PATH", "source": "/home/me/todo-1.1.0.tar.gz", "acceptUncheckedFile": true } }
{ "errors": [{ "message": "Todo is already installed from a file.",
  "extensions": { "code": "APPLICATION_ALREADY_INSTALLED", "application": { "packageId": "application-file:todo", "name": "Todo" } } }] }
```

### Data Contract Validation

Walked on a real built node (evidence above): UC-001, UC-002, a broken file, a missing path and a relative path. UC-004 and UC-007 send today's shape, which the existing server tests exercise.

## Persisted Data / State Transition Decision

Not Affected. A file installed by path writes the existing `FILE` record (`fileName`, `rootPath`).

## Data-Flow Spines

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001 to UC-004, UC-006, UC-007 | - | The owner presses Install | The card is marked, or the reason shows | `ApplicationPackageCommandService` |
| DS-002 | Return-Event | UC-001, UC-002, UC-006 | DS-001 at the command service | A question code | The same request again with the owner's answer | `ApplicationInstallDialog` |

DS-001: `Dialog -> packages store -> GraphQL import -> command service -> path check -> folder: link in place | file: consent -> read bytes -> stage, busy, replace check -> catalog transition -> package list -> store -> page marks the card`

DS-002: `question code -> store returns the question -> dialog shows it -> owner agrees -> DS-001 again with acceptUncheckedFile (and replace)`; Cancel goes back to the field with the path kept.

## Ownership Map

```text
resolveApplicationImportPath (S/src/application-packages/services/application-import-path.ts; planned)
- Decides: whether the text is an installable path, whether it is a folder or a file, and whether AutoByteus may read it;
  the messages below. It opens what it found and closes it again, without reading the content
- Holds or writes, creates, starts, publishes: none
- Used by: DS-001 path check
- Does not own: consent, reading the file's content, what a package must contain

ApplicationPackageCommandService (existing, modified)
- Now: importApplicationPackage links folders; installPackageFile(bytes, fileName, replace) is called by the upload route
- After: importApplicationPackage checks the path, then links a folder or installs a file; it asks for consent before
  reading the file. installPackageFile becomes private and returns nothing
- Does not own: path rules (above), archive checks (installer)

applicationPackagesStore.importApplicationPackage (existing, modified)
- After: returns { status: 'installed' } | { status: 'unchecked-file' } | { status: 'already-installed', application };
  a question is not an error and leaves `error` empty. Every other refusal throws as today
- Does not own: what the owner is asked in words

ApplicationInstallDialog (existing, modified)
- After: one path, at most one open question, one message
```

### Ownership Overlap Check

| Item | Owners | Verdict |
| --- | --- | --- |
| File or folder | path check only; the web does not look at the ending of the path | One owner |
| 100 MiB limit | `APPLICATION_PACKAGE_MAX_BYTES`: the listing download and the path check; the route's use goes | One owner of the value |
| "Must hold `applications/`" | folder: `validateApplicationPackageRoot`; file: installer `theOneApplication` | Separate, as today: a folder may hold several applications, a file exactly one |
| File name in the warning | The dialog shows the last part of the typed path; the record stores `path.basename` | Separate: one is display before anything exists |

## Dependency Rules

| From | To | Used By | |
| --- | --- | --- | --- |
| command service | `services/application-import-path.ts` (same folder) | DS-001 path check | Allowed |
| `services/application-import-path.ts` | `application-package-error.ts`; `APPLICATION_PACKAGE_MAX_BYTES` in `installers/application-package-archive-installer.ts` | messages, limit | Allowed: `services -> installers` exists |
| `application-packages/utils/*` | `installers/`, `services/` | - | Forbidden: closes a module cycle |
| GraphQL refusals | `application-package-error.ts` | `application` extension | Allowed (exists) |
| dialog | packages store, page store | DS-001, DS-002 | Allowed (exists) |
| dialog | GraphQL error shapes, `applicationPackageFileClient`, `pickFolderPath` | - | Forbidden |

No new lookup, port or adapter. Check: `scripts/module-cycles/check.mjs`, no finding expected.

## Path Check: Order And Messages

`resolveApplicationImportPath(source)` returns `{ kind: "folder" | "file", path }` or refuses with `APPLICATION_PACKAGE_REFUSED`:

| # | Case | Message |
| --- | --- | --- |
| 1 | Not absolute (`~/x`, `C:\x`, `x`) | `Enter an absolute path on this node, for example /home/me/app.tar.gz.` |
| 2 | Nothing there (`ENOENT`, `ENOTDIR`) | `There is no file or folder at <path> on this node.` |
| 3 | A file that is not a regular file, or whose name does not end in `.tar.gz` or `.tgz` | `<name> is not a .tar.gz file. Enter the path of a .tar.gz application file or of an application folder.` |
| 4 | A file larger than 100 MiB | `<name> is larger than 100 MiB.` |
| 5 | AutoByteus may not read it: `EACCES` or `EPERM` from `stat`, or from opening the folder or file | `AutoByteus is not allowed to read <path>.` |
| 6 | Any other failure of `stat` or of opening | `AutoByteus cannot read <path>: <the system's message>` |
| 7 | Otherwise | returns `folder` or `file` |

- A failure of `stat` is answered at once (rows 2, 5, 6); opening is the last step.
- `stat` alone does not show that a file is unreadable, so the check opens the file (`fs.open`, read) or the folder (`fs.opendir`) and closes it. Opening tries the read itself, where `fs.access` only asks about permission. It comes after row 3, because opening a pipe would wait.
- Links are followed, as today for folders.
- The folder refusal without `applications/` reads: `This folder is not an application package: it has no 'applications' folder.`
- All of this runs before the consent question, so none of these paths is ever asked about.
- A broken archive is found after consent, with the installer's existing message.

## The Dialog

Shown when no question is open:

- Title and lead: unchanged ("Install from file or folder", "For applications that are not in the list.").
- Label: `Absolute path on {{node}}`. The page already has the node's name and passes it in.
- One field, placeholder `/path/to/app.tar.gz or /path/to/folder`, and **Install**.
- Tip: `A folder is used where it is. After you rebuild it, choose Reload in the application's ⋯ menu.`
- The node's reason under the field; the path stays in it.

A question replaces the field, as the warning replaces the file button today:

- Unchecked file: today's warning, Cancel, Install.
- Already installed: today's Replace question, Cancel, Replace.
- Cancel returns to the field with the path in it. An error after a question does the same and shows the reason.

Kept: Esc, focus rules, the busy state, the "Installed" and "Replaced" marks. Opened by Reinstall, the field has the focus, and the card's pending and failure state are set as today.

Text keys: `applicationsPage.file.title`, `.file.choose`, `.folder.title`, `.folder.forDevelopers`, `.folder.placeholder`, `.folder.browse`, `.folder.install`, `.folder.tip` go; `applicationsPage.path.label`, `.path.placeholder`, `.path.install`, `.path.tip` come, in English and Chinese.

## Change Inventory

| Path | Change | What |
| --- | --- | --- |
| `S/src/application-packages/services/application-import-path.ts` | Add | The path check |
| `S/src/application-packages/utils/application-package-root-summary.ts` | Modify | `validateApplicationPackageRoot` keeps only the `applications/` check |
| `S/src/application-packages/services/application-package-command-service.ts` | Modify | File branch, consent, private `installPackageFile`; `InstalledPackageFile`, `FILE_NAME_MAX_LENGTH` and the empty-name check go, since the name is a real file's |
| `S/src/application-packages/application-package-error.ts` | Modify | New code; `applicationName` becomes `application` |
| `S/src/application-packages/listing/application-listing-service.ts` | Modify | Drops the unread name argument |
| `S/src/application-packages/types.ts`, `S/src/api/graphql/types/application-packages.ts` | Modify | The two optional fields |
| `S/src/api/graphql/application-package-refusals.ts` | Modify | `application` in the extensions |
| `S/src/api/rest/application-package-files.ts` | Remove | Replaced by the import mutation |
| `S/src/api/rest/index.ts`, `S/src/compositions/build-studio-server.ts` | Modify | Without the route and its `applicationPackages` dependency |
| `S/src/application-packages/installers/application-package-archive-installer.ts` | Modify | Comments that say "upload" |
| `W/components/applications/ApplicationInstallDialog.vue` | Modify | As above |
| `W/pages/applications/index.vue` | Modify | Passes the node's name |
| `W/stores/applicationPackagesStore.ts` | Modify | Outcome of the import; `installFile` goes |
| `W/graphql/applicationPackages.ts` | Keep | The input type carries the new fields |
| `W/generated/graphql.ts` | Modify | Regenerated |
| `W/services/applications/applicationPackageFileClient.ts` and its spec | Remove | Replaced by the import mutation |
| `W/utils/ownerRefusal.ts` | Modify | The REST `status` branch and its part of the comment go; `networkError.statusCode` stays |
| `W/localization/messages/{en,zh-CN}/applicationsPage.ts` | Modify | Text keys above |
| `W/components/folderPicker/WindowsFolderRefusal.vue`, `W/composables/useNativeFolderDialog.ts` | Keep | Other dialogs use them |
| `S/docs/modules/application_listing.md`, `S/docs/design/node_access_model.md` (NAS-60, NAS-61), `W/docs/applications.md`, `docs/custom-application-development.md`, `GLOSSARY.md`, devkit `README.md` and `templates/basic/README.md` | Modify | The upload, "From a file" and "From a folder" wording. No npm publication for it |
| `DESIGN.md:150` | Modify | The words "the package file upload" go |
| `docs/design-cases.md` | Modify (done with this design) | Cases 48, 56 and 60 name this ticket |

### Tests

| Path | Change |
| --- | --- |
| `S/tests/unit/application-packages/application-import-path.test.ts` | Add: one case per row of the path check, and an unreadable folder. The unreadable cases are skipped when the test runs as root, which may read everything |
| `S/tests/unit/application-packages/application-package-command-service*.test.ts` | Through `importApplicationPackage`: consent, replace, busy, folder unchanged |
| `S/tests/unit/api/rest/app-pages/application-package-files-route.test.ts` | Remove with the route |
| `S/tests/unit/node-access/node-route-permissions.test.ts` | Drop the route's row |
| `S/tests/unit/api/graphql/types/app-catalog/application-packages-resolver.test.ts` | The new fields and the `application` extension |
| `S/tests/e2e/applications/helpers/listing-harness.ts`, `application-listing.e2e.test.ts`, `application-listing-lifecycle.e2e.test.ts` | Install files by path; API-46-17 becomes a file over 100 MiB at a path; the phone refusal of a file import |
| `W` specs: `ApplicationInstallDialog`, `applicationPackagesStore`, `applications-recovery`, `nativeFolderConsumers` (its row for this dialog goes) | Follow the new dialog and outcome |
| `W/utils/__tests__/node-access/ownerRefusal.spec.ts` | The REST cases go: the test "knows the status an error from a REST client keeps" and the two `{ code, status }` lines of the test after it |
| `W/tests/e2e/app-catalog/application-listing-probe.mjs` P08, P09 | Type the path; assert there is no file button and no Browse… |

## Legacy Removal And Compatibility

- Removed: the upload route, its client, the REST `status` branch only that client reached, the file button and this dialog's Browse….
- Compatibility kept: None. The devkit's call is today's contract, not a compatibility path.
- Rejected: keeping the upload route "in case"; a second mutation for files, which would make the web guess what a path is.

## Tradeoffs And Risks

- A file on the user's own computer must now be put on the node's machine first. Ryan was told and chose it (DEC-001).
- The path is checked again on each answered question. The file's content is read only after consent, twice when a replace is asked.
- The path is read with the node's rights. Only the owner may call the mutation, and an owner can already read files on the node.

## Design Walk

| Walk | Result |
| --- | --- |
| UC-001, UC-002, UC-006 | Pass |
| UC-003: relative, missing, wrong ending, too large | Pass: `stat` and the text decide, rows 1 to 4, before consent |
| UC-003: a file AutoByteus may not read | Fixed (AR-002): `stat` passes, opening fails with `EACCES`, row 5, before consent. SR-003 gave this to nobody |
| UC-003: a broken or wrong application file | Pass: after consent, in the installer, with its message |
| UC-003: a folder that is no application package | Pass: row 7, then `validateApplicationPackageRoot`. A folder AutoByteus may not read is row 5, no longer "no 'applications' folder" |
| UC-004, UC-007 | Pass: same input, same folder branch |
| UC-005 | Fixed (AR-003): followed the client's error into the store and `isOwnerRefusal`; its REST branch has a removal row |
| Ownership and dependencies | Fixed: an earlier idea let the web decide by the path's ending, which gave "file or folder" two owners. Fixed (AR-001): the path check moved beside its caller, no module cycle |

## Guidance For Implementation

- Start from `evidence/contract-prototype.patch` as a sketch only; it skips the path check and is not production code.
- AC-005 needs a node in a Linux container with the file only inside it. Use a throwaway container built from this branch, never one of Ryan's nodes.
- Release: Ryan asked for a beta in this ticket (REQ-008). Delivery does it after the merge, per RELEASE.md. No stable release.
