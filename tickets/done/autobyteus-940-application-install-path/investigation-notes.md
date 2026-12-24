# Investigation Notes — autobyteus-940 Install an application by path

## Investigation Meta

- Package identifier: autobyteus-940-application-install-path
- Request / ticket: autobyteus-940 (Project project_a1377344-25db-482a-97cc-ecfdb0fb495a)
- Workspace root / worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-940-application-install-path`
- Repository mode: Git; branch `codex/autobyteus-940-application-install-path`
- Resolved base: `origin/personal` at `959f3da568` (2026-12-23); finalization target `origin/personal` (RELEASE.md)
- Bootstrap result: worktree created from the fetched base; no blocker
- Current solution revision ID: SR-004
- Authorities read (requirements gate, 2026-12-23): `requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `handoff.md`, `reality-check.md`; project `DESIGN.md`
- Authorities read (design gate, 2026-12-23): `design-principles.md`, `DESIGN.md`
- Status: requirements and architecture investigation done

## Initial Request

Ryan, voice, 2026-12-23: "Currently, the install from zip file automatically opens my file explorer, but I have, for example, inside the Linux, I have a file path. It should allow me to just give a file path directly. Or I would rather just give a file path for the zip instead of open the file browser. That area is from a zip, from a folder. Both as a path."

Screenshot (Task context `ctx_ce8677901231__1.png`): the path of a `.tar.gz` on his Linux node typed into the folder field; the node answered "Application package path is not a directory: /home/…/rolepilot-0.1.0.tar.gz".

The Task asks the team to check with him if removing or keeping the file chooser matters.

## Source Log (all `Read` at base 959f3da568 unless marked)

| Source | Finding |
| --- | --- |
| Screenshot | `Seen on screen`: the node reached the path and refused it only because it is a file |
| `autobyteus-web/components/applications/ApplicationInstallDialog.vue` | Two parts. File: a hidden `<input type=file>` behind "Choose a .tar.gz file…", then the "Not checked by AutoByteus" warning, then Install, and a Replace question on `APPLICATION_ALREADY_INSTALLED`. Folder: path field, Browse… (only where `canUseLocalFolderPicker`), Install, tip. Card Reinstall of a file install opens this dialog with focus on the file button |
| `autobyteus-web/services/applications/applicationPackageFileClient.ts` | The file part uploads the file's bytes: `POST /rest/application-package-files?fileName=&replace=`. It never sends a path |
| `autobyteus-web/stores/applicationPackagesStore.ts` | `installFile` (upload) and `importApplicationPackage({ sourceKind: 'LOCAL_PATH', source })` (path) |
| `autobyteus-server-ts/src/application-packages/services/application-package-command-service.ts` | `importLocalPathPackage` links a folder in place; `installPackageFile({ bytes, fileName, replace })` stages, checks and copies a package file into AutoByteus's own folder, with rollback |
| `autobyteus-server-ts/src/application-packages/utils/application-package-root-summary.ts` | `validateApplicationPackageRoot`: absolute path, exists, is a directory, has `applications/`. The source of the message in the screenshot |
| `autobyteus-server-ts/src/api/rest/application-package-files.ts` | The 100 MiB limit of a file install is the route's `bodyLimit`; the command service does not check size |
| `autobyteus-server-ts/docs/modules/application_listing.md` | The package file format (C-2) is frozen; the node's own API is one release with the app and changes as a clean cut (DESIGN.md rule 9). Every install operation is owner only |
| `autobyteus-web/electron/windows/windowsIpc.ts` | The native picker opens folders only. On Windows the app's node runs in its own Linux: a picked folder is mapped to a node path only when it is shared, else `NOT_SHARED` |
| Tests that use the dialog | `ApplicationInstallDialog.spec.ts`, `applications-recovery.spec.ts`, `nativeFolderConsumers.spec.ts`, `application-listing-probe.mjs` P08 and P09 |
| `tickets/done/autobyteus-774-applications-page/requirements-doc.md` | UC-005 and UC-006 set today's behavior: file with warning and Replace, folder used in place |

## What Removing The File Button Would Cost

Read from the code, not reproduced:

- A file on the user's computer and a node on another machine: the upload is the only way in this dialog. Without it the file must first be copied to that machine.
- Windows: the app's own node runs in its Linux, so a file in Downloads has no node path unless its folder is shared.
- macOS and Linux with the app's own node: nothing is lost; the file has a path the node can read.

## Persisted Data

A `FILE` record keeps `fileName`; a `LOCAL_PATH` record keeps the folder. A file installed by path fits the `FILE` record as it is. No stored shape needs to change.

## Requirement Implications

- The node already reads paths and already installs package files; what is missing is installing a file found at a path.
- A file given by path is as unchecked as an uploaded one, so the same warning and the same Replace question apply.

## Architecture Investigation Findings

- `Measured`: the extended import contract on a real built node, with a throwaway patch in this worktree (reverted). Files: `evidence/contract-prototype.patch`, `contract-prototype-walk.ts.txt`, `contract-prototype-output.txt`.
- `Read`: the published devkit calls `importApplicationPackage` with a folder (`autobyteus-application-devkit/src/development/studio-application-client.ts:79`), so the mutation's required fields stay.
- `Read`: nothing outside the node, the web app and tests calls the upload route.
- `Read`: `applicationName` on `ApplicationPackageError` is passed by the listing service and read only by the upload route.
- `Read`: `validateApplicationPackageRoot` has one caller, the command service.

After ARCH-REV-001:

- `Measured` by the reviewer (`evidence/architecture-review-module-cycles.txt`): the path check in `utils/` closes `utils -> installers -> listing -> utils`; in `services/` there is no finding. `Read`: `listing/application-listing-service.ts:7` imports `utils/`, and `installers/` imports `listing/`.
- `Measured` on this Mac (Node 22, not root), a file and a folder with mode 000: `stat` succeeds for both; `fs.open` and `fs.opendir` fail with `EACCES`; `existsSync` of a folder inside answers `false`, which is why such a folder is told today that it has no `applications` folder.
- `Read`: `isOwnerRefusal` is called by the listing store, the packages store and the extensions store. They pass it GraphQL errors, except `installFile`, whose `ApplicationPackageFileError` carries `status`. `extensionsStore`'s REST call (`callExtensionAction`) does not go through it, and its error has no `status`.

## Supplemental Artifact Inventory

The three evidence files above (Solution Designer; support the design's data contract; no approval needed). `evidence/architecture-review-module-cycles.txt` (Architecture Reviewer; supports the path check's place).

## Open Points

| ID | Type | Description | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Decision | Keep or remove the file button | Ryan | Removed (2026-12-23) |
