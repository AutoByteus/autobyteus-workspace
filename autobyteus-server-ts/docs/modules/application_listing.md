# Application Listing

The **application listing** is the signed list of applications AutoByteus offers on the **Applications** page
(autobyteus-46; the page since autobyteus-774). An owner installs an application from a card in one step, updates it, and removes it. The list comes
from AutoByteus; every application is released by its publisher in its own repository, and the list points to the
released file. A node needs no GitHub account, no URL typed by the owner, and installs only what AutoByteus signed.

Listing or extension? An **extension** adds a capability to the node itself (see [`extensions.md`](./extensions.md)).
An **application** is imported content a node runs for its agents (see [`applications.md`](./applications.md)). They
share one signed-list reader (`src/distribution/`), a separate key, a separate list.

## The contract (frozen across versions)

The listing file, the package file and the `requires` rule are **frozen across versions** (DESIGN.md rule 9, fourth
exception): listed applications are released separately from AutoByteus, so the contract grows only by optional fields.
The registry record and the node API below are AutoByteus-internal and change with the app.

### C-1 The listing file

`https://github.com/AutoByteus/autobyteus-applications/releases/download/listing/applications-listing.json` and the same
URL with `.sig` (base64 Ed25519 over the exact bytes of the file). The public key is built into AutoByteus
(`src/application-packages/listing/application-listing-source.ts`, `APPLICATIONS_LISTING_PUBLIC_KEY_PEM`: the text of
`listing-public-key.pem` in that repository). The private half is only the repository secret
`APPLICATIONS_LISTING_SIGNING_KEY` and the founder's backup; the two change only together (every installed AutoByteus
refuses a list signed with another key). It is a key of its own, not the Extensions' one.

```json
{
  "applications": [
    {
      "id": "autobyteus/lead-radar",
      "name": "Lead Radar",
      "description": "Finds companies that match your offer and drafts the first message.",
      "publisher": "AutoByteus",
      "version": "1.0.0",
      "minimumAutoByteus": "1.5.16-beta.9",
      "icon": "data:image/png;base64,iVBORw0KGgo…",
      "translations": { "zh-CN": { "name": "…", "description": "…" } },
      "requires": { "manifestVersion": "5", "frontendSdkContractVersion": "7", "backendDefinitionContractVersion": "7" },
      "packageUrl": "https://github.com/AutoByteus/autobyteus-lead-radar/releases/download/v1.0.0/lead-radar-1.0.0.tar.gz",
      "sha256": "d2fb5d2cb9869209…(64 hex)"
    }
  ]
}
```

| Field | Meaning |
| --- | --- |
| `id` | the listing ID `<publisher>/<app>`, each part `^[a-z0-9][a-z0-9-]*$`; the app part equals the package's `applications/<id>/` |
| `name`, `description`, `publisher` | the card text; `name` is also stored in the registry record |
| `version` | `x.y.z` of the released package; a higher one is offered as an update |
| `icon` | `data:image/(png\|svg+xml\|webp\|jpeg);base64,…`, at most 65 536 characters |
| `translations` | optional, per app language `{ name?, description? }`; `release` copies them from the package's `application.json` |
| `minimumAutoByteus` | Optional release matching `^\d+\.\d+\.\d+(-[0-9A-Za-z.]+)?$`. This names the minimum release on cards, e.g. **Needs AutoByteus 1.5.16-beta.9+**. Missing or malformed values read as null. Only an entry needing a newer node exposes the minimum on its listing item. It never replaces the compatibility check below. |
| `requires` | what the application needs from AutoByteus: key → required value (text). Today `manifestVersion`, `frontendSdkContractVersion`, `backendDefinitionContractVersion`; the node knows the supported values from `@autobyteus/application-sdk-contracts`. Only exact matches run. A lower numeric requirement shows **Made for an older AutoByteus**. Unknown keys, higher values and other mismatches take priority and show **Needs a newer AutoByteus** (with the minimum when known). Neither offers Install, Update or Reinstall |
| `packageUrl` | an `https:` URL of the package file |
| `sha256` | lowercase hex SHA-256 of the package file |

Rules for the reader (`src/application-packages/listing/application-listing-entry.ts`): top-level and entry fields it
does not know are ignored; an entry that fails its reader is skipped with a warning naming its `id`
(`APPLICATIONS_LISTING_ENTRY_SKIPPED`); the first entry wins on a duplicate `id`; a missing `applications` array reads as
empty.

