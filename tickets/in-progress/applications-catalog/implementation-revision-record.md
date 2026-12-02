# Implementation Revision Record

Task autobyteus-46 (applications listing). The current code and `implementation-handoff.md` are authoritative; this record locates the baseline and each later delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `design-spec.md` at SR-004, architecture review ARCH-REV-002 Pass (steps S1–S7) | N/A | `Initial Baseline` | `SR-004`, `ARCH-REV-001`, `ARCH-REV-002`; `CRR-*` / `API-REV-*` / `DR-*`: `N/A` | S1–S7 built from the SR-004 design (commits `f3e6d9fc7b`…`8f5eef3dc8` (S1 `f3e6d9fc7b`, S2 `f2c4fa39ba`, S3 `2cb2ef7273`, S4 `cbbcd7656d`, S5 `4427a214e6`, built-server e2e `bf6279d066`, browser probe `6ac440c1a4`, S6 `f581107fa6`, S7 `8f5eef3dc8`)); never handed to code review: ARCH-REV-003 withdrew the pass before the handoff |
| IR-002 | Architecture Reviewer, `design-review-report.md`, ARCH-REV-003 (withdrawal) and ARCH-REV-004 (Pass) on `design-spec.md` SR-005 | AR-006, AR-007, AR-008, AR-009 (Medium/Low, single owners); AR-010 (Low, wording only) | `Design Impact` (answered by the Solution Designer's SR-005; this entry is the implementation of it) | `SR-005`, `ARCH-REV-003`, `ARCH-REV-004`; `CRR-*` / `API-REV-*` / `DR-*`: `N/A` | One owner per decision; checks rerun for the reached code; handed to code review |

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
