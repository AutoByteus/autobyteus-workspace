# Investigation Notes

## Investigation Meta

- Package identifier: `applications-catalog` (Task autobyteus-46)
- Request / ticket: autobyteus-46, Project `project_f34a9537-07d7-449a-b78f-16368f1aa619`
- Workspace root: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog`
- Repository mode: `Git`
- Task worktree / branch: `/home/autobyteus/workspace/.codex/worktrees/applications-catalog`, branch `autobyteus-46-applications-catalog`
- Resolved base remote / branch / revision: `origin/personal` at `5dd41fbd337f7377a02cbd43bd7e11c3730c39da` (fetched 2026-12-02)
- Finalization target remote / branch: `origin/personal`
- Bootstrap result: worktree created from the refreshed base; ticket folder `tickets/in-progress/applications-catalog/`
- Bootstrap blocker: None
- Current solution revision ID: `SR-005`
- Authorities read (requirements reading gate; file and date): `references/requirements-engineering.md`, `references/ticket-scope.md`, `references/finding-the-cause.md`, `references/handoff.md`, `references/project-documents.md` (2026-12-02); design gate: `references/architecture-design.md`, `references/design-principles.md`, `DESIGN.md`, data migration guideline §2 (2026-12-02)
- Investigation status: complete (requirements and architecture)

## Initial Request And Clarifications

- Original request: Task autobyteus-46 (Project Task Manager, at the autobyteus-36 designer's request, Ryan's direction of 2026-12-02): with Applications turned on, show a list of available applications "like the extensions"; the user installs from it; the list grows; each application lives in its own project. Proposal file: `framework-task-proposals-application-distribution.md` (Task B).
- Clarifications received: none yet.
- User-supplied facts and constraints: Lead Radar is not built in; it is the first entry. Paid apps, third-party catalogs, reviews and ratings out of scope. Signing keys and new organization repositories are owner actions (ask Ryan, never print a key).
- Initial ambiguity: catalog repository and key; reuse of the Extensions catalog code; no-internet behavior; where the list appears; what "version" and "publisher" mean for an application (the manifest has neither).

## Product And Domain Understanding

- Product area: Applications (installable app bundles with a UI page, a backend worker, optional agents/teams, setup and configuration) and Settings.
- Affected actors or systems: the node owner (desktop app), the node (server), the catalog maintainers (AutoByteus, releases on Ryan's word), application developers (own repositories, autobyteus-45).
- Existing user or operational purpose: installing applications today needs a local path or a public GitHub link.
- Relevant terminology: *application package* (a folder holding `applications/<id>/…`, the unit the node imports); *application* (one `applications/<id>/` bundle); *extension* (an AutoByteus-signed node capability, a different contract); *catalog* (the signed list).

## Source Log

| Date | Source Type | Exact Source / Command / Query | Why Consulted | Relevant Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-02 | Doc | `autobyteus-server-ts/docs/modules/extensions.md` | The model the user named | Signed catalog (`extensions-catalog.json` + `.sig`, Ed25519, key built in, release tag `catalog` of `AutoByteus/autobyteus-extensions`); entry = description + `packageUrl` + `sha256`; catalog fetched with 10 s bound when the page opens and at Install/Update, which refuse unless it verifies; states `verified`/`unverified`/`unreachable`; developer override env vars; owner-only | Reuse |
| 2026-12-02 | Code | `src/extensions/catalog/extension-catalog.ts`, `extension-catalog-source.ts` | Reuse question | Fetch + signature check + single-flight + parse are one class tied to `readExtensionCatalogEntry`; the source (URL, key, env override) is a separate small module | Design: generic signed-list fetcher with per-kind entry reader |
| 2026-12-02 | Code | `src/extensions/packages/extension-package-installer.ts` | Package check and safe unpack | Download (5 min bound), SHA-256 against entry, unpack with `tar` library refusing absolute/`..` paths, links and devices, layout check, staged dir + swap | Reuse the safe unpack |
| 2026-12-02 | Code | `src/application-packages/installers/github-application-package-installer.ts` | Today's GitHub import | Downloads the default branch archive of a public repo, extracts it with the system `tar` (no link filtering), installs the whole archive (every application inside, FW-003) under `<data>/application-packages/github/<key>`; no checksum; no install scripts | Catalog install must not take this path |
| 2026-12-02 | Code | `src/application-packages/services/application-package-command-service.ts` | Import/reload/remove ownership | Import (local, GitHub), reload, remove, each through `ApplicationCatalogTransitionService.runPackageTransition` with apply/rollback; remove deletes managed GitHub install after commit | Catalog install/update/remove fit as new command paths |
| 2026-12-02 | Code | `src/application-orchestration/services/application-catalog-transition-service.ts` | Update semantics | Transitions are serialized; affected apps are drained, staged, committed, readiness re-run, re-entered; on failure the source is rolled back and restaged; `remove` removes the configuration secrets of removed application IDs after commit | Update = a transition over the same package ID with file swap and rollback |
| 2026-12-02 | Code | `src/application-bundles/utils/application-bundle-identity.ts`, `src/application-storage/utils/application-storage-paths.ts` | Does data survive an update? | Canonical application ID = hex(packageId) + hex(local id); storage folder `<data>/applications/<storageKey(applicationId)>` (db, logs, runtime). Data, configuration rows, setup and secrets are keyed by that ID | Data survives an update only when the package ID stays the same across versions |
| 2026-12-02 | Code | `src/application-packages/stores/application-package-registry-store.ts`, `types.ts` | Persisted install record | `registry.json` array; `sourceKind` `LOCAL_PATH`/`GITHUB_REPOSITORY`; rows of any other kind are filtered on read and dropped on the next write | New kind needs reader support; an older AutoByteus would drop the row (downgrade) |
| 2026-12-02 | Code | `src/application-bundles/utils/application-manifest.ts` | Version/publisher in `application.json`? | Manifest v5 allows only `manifestVersion, id, name, description, icon, ui, backend, executionResourceSlots, agentTools, configurationFields`; unknown keys rejected | Version and publisher must live in the catalog entry, not the manifest |
| 2026-12-02 | Doc | `autobyteus-server-ts/docs/modules/applications.md` | Contract versions, removal rules | Manifest `5`, frontend SDK `6`, backend definition `7`; no dependency install or build at import; removal removes the app's vault secrets, keeps value rows and other platform state | Preserve; compatibility check per entry |
| 2026-12-02 | Code | `src/api/graphql/types/application-packages.ts`, `extensions.ts` | Access | Extensions resolvers call `requireOwner` (phones refused `NODE_ROUTE_NOT_PERMITTED`); application package import/reload/remove have no owner check | Catalog actions owner-only; existing gap → FU-001 |
| 2026-12-02 | Doc | `autobyteus-server-ts/docs/design/node_access_model.md` NA-7, NAS-08, NAS-43, NAS-56..59 | Access, page isolation | Phones reach GraphQL except owner actions; application pages already isolated from Studio APIs (autobyteus-39 merged) | The Task's autobyteus-39 concern is held on the base |
| 2026-12-02 | Code | `autobyteus-web/components/settings/ApplicationPackagesManager.vue`, `ExtensionsManager.vue`, `extensions/ExtensionCard.vue`, `pages/settings.vue`, `ApplicationsFeatureToggleCard.vue` | Where the list goes | Settings has `Application Packages` (list + path/link import, not gated by the capability) and `Extensions` (cards, catalog state banners, owner note, desktop only); the Applications toggle is in Server Settings → Basics | Place the list in Settings; reuse Extensions card patterns |
| 2026-12-02 | Doc | `autobyteus-web/docs/applications.md` | Capability gating | Applications visibility per bound node from `applicationsCapabilityStore`; server does not gate by capability | UI gating only |
| 2026-12-02 | Command | `gh repo view AutoByteus/autobyteus-extensions`; contents of `README.md`, `catalog.json`, `.github/workflows` | Catalog repository and release process | Public; `catalog.json` + `catalog-public-key.pem`; workflows `release-extension`, `release-catalog` (checks each package, signs with secret `EXTENSIONS_CATALOG_SIGNING_KEY`, replaces assets of release `catalog`), `check-signing-key`; "Nothing is released without the founder's word" | Decide repo/key (DEC-001) |
| 2026-12-02 | Command | `gh repo view AutoByteus/autobyteus-applications`, `AutoByteus/autobyteus-lead-radar` | Candidate repos | Neither exists | A new repo is an owner action |
| 2026-12-02 | Doc | `docs/custom-application-development.md` | Package an outside app produces | `autobyteus-app pack` writes `dist/importable-package/applications/<id>/…` (a folder, not an archive) | Catalog package = archive of that root; release tooling coordinates with autobyteus-45 |
| 2026-12-02 | Doc | `tickets/in-progress/lead-radar-application/` (other worktree), FW-003 | Origin of the Task | GitHub import installs every app in a repo | Install exactly one application per entry |

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Supported Trigger Or Governing Contract | Current Supported Product Behavior Path / Lifecycle | Current Outcome / Invariants | Evidence | Confidence / Unknown |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | Settings → Application Packages, path or GitHub link | User types a path or link → Import → package listed; its applications appear in Applications | No discovery of available applications; user must know the link; GitHub installs every app in the repo | `ApplicationPackagesManager.vue`, `application-package-command-service.ts` | High (Read) |
| BEH-002 | User | Applications page, card → setup → open | Installed app shows with setup page, configuration form, launch | Keyed by canonical application ID | `docs/applications.md` (web), `applications.md` (server) | High (Read) |
| BEH-003 | User | Settings → Application Packages → Remove | Transition removes package; vault secrets of its apps removed; data and value rows kept | Existing removal rule | `application-catalog-transition-service.ts`, `applications.md` | High (Read) |
| BEH-004 | User | Settings → Extensions | Signed catalog list with Install/Update/Remove, catalog state banners, owner-only | The model the user named | `extensions.md` | High (Read) |
| BEH-005 | System | Package import | Prebuilt files only; no dependency install, build or script at import | Import rule | `applications.md` "The platform does not install app dependencies or run app builds at import/start time" | High (Read) |
| BEH-006 | User | Browse/install from a catalog of applications | No current supported behavior | — | — | — |

## Relevant Codebase And Technical Facts

| Path / Component / Contract | Current Responsibility Or Behavior | Requirement Implication | Architecture Question / Design Implication |
| --- | --- | --- | --- |
| `src/extensions/catalog/*` | Signed list for extensions | Same trust mechanism wanted | Extract a kind-neutral signed-list fetcher; keep extension behavior unchanged |
| `src/extensions/packages/extension-package-installer.ts` | Checked download + safe unpack + swap | Install must verify against entry | Share download/checksum/safe-unpack |
| `src/application-packages/*` | Package registry, import, reload, remove | Catalog install/update/remove are new package lifecycle actions | New source kind with stable package ID per catalog entry |
| `application-catalog-transition-service.ts` | Serialized catalog transitions with rollback; secrets removal on remove | Update keeps app data; failed update keeps old version | Update as a transition with file swap + rollback |
| `application-bundle-identity.ts` | Canonical ID from package ID + local ID | Data continuity across update | Package ID must not include the version |
| `application-manifest.ts` | v5 manifest, unknown keys rejected | No version/publisher in manifest | Entry carries version, publisher, icon |
| `api/graphql/types/application-packages.ts` | No owner check | Catalog actions run code on the node | Owner check for new operations; FU-001 for old |

## Structural And Payload Surface Inventory

### Payload Or Content Surfaces

- Files, records, documents, catalogs: new `applications-catalog.json` + `.sig` (signed list); `registry.json` gains a new row kind; a released application package archive (`.tar.gz`).
- Existing readers, writers: `ApplicationPackageRegistryStore`; Extensions catalog reader (unchanged behavior).
- Evidence paths: above.

### Structural Surfaces

- New GraphQL operations (list, install, update, remove from the catalog), owner-only.
- Shared signed-list fetch and safe unpack between Extensions and Applications.
- Catalog repository workflow (outside this repository) to check and sign the applications catalog.

### Potential Structural Impacts To Investigate

- API: new GraphQL operations; new source kind enum value.
- Persistence: new registry row kind (additive); downgrade drops it (older reader filters unknown kinds).
- Security: new code-install path from the internet; signature + checksum + safe unpack + owner-only.
- Concurrency: transitions already serialized.
- Deployment: catalog release on Ryan's word; key choice (DEC-001).
- Confirmed absent: version field in manifest; catalog repo for applications; Lead Radar repo.

## Runtime, Probe, Or Reproduction Findings

| Method / Command | Scenario | Observation | Established | Requirement Implication | Artifact / Evidence Path |
| --- | --- | --- | --- | --- | --- |
| `gh repo view` ×3, `gh api …/contents` | Catalog repo state | Extensions repo exists with sign/check scripts and workflows; applications and lead-radar repos absent | Measured | DEC-001 | this log |

- Temporary diagnostics: None.
- Reproduction for implementation to start from: None (new behavior).

## Stakeholder And User Evidence

| Source / Actor | Need, Problem, Or Constraint | Evidence Strength | Requirement Implication | Open Question |
| --- | --- | --- | --- | --- |
| Ryan, 2026-12-02 (via autobyteus-36 designer, Task text) | List of available applications like Extensions, shown with Applications on; installs from it; grows; one project per app | Direct direction | UC-001..UC-004 | Catalog repo/key (DEC-001) |

## External Contracts, Standards, And Dependencies

| Contract / Dependency | Version / Authority | Relevant Behavior Or Constraint | Evidence | Unknown / Risk |
| --- | --- | --- | --- | --- |
| GitHub release assets | GitHub | Fixed-tag release download URLs, redirects followed | Extensions catalog works this way | GitHub availability |
| Ed25519 (Node `crypto.verify`) | Node 22 | Signature over exact bytes | `extension-catalog.ts` | None |
| Extension catalog contract §3 | frozen | Must not change for extensions | `extensions.md` | Shared code must keep it byte-for-byte |
| Application manifest v5, SDK 6, backend 7 | `applications.md` | Exact versions required | manifest parser | Future versions need a compatibility signal in the entry |

## Persisted Data And State Facts

- Affected stored subject: `<data>/application-packages/registry.json` (new row kind); new install folder for catalog packages; application data under `<data>/applications/<storageKey>` must survive update.
- Location and representative shape: `[{ packageId, rootPath, sourceKind, source, normalizedSource, managedInstallPath, createdAt, updatedAt }]`.
- Approximate volume: a handful of rows.
- Current readers and writers: `ApplicationPackageRegistryStore` only.
- Current unknown/extra-field behavior: unknown `sourceKind` rows filtered out and dropped on the next write; extra fields kept by spread on read but `normalizeRecord` spreads all fields, so extra fields survive a rewrite.
- Required semantics to preserve: existing rows untouched; application data/config/setup/secrets across update.
- Acceptable loss: none for installed apps; on a downgrade to an AutoByteus without this feature the catalog row is not understood (risk, recorded).
- Remaining evidence gap: none for requirements.

## Product Design Request Context

- Product Design request in the current input: `Not stated`.

## Product Design Findings

N/A — not requested.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related Requirement / AC IDs | Status | Approval Applicability / State |
| --- | --- | --- | --- | --- | --- | --- |
| `probes/listing-contract-prototype.mjs` (+ `-output.txt`) | Solution Designer | Contract validation prototype | C-1..C-3 | REQ-002..004, 006, 009, 016 | Done | Evidence, not behavior-defining |
| `/home/autobyteus/data/projects/project_f34a9537-07d7-449a-b78f-16368f1aa619/tasks/project_task_4721f2f1-8cdf-4d26-b551-dd8e08dbd18f/context/ctx_4ae050f3f9e7__framework-task-proposals-application-distribution.md` | autobyteus-36 Solution Designer | Proposal (Task B) | Direction input | all | Input | Not behavior-defining; requirements doc is canonical |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| RSK-001 | Risk | Downgrading AutoByteus drops catalog-installed package rows on the next registry write | Installed app would disappear from the list after downgrade (files and data remain) | Accepted: downgrade not a supported path; recorded | Open (accepted) |
| RSK-002 | Risk | Released application archive format must match what autobyteus-45 produces | Lead Radar's first entry | Contract defined here; tell autobyteus-36/-45 | Open |
| UNK-001 | Unknown | Catalog repo/key | Owner action vs reuse | DEC-001 (Ryan) | Open |

## Architecture Investigation Findings

| Date | Source / Command | Finding | Design implication |
| --- | --- | --- | --- |
| 2026-12-02 | `src/application-packages/services/application-package-registry-service.ts` 49–92 | Snapshot joins configured roots (setting `AUTOBYTEUS_APPLICATION_PACKAGE_ROOTS`) and registry records; entry `packageId` from the record | New kinds need only the record; FU-003 for the two stores |
| 2026-12-02 | `src/application-bundles/providers/file-application-bundle-provider.ts` 117–144, 443 | Discovery uses the snapshot entry's `packageId`; `validatePackageRoot(root, packageId)` validates a staged root before a transition | Stage → validate → transition |
| 2026-12-02 | `application-catalog-transition-service.ts` 23–29, 82–130 | `kind` only read for `remove`; apply/rollback/finalize hooks suffice for swap | Add `update` label; no new machinery |
| 2026-12-02 | `src/api/security/node-route-permissions.ts` 66–110 | REST owner actions listed by path | Upload route added there |
| 2026-12-02 | `rg requireOwner src/api/graphql` | Three local copies | One helper |
| 2026-12-02 | `autobyteus-application-devkit/src/development/studio-application-client.ts` 20–72 | Devkit imports `LOCAL_PATH` and reloads; sends no credential | Keep mutation shape; FU-002 |
| 2026-12-02 | `src/extensions/domain/extension-description.ts` 110–116 | `compareExtensionVersions` (x.y.z) | Move to `distribution/release-version.ts` |
| 2026-12-02 | `@autobyteus/application-sdk-contracts` `src/index.ts` 45–46; `APPLICATION_MANIFEST_VERSION` | Supported contract constants exist | `requires` check reads them |
| 2026-12-02 | `src/api/rest/upload-file.ts`, `extensions.ts` 57, `remote.ts` 73 | Body parsers per scope with `bodyLimit` | Octet-stream upload route with its own limit |
| 2026-12-02 | `tickets/done/autobyteus-657-extensions-release/founder-setup-extensions-repository.sh`, `check-signing-key.yml`, investigation notes | Proven founder setup path (repo, key, secret, check workflow; stub-validated) | Adapt for `autobyteus-applications` (S6, OA-001) |
| 2026-12-02 | `node probes/listing-contract-prototype.mjs` (Node 22, real `node:crypto`, `tar` 7.5.9) | Measured: signature/tamper, `requires` rule, checksum, safe extract, hostile symlink refused, version-independent storage keys | Contract C-1..C-3 validated; output `probes/listing-contract-prototype-output.txt` |
| 2026-12-02 (ARCH-REV-001, AR-004, confirmed) | `application-package-registry-store.ts` 63; `application-package-command-service.ts` 126, 170; `application-package-registry-service.ts` 66–73; `application-package-registry-entry-utils.ts` 56–60 | The released reader keeps only rows with `normalizedSource`; a GitHub install's root is also in the roots setting; a configured root with no record maps to a folder entry whose package ID is `application-local:<path>`, the same derivation the folder import uses (126) | A GitHub row not read is rediscovered as a folder install under a new package ID; on downgrade, folder installs keep their package ID (data attached) while `LISTING`/`FILE` rows are lost; design-spec Persisted Data and RSK-001 corrected |
| 2026-12-02 (ARCH-REV-001, AR-005) | `extension-package-installer.ts` 200–214 | Extension download has no size limit | `downloadChecked` `maxBytes` optional; Extensions pass none |

Temporary diagnostics: none. The prototype ran in `/tmp` and was deleted after copying the script and output into `probes/`.

## Requirement Implications

- Data survives update only if the package identity is stable across versions → REQ-006.
- The manifest cannot carry version/publisher → entry carries them (DEC-003).
- Catalog actions install code from the internet → owner-only, signature + checksum + safe unpack (REQ-004, REQ-010).
- The Extensions catalog already defines unreachable/unverified behavior → same for applications (DEC-002).

## Notes For Architecture Design

- Map SCN-001..SCN-006 to production paths.
- Verify: icon delivery before install; compatibility signal; update transition with swap/rollback; secrets removal on catalog Remove reuses the transition's `remove` kind; GraphQL schema additions; web store and section layout; catalog repo workflow changes (DEC-001 outcome).