### C-2 The package file

A gzip tar whose root is an importable package root: exactly one folder under `applications/`
(`applications/<app id>/…`, valid by the bundle validation of [`applications.md`](./applications.md)), optionally plain
files at the root (the devkit writes a README). Only files and folders: no links, devices, absolute or `..` paths.
Nothing in it runs at install. At most 100 MiB (downloaded, or given by its path on the node). Produced by `autobyteus-app release`
(autobyteus-810), which archives the `pack` output as `dist/<id>-<version>.tar.gz` (version from `package.json`), checks
these rules, and prints the file's sha256 and a listing entry to complete.

## The node

Code: `src/application-packages/listing/` (the entry reader, the source, `ApplicationListingService`),
`src/application-packages/installers/application-package-archive-installer.ts` (bytes → a checked staged folder),
`src/application-packages/services/application-package-command-service.ts` (the lifecycle), `src/distribution/` (the
shared signed list, checked download, safe unpack and release versions), composed in
`src/compositions/application-packages-composition.ts`.

| Endpoint (owner credential only) | Does |
| --- | --- |
| GraphQL `applicationListing(refresh: Boolean!)` | `{ status: VERIFIED \| UNVERIFIED \| UNREACHABLE, items }`; item: `listingId, name, description, publisher, version` (null when the verified listing does not hold it), `icon, translations, minimumAutoByteus, needsNewerAutoByteus, madeForOlderAutoByteus, installedPackageId, installedVersion, updateAvailable, busy`. Items: every verified entry, plus every installed `LISTING` application the verified listing does not hold (its name from the record; they stay installed and removable) |
| GraphQL `installListedApplication(listingId)`, `updateListedApplication(listingId)`, `reinstallListedApplication(listingId)` | fetch the listing now and refuse unless it verifies; return the new view |
| GraphQL `applicationPackages`, `applicationPackageDetails(packageId)`, `reloadApplicationPackage(packageId)`, `removeApplicationPackage(packageId)` | the packages of this node (`sourceKind` `BUILT_IN`, `LOCAL_PATH`, `LISTING`, `FILE`; `fileName` for a file install), reload and remove |
| GraphQL `importApplicationPackage(input: { sourceKind: LOCAL_PATH, source, acceptUncheckedFile, replace })` | Install from a path on the node: `source` is the absolute path of an application folder (linked where it is) or of a `.tar.gz`/`.tgz` package file (at most 100 MiB, installed as a copy). `acceptUncheckedFile` is for a file; `replace` is for a file or a folder whose application is already installed. Both mean "no" when missing. There is no upload of a file and no install from a repository link |

Every operation refuses a phone credential with `NODE_ROUTE_NOT_PERMITTED`: none of them is on the phone list
(`phone-permissions.ts`; [`node_access_model.md`](../design/node_access_model.md), NA-7).

Error codes the client acts on: `APPLICATION_LISTING_NOT_VERIFIED`, `APPLICATION_NOT_LISTED`,
`APPLICATION_NEEDS_NEWER_AUTOBYTEUS`, `APPLICATION_ALREADY_INSTALLED`, `APPLICATION_NOT_INSTALLED`, `APPLICATION_BUSY`,
`APPLICATION_FILE_NOT_CHECKED`, `APPLICATION_PACKAGE_REFUSED` (every other refusal, with the reason: a path that cannot
be installed, a checksum that does not match, two applications in a file, a link, a version that is already installed,
a reload of a package folder that cannot be read).
In an install by path, two of them are questions and nothing is installed: `APPLICATION_FILE_NOT_CHECKED` (a package
file; send `acceptUncheckedFile`) and `APPLICATION_ALREADY_INSTALLED` with `extensions.application { packageId, name }`
(a package file of an installed application, or a folder that is installed already; send `replace`).

### Who does what

- `ApplicationListingService` asks the **listing questions**: a verified listing, an entry that exists, runs here
  (`runnabilityHere`, the rule the entry file owns) and, for Update, a listed version higher than the installed one.
  Reinstall requires the same installed and listed version. It replaces the package through Update's in-place command,
  never Remove, so even a damaged install keeps its secrets. The service builds the view from records and `isBusy`,
  but never touches folders or calls the
  catalog transition.
