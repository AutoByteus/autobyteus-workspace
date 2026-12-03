# Code Review Report

Task autobyteus-46 (applications listing). Branch `autobyteus-46-applications-catalog`, worktree `/home/autobyteus/workspace/.codex/worktrees/applications-catalog`, base `5dd41fbd33`. Round 7 reviews delivery's DR-001 Local Fix after the base merge `e1434a8883` (IR-007, `65664eb1c3`, test code only): Pass; see "Round 7" below. Round 6 confirmed the CR-005 fix (IR-006, `3c29decadd`): Pass; see "Round 6" below. Round 5 was a targeted review of the CR-004 fix (IR-005, code `3cd635773a`); see "Round 5" below. Round 4 was an API/E2E failure-origin review of F-1 (BRW-01a) at `e00f3e9d9e` (source identical to `2dc8260453`); see "Round 4 — API/E2E Failure-Origin Review" below. Round 3 reviewed the OA-001 delta: code `1c296cbb7b`, `0d5a69ced4`, ticket-folder script `3b6e586f66`, at head `2dc8260453`. Round 2 reviewed code `6114ffe9ae` + spec-only `94ca435779`. Round 1 reviewed `d475aff472`; its full report is this file at commit `d69d64b549`. The sections below that round 2 did not reach keep round 1's evidence.

## Review Round Meta

