# Investigation Notes: autobyteus-816

- Authorities read: solution-designer SKILL.md; references requirements-engineering.md, ticket-scope.md, design-principles.md (path, task size and risk); AutoByteus DESIGN.md, TESTING.md (module cycles, machine load); `docs/design-cases.md` (Case 45); Proofline RELEASE.md, DESIGN.md (D-09), TESTING.md.
- Bootstrap:
  - AutoByteus worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-816-installed-apps-contract-cut`, branch `codex/autobyteus-816-installed-apps-contract-cut`, from `origin/personal` `fea66302fa` (fetched 2026-12-13). Finalization target: `personal`.
  - Proofline clone `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-816-proofline`, `main` `c61d41b` (v0.2.2). Finalization target: `main`.
- Direction: Task autobyteus-816 (PM, for the founder). Founder, 2026-12-13: "the task here now is to fix both applications … you are the solution designer so you dont have to ask project task manager for the solution."

## Evidence (all read from code at `fea66302fa` unless stated)

| # | Source | Observation |
| --- | --- | --- |
| E-1 | `autobyteus-application-sdk-contracts/src/index.ts:51` | Host frontend contract `"7"` since 0.4.0 / beta.7 |
| E-2 | `application-bundles/utils/application-manifest.ts:215-229` | A manifest whose `manifestVersion` or `ui.frontendSdkContractVersion` differs is refused with `ApplicationManifestParseError` (text only, no kind) |
| E-3 | `application-bundles/providers/file-application-bundle-provider.ts:177-245`, `createDiagnostic` :136-149 | A refused application becomes a diagnostic (`applicationId`, `localApplicationId`, `packageId`, paths, `message`) and no record. Its name is lost |
| E-4 | `application-bundles/services/application-bundle-service.ts:140-160` | `listApplications` returns records only; `listDiagnostics` exists, and no GraphQL or UI reads it |
| E-5 | `autobyteus-web/pages/applications/index.vue:80-81` | Installed = catalog. Available = listing items with `installedPackageId === null`. A refused listing app with a record is in neither, so no Update button. The operator saw this on the founder's desktop: "All applications are installed." and no cards |
| E-6 | `MobileApplicationsScreen.vue` empty state | "No applications on <node>. Install them from AutoByteus on your computer." (the founder's screenshot) |
| E-7 | `application-packages/listing/application-listing-service.ts:53-63, 95-133` | The listing view is built from package records. For an installed listing app it gives `installedPackageId`, `installedVersion`, `version`, `updateAvailable` and `needsNewerAutoByteus`, refused or not. Owner-only (`application-listing.ts:65 requireOwner`) |
| E-8 | `application-package-command-service.ts:146-158, 193-210` | Listing Update keeps the package id `application-listing:<id>`: "data, setup, configuration and secrets stay" |
| E-9 | `application-catalog-transition-service.ts:110-162` | The transition reads the package's invalid applications (`oldInvalidApplicationIds`). "An invalid application is not gone", so its secrets are kept |
| E-10 | `application-storage/stores/application-folder-store.ts:33-70`, `application-bundle-identity.ts:43` | App data folder keyed by the application id = (package id, local id). A file install of the same app gets another package id and so an empty folder |
| E-11 | `application-listing-source.ts:8-34` | A test listing: `AUTOBYTEUS_APPLICATIONS_LISTING_URL` and `…_PUBLIC_KEY`, read at startup |
| E-12 | GraphQL `updateListedApplication(listingId)` (`application-listing.ts:79-81`) | The manual update path, owner only |
| E-13 | Proofline `c61d41b`: `package.json`, `application.json`, `src/` | SDK `^0.1.2`, contract `"6"`, manifest 5. The backend uses only `defineApplication`, the page only `startApplication`; no agent events. No storage, no migrations: kept state = configuration fields (model; Nebius and NCBI keys as vault secrets). D-09: no run log |
| E-14 | `docs/custom-application-development.md` compatibility table | 0.1.2 → contract 6; 0.4.1 → contract 7, minimum beta.9. "Upgrading from 6 to 7": set `"7"`, rebuild, validate, reinstall; treat `ERROR` as a turn end (Proofline handles no agent events) |
| E-16 | `application-listing-service.ts:52-61`, `SignedList.current()` | The listing's verified copy is in memory after any fetch (`view(true)`, install, update); `current()` reads it without the network. The listing knows each entry's version. So a refused listing app's newer version can be named without the owner-only listing view (SR-007) |
| E-17 | `application-listing-entry.ts:16-31, 103-105` | A listing entry says what it `requires` (manifest, frontend and backend contract numbers), not which AutoByteus version. The reader ignores unknown fields, so an optional `minimumAutoByteus` could be added to the listing later. A new field in an app's own `application.json` is refused by older nodes (`rejectUnknownFields`), the same break as this ticket. The desktop's updater knows its own version and the newest AutoByteus (`appUpdateStore.currentVersion`, `availableVersion`); `GET /rest/node-update` reports a node's version |
| E-18 | `application-catalog-transition-service.ts:156-178` | Remove makes the app "gone": its configuration secrets, link trust and computers are deleted. So "Remove, then install again" loses the app's keys. Update in place (`updateListedPackage`, same package id) keeps them, because "an invalid application is not gone" |
| E-19 | `application-listing-service.ts:72-80`; `application-package-command-service.ts:146-186` | `update(listingId)` refuses when the listed version is not higher ("already up to date"). `updateListedPackage` itself has no version rule: it replaces the package in place, keeping the package id. A file install with `replace` uses kind `update` under the same `application-file:<id>` package id, so "install its file again" keeps data and keys too |
| E-15 | 789 SDK history | Contract 7 changed turn ends (`ERROR` ends a failed turn) and added tool events; the 6-era frontend SDK validator does not skip unknown event types. Basis for DEC-001 |

## Unknowns

- U-1: the transition over a refused package in practice. The code handles it (E-9); API/E2E proves it (AC-002, AC-003).
- U-2: Proofline on SDK 0.4.1. Implementation builds, validates and tests; devkit config differences are possible.
- U-3: a Nebius key in the test vault for Proofline's live dossier (ASM-002).

## Supplement inventory

None.
