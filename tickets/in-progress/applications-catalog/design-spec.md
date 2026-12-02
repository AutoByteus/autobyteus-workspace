# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-005` (SR-004 answered ARCH-REV-001 AR-001..AR-005; SR-005 answers ARCH-REV-003 AR-006..AR-009, single owners)
- Approved requirements baseline / revision, who approved, and approval reference: `requirements-doc.md` at SR-004: SR-002 approved by Ryan in the Solution Designer's conversation on 2026-12-02; SR-004 amends REQ-003 (no file-level format version; per-entry `requires`) and the listing names in REQ-002/DEC-012, approved by the Solution Designer within Ryan's direction, Ryan informed (see the requirements doc's Document Status and SR-004).
- Behavior-defining supplements and their approval references: none.
- User approval of the design, when the direction requires it: `Not required` (the Task does not ask for it; Ryan: "as long as the bigger direction is correct you can continue").
- Design status: `Ready`
- Canonical investigation-notes path: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog/tickets/in-progress/applications-catalog/investigation-notes.md`
- Authorities read (2026-12-02): `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md` (repository root), `autobyteus-server-ts/docs/design/data_migration_guideline.md` §2, `autobyteus-server-ts/docs/design/node_access_model.md`, `GLOSSARY.md`, `autobyteus-server-ts/docs/modules/extensions.md`, `autobyteus-server-ts/docs/modules/applications.md`; design examples not used.
- Project design-principle conflicts or discrepancies: none. This design adds a third exception to DESIGN.md rule 9 (the application listing contract is frozen across versions, as the extension contract is), because listed applications are released separately from AutoByteus, exactly the reason of the extension exception; the ticket is about this contract and Ryan approved its marketplace-ready shape (DEC-018). Made in this change (see Change Scope).

## Current-State Read

- Applications install only through `ApplicationPackageCommandService` (`src/application-packages/services/application-package-command-service.ts`): `importLocalPathPackage` (lines 145–168) links a node folder; `importGitHubPackage` (170–214) downloads a repository archive with `GitHubApplicationPackageInstaller` (whole default branch, system `tar`, no checksum, every app in it); `reloadApplicationPackage` and `removeApplicationPackage` (55–122). Each commits through `ApplicationCatalogTransitionService.runPackageTransition` (`src/application-orchestration/services/application-catalog-transition-service.ts` 82–130): drain the package's applications, `applyBeforeStage`, stage the package's bundles from its root, commit, readiness, re-entry; on failure `rollbackSource` and restage; after a committed `remove`, `removeSecretsOfRemovedApplications`; then `finalizeAfterCommit`.
- A package is a folder holding `applications/<id>/`. Its identity is the registry record's `packageId`; discovery builds each application's canonical ID from (`packageId`, local id) (`src/application-bundles/utils/application-bundle-identity.ts` 43–46), and storage, configuration rows, setup and secret references hang off that ID (`src/application-storage/utils/application-storage-paths.ts` 33–56). Same package ID and local ID ⇒ same data.
- Records: `<data>/application-packages/registry.json` (`application-package-registry-store.ts`); package roots also listed in the server setting `AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS` (`application-package-root-settings-store.ts` line 18); the registry service joins both (`application-package-registry-service.ts` 49–92).
- GraphQL `application-packages.ts`: list, details, import (`LOCAL_PATH`/`GITHUB_REPOSITORY`), reload, remove; no owner check. The devkit's Studio mode calls `importApplicationPackage` with `LOCAL_PATH` and `reloadApplicationPackage` (`autobyteus-application-devkit/src/development/studio-application-client.ts` 65–72).
- Owner-only routes: REST by path in `src/api/security/node-route-permissions.ts` `isOwnerAction` (66–86); GraphQL per resolver: `requireOwner` copied in `extensions.ts` (59), `private-network.ts` (102), `remote-collaboration-settings.ts` (114).
- Extensions: `ExtensionCatalog` (`src/extensions/catalog/extension-catalog.ts`) fetches list + `.sig`, verifies Ed25519 over exact bytes, reads entries, keeps the last verified copy, single-flight, 10 s; `ExtensionPackageInstaller` (`src/extensions/packages/extension-package-installer.ts`) downloads with a 5 min bound, checks SHA-256, unpacks with the `tar` library refusing anything but files and folders inside the target, swaps staged into place; `compareExtensionVersions` (`extension-description.ts` 110–116).
- Web: `ApplicationPackagesManager.vue` + `applicationPackagesStore.ts` + `graphql/applicationPackages.ts` (path or GitHub link field, package rows); Settings nav item `application-packages` (`pages/settings.vue` 117–126, 267, 323, 361); `ExtensionsManager.vue`/`ExtensionCard.vue` are the visual model; `applicationsCapabilityStore` says whether Applications is on.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Large`
- Size rationale: three subsystems (server application packages, server extensions via the shared distribution code, web Settings), a new signed-list consumer, a new upload route, GraphQL changes, removal of the GitHub import path, a new external repository with release workflows, docs and project rules. About 25 source files added or changed, plus tests.
- Architectural risk: `High`
- Risk rationale: new code-install path from the internet (security), a new cross-version contract (listing and package file), new persisted record kinds, owner-access changes on existing mutations, a refactor of the Extensions catalog code (preserved behavior REQ-012), and an owner action (signing key) before delivery.
- Escalation trigger: any need to change the application manifest, SDK or backend contract; any change to Extensions behavior; any need for a migration of `registry.json`; the transition service needing more than the `update` kind.

## Architecture Investigation Evidence

See `investigation-notes.md` (Source Log, Architecture Investigation Findings) and the contract prototype `probes/listing-contract-prototype.mjs` with its output `probes/listing-contract-prototype-output.txt`.

## Intended Change

Settings → Applications offers three install paths and nothing else: the signed **application listing** (Install, Update, Remove), **Install from a folder** (developers; unchanged behavior, now owner-only), and **Install from a file** (a released package file someone sent, after a warning). The GitHub link import is removed. The listing reuses the Extensions trust mechanics through code extracted to `src/distribution/`; every install goes through the existing package command service and catalog transition, so data, setup, configuration and secrets follow today's rules.

## Change Scope (Mandatory)

- In scope: UC-001..UC-008. Areas: `autobyteus-server-ts/src/distribution/` (new), `src/extensions/` (use the extracted code), `src/application-packages/` (listing, archive installs, record kinds, GitHub removal), `src/application-orchestration/services/application-catalog-transition-service.ts` (`update` kind), `src/api/graphql/` (owner check helper, package resolver, listing resolver), `src/api/rest/` (package file upload), `src/api/security/node-route-permissions.ts`, composition; `autobyteus-web` Settings section, stores, GraphQL documents, localization; docs (server modules, web docs, node access model, custom application guide, GLOSSARY, DESIGN.md rule 9); the new repository `AutoByteus/autobyteus-applications` content and its founder setup script (prepared in the ticket folder).
- Derived consumers of the changed `registry.json` record: `ApplicationPackageRegistryService.getRegistrySnapshot` (keeps reading `packageId`, `rootPath`, `sourceKind`), `ApplicationBundleService` (reads snapshot entries only, unchanged), list items and debug details (gain the new kinds), the listing service (reads `listingId`, `version`, `name`), the web self-install rows (read `sourceKind`, `fileName`/root path).
- Deliberately left alone: the application manifest and SDK/backend contracts; the devkit (autobyteus-45), except nothing — its `importApplicationPackage(LOCAL_PATH)` call keeps working unchanged; agent packages' own GitHub import (a separate subsystem); the two-store root bookkeeping (settings list + registry), kept as is; Extensions behavior; the Applications page itself.
- Follow-ups: FU-002 (devkit Studio mode sends no credential), FU-003 (two stores for package-root presence). FU-001 is absorbed (DEC-019).

## Relevant Behavior And Production-Path Map (Mandatory)

| Behavior / Scenario | Trigger | Target production path (spine) | Lifecycle boundary |
| --- | --- | --- | --- |
| BEH-006 / SCN-001 list | Settings → Applications opens | SP-1 | Listing fetch (10 s) |
| BEH-006 / SCN-001 install | Card Install | SP-2 | Catalog transition `import` |
| BEH-006 / SCN-002 update | Card Update | SP-3 | Catalog transition `update` |
| BEH-003 / SCN-003 remove | Card or row Remove | SP-4 | Catalog transition `remove` |
| BEH-007 / SCN-008 file | Install from a file | SP-5 | Upload → transition `import` or `update` |
| BEH-001 / SCN-005 folder | Install from a folder | SP-6 (today's path, owner-only) | Transition `import`/`reload` |
| SCN-004 offline | Section opens offline | SP-1 with status `unreachable` | — |
| SCN-007 release | Maintainer adds an entry | SP-7 (catalog repository workflow) | GitHub release `listing` |

## Relevant Supplemental Task Artifacts

- `probes/listing-contract-prototype.mjs` and its output: contract validation (below).
- `founder-setup-applications-repository.sh` and `applications-repository/` (to be written by implementation in this ticket folder, S6).

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature` (with a removal and a security fix).
- Current design issue found: `Yes`.
- Structural triggers that fire:
  - Data contract (17): new listing file, entry, package file, registry kinds, GraphQL/REST shapes → designed and validated first (below).
  - Persisted-data transition (5): `registry.json` gains kinds and drops fields → `Directly Usable — No Migration` (below).
  - Repeated coordination (13) / Reusable structures (11): signed-list fetch, checked download, safe unpack and version compare would be copied from Extensions → extracted once into `src/distribution/`, used by both.
  - Repeated policy: `requireOwner` copied in three resolvers, a fourth and fifth would follow → one `requireOwner` in `src/api/graphql/owner-access.ts`, the three callers switched.
  - Several kinds or forms (1): three install kinds share one command service and one transition; each traced (SP-2, SP-5, SP-6); the owner gate is applied to every one (REQ-010), closing the gap FU-001 found where one path had it and the other did not.
  - Legacy cleanup (8): GitHub import removed outright (DEC-015).
  - Vocabulary drift (15): "catalog" already means the set of installed applications in this subsystem (`ApplicationCatalogTransitionService`, catalog snapshot) → the signed list is the **application listing**, its entries **listing entries**, identified by a **listing ID**; GLOSSARY updated.
  - Empty indirection (13): `SignedList<TEntry>` replaces `ExtensionCatalog` instead of wrapping it (no forwarding class kept); the listing service owns listing policy (verified listing, entry choice, applying the `requires` rule, version compare), not forwarding; install state and busy belong to the command service alone (SR-005).
- Deliberate deviations: (1) the GraphQL import mutation keeps its `sourceKind` input with the single value `LOCAL_PATH` after `GITHUB_REPOSITORY` goes. Cost of following "no one-value option": renaming the mutation breaks the devkit's Studio client, which autobyteus-45 is changing in parallel to publish separately. Why harmless: the field still names what the source is, and a future kind can be added without changing the devkit. (The listing file's lack of a file-level format version is no longer a deviation: approved REQ-003 says so since SR-004.)
- Root cause classification: `Duplicated Policy Or Coordination` (owner gate on one path only; trust mechanics would be copied).
- Refactor needed now: `Yes` — extract `src/distribution/` from Extensions; one `requireOwner`.
- Evidence: Current-State Read.
- Design response: as above.
- Refactor rationale: without it the listing copies ~200 lines of security-sensitive code (verification, unpack filter) that must change together with Extensions'.
- Intentional deferrals and residual risk: two stores for package-root presence (FU-003); application backends run with the node's rights (out of scope; before an open marketplace).

## Terminology

Added to `GLOSSARY.md` (Applications section):

- **Application listing:** the list of applications AutoByteus offers for installation, `applications-listing.json`, signed with AutoByteus's applications listing key and published on the release `listing` of `AutoByteus/autobyteus-applications`. Not the application catalog (the installed applications a node discovered).
- **Listing entry:** one application in the listing and its one released package.
- **Listing ID:** `<publisher id>/<application id>`, the entry's identity, e.g. `autobyteus/lead-radar`.
- **Application package file:** a released `.tar.gz` holding exactly one `applications/<id>/` folder, what a listing entry points at and what "Install from a file" takes.
- UI words: section **Applications**; **Available applications**; **Install it yourself** with **Install from a folder** and **Install from a file**. No "package" in the UI.

## Legacy Removal Policy (Mandatory)

- Obsolete legacy paths and files in this scope: GitHub application import (installer, repository-source util, record kind, GraphQL enum value, registry methods, entry mapping, diagnostics, UI field and copy, docs, tests); `ExtensionCatalog` class (replaced by `SignedList`); three local `requireOwner` copies; record fields `source`, `normalizedSource`, `managedInstallPath` (no reader after GitHub removal; `managedInstallPath` is derived from the kind).
- Compatibility wrappers, dual paths, or legacy fallbacks this design keeps: `None`. GitHub-installed records are not read (none exist; DEC-015, Ryan).

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

- Contract location: this section; promoted at delivery to `autobyteus-server-ts/docs/modules/application_listing.md` (new) and the catalog repository README.
- Shown to the user: the shape (publisher-prefixed IDs, per-entry requirements, unknown fields ignored, entry + bytes install) was explained to Ryan on 2026-12-02 and accepted as direction; field-level detail did not need his decision.

### C-1 The listing file `applications-listing.json` (frozen across versions: grows only by optional fields)

```json
{
  "applications": [
    {
      "id": "autobyteus/lead-radar",
      "name": "Lead Radar",
      "description": "Finds companies that match your offer and drafts the first message.",
      "publisher": "AutoByteus",
      "version": "1.0.0",
      "icon": "data:image/png;base64,iVBORw0KGgo…",
      "translations": { "zh-CN": { "name": "…", "description": "…" } },
      "requires": { "manifestVersion": "5", "frontendSdkContractVersion": "6", "backendDefinitionContractVersion": "7" },
      "packageUrl": "https://github.com/AutoByteus/autobyteus-lead-radar/releases/download/v1.0.0/lead-radar-1.0.0.tar.gz",
      "sha256": "d2fb5d2cb9869209…(64 hex)"
    }
  ]
}
```

Signature: `applications-listing.json.sig`, base64 Ed25519 over the file's exact bytes. URL: `https://github.com/AutoByteus/autobyteus-applications/releases/download/listing/applications-listing.json` (+ `.sig`).

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `id` | listing ID `<publisher>/<app>`, each part `^[a-z0-9][a-z0-9-]*$`; the app part equals the package's `applications/<id>/` | maintainer | entry reader (identity, package ID, install check) |
| `name`, `description` | card text | maintainer | card; `name` also stored in the record |
| `publisher` | publisher display name | maintainer | card |
| `version` | `x.y.z` of the released package | maintainer | card; update check; stored in the record |
| `icon` | `data:image/(png\|svg+xml\|webp\|jpeg);base64,…`, ≤ 65 536 characters | maintainer | card |
| `translations` | optional, per app language `{ name?, description? }` | maintainer | card |
| `requires` | what the application needs from AutoByteus; every key must be known and its value supported, else the entry "Needs a newer AutoByteus". Today: `manifestVersion`, `frontendSdkContractVersion`, `backendDefinitionContractVersion` (supported values from `@autobyteus/application-sdk-contracts`) | maintainer (the repository check proves they equal the package's manifest) | compatibility check |
| `packageUrl` | `https:` URL of the package file | maintainer | download |
| `sha256` | lowercase hex SHA-256 of the package file | maintainer (from the release) | download check |

Rules: top-level and entry fields the reader does not know are ignored; an entry that fails its reader is skipped with a warning naming its `id` (`APPLICATIONS_LISTING_ENTRY_SKIPPED`); the first entry wins on a duplicate `id`; a missing `applications` array reads as empty.

### C-2 The application package file

A gzip tar whose root is an importable package root: exactly one folder under `applications/` (`applications/<app id>/…`, valid by today's bundle validation), optionally plain files at the root (the devkit writes a README). Only files and folders; no links, devices, absolute or `..` paths. Nothing in it runs at install. Size ≤ 100 MiB (download and upload). Produced from `autobyteus-app pack` output: `tar -C dist/importable-package -czf <id>-<version>.tar.gz .`

### C-3 The registry record (`<data>/application-packages/registry.json`, an array)

```json
[
  { "packageId": "application-local:%2Fhome%2Fdev%2Ftodo%2Fdist%2Fimportable-package", "sourceKind": "LOCAL_PATH",
    "rootPath": "/home/dev/todo/dist/importable-package", "createdAt": "…", "updatedAt": "…" },
  { "packageId": "application-listing:autobyteus/lead-radar", "sourceKind": "LISTING",
    "rootPath": "<data>/application-packages/listing/autobyteus/lead-radar", "listingId": "autobyteus/lead-radar",
    "name": "Lead Radar", "version": "1.0.0", "createdAt": "…", "updatedAt": "…" },
  { "packageId": "application-file:todo", "sourceKind": "FILE",
    "rootPath": "<data>/application-packages/file/todo", "fileName": "todo-0.3.0.tar.gz", "createdAt": "…", "updatedAt": "…" }
]
```

| Field | Kinds | Meaning | Reader |
| --- | --- | --- | --- |
| `packageId` | all | identity; `application-local:<encoded path>`, `application-listing:<listing ID>`, `application-file:<app id>`; never contains a version | registry snapshot → canonical application IDs |
| `sourceKind` | all | `LOCAL_PATH`, `LISTING`, `FILE` | snapshot, list items, remove (AutoByteus owns `rootPath` for `LISTING`/`FILE` and deletes it after a committed remove) |
| `rootPath` | all | package root | snapshot |
| `listingId`, `name`, `version` | `LISTING` | entry identity, name and the installed version | listing view (installed state, update check, offline card) |
| `fileName` | `FILE` | name of the file installed last | Settings row |
| `createdAt`, `updatedAt` | all | as today | details |

Invariants: one record per `packageId`; `LISTING`/`FILE` root folders are owned by AutoByteus; a `LISTING`/`FILE` root holds exactly one application, whose local ID is the listing ID's app part / the `FILE` package ID's id.

### C-4 Node API (one release with the app; clean cut)

- GraphQL (owner only, every operation of both resolvers):
  - `applicationListing(refresh: Boolean!): ApplicationListing!` → `{ status: VERIFIED|UNVERIFIED|UNREACHABLE, items: [ApplicationListingItem!]! }`; item: `listingId, name, description, publisher, version (null when not in the verified listing), icon (null likewise), translations (JSON, null), needsNewerAutoByteus, installedPackageId (null), installedVersion (null), updateAvailable, busy`. Items: every verified entry, plus every installed `LISTING` record not among them (name from the record).
  - `installListedApplication(listingId: String!): ApplicationListing!`, `updateListedApplication(listingId: String!): ApplicationListing!` (await the whole operation).
  - `applicationPackages`, `applicationPackageDetails`, `importApplicationPackage(input: { sourceKind: LOCAL_PATH, source })`, `reloadApplicationPackage`, `removeApplicationPackage` stay; `ApplicationPackageSourceKind` = `BUILT_IN | LOCAL_PATH | LISTING | FILE`; list item adds `fileName` (null except `FILE`).
  - Refusals (`extensions.code`): `NODE_ROUTE_NOT_PERMITTED`, `APPLICATION_LISTING_NOT_VERIFIED`, `APPLICATION_NOT_LISTED`, `APPLICATION_NEEDS_NEWER_AUTOBYTEUS`, `APPLICATION_ALREADY_INSTALLED`, `APPLICATION_NOT_INSTALLED`, `APPLICATION_BUSY`, `APPLICATION_PACKAGE_REFUSED` (with the reason as message).
- REST `POST /rest/application-package-files?fileName=<name>&replace=<true|false>`, body `application/octet-stream` (≤ 100 MiB), owner action. `200 { packageId, applicationName, replaced }`; `409 { code: "APPLICATION_ALREADY_INSTALLED", applicationName }` when a `FILE` package of that app ID exists and `replace` is not `true`; `400 { code: "APPLICATION_PACKAGE_REFUSED", message }`; `413` too large.

### Data Contract Validation

- Walks:
  - SCN-001 list → install: listing read (C-1) → entry `autobyteus/lead-radar`, `requires` supported → no record with `packageId application-listing:autobyteus/lead-radar` → download, sha256 = entry → unpack → one folder `lead-radar` = app part → record written (C-3, `version 1.0.0`) → canonical ID from the package ID. Every step finds its field.
  - SCN-002 update: entry `1.1.0` > record `1.0.0` → `updateAvailable` → same package ID and root → files swapped → record `version 1.1.0` → canonical ID unchanged → configuration rows, setup, secrets found as before.
  - SCN-003 remove: record kind `LISTING` → transition `remove` → secrets removed → root folder deleted → card back to Install.
  - SCN-004 offline: status `UNREACHABLE`, items from `LISTING` records (`name`, `version`), `installedPackageId` for Remove.
  - SCN-006: `requires.manifestVersion "6"` or an unknown key `license` → `needsNewerAutoByteus`; install refused `APPLICATION_NEEDS_NEWER_AUTOBYTEUS`.
  - SCN-008 file: upload → unpack → one folder `todo` → `packageId application-file:todo` → none → install; second file → 409 → `replace=true` → update path, `fileName` updated.
  - SCN-005 folder: unchanged record (`LOCAL_PATH`), owner-only.
- Example per case: above (C-1, C-3); the prototype's listing has three entries (runnable; needs manifest 6; unknown requirement `license`).
- Checks run (prototype `probes/listing-contract-prototype.mjs`, Node 22, real `node:crypto` and the real `tar` library 7.5.9 from the main checkout's store; output saved):
  - signature over exact bytes verifies; one flipped byte does not;
  - three-entry listing with icons is 1 844 bytes;
  - `requires` rule: runnable / needs newer (manifest 6) / needs newer (unknown key);
  - checksum of a real `.tar.gz` package file matches; safe extract yields exactly `applications/lead-radar`;
  - a hostile archive with a symlink is refused at `applications/x/link`;
  - storage keys from `application-listing:autobyteus/lead-radar` and `application-file:lead-radar` are version-independent (116 and 88 characters, under the 200-character hashing threshold).
- Contract changes the validation caused: listing-level format version dropped in favor of per-entry `requires` with unknown-key rule (the paid-app case is handled by an unknown requirement; REQ-003 amended accordingly in SR-004); `name` added to the `LISTING` record so the offline card has a name.

## Persisted Data / State Transition Decision

- Stored subject: `registry.json` (a handful of rows); `AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS` (paths); new folders under `<data>/application-packages/{listing,file}/`.
- Change: new kinds `LISTING`, `FILE`; fields `source`, `normalizedSource`, `managedInstallPath` no longer written or read; kind `GITHUB_REPOSITORY` no longer read.
- Reader/writer: the store reads rows, keeps rows of known kinds with their contract fields, and writes the contract fields only.
- Decision: `Directly Usable — No Migration`. Existing `LOCAL_PATH` rows carry `packageId`, `rootPath`, `sourceKind`, dates (verified in the store's writer, lines 95–110); their extra fields are ignored on read and dropped on the next write. GitHub rows: none are expected (Applications is off by default, `application_capability.md`; Ryan, DEC-015). Should one exist, the store no longer reads it (logged warning naming its package ID) and its folder stays on disk (DESIGN.md rule 7: data not deleted). Its root is also in `AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS` (command service 170), so `getRegistrySnapshot` maps that configured root with no record through `mapLocalPackageEntry` (registry service 66–73, entry utils 56–60): the folder is rediscovered as a folder install under a new package ID `application-local:<path>`, i.e. new canonical application IDs (its old data and configuration are not attached) and the existing "configured but no registry record" diagnostic. This is within the approved acceptable loss (DEC-015); the owner can Remove it like any folder install. No machinery is added.
- Data migration guideline §2: (1) need: none, tolerant reader; (2) availability: unaffected; (3) source shapes: the store's two released writers (local, GitHub) read; (4) disposition: local kept; a GitHub row is not read (warning) and its root is rediscovered as a folder install under a new package ID; (5) commit: the existing whole-file writer; (6) no legacy interpretation in current code (the unknown-kind skip is the generic reader policy); (7) cost: one small file; (8) references: package roots also in the settings list, unchanged; (9) evidence: store unit tests with a released local row and a GitHub row.

## Data-Flow Spine Inventory

| Spine | Scope | Start | End | Governing owner | Why |
| --- | --- | --- | --- | --- | --- |
| SP-1 | List | Settings → Applications | View on screen | `ApplicationListingService` | UC-001 |
| SP-2 | Install from listing | Card Install | App in Applications | `ApplicationListingService` → `ApplicationPackageCommandService` | UC-002 |
| SP-3 | Update | Card Update | New version, data kept | same | UC-003 |
| SP-4 | Remove | Remove | Gone, secrets removed | `ApplicationPackageCommandService` | UC-004 |
| SP-5 | Install from file | File chosen | App in Applications | `ApplicationPackageCommandService` | UC-007 |
| SP-6 | Install from folder | Path entered | App in Applications | `ApplicationPackageCommandService` (today) | UC-006 |
| SP-7 | Listing release | Entry merged | Signed listing on release `listing` | catalog repository workflow | UC-005 |
| LS-1 (bounded) | Stage a package archive | bytes | checked staged root | `ApplicationPackageArchiveInstaller` | shared by SP-2/3/5 |

## Primary Execution Spine(s)

- SP-1: `ApplicationsManager.vue → applicationListingStore.open() → GraphQL applicationListing(refresh) [requireOwner] → ApplicationListingService.view(refresh) → SignedList.fetch() → (entries + LISTING records + busy set) → ApplicationListing view → cards`
- SP-2: `Card Install → applicationListingStore.install(id) → GraphQL installListedApplication → ApplicationListingService.install(id) → SignedList.fetch() (must be verified) → entry + requires check → ApplicationPackageCommandService.installListedPackage(entry) → ApplicationPackageArchiveInstaller.stage(download(entry)) → FileApplicationBundleProvider.validatePackageRoot(staged, packageId) → ApplicationCatalogTransitionService.runPackageTransition(import) → registry + roots → application discovered → view`
- SP-3: as SP-2 with `updateListedPackage(entry)` and transition `update` (swap, record version; rollback swaps back; finalize deletes the previous files).
- SP-4: `Remove → GraphQL removeApplicationPackage(packageId) → ApplicationPackageCommandService.removeApplicationPackage → transition(remove) → removeSecretsOfRemovedApplications → finalize: delete root (LISTING/FILE)`
- SP-5: `Install from a file → warning → applicationPackagesStore.installFile(file) → POST /rest/application-package-files → ApplicationPackageCommandService.installPackageFile(bytes, fileName, replace) → ArchiveInstaller.stage(bytes) [unique staging folder] → application id → package ID → take busy → existing FILE record? → 409 | moveToPending(<root>.new) → validatePackageRoot → transition(import | update) → release busy`; 409 → confirm → again with `replace=true`. The exact order is in "Install from a file: order" below.
- SP-7: `PR adds entry → merge → workflow "Release the listing": check-listing (download, sha256, layout, one app = id app part, manifest versions = requires) → sign with APPLICATIONS_LISTING_SIGNING_KEY → replace assets of release listing` (run on Ryan's word).

## Spine Narratives (Mandatory)

- SP-2: the listing service decides the listing questions, in this order: listing verified → entry listed → entry runnable here (`requires`, rule owned by the entry file) → for Update, listed version higher than the installed one → call the command service. The command service decides everything about install state, under the busy lock, for every kind: busy (`APPLICATION_BUSY`), already installed (`APPLICATION_ALREADY_INSTALLED`), not installed (`APPLICATION_NOT_INSTALLED`); then *how* (stage, validate, commit through the one transition owner, roll back). The listing service reads `isBusy` only to build the view; it reads records to build the view and, for Update, to compare the listed version with the installed one (refusing when it is not higher). It never refuses an action for install state (AR-010). The archive installer only turns bytes into a checked staged folder. The transition is unchanged except for the `update` label.
- SP-3: identity is preserved because the package ID and root stay; only the files under the root change, inside the transition, which already drains workers and re-enters the application.
- SP-5: the file has no signature; its checks are C-2's. Its identity comes from the application ID inside it, so a second file of the same application updates it.

## Spine Actors / Main-Line Nodes

`ApplicationsManager.vue` (web section), `applicationListingStore` / `applicationPackagesStore` (web state), GraphQL resolvers and the upload route (transport, owner gate), `ApplicationListingService` (listing policy), `ApplicationPackageCommandService` (package lifecycle), `ApplicationPackageArchiveInstaller` (staging), `ApplicationCatalogTransitionService` (commit), `SignedList` (trusted list).

## Ownership Map

| Owner | Owns |
| --- | --- |
| `SignedList<TEntry>` (`src/distribution/signed-list.ts`) | fetch of list + `.sig`, Ed25519 verification over exact bytes, entry reading via the given reader, last verified copy, status, single-flight, 10 s bound |
| `downloadChecked` (`src/distribution/checked-download.ts`) | bounded download, size limit, SHA-256 comparison |
| `unpackPackageArchive(bytes, targetDir)` (`src/distribution/package-archive.ts`) | safe extract (files and folders inside the target only); owns the temporary archive file (writes it, unpacks it, deletes it) for both installers |
| `readSignedListSource(env, { url, publicKeyPem, urlVariable, publicKeyVariable })` (`src/distribution/signed-list-source.ts`) | the developer-override rule for every signed list: built-in URL and key unless the named environment variables are set (trimmed, non-empty), read once at startup |
| `compareReleaseVersions` (`src/distribution/release-version.ts`) | `x.y.z` comparison |
| `ApplicationListingService` | listing view; listing decisions before an action (verified, listed, runnable here by applying the entry file's rule, higher version for Update); update availability in the view |
| `application-listing-entry.ts` | C-1 entry type, reader; owns the `requires` rule (`isRunnableHere`) |
| `application-listing-source.ts` | the listing's constants only (built-in URL, public key, variable names); the override rule is `readSignedListSource`'s |
| `ApplicationPackageCommandService` | every package lifecycle action, busy set, transitions, rollback, folder cleanup |
| `ApplicationPackageArchiveInstaller` | install-root paths for `LISTING`/`FILE`, staging a package file into a unique staging folder and moving it to `<root>.new`, discarding staging, the one-application check, swap and swap-back |
| `ApplicationPackageRegistryStore` | C-3 rows |
| `requireOwner` (`src/api/graphql/owner-access.ts`) | the GraphQL owner gate |
| `node-route-permissions.ts` | `/rest/application-package-files` as an owner action |

## Thin Entry Facades / Public Wrappers

GraphQL resolvers (`application-listing.ts`, `application-packages.ts`) and the REST route (`application-package-files.ts`): parse, gate, call one owner, map errors. Framework-required, not empty layers.

## Removal / Decommission Plan (Mandatory)

| Remove | Evidence nothing else reaches it | Replacement |
| --- | --- | --- |
| `src/application-packages/installers/github-application-package-installer.ts` | only `application-package-command-service.ts` imports it | `application-package-archive-installer.ts` |
| `src/application-packages/utils/github-repository-source.ts`; `GitHubRepositorySource`, `GitHubRepositoryMetadata`, `ManagedGitHubInstallResult` in `types.ts` | GitHub import only (agent packages have their own) — implementation confirms with `rg` | — |
| `buildGitHubApplicationPackageId`; `GITHUB_SOURCE_KIND`; `mapGitHubPackageEntry`; `findGitHubPackageBySource`, `upsertManagedGitHubPackage(Record)`; GitHub diagnostics in the registry service | callers are the removed import path | — |
| GraphQL enum value `GITHUB_REPOSITORY` (both enums) | web store and devkit (LOCAL_PATH only) | — |
| Record fields `source`, `normalizedSource`, `managedInstallPath` | readers listed in C-3 | kind-derived |
| `src/extensions/catalog/extension-catalog.ts` (class) | constructed in `extensions-composition.ts`, used by `ExtensionManager` | `SignedList<ExtensionCatalogEntry>` |
| Download/unpack code in `extension-package-installer.ts`; `compareExtensionVersions` | moved | `src/distribution/*` |
| local `requireOwner` in `extensions.ts`, `private-network.ts`, `remote-collaboration-settings.ts` | moved | `owner-access.ts` |
| Web: GitHub field, placeholder, copy, `sourceKind` detection in `ApplicationPackagesManager.vue`/`applicationPackagesStore.ts`; `ApplicationPackagesManager.vue` itself | replaced | `ApplicationsManager.vue` + `settings/applications/*` |
| Tests of the removed code (`application-package-command-service.test.ts` GitHub cases, registry store GitHub cases, web specs) | rewritten to the new behavior | — |

## Return Or Event Spine(s)

None beyond the GraphQL responses; the web refreshes the Applications catalog store after a committed change (existing `applicationStore` reload).

## Bounded Local / Internal Spines

- LS-1 in `ApplicationPackageArchiveInstaller.stage(bytes|download, expectedAppId?)`: `create a unique staging folder <data>/application-packages/.staging/<random>/ → unpackPackageArchive(bytes, <staging>/root) (it owns its temporary archive file) → list applications/ (exactly one folder; equals expectedAppId when given) → return { stagingDir, stagedRoot, applicationId }`. The staging area sits under `<data>/application-packages/`, the same filesystem as the `listing/` and `file/` roots, so the later move is a rename. A unique folder per call means two installs (of different applications) never share staging. `moveToPending(staged, root)` clears `<root>.new` and renames the staged root to it; `discard(staged)` removes the staging folder. On any refusal or failure after staging, the command service calls `discard`. Size is not checked here: the download's `maxBytes` (listing) and the upload route's `bodyLimit` (file, `413`) own the 100 MiB limit. Staging folders left by an interrupted run are removed when the command service starts (nothing can be installing then).
- Install from the listing (SP-2/SP-3), owned by `ApplicationPackageCommandService.installListedPackage` / `updateListedPackage`: package ID and root are known from the listing ID before anything is downloaded, so: take busy (busy → `APPLICATION_BUSY`) → look up the record: Install with a record → `APPLICATION_ALREADY_INSTALLED`; Update with no `LISTING` record → `APPLICATION_NOT_INSTALLED` → `download → stage(expectedAppId) → moveToPending → validate → transition → release busy` (in `finally`; `discard` on any refusal after staging). The listing service has already settled verified/listed/runnable/higher version and does not repeat these checks.
- Install from a file: order (SP-5), owned by `ApplicationPackageCommandService.installPackageFile`:
  1. `stage(bytes)` into a unique staging folder (C-2 checks: one application, safe entries; the size was already bounded by the route's `bodyLimit`). Refused → `discard`, error to the caller.
  2. Read the one application id; derive the package ID `application-file:<id>` and root `<data>/application-packages/file/<id>`.
  3. Take busy for that package ID; already busy → `discard`, `APPLICATION_BUSY`.
  4. Look up the registry record for the package ID: none → transition `import`; a `FILE` record and `replace=true` → transition `update`; a `FILE` record and `replace=false` → `discard`, release busy, `409 APPLICATION_ALREADY_INSTALLED` (nothing installed, nothing left behind); a record of another kind with that package ID cannot exist (the prefix is kind-owned).
  5. `moveToPending(staged, root)`, then `validatePackageRoot(<root>.new, packageId)`; invalid → remove `<root>.new`, `discard`, release busy, error.
  6. Transition `import` or `update` (swap inside its hooks, as for the listing); on failure the transition's rollback restores the previous root.
  7. Release busy (always, in `finally`), `discard` the staging folder.
- Swap (inside the transition's apply/rollback): `rename root → root.old; rename root.new → root` / back; finalize: delete `root.old`.

## Off-Spine Concerns Around The Spine

- Busy set (command service): `Set<packageId>`, taken as soon as the package ID is known (listing: before download; file: after staging reveals the application id, see "Install from a file: order") and released in `finally` when the transition ends or the action is refused; a second action → `APPLICATION_BUSY`. Install-state decisions (busy, already installed, not installed) are made only here, under the lock, for every kind; the listing view reads `isBusy` for display only.
- Logging: list fetch warnings (`APPLICATIONS_LISTING_UNREACHABLE|UNVERIFIED|UNREADABLE|ENTRY_SKIPPED`), install/update/remove lines naming the listing ID or package ID and version; never the file bytes.
- Owner gate: `requireOwner` / route table.

## Ownership Boundaries

- Web code talks only to GraphQL/REST.
- Resolvers call `ApplicationListingService` or `ApplicationPackageCommandService`/queries, never the installer, store or transition.
- `ApplicationListingService` calls `SignedList`, the registry service (records, for the view and the Update version comparison) and the command service; it never stages files, runs transitions or decides install state.
- Only `ApplicationPackageCommandService` invokes `ApplicationCatalogTransitionService` (AFB-003 unchanged).
- `src/distribution/*` imports nothing from extensions or application packages.

## Boundary Encapsulation Map

| Boundary | Callers allowed | Internals hidden |
| --- | --- | --- |
| `ApplicationListingService` | listing resolver | `SignedList`, entry reader |
| `ApplicationPackageCommandService` | listing service, package resolver, upload route | archive installer, transition, registry writes |
| `SignedList` | listing service, `ExtensionManager` | crypto, fetch |

## Dependency Rules

- Allowed: `api → application-packages/{listing,services}`; `listing → services (command, registry)`; `services → installers → distribution`; `extensions → distribution`.
- Forbidden: `distribution → anything domain`; `listing → installers/transition/stores` directly; resolvers → installers/stores; web → server internals.

## Interface Boundary Mapping

- `ApplicationListingService.view(refresh: boolean): Promise<ApplicationListingView>`; `install(listingId)`, `update(listingId)` return the view.
- `ApplicationPackageCommandService.installListedPackage(entry: ApplicationListingEntry)`, `updateListedPackage(entry)`, `installPackageFile(input: { bytes: Buffer; fileName: string; replace: boolean })` → `{ packageId, applicationName, replaced }`, existing `importApplicationPackage`, `reloadApplicationPackage`, `removeApplicationPackage`, plus `isBusy(packageId)`.
- `SignedList<TEntry>`: `constructor({ url, publicKeyPem, listField, readEntry, logName }, fetch)`, `fetch()`, `current()`.
- Identity shapes: listing ID (`publisher/app`) at the listing boundary; package ID everywhere else. No method accepts "either".

## Interface Boundary Check

No added interface, port or adapter; `SignedList` is a concrete generic class used by two owners with different entry readers (not a forwarder).

## Main Domain Subject Naming Check

application listing, listing entry, listing ID, application package (file), install kinds `LOCAL_PATH`/`LISTING`/`FILE`; no "catalog" for the listing.

## Existing Capability / Subsystem Reuse Check

Reused: transition service (commit, rollback, secrets removal), bundle provider validation, registry, Extensions trust code (extracted), extension card visual pattern, `applicationsCapabilityStore`, route permission table. New: listing subsystem folder, archive installer, upload route.

## Subsystem / Capability-Area Allocation

- `src/distribution/` (new, cross-cutting: used by extensions and application packages, nothing domain-specific).
- `src/application-packages/listing/` (new module grouping inside the existing capability area).
- `src/application-packages/installers/` (archive installer replaces the GitHub one).

## Draft File Responsibility Mapping / Final File Responsibility Mapping

Server (`autobyteus-server-ts/src/`):

| File | Change | Responsibility |
| --- | --- | --- |
| `distribution/signed-list.ts` | Add | `SignedList<TEntry>`, status type `SignedListStatus = "verified" \| "unverified" \| "unreachable"` |
| `distribution/checked-download.ts` | Add | `downloadChecked` |
| `distribution/package-archive.ts` | Add | `unpackPackageArchive` |
| `distribution/release-version.ts` | Add | `RELEASE_VERSION`, `compareReleaseVersions` |
| `extensions/catalog/extension-catalog.ts` | Remove | → `SignedList` |
| `distribution/signed-list-source.ts` | Add | `readSignedListSource` (the override rule, moved from `extension-catalog-source.ts` lines 33–37) |
| `extensions/catalog/extension-catalog-source.ts` | Modify | keeps its constants; `readExtensionCatalogSource` calls `readSignedListSource` with the extension URL, key and `AUTOBYTEUS_EXTENSIONS_CATALOG_URL`/`…_PUBLIC_KEY` (behavior unchanged) |
| `extensions/packages/extension-package-installer.ts` | Modify | use `downloadChecked`, `unpackPackageArchive` |
| `extensions/domain/extension-description.ts`, `extension-item.ts`, `services/extension-manager.ts` | Modify | import version compare and status from `distribution` |
| `compositions/extensions-composition.ts` | Modify | construct `SignedList` (log name `EXTENSIONS_CATALOG`, field `extensions`) |
| `application-packages/listing/application-listing-source.ts` | Add | constants only: `APPLICATIONS_LISTING_URL`, `APPLICATIONS_LISTING_PUBLIC_KEY_PEM` (the key from OA-001), variable names `AUTOBYTEUS_APPLICATIONS_LISTING_URL`, `AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY`; reads through `readSignedListSource` |
| `application-packages/listing/application-listing-entry.ts` | Add | C-1 entry type, `readApplicationListingEntry`, `isRunnableHere(entry)` |
| `application-packages/listing/application-listing-service.ts` | Add | view, install, update |
| `application-packages/installers/application-package-archive-installer.ts` | Add | LS-1, roots, swap |
| `application-packages/installers/github-application-package-installer.ts` | Remove | |
| `application-packages/utils/github-repository-source.ts` | Remove | |
| `application-packages/types.ts` | Modify | C-3 record union, kinds, list item `fileName` |
| `application-packages/stores/application-package-registry-store.ts` | Modify | C-3 read/write; upserts per kind |
| `application-packages/services/application-package-registry-service.ts`, `application-package-registry-entry-utils.ts` | Modify | kinds; no GitHub |
| `application-packages/services/application-package-command-service.ts` | Modify | listing install/update, file install, busy set, remove cleanup by kind, no GitHub |
| `application-packages/utils/application-package-root-summary.ts` | Modify | `buildListingApplicationPackageId`, `buildFileApplicationPackageId`; no GitHub |
| `application-orchestration/services/application-catalog-transition-service.ts` | Modify | kind `update` |
| `api/graphql/owner-access.ts` | Add | `requireOwner` |
| `api/graphql/types/application-listing.ts` | Add | listing query/mutations |
| `api/graphql/types/application-packages.ts` | Modify | owner gate, enums, `fileName` |
| `api/graphql/types/extensions.ts`, `private-network.ts`, `remote-collaboration-settings.ts` | Modify | use `requireOwner` |
| `api/graphql/studio-application-api-services.ts` (+ schema registration) | Modify | expose the listing service |
| `api/rest/application-package-files.ts` (+ `api/rest/index.ts`) | Add/Modify | upload route |
| `api/security/node-route-permissions.ts` | Modify | owner action `/rest/application-package-files` |
| composition of application packages | Modify | build listing service, archive installer, `SignedList` |

Web (`autobyteus-web/`):

| File | Change | Responsibility |
| --- | --- | --- |
| `components/settings/ApplicationsManager.vue` | Add | the section: off note, listing banners, cards, Install it yourself |
| `components/settings/applications/ApplicationListingCard.vue` | Add | one card (icon, texts, state, actions, failure) |
| `components/settings/applications/ApplicationSelfInstallPanel.vue` | Add | folder field, file picker with warning and replace confirmation, rows |
| `components/settings/applications/ApplicationRemoveDialog.vue` | Add | confirmation (secrets removed, data kept) |
| `components/settings/ApplicationPackagesManager.vue` | Remove | |
| `stores/applicationListingStore.ts` | Add | listing view, install/update, errors per card |
| `stores/applicationPackagesStore.ts` | Modify | no GitHub; `installFile` (REST through the node client the extensions action client uses) |
| `graphql/applicationListing.ts` | Add | documents |
| `graphql/applicationPackages.ts` | Modify | enums, `fileName` |
| `pages/settings.vue` | Modify | nav "Applications", section `applications` |
| `localization/messages/{en,zh-CN}/settings.ts` | Modify | strings |
| specs | Add/Modify | |

Docs: `autobyteus-server-ts/docs/modules/application_listing.md` (new: contract C-1, C-2, node behavior, developer override, release), `applications.md` (Package Source Presentation: kinds, no GitHub), `extensions.md` (code now in `src/distribution/`), `docs/design/node_access_model.md` (owner actions and scenario rows), `autobyteus-web/docs/applications.md` + settings doc, `docs/custom-application-development.md` (release a package file; share it; ask for a listing entry), `GLOSSARY.md`, `DESIGN.md` rule 9 (third exception). `RELEASE.md` section for the applications listing: delivery's document; this design supplies the content (S6).

Catalog repository (prepared in the ticket folder `applications-repository/`, pushed by OA-001): `README.md`, `applications-listing.json` (`{ "applications": [] }`), `listing-public-key.pem` (written by the setup script), `scripts/check-listing.mjs`, `scripts/sign-listing.mjs`, `.github/workflows/release-listing.yml`, `.github/workflows/check-signing-key.yml`, `tests/` (Node test runner, no dependencies), adapted from `AutoByteus/autobyteus-extensions`. `founder-setup-applications-repository.sh` adapted from `tickets/done/autobyteus-657-extensions-release/founder-setup-extensions-repository.sh` (repo `AutoByteus/autobyteus-applications`, secret `APPLICATIONS_LISTING_SIGNING_KEY`, key folder `~/autobyteus-applications-listing-key`, `--visibility public`), validated against stubs as 657 did.

## Reusable Owned Structures Check / Shared Structure Tightness Check

`SignedList` takes only what differs (URL, key, field, reader, log name); the status type is shared. `downloadChecked` takes `{ url, sha256, timeoutMs, maxBytes?, label }`: `maxBytes` is optional and Extensions pass none, so Extensions gain no size limit they lack today (REQ-012, AC-010); applications pass C-2's 100 MiB. The messages keep today's extension wording through `label` (the extension tests assert them unchanged). The record union has no optional field shared across kinds.

## Applied Patterns

Registry/repository (existing store), strategy-free generic (`SignedList<TEntry>` with an entry reader).

## Target Subsystem / Folder / File Mapping

As the file table. `src/distribution/` is flat (four small files, one concern each).

## Folder Boundary Check

`distribution` is cross-cutting by evidence (two consumers, no domain imports); `application-packages/listing` groups the three listing files under their capability area.

## Concrete Examples / Shape Guidance

Good: `ApplicationListingService.install(id)` → `commands.installListedPackage(entry)`; the service never touches folders.
Bad (avoided): the listing service downloading and calling the transition itself (a second transition caller, AFB-003).
Bad (avoided): `class ApplicationListing { constructor(private list: SignedList) {} fetch() { return this.list.fetch(); } }` (empty wrapper).

## Backward-Compatibility Rejection Log (Mandatory)

- GitHub import: removed, no reader for its rows (DEC-015).
- `ExtensionCatalog`: replaced, no alias kept.
- Record fields: dropped on write; no mapping kept.

## Change / Refactor Sequence

- S1 `src/distribution/` extracted (signed list, signed-list source rule `readSignedListSource`, checked download, `unpackPackageArchive(bytes, targetDir)`, version compare); Extensions switched; all extension tests green (REQ-012).
- S2 `requireOwner` helper; owner gate on package resolvers; registry contract C-3; GitHub removal (server, GraphQL, tests).
- S3 archive installer; transition `update`; command service file install; upload route + route permission.
- S4 listing source, entry, service, resolver; composition.
- S5 web section, stores, localization, specs.
- S6 catalog repository content and founder setup script in the ticket folder; stub validation. Then the implementation engineer asks the Solution Designer for OA-001 (Ryan runs the script); the printed public key goes into `application-listing-source.ts`. Until then tests use test keys through the override; the built-in constant must hold the real key before code review passes.
- S7 docs, GLOSSARY, DESIGN.md (rule 9 exception already written by the Solution Designer in this branch), node access model.

## Key Tradeoffs

- Separate key/repository (Ryan's choice A) over reuse: one more setup step, independent rotation and a key that can move to a marketplace.
- Icon inside the signed listing (data URL) over an icon URL: no extra request, works offline after a fetch, verified with the list; costs listing size (≤ 64 KiB per entry; tens of entries).
- Synchronous install/update mutations (awaited) over background operations with polling (Extensions): application packages are small and have no `install()` step; one round trip keeps the client simple. If real packages prove slow, progress is a later refinement.

## Risks

- RSK-001 downgrade: an older AutoByteus's store reader requires `normalizedSource` (store line 63), which the new writer no longer writes, so after the first write by this version an older AutoByteus reads none of the rows: `LISTING`/`FILE` installs disappear from it, and `LOCAL_PATH` installs are rediscovered from `AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS` with no record (their package ID `application-local:<path>` is derived from the path, so their data stays attached). Files on disk are untouched. If the older version writes the registry, the `LISTING`/`FILE` rows are gone for good; the owner installs those applications again (same package ID, so their data is still attached). Accepted under DESIGN.md rule 9 (no cross-version compatibility for internal data).
- RSK-002 package format vs autobyteus-45: the format C-2 is communicated to autobyteus-36/-45.
- RSK-003 OA-001 timing: the built-in key waits for Ryan's run; tests do not.
- RSK-004 upload size: 100 MiB in memory; packages are expected to be a few MB.

## Guidance For Implementation

- Start S1 with the existing extension tests as the guard; run them unchanged.
- Unit tests: entry reader (each field, unknown fields, `requires` unknown key), `SignedList` (verified/unverified/unreachable, single-flight), archive installer (crafted archives: link, `..`, two apps, wrong id, too large), command service (install/update/rollback/busy/remove cleanup by kind; `APPLICATION_ALREADY_INSTALLED`/`APPLICATION_NOT_INSTALLED`/`APPLICATION_BUSY` decided under the lock for listing and file installs alike), listing service (refuses only unverified/not listed/needs newer/not higher; passes install-state refusals through from the command service), `readSignedListSource` (built-in values; override trimmed; blank variable ignored) with the extension source test unchanged, registry store (released local row, GitHub row not read with warning; command-service test: its configured root shows as a folder install), file install order (409 leaves no staging or `<root>.new`; busy refusal discards staging; two different files staged at once do not collide), `downloadChecked` without `maxBytes` (no limit), owner gate (phone refused on every operation, REST route).
- Integration: a real application package file (pack `applications/brief-studio` or a minimal fixture app) through install → configuration with a secret → update → remove, asserting configuration and vault state (AC-004, AC-005).
- Rendered check: the Settings section with a test listing via the override (AC-001, AC-006, AC-011, AC-015).
- Reproduction to start from: `None` (new behavior); the contract prototype `probes/listing-contract-prototype.mjs` shows the expected listing and archive behavior.