- Review Entry Point: `Implementation Review` (rounds 5–7); round 4 `API/E2E Failure-Origin Review`; rounds 1–3 `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-004)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (cited rows only, through the design spec)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-005)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`, `handoff.md`, `applications-repository/README.md`, evidence IMP-06…IMP-18
- Relevant Solution Revision IDs: SR-004, SR-005, SR-006 (CR-003 decision)
- Design Review Report Reviewed As Context: `design-review-report.md` (working copy, ARCH-REV-004 Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (working copy)
- Relevant Architecture Review Revision IDs: ARCH-REV-001…ARCH-REV-004
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001, IR-002, IR-003, IR-004
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-008`
- Current Review Round: `7`
- Review Scope: `Targeted Delta Review` (round 4 was failure-origin, round 3 targeted delta)
- Review Scope Evidence (round >1): round 7: `git show --stat 65664eb1c3` touches 4 files, all tests or probes: `tests/e2e/applications/helpers/listing-harness.ts`, `autobyteus-web/tests/e2e/application-listing-probe.mjs`, and two ticket probes. No product source changed. Round 6: `git diff 3cd635773a..7d42fd2cde` outside `tickets/` is `autobyteus-web/generated/graphql.ts` (6 lines) and `autobyteus-web/docs/applications.md` (reviewed in round 5). Round 5: `git diff 3031bfddf8..3cd635773a` touches 14 web files, all inside CR-004: the card, the manager's catalog read, `applicationStore` (`packageId` on catalog entries, `applicationIdOfPackage`), the two GraphQL fragments, two one-line reads in `ApplicationShell`/`ApplicationSurface`, en/zh-CN strings and specs. No server change. Docs and evidence in `150a6dfd44`, `a1310599c1`, `22bf6bf38b`. round 3: `git diff d55e159137..2dc8260453` outside the ticket folder touches `application-listing-source.ts` (the key constant and its comment), one new case in `application-listing-entry.test.ts`, and `.gitleaks.toml` (two allowlists). The ticket folder adds the founder setup script and its stub probe (not shipped). Round 2: `git diff d475aff472..94ca435779` outside `tickets/` touches 10 files, all inside CR-001 (web file client, `ownerRefusal.ts`, `applicationPackagesStore.ts`, their specs, one `ApplicationsManager` spec case) and CR-002 (`application-packages-composition.ts`, one name in `build-studio-server.ts`, the composition test); no spine, shared interface or data shape changed. CR-003 was decided by SR-006 (`f13ce93855`, requirements wording only).
- Trigger: IR-007 handoff from `/implementation_engineer` (delivery DR-001 fixed); round 6: IR-006 (CR-005 fixed); round 5: IR-005 (CR-004 fixed); round 4's trigger was API/E2E round 1 Fail (API-REV-001), finding F-1, from `/api_e2e_engineer`
- Prior Review Round Reviewed: round 6 (CRR-006, `2886454cfe`); test-code review CRR-007 (`4bb0e32f5f`)
- Latest Authoritative Round: 7
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md` (BRW-01 row)
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md` (F-1)
- API/E2E Revision Record Reviewed: API-REV-001
- Failing Scenario IDs: BRW-01a (REQ-001, SCN-001)
- Exact Failing Commands / Execution Mode: `pnpm -C autobyteus-web test:e2e:application-listing -- --output-dir=<dir>` (the probe's own built node, Nuxt dev server, Chromium)
- Failure Evidence Paths: `evidence/API-BRW-01-04-browser-probe/result.json` (`"BRW-01a: the installed card offers Open; its buttons are: [\"Remove\"]"`), `LST-03-installed.png`; the same state in the implementation's `evidence/IMP-11-sr005-browser-probe/LST-03-installed.png`

## Round 7 — DR-001: The Test Harness On The Base's Test-Runtime API (IR-007)

- **Cause, confirmed.** The base's autobyteus-623 removed `resolveTestDatabaseLocation`, the `databaseUrlOverride` option and `removeOwnedTestRuntime`'s second argument. A built test node's database is now always `<runtimeRoot>/db/test.db` (`testRuntimeDatabase`, `test-support/live-e2e/test-runtime-bootstrap.mjs` l.149). The ticket's harness still called the removed API: delivery's DEL-02 typecheck showed 3 extra errors, and the three E2E files failed before any test ran. This came from the merge, not from a product defect.
- **The fix follows the base's own pattern.**
  - The harness now builds `runtimeRoot`, takes `testRuntimeDatabase(runtimeRoot)`, passes no database location and removes only the runtime root. `vaultEntryIds()` still reads `runtime.database.databasePath`, which is now the node's own database; IMP-51 shows it works (API-46-11/15/18/19 assert vault rows and pass 10/10).
  - The browser probe drops `DATABASE_URL`, `DB_TYPE`, the log and memory settings and the pre-migrate step, as the base's `a28445e787` did for its 51 probes; the node migrates its own database at start. The `run` helper it no longer used was removed (no dead code).
  - The two ticket probes get the same three changes.
  - API/E2E's checks are unchanged.
- **Nothing outside the ticket's files still uses the removed API.** The only hits are in another ticket's evidence folder (`agent-team-hierarchical-handoffs`), not code that runs.
- **Evidence, not rerun by me** (nothing it exercises changed since):
  - IMP-54: server typecheck at baseline, 965 errors in 296 files, production 0.
  - IMP-50/51/52: 9/9, 10/10 and 7/7 on a rebuilt `dist`, each file alone under `env -i`.
  - IMP-53: the browser probe passes all 13 checks. Its result file holds BRW-01a-click, BRW-05a/b/c and BRW-console, so the log header's "without the click step" is stale wording. Reporting only, not a finding.
- **Still for API/E2E, as delivery planned:** MUT-01, REL-01, DSK-01 and DSK-02 on the merged state. The durable test changes (the harness and the browser probe) then get a proportional test-code review update.

## Round 6 — CR-005 Fix Confirmed (IR-006)

- `3c29decadd` changes only `autobyteus-web/generated/graphql.ts`: 6 lines, all of them `packageId` moving between the catalog and technical-details fragments and their queries. The committed file is byte-identical to the one I generated in round 5 from the current schema (`cmp`).
- I reran `tests/architecture/web-generated-graphql-current.test.ts` on `7d42fd2cde`: 1/1 passed (`evidence/CRR-005-review/arch-web-generated-graphql-current-r6.log`; it failed on `3cd635773a`). The web typecheck is at baseline (IMP-47). Nothing in the web source imports the changed generated types.
- No other source changed since round 5, so the round-5 spec run, IMP-41, IMP-43 and IMP-44 stand.
- CR-005 resolved. Carried to API/E2E: TESTING.md's "GraphQL operations" row should also name `pnpm -C autobyteus-web codegen:check`, or the server test above (the project-documents rule for a problem a later stage caught; TESTING.md is API/E2E's document).

## Round 5 — Targeted Review Of The CR-004 Fix (IR-005)

- **CR-004 resolved in behavior.** Every installed card (listed or record-only, any listing status) has Open (`ApplicationListingCard.vue`). Open is disabled while the card works (`pending` or `item.busy`) or while the catalog does not hold the package, and goes to `/applications/<encoded id>`. A `LISTING` or `FILE` package root holds exactly one application (design l.170, the installer's "exactly one application folder"), so finding the application by `packageId` is unambiguous. Install, Update and Remove refresh the catalog (`refreshDependentCatalogs`), and the section reads it when it opens. The en/zh-CN strings, docs and the handoff's rendered-result sentence are corrected. The six touched specs pass (45/45, `evidence/CRR-005-review/touched-web-specs.log`). The real-node probe IMP-43 shows Open on the installed card, beside Update, and on the unreachable-listing card (I viewed LST-08); its click step reaches the setup page.
- **My round-4 premise was wrong.** I wrote that `applicationStore` already held `packageId` for catalog entries; it held it only in the detail record. The engineer moved `packageId` from the detail fragment to the catalog fragment (the server's `Application.packageId` already existed), so it still has one place, and the two readers were renamed. This is the smallest correct fix, and the server contract is unchanged.
- **New finding CR-005.** The fix changed both GraphQL fragments but did not regenerate the committed `autobyteus-web/generated/graphql.ts`. The repository's architecture test `autobyteus-server-ts/tests/architecture/web-generated-graphql-current.test.ts` (the routine runner of `codegen:check`) now fails: "autobyteus-web/generated/graphql.ts is out of date with the server schema". Generating from the current schema into a temporary file differs from the committed file only by `packageId` moving between the two fragments and their queries (`evidence/CRR-005-review/generated-graphql-diff.txt`), so this change introduced the failure. Neither IMP-40 (typecheck) nor IMP-41 (web suite) runs it.

### CR-005 — `generated/graphql.ts` not regenerated after the fragment change (Low, Local Fix, implementation)

- Evidence: `evidence/CRR-005-review/arch-web-generated-graphql-current.log` (exit 1, "out of date"); `generated-graphql-diff.txt` (only lines 5862–5878 and 7087–7101, all `packageId`).
- Required action: `pnpm -C autobyteus-web codegen:local`, then commit `autobyteus-web/generated/graphql.ts`. Rerun `web-generated-graphql-current.test.ts` (and the web typecheck, since the generated types change) as evidence. Local check for this class of problem (project-documents.md, "When a later stage catches a problem"): TESTING.md's "GraphQL operations" row names only the demo's operation coverage and the demo build. It should also name `pnpm -C autobyteus-web codegen:check`, or the server's `tests/architecture/web-generated-graphql-current.test.ts`. TESTING.md belongs to the API/E2E engineer, so that rule is theirs to add in this ticket, and I pass it on with my next Pass.

## Round 4 — API/E2E Failure-Origin Review (F-1)

- **Scenario still approved:** yes. REQ-001 "Required screens and states" lists the card actions `Install / Update / Remove / Open`, and SCN-001's steps end `installed → Open/setup` (requirements-doc.md l.142, l.156; unchanged by SR-006). Supported Normal Scenario: the owner installs from Settings → Applications and opens what he installed. The probe's expectation follows the requirement; the test is valid.
- **Observed in source:** `ApplicationListingCard.vue` renders only Install (`canInstallNow`), Update (`canUpdate`, wide and narrow) and Remove (`installed`). There is no Open button, and `applicationsSettings` (en, zh-CN) has no Open key. Its header comment says "the one action of that state".
- **Design:** the design does not decide against Open. Its web mapping gives the card "icon, texts, state, actions, failure" without listing them. SP-2/3/4 are the server spines of Install, Update and Remove; Open is navigation to the existing application page, not a server spine. The design is silent, the requirement is explicit, and no contract change is needed. `applicationStore` already holds each application's `id` and `packageId`, and the listing store refreshes it after Install (`refreshDependentCatalogs`). An installed card's `installedPackageId` therefore finds its application, and `/applications/<id>` opens it (as `pages/applications/index.vue` l.80 does). So this is not a Design Impact.
- **Origin:** `Implementation defect`, with an `earlier review gap`. The implementation left out an action the requirement lists. Its rendered-result check says "Install (busy, then installed with Open)" (implementation-handoff.md l.184), which the screenshot LST-03 contradicts. My CRR-001 traced SCN-001 only to "app installed" and did not compare the card's actions with REQ-001's list. The card source and the requirement line were both in front of me, so this was detectable in source review.
- **Classification:** `Local Fix`, owned by implementation (CR-004). This ticket: an in-scope Must requirement fails without it.

### CR-004 — The installed listing card has no Open (Medium, Local Fix, implementation)

- Requirement: REQ-001 card actions `… / Open`; SCN-001 `installed → Open/setup`. AC-006 also expects installed applications to "open normally" when the listing is unreachable.
- Evidence: `ApplicationListingCard.vue` l.78–101 (Install / Update buttons) and l.103–112 (Remove only); BRW-01a result; LST-03 screenshots in both evidence folders.
- Required action: give an installed card (listed or record-only, any listing status) an Open action. It opens the installed application's page, found from `installedPackageId` in the catalog the web already holds. Add en and zh-CN text, and a component spec. Correct the handoff's rendered-result sentence. Disable or hide Open while the card is busy or the application is not in the catalog yet. API/E2E reruns BRW-01a; DSK-02 waits for this rebuild, as API/E2E planned.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. 56 non-test source files across server application packages, the new `src/distribution/`, Extensions, GraphQL/REST/the gate, and web Settings; a new internet install path, a cross-version contract and new record kinds. Large / High holds.

## Review Scope

- Changed implementation and behavior reviewed: every non-test file of `5dd41fbd33..d475aff472` outside `tickets/` (the list from `git diff --name-status`), and the tests named below.
- Files / areas reviewed: `autobyteus-server-ts/src/distribution/*` (against the base `extension-catalog.ts` and `extension-package-installer.ts`); `src/extensions/*` diff; `src/application-packages/**` (command service, archive installer, listing entry/service/source, registry store/service/entry utils, types, error); transition service diff; `api/graphql/{owner-access,application-package-refusals}.ts`, `types/application-listing.ts`, `types/application-packages.ts`; `api/rest/application-package-files.ts`; `api/security/node-route-permissions.ts` with `node-access-plugin.ts` / `request-refusal.ts` (what a refusal answers); compositions; web `ApplicationsManager.vue`, the three `settings/applications/*` components, `applicationListingStore.ts`, `applicationPackagesStore.ts`, `applicationPackageFileClient.ts`, `ownerRefusal.ts`; DESIGN.md rule 9 and 11, GLOSSARY, `application_listing.md` "Who does what"; test titles of the listing service, command service (archive), archive installer, upload route and composition tests; the web packages store spec.
- Explicit exclusions: the applications repository scripts and workflows and the founder setup script (ticket-folder content for Ryan; IMP-15 is the evidence); localization string contents; the iOS demo build output (git-ignored).

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: SR-004, approved by Ryan (SR-002) and amended within his direction.
- Design-spec behavior map verified against the implementation: SP-1…SP-6, LS-1, "Install from the listing", "Install from a file: order" traced in code (below).
- Design review report and round confirmed: ARCH-REV-004 Pass on SR-005; its condition "code review cannot pass before the built-in key is in" (design S6) is still open (OA-001).
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none. CR-003 is resolved by SR-006: rows show name, kind, path or file name, Reload/Remove, and no version.

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| BEH-006 list (SP-1) | Confirmed | `ApplicationsManager.vue` `open()` → `applicationListingStore.open()` → GraphQL `applicationListing(refresh)` (`requireOwner`) → `ApplicationListingService.view` → `SignedList.fetch()`; only a `verified` status offers entries (service l.161–163); installed `LISTING` records the listing does not hold are appended | — |
| BEH-006 install/update (SP-2/3) | Confirmed | `install/update` → `requireRunnableEntry` (fetch, verified, listed, `isRunnableHere`) → Update compares with the record → `installListedPackage/updateListedPackage` → `withBusy` → record check → `stageListed` (`downloadChecked` with `maxBytes`, `unpackPackageArchive`, app id = listing app part) → `installStaged` (`moveToPending`, `validatePackageRoot`, transition `import`/`update` with `swapIn`, record, rollback `swapBack`) | — |
| BEH-003 remove (SP-4) | Confirmed | `removeApplicationPackage` → `withBusy` → transition `remove` → `removeSecretsOfRemovedApplications` (transition l.125) → finalize deletes `managedInstallPath` (`LISTING`/`FILE` = record root; `LOCAL_PATH` = null) | — |
| BEH-007 file (SP-5) | Confirmed | panel warning → `installFile` → `POST /rest/application-package-files` (route-table owner action; `bodyLimit` 100 MiB → 413) → `installPackageFile`: `stageFile` → id → `withBusy` → record/replace → `installStaged`; `discard` in `finally` | — |
| BEH-001 folder (SP-6) / GitHub removed | Confirmed | `importLocalPathPackage` unchanged apart from `withBusy`; GitHub installer, source util, enum values, record fields and web field removed; no `GITHUB_REPOSITORY` left in application-package source | — |
| REQ-010 owner gate | Confirmed | `requireOwner` on all five package operations and the three listing operations; `/rest/application-package-files` in `isOwnerAction`; route path is `request.route` (no query) | — |
| BEH-004 Extensions | Confirmed | `SignedList` is the base `ExtensionCatalog` body line for line with `logName`/`listField`/`readEntry` parameters; `downloadChecked` keeps the extension messages (checksum message remapped in the installer; unreachable message identical); `unpackPackageArchive` keeps the temp-file order | — |
| BEH-002, BEH-005 | Confirmed | new kinds go through the same registry snapshot and transition; nothing in the package runs (unpack + validation only) | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor | Goal / Event | Entry Surface | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001…003 | REQ-001…007, 014 | User | Owner | install, update, remove from the listing | Settings → Applications cards | Normal | as BEH-006 / BEH-003 rows | app installed / updated with data kept / removed with secrets gone | requirements; IMP-10 `application-listing.e2e`, IMP-11 LST-03…11 | Supported Normal | Use |
| SCN-004 | REQ-008 | User | Owner | use AutoByteus offline / bad signature | same | Explicit Edge | `SignedList` → `unreachable`/`unverified` → items from records, Install disabled | banners, Remove only | requirements; LST-07/08 | Supported Explicit Edge | Use |
| SCN-005 | REQ-011 | User | Developer | folder install, Reload, Remove | "Install it yourself" → folder | Normal | SP-6 | as today, owner only | requirements; LST-12 | Supported Normal | Use |
| SCN-006 | REQ-009 | User | Owner | see an entry needing a newer AutoByteus | card | Explicit Edge | `isRunnableHere` false → `needsNewerAutoByteus`; direct request refused | no Install | requirements | Supported Explicit Edge | Use |
| SCN-008 | REQ-016 | User | Owner | install / replace from a file | "Install it yourself" → file | Normal | SP-5 | warning, install, 409 → confirm → replace | requirements; LST-13…16 | Supported Normal | Use |
| SCN-009 | REQ-001 (rows) | User | Owner / developer | read what a folder or file install row shows | "Install it yourself" rows | Normal | `toListItem` → `ApplicationSelfInstallPanel` row | name, kind, folder path or file name, no version (SR-006) | requirements "Required screens and states" | Supported Normal | Use (CR-003, resolved) |
| CON-001 | DESIGN.md rule 11 | Contract | — | production code keeps no parameter only tests read | — | — | `composeApplicationPackages` input | — | DESIGN.md rule 11 | Contract | Use (CR-002) |
| CON-002 | Principle 7; node access model NA-13 | Contract | — | no branch that never runs; the gate answers `{ error, code, message }` | — | — | gate refusal → `installApplicationPackageFile` → `installFile` | — | `request-refusal.ts` l.41–45, `node-access-plugin.ts` l.75 | Contract | Use (CR-001) |
| CON-003 | design S6, ARCH-REV-004 | Contract | — | the built-in listing key is in before code review passes | — | — | `APPLICATIONS_LISTING_PUBLIC_KEY_PEM` | — | design-spec S6 | Contract | Use (OA-001) |

### Candidate Finding And Mechanism Gate

Round 1's candidates; round 2 added none. C-01, C-02 and C-03 are resolved (see Findings); C-04 (OA-001) is still open.

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | `installFile` treats a refusal as "not the owner" only when `err.code` is `HTTP_401`/`HTTP_403`; the client takes the code from the body, and the gate's body always has one (`NODE_ROUTE_NOT_PERMITTED`, `NODE_CREDENTIAL_REQUIRED`, `…_INVALID`, `…_REVOKED`), so the branch never runs. The spec `an HTTP 401 or 403 is notOwner` feeds `HTTP_403`, a shape the node never sends | CON-002 | a gate refusal of the upload (owner credential revoked or invalid while the page is open) | refusal → client `code: NODE_…` → store sets `error`, not `notOwner` → the panel shows the gate's sentence instead of the section's owner note | `applicationPackagesStore.ts` l.136; `applicationPackageFileClient.ts` l.42–47; `request-refusal.ts` l.41–45; spec l.143–147 | Promote | This ticket | Low. Match the gate's codes (as `isOwnerRefusal` does for GraphQL) or remove the branch; make the spec use the body the node sends |
| C-02 | `composeApplicationPackages` takes optional `listingSource?` and `fetch?` that only its unit test passes; production falls back to `readApplicationListingSource()` / `globalThis.fetch` | CON-001 | — | test-only parameters in production code | `application-packages-composition.ts` l.20–23, 33; only caller `build-studio-server.ts` l.158 passes neither; `composeExtensions` takes both as required inputs and `composeNodeExtensions` supplies the real ones | Promote | This ticket | Low. Pass the source and fetch from the production caller (as Extensions do), or drop the parameters and drive the test through the environment |
| C-03 | REQ-001 "Required screens and states" lists rows "(name, version, folder path or package file name …)"; folder and file installs carry no version (manifest v5 has none, DEC-003; C-3 gives `FILE` only `fileName`), and a file row's name is the application id. Deviation 2 of the handoff covers the name only | SCN-009 | owner opens "Install it yourself" | rows show id/folder name, kind, path or file name; no version | `ApplicationSelfInstallPanel.vue` l.74–81; `mapFilePackageEntry` displayName = `basename(rootPath)`; `manifests.ts` has no version | Promote | Requirement Gap | Low. Solution Designer corrects REQ-001's row list (or decides a source for name/version); no code change needed if the wording is corrected |
| C-04 | Built-in `APPLICATIONS_LISTING_PUBLIC_KEY_PEM = ""` | CON-003 | — | every node without the override shows the listing as unverified | `application-listing-source.ts` l.21 | Promote (blocker, not a code defect) | This ticket (owner action OA-001) | Blocks Pass by the design's own gate; Ryan's setup, then the key and a valid-Ed25519 test |
| C-05 | `removeApplicationPackage` reads the record and `rootPresent` before `withBusy` | — | needs an Update to start and finish inside Remove's single `await findPackageRecord` | — | command service l.97–102 | Reject | — | contrived timing; a running Update holds busy and Remove is refused |
| C-06 | Update compares the listed version with the record outside the lock | — | — | — | listing service l.183 | Reject | — | AR-006 ruling (SR-005): a race only changes which refusal the owner sees |
| C-07 | The archive installer refuses any stray entry under `applications/` (e.g. `.DS_Store`), stricter than discovery (which skips non-directories and `_` folders) | — | a macOS developer packs a folder Finder wrote into | refusal with a clear message | installer l.153–157; installer test "a stray file" | Reject | — | consistent with REQ-004 "holds exactly one application" and tested on purpose; the documented `tar` of devkit output yields only the app folder; the repository check catches it before signing |
| C-08 | `definitionChanges?` optional with `?.notifyChanged()` in the command service | Principle 16 | — | production always passes it | base l.29–30, unchanged | Promote | Follow-up | pre-existing, not grown; FU-006 |
| C-09 | `reportingRefusals` gives non-package errors of import/reload/remove the code `APPLICATION_PACKAGE_REFUSED` | — | — | clients use the message only | `application-package-refusals.ts` | Reject | — | no consequence |
| C-10 | 100 MiB upload buffered in memory | — | — | — | design RSK-004 | Reject | — | accepted design tradeoff |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment present and preserved | Pass | `Duplicated Policy Or Coordination`, refactor now: `src/distribution/` used by both; one `requireOwner` (`owner-access.ts`), three copies gone; install-state codes only in the command service | — |
| Matches behavior-defining supplements | Pass | none exist; the design's file mapping and C-1…C-4 match the code | — |
| Data-flow spine inventory clarity | Pass | SP-1…SP-6 and LS-1 traced call by call (Upstream table); each node owns one step | — |
| Ownership boundary preservation | Pass | listing service: listing questions only (MUT-9 proves a test catches a regression); command service: busy, install state, transition (only caller); installer: bytes → staged folder and the swap | — |
| Off-spine concern clarity | Pass | busy set inside the command service; logging names per `logName`; owner gate at the transport | — |
| Existing capability reuse | Pass | transition service (one new kind), bundle validation, registry, route table, Extensions trust code extracted rather than copied | — |
| Reusable owned structures | Pass | `SignedList`, `downloadChecked`, `unpackPackageArchive`, `compareReleaseVersions`/`RELEASE_VERSION`, `readSignedListSource` each have one home and two users | — |
| Shared-structure tightness | Pass | `SignedListConfig = SignedListSource & {…}`; record union per kind with no shared optional field; listing item one shape | — |
| Repeated coordination ownership | Pass | override rule once (`signed-list-source.ts`), size limit at the two edges only, temp archive file in `unpackPackageArchive` only | — |
| Empty indirection check | Pass | `reportingRefusals` translates errors (not empty); resolvers and route are framework entries; no new port or wrapper | — |
| Separation of concerns / file responsibility | Pass | one concern per file; command service grew to 309 because it owns every package lifecycle command (design) | — |
| Ownership-driven dependency | Pass | `distribution/` imports only `node:*`, `tar` and itself; listing → command/registry; resolvers never reach installer or store | — |
| Visible dependencies (Principle 16) | Pass | round 2: `composeApplicationPackages` takes `listingSource` and `fetch` as required inputs; `composeNodeApplicationPackages` supplies `readApplicationListingSource()` and `globalThis.fetch` and is what `build-studio-server.ts` calls (the `composeExtensions`/`composeNodeExtensions` shape). CR-002 resolved; the older `definitionChanges?` stays FU-006 | — |
| Authoritative Boundary Rule | Pass | no caller holds both the command service and its installer/transition; the listing service reads registry records, which the design names as its own input, not a command-service internal | — |
| File placement | Pass | `distribution/` cross-cutting with two consumers; `application-packages/listing/`, `installers/` follow the capability area | — |
| Flat-vs-over-split layout | Pass | five small `distribution/` files, one concern each | — |
| Interface / API boundary clarity | Pass | listing ID at the listing boundary, package ID elsewhere; `installListedPackage(entry)`, `installPackageFile({bytes,fileName,replace})` | — |
| Naming quality and one vocabulary | Pass | listing / listing entry / listing ID vs catalog kept apart in code, GraphQL, GLOSSARY and docs | — |
| No unjustified duplication | Pass | the two `describe` one-liners are local; nothing security-relevant is copied | — |
| Patch-on-patch complexity | Pass | SR-005 removed the earlier duplicate decisions instead of layering; `git diff d35a121110 HEAD -- tests/unit/extensions` empty | — |
| Dead code removed (Principle 7) | Pass | round 2: `installFile` uses `isOwnerRefusal(err)`, which reads the HTTP `status` the client now keeps; a gate refusal (401/403 with its own `code`) reaches it. CR-001 resolved | — |
| Test scenarios and assertions requirement-aligned | Pass | the store spec now feeds the four gate codes with their real statuses and checks that package, busy and unreachable answers are not owner refusals; client spec checks `{ error, code, message }` keeps `status`; `ownerRefusal.spec.ts` new; MUT-10…13 caught (IMP-26) | — |
| Test fixtures/helpers reusable, structure coherent | Pass | `application-listing-publisher.ts`, `application-package-archive.ts` shared by unit, composition and e2e tests | — |
| No stale / compatibility-only tests | Pass | the GitHub-row store test is the design's "not read" rule, not a compatibility test; GitHub cases removed elsewhere | — |
| API/E2E readiness | Pass | round 3: the built-in key is the published one (OA-001 closed); the first real-listing check waits for the `listing` release (OA-002, delivery) and is handed to API/E2E as a residual | — |

## Source File Size And Structure Audit

| Source File | Base Eff. | After Eff. (raw) | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `compositions/build-studio-server.ts` | 498 | 497 (503) | Pass (shrank) | 15 | wiring only | ok | — | — |
| `extensions/services/extension-manager.ts` | 445 | 445 (476) | Pass | 8 | unchanged | ok | — | — |
| `autobyteus-web/pages/settings.vue` | 425 | 425 (444) | Pass | 16 | nav item swap | ok | — | — |
| `application-packages/services/application-package-command-service.ts` | 206 | 309 (329) | Pass | 265 > 220: assessed | every package lifecycle command, one owner (design) | ok | — | — |
| `application-packages/stores/application-package-registry-store.ts` | 154 | 165 | Pass | 194 | C-3 rows | ok | — | — |
| `application-packages/installers/application-package-archive-installer.ts` | new | 153 | Pass | 173 | LS-1 + swap | ok | — | — |
| `autobyteus-web/components/settings/applications/ApplicationSelfInstallPanel.vue` | new | 159 | Pass | 175 | folder, file, rows | ok | — | — |
| `autobyteus-web/stores/applicationListingStore.ts` | new | 142 | Pass | 156 | listing state | ok | — | — |
| `application-packages/listing/application-listing-service.ts` | new | 126 | Pass | 136 | listing policy | ok | — | — |
| `distribution/signed-list.ts` | new | 111 | Pass | 123 | moved body | ok | — | — |
| all other changed source files | — | ≤ 234 | Pass | < 220 | one concern each | ok | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | GitHub rows not read (warning), no mapping |
| No legacy old-behavior retention | Pass | GitHub import gone from server, GraphQL, web, docs |
| Dead code removed (Principle 7) | Pass | CR-001 resolved in round 2 |
| Persisted-data decision followed | Pass | `Directly Usable — No Migration`: tolerant per-kind reader, writer writes contract fields only |
| No version-specific dual reads/writes | Pass | `readRecord` reads by kind, no version branches |
| Transition mechanics match the design | Pass | no migration |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why | Required Action |
| --- | --- | --- | --- | --- |
None open. Round 1's two items (the `HTTP_401`/`HTTP_403` condition, CR-001; the test-only composition parameters, CR-002) are removed in `6114ffe9ae`.

## Docs-Impact Verdict

- Docs impact: `Yes` (done in S7).
- Why: new listing contract, install kinds, owner actions.
- Files: `application_listing.md`, `applications.md`, `extensions.md`, `node_access_model.md` (NAS-60/61), web `applications.md`/`settings.md`, `custom-application-development.md`, GLOSSARY, DESIGN.md rule 9. Read: accurate for the code. SR-006 needed no docs change (the rows already show no version).

## Additional Material Premise Validation

None new or reclassified. Architecture premises (interrupted swap not recovered; awaited mutations) unchanged.

## Review Scorecard (Mandatory)

- Overall score: 9.6 (9.55)
- Score calculation note: simple average; the decision follows the findings, the design's OA-001 gate and the team's per-category bar (9.4). Round 2 rescored categories 7, 8 and 10 (reached by CR-001/CR-002); round 3 rescored category 7 (OA-001); rounds 5–6 rescored category 8 to 9.5 (CR-004 was a missed requirement action, now fixed) and rechecked 7; the others carry round 1's evidence.

| Priority | Category | Score | Why This Score | What Is Weak | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.6 | every spine traced as designed; one owner per step | nothing material | — |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.6 | install state decided once under the lock; listing service asks only listing questions; one transition caller | nothing material | — |
| 3 | API / Interface / Query / Command Clarity | 9.5 | explicit identity shapes; C-4 codes as designed | "already up to date" reuses `APPLICATION_PACKAGE_REFUSED` (design has no code for it) | — |
| 4 | Separation of Concerns and File Placement | 9.5 | one concern per file; sizes fine | command service is the largest new owner (assessed) | — |
| 5 | Shared-Structure / Data-Model Tightness | 9.5 | `SignedListSource` base, per-kind record union | — | — |
| 6 | Naming Quality and Local Readability | 9.5 | listing/catalog kept apart everywhere | — | — |
| 7 | API/E2E Readiness | 9.5 | evidence current (IMP-19…48; round 6: the generated types match the schema again, architecture test green); the key is built in, tested (Ed25519, fingerprint, not the Extensions key) and byte-identical to the published pem | no node has verified a real signed listing yet (no release until OA-002) | API/E2E runs the first real-listing check after OA-002 |
| 8 | Runtime Correctness And Behavioral Fidelity | 9.5 | install, update, rollback, remove, file replace correct and mutation-proven; a gate refusal of the upload shows the owner note; Open on every installed card (CR-004, specs, real-node probe IMP-43) | — | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.7 | clean GitHub removal, no mapping | — | — |
| 10 | Cleanup Completeness | 9.6 | no dead branch or test-only parameter left in the change | FU-006 (pre-existing, follow-up) | — |

## Findings

Round 1's findings in full: this file at commit `d69d64b549`.

### CR-001 — The file install's "not the owner" branch never matched the node's refusal (Low) — Resolved (round 2)

- `ApplicationPackageFileError` keeps the HTTP `status`; `isOwnerRefusal` reads `networkError.statusCode ?? status`; `installFile` calls `isOwnerRefusal(err)`. The gate's 401/403 bodies now set `notOwner`. Other callers of `isOwnerRefusal` (listing, packages and extensions stores) pass GraphQL errors, which have no `status`, so they behave as before. The upload route itself never answers 401/403 (409/400/413/500), so no package refusal is misread. Specs use the real bodies; MUT-10…12 caught.

### CR-002 — Test-only parameters in `composeApplicationPackages` (Low) — Resolved (round 2)

- Required `listingSource` and `fetch`; `composeNodeApplicationPackages` supplies the node's and is the production entry; MUT-13 caught.

### CR-003 — Row version vs REQ-001 (Low, Requirement Gap) — Resolved by SR-006

- Requirements now list name, kind, path or file name, Reload/Remove and no version (`f13ce93855`); the code already matches.

### OA-001 — Built-in listing public key (blocker by design S6 / ARCH-REV-004) — Closed (round 3)

- `APPLICATIONS_LISTING_PUBLIC_KEY_PEM` now holds the key of `AutoByteus/autobyteus-applications`. I checked it myself: Node `createPublicKey` gives `ed25519` and SPKI SHA-256 `691c15d1…6d30bd36`, and `raw.githubusercontent.com/AutoByteus/autobyteus-applications/main/listing-public-key.pem` (HTTP 200) is byte-identical to the constant. The new test pins type and fingerprint, and checks that the key differs from the Extensions key. The repository's "Check the signing key" run passed on GitHub (IMP-37), so the secret signs what this key verifies. A published signed fixture cannot exist before the first `listing` release (OA-002); the fingerprint test plus the GitHub signing check stand in for it, and the first real-listing verification is a residual for API/E2E after OA-002.
- `.gitleaks.toml`: the two allowlists are narrow. The first allows only `password-in-url`, with `condition = "AND"` on two commits and two paths (the made-up `s3cretTOKEN` probe value, now built at run time, and its redacted quote in IMP-31). The second allows only `generic-api-key`, on `regexTarget = "secret"` and exactly the public key's fingerprint (with an optional trailing period). Both follow the file's existing allowlist shape. IMP-38's negative check shows another value in the same places is still found. No private key appears in the branch history (`git log -p` has no `BEGIN … PRIVATE KEY`).
- Ticket-folder setup script (not shipped; already run): the push address is accepted only for `AutoByteus/autobyteus-applications`, a token is stripped from what is printed, and the key folder must be outside every repository. An existing local folder is used only if it is empty or is a git repository with no origin or this origin; the no-origin case lets an interrupted run resume. Probe: 93 PASS (IMP-31). No finding.

## Follow-ups

- Follow-ups this review added: FU-006 (round 1). FU-007 (projectRunsStore spec, fails on the base) was added by the implementation engineer.

## Classification

- None: the review passes. CR-001, CR-002 and CR-003 are resolved, and OA-001 is closed.

## Recommended Recipient

- `/api_e2e_engineer` (primary pass rule); then an informational note to `/implementation_engineer`.

## Residual Risks

- No node has verified a real signed listing: the first `listing` release is OA-002 (delivery). After it, a built node with no override must show the listing as verified (empty). Until then it shows unreachable (HTTP 404, IMP-39).
- origin/personal is 173 commits ahead of the base, and six files changed on both sides (handoff); this is for delivery's merge.
- Electron's file dialog and a Docker node window for the upload are not rendered (handoff "Not run").
- An interrupted swap is not recovered (accepted in design).

## Latest Authoritative Result

- Review Decision: `Pass` (Implementation Review, round 7, targeted delta of DR-001)
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass` (unchanged; no product source changed)
- Material-Premise Gate: `Pass`
- Score Summary: 9.6 overall (9.55); every category ≥ 9.5 (unchanged from round 6; the delta is test code)
- Failure Origin: N/A (DR-001 came from the base merge, not a product defect)
- Recommended Recipient: `/api_e2e_engineer` (MUT-01, REL-01, DSK-01, DSK-02 on the merged state; then my test-code review of the harness and probe changes; then delivery resumes); informational to `/implementation_engineer`
- Notes: CR-001…CR-005 resolved; OA-001 closed.
