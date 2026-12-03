# Implementation Revision Record

Task autobyteus-46 (applications listing). The current code and `implementation-handoff.md` are authoritative; this record locates the baseline and each later delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `design-spec.md` at SR-004, architecture review ARCH-REV-002 Pass (steps S1–S7) | N/A | `Initial Baseline` | `SR-004`, `ARCH-REV-001`, `ARCH-REV-002`; `CRR-*` / `API-REV-*` / `DR-*`: `N/A` | S1–S7 built from the SR-004 design (commits `f3e6d9fc7b`…`8f5eef3dc8` (S1 `f3e6d9fc7b`, S2 `f2c4fa39ba`, S3 `2cb2ef7273`, S4 `cbbcd7656d`, S5 `4427a214e6`, built-server e2e `bf6279d066`, browser probe `6ac440c1a4`, S6 `f581107fa6`, S7 `8f5eef3dc8`)); never handed to code review: ARCH-REV-003 withdrew the pass before the handoff |
| IR-002 | Architecture Reviewer, `design-review-report.md`, ARCH-REV-003 (withdrawal) and ARCH-REV-004 (Pass) on `design-spec.md` SR-005 | AR-006, AR-007, AR-008, AR-009 (Medium/Low, single owners); AR-010 (Low, wording only) | `Design Impact` (answered by the Solution Designer's SR-005; this entry is the implementation of it) | `SR-005`, `ARCH-REV-003`, `ARCH-REV-004`; `CRR-*` / `API-REV-*` / `DR-*`: `N/A` | One owner per decision; checks rerun for the reached code; handed to code review |
| IR-003 | Code Reviewer, `code-review-report.md`, CRR-001 (Fail), round 1 | CR-001, CR-002 (Low, Local Fix); CR-003 (Requirement Gap, decided by SR-006: no code change); OA-001 (open, waits for the key) | `Local Fix` | `SR-006`, `CRR-001`; `ARCH-REV-*` / `API-REV-*` / `DR-*`: `N/A` | The file install's owner refusal is decided from the gate's HTTP status; the packages composition takes the listing source and fetch as required inputs; handed to the targeted delta review |
| IR-004 | Code Reviewer, `code-review-report.md`, CRR-002 (Blocked on OA-001), round 2; Solution Designer messages of 2026-12-03 | OA-001 | `Local Fix` | `CRR-002`; `SR-*` (the Solution Designer's OA-001 notes, no revision of intent); `ARCH-REV-*` / `API-REV-*` / `DR-*`: `N/A` | The listing's public key is built in with its test; the founder setup runs in the team's environment; the Secret Gate passes; handed to the delta review of that change |
| IR-005 | Code Reviewer, `code-review-report.md`, CRR-004 (Fail), round 4: failure origin of API/E2E F-1 (`api-e2e-execution-coverage-report.md`, API-REV-001) | CR-004 (Medium, Local Fix); F-1 (BRW-01a) | `Local Fix` | `CRR-004`, `API-REV-001`; `SR-*` / `ARCH-REV-*` / `DR-*`: `N/A` | An installed card has Open (goes to the application's page); the catalog entry carries its package id; handed to the targeted source review of CR-004 |
| IR-006 | Code Reviewer, `code-review-report.md`, CRR-005 (Fail), round 5: targeted review of IR-005 (CR-004 resolved) | CR-005 (Low, Local Fix) | `Local Fix` | `CRR-005`; `SR-*` / `ARCH-REV-*` / `API-REV-*` / `DR-*`: `N/A` | `generated/graphql.ts` regenerated for the `packageId` move; the repository's generated-types test passes; handed back to the review |
| IR-007 | Delivery Engineer, `delivery-revision-record.md`, DR-001 (post-integration check failed after the base merge `e1434a8883`) | the base's test-runtime API (autobyteus-623) broke the E2E harness: `resolveTestDatabaseLocation is not a function` (DEL-02, DEL-12/13/14) | `Local Fix` (test code and probes only) | `DR-001`; `CRR-006` (Pass of IR-006, before the merge); `SR-*` / `ARCH-REV-*` / `API-REV-*`: `N/A` | the harness and the probes use `testRuntimeDatabase` and `removeOwnedTestRuntime(runtimeRoot)`; E2E files, probe and typecheck rerun; handed back through the route the package is on |

## Revision Entries

### IR-001 — The signed application listing, Install from a file, and the owner-only package operations (baseline)

- Triggering role, report path, and round: Solution Designer, `design-spec.md` (SR-004) with the Architecture Review Pass ARCH-REV-002; the first implementation round.
- Triggering finding IDs: `N/A`
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: superseded by IR-002 where IR-002 changes it; otherwise the same code.
- Related solution revision IDs: `SR-004` (SR-002 requirements approved by Ryan)
- Related architecture-review revision IDs: `ARCH-REV-001`, `ARCH-REV-002`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline is recorded: it is the first complete build of the design's steps S1–S7; IR-002 changed it before any reviewer read it, so the reviewer reads the result of both together.
- Approved behavior or requirement IDs affected: BEH-001…BEH-007; REQ-001…REQ-016; AC-001…AC-015 (see the trace in `implementation-handoff.md`).
- Implementation delta:
  - S1 `src/distribution/` (signed list, checked download, safe unpack, release versions) extracted from Extensions; Extensions use it with their tests unchanged.
  - S2 listing entry reader and listing source; registry record kinds `LOCAL_PATH`/`LISTING`/`FILE`, the GitHub import removed.
  - S3 archive installer and command service: listing install and update (`update` transition kind), file install with replace, busy set, remove cleanup by kind.
  - S4 GraphQL `applicationListing`, `installListedApplication`, `updateListedApplication`, the owner gate (`requireOwner`, one helper) on every package and listing operation, `POST /rest/application-package-files` as an owner action.
  - S5 web Settings → Applications (`ApplicationsManager`, card, self-install panel, remove dialog, two stores, REST client), localization.
  - S6 the applications repository content, signing and check scripts, workflows, founder setup script (in the ticket folder; Ryan runs the setup).
  - S7 docs (`application_listing.md`, applications, extensions, node access model NAS-60/61, web docs, custom application guide, GLOSSARY, DESIGN rule 9 exception).
- Changed files or areas: the list under "Key Files Or Areas" in `implementation-handoff.md`.
- Local validation and result: see the Checks Run table; IR-001's own runs (IMP-01…IMP-05, commits `6ac440c1a4`/`f581107fa6`) are kept in `evidence/` but IMP-06…IMP-16 supersede them for the code IR-002 reached.
- Next recipient or routing: held for the architecture review that followed (ARCH-REV-003 withdrew the pass).
- Remaining limitations or risks: the built-in listing public key is not in yet (OA-001).

### IR-002 — SR-005: one owner for install state, for the source rule, for the size limit and for the temporary archive file

- Triggering role, report path, and round: Architecture Reviewer, `design-review-report.md` and `architecture-review-revision-record.md`, ARCH-REV-003 (withdrew the ARCH-REV-002 pass; AR-006 and AR-007 Medium) and ARCH-REV-004 (Pass on SR-005; commit `5cd07e9c64`, wording commit `d35a121110`).
- Triggering finding IDs: AR-006, AR-007, AR-008, AR-009, AR-010
- Classification: `Design Impact` (answered upstream by SR-005; implemented here)
- Prior authoritative result: IR-001 (the listing service also decided installed or not, busy or not; two copies of the source rule; the size limit checked in three places; two installers each handling a temporary archive file)
- Current authoritative result: the listing service asks only the listing questions; the command service is the one place that decides install state under the busy lock, for listing installs and file installs alike; one `readSignedListSource`; the size limit lives in `downloadChecked` (`maxBytes`) and the route's `bodyLimit`; `unpackPackageArchive(bytes, targetDir)` owns its temporary file.
- Related solution revision IDs: `SR-005`
- Related architecture-review revision IDs: `ARCH-REV-003`, `ARCH-REV-004`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this implementation revision is recorded: the reviewer asked for single owners before code review; the code, the tests and the module doc had to change together.
- Approved behavior or requirement IDs affected: REQ-004 (checks on every install), REQ-006 (Update), REQ-009 (runs here), REQ-010 (owner actions), REQ-012 (Extensions unchanged), REQ-013 (override), REQ-014 (one action at a time); BEH-005, BEH-006, BEH-007; AC-003, AC-004, AC-012, AC-013. No behavior the owner sees changed.
- Implementation delta:
  - AR-006: `ApplicationListingService.update()` no longer answers `APPLICATION_NOT_INSTALLED` or looks at busy; it asks verified → listed → `isRunnableHere` → for Update a higher version than the record's → `commands.updateListedPackage(entry)`. `install()` goes straight to `commands.installListedPackage(entry)`. `ApplicationPackageCommandService` answers `APPLICATION_BUSY`, `APPLICATION_ALREADY_INSTALLED`, `APPLICATION_NOT_INSTALLED` under `withBusy` (it already did for both install kinds; the listing service's copies were removed).
  - AR-007: new `src/distribution/signed-list-source.ts` with `readSignedListSource(env, { url, publicKeyPem, urlVariable, publicKeyVariable })`; `extension-catalog-source.ts` and `application-listing-source.ts` keep only constants and one call; `SignedListConfig` extends `SignedListSource`; the two compositions and the test publisher use `SignedListSource`.
  - AR-008: `stage()` in `application-package-archive-installer.ts` no longer checks size; `downloadChecked(maxBytes)` (listing) and the route's `bodyLimit` with its 413 answer (file) are the two owners.
  - AR-009: `unpackPackageArchive(bytes, targetDir)` writes `<targetDir>.tar.gz`, extracts, deletes it in `finally`; the archive installer and `extension-package-installer.ts` pass bytes and no longer handle the file.
  - AR-010: wording only; nothing in code.
  - Also in this round: the contract table's NAS-60 and NAS-61 (added by the S7 docs) are named in the owner-gate tests (an architecture test requires every scenario in a test name); the demo operation list `autobyteus-web/demo/graphql/unreachable-operations.json` is committed (four listing operations added, the stale `GetApplicationPackageDetails` removed).
- Changed files or areas: `autobyteus-server-ts/src/distribution/{signed-list-source,signed-list,package-archive}.ts`; `src/extensions/catalog/extension-catalog-source.ts`; `src/extensions/packages/extension-package-installer.ts`; `src/application-packages/{installers/application-package-archive-installer,listing/application-listing-service,listing/application-listing-source,services/application-package-command-service}.ts`; `src/compositions/{application-packages,extensions}-composition.ts`; tests `tests/unit/{distribution,application-packages,api}/…` and `tests/helpers/application-listing-publisher.ts`; `autobyteus-server-ts/docs/modules/application_listing.md` ("Who does what"); `autobyteus-web/demo/graphql/unreachable-operations.json`. Commits `406726eca5`, `d475aff472`.
- Local validation and result: IMP-06…IMP-16 in `implementation-handoff.md`. Typechecks at their baselines, whole unit suite with only the pre-existing failures (plus one test-naming gap found and fixed), the application end-to-end files and the browser probe pass, nine mutation checks are caught.
- Next recipient or routing: Code Reviewer (task_size `Large`, architectural_risk `High`).
- Remaining limitations or risks: OA-001 (built-in public key still empty until Ryan runs the founder setup); FU-002…FU-005 are outside this ticket.

### IR-003 — CRR-001 Local Fixes: the file install's owner refusal, and the packages composition's inputs

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` and `code-review-revision-record.md`, CRR-001, round 1 (reviewed code `d475aff472`).
- Triggering finding IDs: CR-001, CR-002 (Local Fix). CR-003 (Requirement Gap) was answered by the Solution Designer's SR-006 (commit `f13ce93855`): the "Install it yourself" rows show no version; the requirements now say what the code renders, so no code or docs change. OA-001 (the empty built-in key) is not part of this round: the key comes from the Solution Designer after Ryan's setup.
- Classification: `Local Fix`
- Prior authoritative result: IR-002 (code `406726eca5`, `d475aff472`)
- Current authoritative result: a gate refusal of the file upload (401 `NODE_CREDENTIAL_REQUIRED`/`_INVALID`, 403 `NODE_ROUTE_NOT_PERMITTED`/`_REVOKED`) sets `packages.notOwner`, so the section shows its owner note; `composeApplicationPackages` has no optional or fallback input.
- Related solution revision IDs: `SR-006` (and SR-005, unchanged)
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this implementation revision is recorded: two Low findings of the source review; both are implementation-owned.
- Approved behavior or requirement IDs affected: REQ-010 (owner actions, what the owner sees when refused); REQ-016 (file install). DESIGN.md rule 11 and Principle 16 for CR-002. No behavior the owner sees changes except that the refusal note now appears for the upload as it already did for the other operations.
- Implementation delta:
  - CR-001, kept (not removed): the branch is reachable (an owner credential revoked or invalid while the page is open; a window without an owner credential for that node). `ApplicationPackageFileError` now keeps the HTTP `status` of the node's answer (null when the node was not reached); `isOwnerRefusal` (`utils/ownerRefusal.ts`, the one rule the GraphQL stores already use) also reads that `status` (401 or 403); `installFile` in `applicationPackagesStore.ts` uses `isOwnerRefusal(err)` instead of comparing `err.code` with `HTTP_401`/`HTTP_403`, which a gate answer (it always sends `{ error, code, message }`) never produced. The store spec now feeds the four codes and statuses the gate really sends (and checks that a package refusal, a busy application and an unreachable node are not owner refusals); the client spec checks the code from the gate's body and the kept status; a new `ownerRefusal.spec.ts` covers the shared rule.
  - CR-002: `composeApplicationPackages` takes `listingSource` and `fetch` as required inputs (no `?? readApplicationListingSource()` / `?? globalThis.fetch`); the new `composeNodeApplicationPackages` supplies `readApplicationListingSource()` and `globalThis.fetch`, as `composeNodeExtensions` does for Extensions; `build-studio-server.ts` calls it (one name changed in the import and the call; file stays at 497 effective lines). The composition test passes a source and fetch to the first and checks that the node variant reads the environment's address and key once and fails closed without a key.
- Changed files or areas: `autobyteus-web/services/applications/applicationPackageFileClient.ts`, `autobyteus-web/utils/ownerRefusal.ts`, `autobyteus-web/stores/applicationPackagesStore.ts`; specs `services/applications/__tests__/applicationPackageFileClient.spec.ts`, `stores/__tests__/applicationPackagesStore.spec.ts`, `utils/__tests__/ownerRefusal.spec.ts` (new); `autobyteus-server-ts/src/compositions/{application-packages-composition,build-studio-server}.ts`, `tests/unit/compositions/application-packages-composition.test.ts`; one `ApplicationsManager` spec case for the package store's `notOwner`. Commits `6114ffe9ae` and `94ca435779`.
- Local validation and result: IMP-19…IMP-30 in `implementation-handoff.md`: both typechecks at their baselines, the focused web specs (50) and the server unit set (203) pass, four mutation checks are caught (MUT-10…MUT-13), the built-server application E2E files and the browser probe pass, and the whole web, E2E and integration suites were rerun. The whole web suite has one failure, `projectRunsStore.spec.ts`, which fails the same way on the base commit's web tree (FU-007, sent to the Solution Designer); the whole E2E suite has the four files that fail on the base (FU-005).
- Next recipient or routing: Code Reviewer, Targeted Delta Review of CR-001 and CR-002 (OA-001 and CR-003's outcome ride along; no code change for CR-003).
- Remaining limitations or risks: OA-001 (the built-in key is still empty; the key and its valid-Ed25519 test follow on the Solution Designer's message). Process note: my first mutation run of this round restored the web sources from git before the fix was committed and removed it; I re-applied the fix, committed it, and ran the mutations on the committed code (IMP-26 says so).

### IR-004 — OA-001: the applications repository exists and its listing key is built in

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` / `code-review-revision-record.md`, CRR-002 (Blocked on OA-001 only); the Solution Designer's messages of 2026-12-03 (adapt the founder setup so it runs it itself; then the public key and the Secret Gate finding).
- Triggering finding IDs: OA-001
- Classification: `Local Fix`
- Prior authoritative result: IR-003 (code `6114ffe9ae`, `94ca435779`), reviewed; the built-in key was `""`.
- Current authoritative result: `APPLICATIONS_LISTING_PUBLIC_KEY_PEM` is the key of `AutoByteus/autobyteus-applications` (fingerprint SHA256:691c15d1…bd36).
- Related solution revision IDs: `SR-006` (unchanged); the 2026-12-03 notes in `solution-revision-record.md`
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `CRR-002`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this implementation revision is recorded: the last open item of the source review; the key exists since the Solution Designer's setup run.
- Approved behavior or requirement IDs affected: BEH-006; REQ-002, REQ-013; AC-012 (a node now verifies the real listing with a built-in key once it is released).
- Implementation delta:
  - `application-listing-source.ts`: the PEM constant and its provenance comment; `application-listing-entry.test.ts`: one case (Ed25519, the recorded fingerprint, not the Extensions' key).
  - Ticket folder, `founder-setup-applications-repository.sh` (`3b6e586f66`, run by the Solution Designer): the workspace repository is found from the ticket folder; `--local-repo`; the https origin accepted next to SSH, still only `AutoByteus/autobyteus-applications` (a token in the address is not printed); the key folder is checked against the derived paths; an existing local folder is used only if empty or this repository; the new repository takes the workspace repository's commit identity where git has no global one. The last two are beyond the request: without the identity the script could not commit here, and `--local-repo` could otherwise publish an unrelated folder. Key creation, secret by stdin, the GitHub check and what is printed are unchanged. `probes/founder-setup-stub-validation.sh` rewritten for the Mac, team-environment and superproject layouts.
  - `.gitleaks.toml`: the made-up token the probe's first version held (and IMP-31's redacted quote of it), limited to those two files in commits `3b6e586f66` and `fcbe8db4ef`; the public key's fingerprint, that exact value, generic rule only. The probe now builds that URL at run time.
- Changed files or areas: `autobyteus-server-ts/src/application-packages/listing/application-listing-source.ts`, `autobyteus-server-ts/tests/unit/application-packages/application-listing-entry.test.ts`, `.gitleaks.toml`, the ticket's script and probe. Commits `3b6e586f66`, `1c296cbb7b`, `0d5a69ced4`.
- Local validation and result: IMP-31…IMP-39 in `implementation-handoff.md`: server typecheck at its baseline, build, 204 unit tests, the focused built-server E2E (only the two base failures), the published repository matches the built constant, the Secret Gate passes.
- Next recipient or routing: Code Reviewer, delta review of this change (CRR-002).
- Remaining limitations or risks: no node has verified a real signed listing (no release until OA-002); `origin/personal` is 173 commits ahead and not merged (six files changed on both sides).

### IR-005 — CR-004: an installed application's card has Open

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` ("Round 4"), CRR-004, the failure-origin review of API/E2E finding F-1 (BRW-01a, `api-e2e-execution-coverage-report.md`, `api-e2e-revision-record.md` API-REV-001); report commit `3031bfddf8`.
- Triggering finding IDs: CR-004 (F-1)
- Classification: `Local Fix`
- Prior authoritative result: IR-004 (code `1c296cbb7b`, `0d5a69ced4`; CRR-003 Pass): an installed card offered only Remove (and Update).
- Current authoritative result: an installed card offers Open, plus Update when one is available and Remove; Open goes to `/applications/<id>`.
- Related solution revision IDs: `SR-006` (requirements unchanged; REQ-001's card actions already include Open)
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `CRR-004` (and `CRR-003`, whose Pass covers everything else)
- Related API/E2E revision IDs: `API-REV-001`
- Related delivery revision IDs: `N/A`
- Why this implementation revision is recorded: an in-scope Must requirement (REQ-001 "Open", SCN-001 "installed → Open/setup", AC-006 "installed applications open normally") failed on a rendered surface; my rendered-result check had said "installed with Open" and the screenshots showed none.
- Approved behavior or requirement IDs affected: REQ-001, SCN-001, AC-006, BEH-002. No server, contract, listing or install behavior changed.
- Implementation delta:
  - `ApplicationListingCard.vue`: an Open button for every installed card (listed or record-only, any listing status), in the action slot beside Update; primary when it is the card's one action, a gray outline when Update is available. It calls `navigateTo('/applications/<encodeURIComponent(id)>')` for the application `catalog.applicationIdOfPackage(item.installedPackageId)` finds, and is disabled while the card works (this window's request or another window's, `item.busy`) or the catalog does not hold the application. en and zh-CN strings `applicationsSettings.card.open` (Open, 打开).
  - `applicationStore.ts`: `ApplicationCatalogEntry.packageId` (the list query now selects it, `ApplicationCatalogFields`; the server's `listApplications` already returned it), `applicationIdOfPackage(packageId)`. The reviewer's text said the catalog already held the package id; it held it only in the detail record, so the list query had to select it. `ApplicationDetailRecord` keeps it in one place: I removed `technicalDetails.packageId` (and its fragment line) and moved the two reads, `ApplicationShell.vue` (technical details row) and `ApplicationSurface.vue` (the iframe bootstrap envelope), to `application.packageId`; their specs assert the same values.
  - `ApplicationsManager.vue`: reads the catalog (forced, an error leaves Open disabled) when the section opens, so an install made in another window shows; this window's own Install, Update and Remove already refresh it.
  - Specs: `ApplicationListingCard.spec.ts` (+6 cases: Open goes to the page with an encoded id, none when not installed, beside Update, record-only and unreachable, waits for the catalog and for another package's entry, waits while busy), `applicationStore.spec.ts` (+1: the lookup; list entries carry `packageId`), `ApplicationsManager.spec.ts` (the catalog read, and Open on the unreachable-listing card), fixtures of `ApplicationCard`, `ApplicationShell`, `ApplicationSurface` specs. Doc `autobyteus-web/docs/applications.md` (catalog entry fields; card actions).
- Changed files or areas: `autobyteus-web/components/settings/{ApplicationsManager.vue,applications/ApplicationListingCard.vue}`, `components/applications/{ApplicationShell,ApplicationSurface}.vue`, `stores/applicationStore.ts`, `graphql/queries/applicationQueries.ts`, `localization/messages/{en,zh-CN}/applicationsSettings.ts`, their specs, `docs/applications.md`. Commit `3cd635773a` (code and specs), `150a6dfd44` (docs, evidence), `a1310599c1` (evidence).
- Local validation and result: IMP-40…IMP-45 in `implementation-handoff.md`: web typecheck at its baseline (an intermediate run failed on two fixtures and was fixed), 616 focused tests then the whole web suite (one failure, FU-007, also on the base), seven mutation checks (six by the specs, the list query's `packageId` only on a real node), the browser probe with a click step passes every check, guards and the demo build pass, the Secret Gate passes. A first run of that probe failed only its console check, because my added step left the setup page while its requests ran; waiting for the network to be idle fixed the step, not the product.
- Next recipient or routing: Code Reviewer, targeted source review of CR-004; then API/E2E reruns BRW-01a and DSK-02 on the rebuild (the handoff's coverage hints say what the click step adds).
- Remaining limitations or risks: Open is disabled with no explanation while the catalog does not hold the application; an install in another window shows after the section is reopened; the real Electron desktop is API/E2E's DSK-02.

### IR-006 — CR-005: regenerate `autobyteus-web/generated/graphql.ts`

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` ("Round 5"), CRR-005, the targeted review of IR-005; report commits `fb84674cfc`, `3cc7eeb1aa`.
- Triggering finding IDs: CR-005 (Low)
- Classification: `Local Fix`
- Prior authoritative result: IR-005 (code `3cd635773a`): `packageId` is in `ApplicationCatalogFields`, not in `ApplicationTechnicalDetailsFields`; the committed generated types still had it the old way, so `autobyteus-server-ts/tests/architecture/web-generated-graphql-current.test.ts` failed.
- Current authoritative result: the committed generated types equal what the web codegen prints for the current server schema.
- Related solution revision IDs: `N/A` (SR-006 unchanged)
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `CRR-005` (CR-004 resolved there)
- Related API/E2E revision IDs: `N/A` (API-REV-001 stands; the rerun of BRW-01a / DSK-02 follows the review)
- Related delivery revision IDs: `N/A`
- Why this implementation revision is recorded: a repository check I had not run caught that my round-4 change left a committed generated file stale.
- Approved behavior or requirement IDs affected: none (no behavior or source changed); REQ-007 / AC-009 of autobyteus-345 (the generated-types test) is satisfied again.
- Implementation delta: `pnpm -C autobyteus-web codegen:local` (builds the server, prints its schema, regenerates), six lines of `autobyteus-web/generated/graphql.ts`: `packageId` is now in `ApplicationCatalogFieldsFragment`, `ApplicationDetailFieldsFragment`, `ListApplicationsQuery`, `GetApplicationByIdQuery` and the catalog document, and gone from `ApplicationTechnicalDetailsFieldsFragment` and its document copy. The diff equals the reviewer's `evidence/CRR-005-review/generated-graphql-diff.txt`. No other file.
- Changed files or areas: `autobyteus-web/generated/graphql.ts`. Commit `3c29decadd`.
- Local validation and result: IMP-46 (the architecture test and `codegen:check`: pass), IMP-47 (typecheck at its baseline), IMP-48 (licensing, Secret Gate over 55 commits, hygiene: pass). The pnpm shim on PATH is needed because the test spawns `pnpm`.
- Next recipient or routing: Code Reviewer (short check: rerun the test, read the diff); then API/E2E (BRW-01a, DSK-02).
- Remaining limitations or risks: TESTING.md's "GraphQL operations" row does not name the generated-types check; the reviewer passes that on to API/E2E, who own TESTING.md.

### IR-007 — DR-001: the harness and probes use the base's test-runtime API

- Triggering role, report path, and round: Delivery Engineer, `delivery-revision-record.md` DR-001 (its evidence DEL-02, DEL-12, DEL-13, DEL-14), after the base merge `e1434a8883` (`origin/personal` `d05a365fff`); delivery head `f22c758b08`.
- Triggering finding IDs: DR-001 (post-integration E2E failure)
- Classification: `Local Fix` (test code and probes only; no source file of the ticket and no behavior changed)
- Prior authoritative result: IR-006 (code `3c29decadd`; CRR-006 Pass): `listing-harness.ts` called `resolveTestDatabaseLocation`, passed `databaseUrlOverride` and `removeOwnedTestRuntime(root, database)`; both are gone from the base since autobyteus-623 (`1b7be45124`, `ec52666872`), so the three E2E files failed before any test with "TypeError: resolveTestDatabaseLocation is not a function" and the server test typecheck had three more errors than its baseline.
- Current authoritative result: the harness takes a runtime's database from `testRuntimeDatabase(runtimeRoot)` (always `<runtimeRoot>/db/test.db`) and passes no database location; the browser and ticket probes write no database settings.
- Related solution revision IDs: `N/A` (SR-006 unchanged)
- Related architecture-review revision IDs: `N/A`
- Related code-review revision IDs: `CRR-006` (Pass of the round before the merge); a source review of this delta is the route's decision, not asked of me here
- Related API/E2E revision IDs: `N/A` (API-REV-001 stands; MUT-01, REL-01, DSK-01, DSK-02 are left to API/E2E per delivery's plan)
- Related delivery revision IDs: `DR-001`
- Why this implementation revision is recorded: the base moved a shared test-support API that the ticket's E2E harness and probes use; the repository's own check of the base's merge found it.
- Approved behavior or requirement IDs affected: none (no product behavior); the E2E coverage of API-46-01…API-46-19 and the shared-list case runs again.
- Implementation delta: `autobyteus-server-ts/tests/e2e/applications/helpers/listing-harness.ts` (imports; the `owned` type is `ReturnType<typeof testRuntimeDatabase>`; `Studio.start` builds `runtimeRoot` then `testRuntimeDatabase(runtimeRoot)`; `Studio.spawn` passes no `databaseUrlOverride`; `disposeHarness` calls `removeOwnedTestRuntime(target.runtimeRoot)`; the vault-row read still uses `runtime.database.databasePath`, which is now the node's own database). `probes/api-release-emulation.mjs` and `probes/api-second-node.mjs` (the same). `autobyteus-web/tests/e2e/application-listing-probe.mjs`: no `DB_TYPE`, `DATABASE_URL`, `AUTOBYTEUS_LOG_DIR`, `AUTOBYTEUS_MEMORY_DIR`, no `database` file or URL, no `prisma migrate deploy` of a file the node does not open, and the then unused `run` helper removed, as the base did in `a28445e787` for its probes. A search of the non-ticket tree (excluding old ticket folders) finds no remaining use of `resolveTestDatabaseLocation` or `databaseUrlOverride`.
- Changed files or areas: the four files above. Commit `65664eb1c3`; evidence and records in the commits after it.
- Local validation and result: IMP-49 (server build), IMP-50, 51, 52 (the three built-node E2E files, one at a time under `env -i`: 9, 10 and 7 tests pass), IMP-53 (the committed browser probe: `Pass`, 13 checks), IMP-54 (server typecheck: production 0, test files 965 in 296 = baseline), IMP-55 (gates).
- Next recipient or routing: per the rules for an implementation-owned Local Fix on the Large/High package (Code Reviewer, a proportionate look at test code and probes only, as delivery asked); then API/E2E: MUT-01, REL-01, DSK-01, DSK-02 on the merged state; delivery resumes.
- Remaining limitations or risks: `api-release-emulation.mjs` and `api-second-node.mjs` were edited, syntax-checked (`node --check`) and compile against the base's declarations, but not run (their runs are API/E2E's REL-01 and DSK-02 evidence); the base's server `.env`-stripping at startup is the base's behavior, not tested here.