- `ApplicationPackageCommandService` decides **install state and how**: under the busy lock it answers
  `APPLICATION_BUSY`, `APPLICATION_ALREADY_INSTALLED` and `APPLICATION_NOT_INSTALLED` for a listing install and a file
  install alike, then stages, validates, commits through the one catalog transition owner and rolls back. It is the only
  caller of `ApplicationCatalogTransitionService` for packages (kinds `import`, `update`, `reload`, `remove`; `update`
  swaps the files under the same package ID, so the application keeps its identity, data and saved configuration; a
  failure swaps the previous files back). For an import it first has the path checked
  (`services/application-import-path.ts`: a folder, or a package file the node may read, or the refusal that says what
  is wrong with the path), then asks the file's questions; it reads the file only after they are answered. A folder that
  is installed already, found by its path (`findRegistryEntryByRootPath`), is the same question; agreed, it is a
  `reload` of that package.
- `ApplicationPackageArchiveInstaller` only turns bytes into a checked staged folder: SHA-256 against the entry (a
  listing install), safe unpack (files and folders only, inside the target), exactly one application, named like the
  entry's app part. It does not check the size: the 100 MiB limit is `downloadChecked`'s `maxBytes` for a listed package
  and the path check's for a file.
- `src/distribution/` holds what Extensions and the listing share, each with one owner: `SignedList`,
  `readSignedListSource` (the built-in or overriding url and public key, trimmed), `downloadChecked`,
  `unpackPackageArchive(bytes, targetDir)` (owns the temporary archive file for both installers) and
  `compareReleaseVersions`. The two `…-source.ts` files keep only their constants.

### Identity and registry records

A package ID is stable and never holds a version: `application-local:<encoded path>` (a folder), `application-listing:<listing ID>`,
`application-file:<application id>`. The registry (`<data>/application-packages/registry.json`) keeps one record per
package ID with a `sourceKind` of `LOCAL_PATH`, `LISTING` (with `listingId`, `name`, `version`) or `FILE` (with `fileName`).
AutoByteus owns the root folder of a `LISTING` or `FILE` record
(`<data>/application-packages/{listing/<publisher>/<app>,file/<app id>}`) and deletes it after a committed remove. A row
the registry cannot read is skipped with `APPLICATION_PACKAGE_RECORD_NOT_READ`. The same application installed two ways
is two installs, each with its own card or row.

### Behavior worth knowing

- **Fetches** (each bounded at 10 s, shared while one runs): when the Applications page opens, and at the start of
  Install, Update and Reinstall. Every other read uses the copy in memory. Installed applications work whatever the listing's state.
  Nothing is fetched at start.
- **Install from a file** has no signature: the node runs the package checks only (no checksum), after the owner's
  warning (`acceptUncheckedFile`). A second file of the same application replaces the first after the owner's
  confirmation (`replace`), keeping its identity, data and configuration. The path is one on the node, so for a node on
  another machine or in a container the file has to be there; the install is a copy, so the original may be moved or
  deleted afterwards.
- **Update, Reinstall and a replacing file install stop a running application first**, with its agents and teams; it
  starts again when the user enters it (see [Applications](./applications.md#package-source-presentation)). The web's
  Replace question of an install by path says so when the application runs.
- **Remove** removes the application's secrets from the vault and keeps its data; a folder install's folder is never
  changed.
- **Developer override:** `AUTOBYTEUS_APPLICATIONS_LISTING_URL` and `AUTOBYTEUS_APPLICATIONS_LISTING_PUBLIC_KEY` (a PEM),
  read once at start, point a node at a listing a developer signed with their own key, to test an entry before it is
  released. Whoever sets a node's environment already controls that computer, so this is no way around "only what
  AutoByteus signed".
- **Logs:** `APPLICATIONS_LISTING_UNREACHABLE`, `_UNVERIFIED`, `_UNREADABLE`, `_ENTRY_SKIPPED`; never the file's bytes.

## The repository and the release

`AutoByteus/autobyteus-applications` (public) holds `applications-listing.json`, `listing-public-key.pem`, the scripts
that check and sign the listing, and two workflows. A pull request adds an entry; its checks download each package and
prove its SHA-256, its layout (exactly one `applications/<id>/`, the id part of the entry's `id`, files and folders
only) and that the `requires` equal what the package's manifest and backend bundle declare. A maintainer then runs
**Release the listing**, which checks again, signs the list and replaces the two assets of the release `listing`. A merge
alone releases nothing. The repository's own README describes how a publisher adds an entry.

## Settings

The web section is described in [`applications.md`](../../../autobyteus-web/docs/applications.md#settings--applications).
