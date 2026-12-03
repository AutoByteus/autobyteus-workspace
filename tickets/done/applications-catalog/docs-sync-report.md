# Docs Sync Report

## Scope

- Ticket: autobyteus-46, the applications listing (`applications-catalog`): the signed application listing, Install from a file, owner-only package operations, GitHub link install removed.
- Trigger: the Code Reviewer's delivery handoff (CRR-006 source review Pass, API-REV-002 Pass, CRR-007 test-code review Pass), and again after DR-001 (CRR-008, API-REV-003 Pass at 95%, CRR-009 test-code review Pass).
- Bootstrap base reference: `origin/personal` `5dd41fbd33`.
- Integrated base reference used for docs sync: `origin/personal` `c91d5ce471`, merged as `e1434a8883` (`d05a365fff`) and `33fbb3b016` (`c91d5ce471`). Two conflicts in the first merge, both documents (`DESIGN.md`, `GLOSSARY.md`); the second merged without conflicts.
- Post-integration verification reference: `delivery-revision-record.md` DR-001 (first merge, `evidence/DEL-01…20`) and DR-002 (second merge, `evidence/DEL-21…28`).

## Why Docs Were Updated

- Summary: the ticket adds a user-facing way to install applications (the signed listing, a file, a folder), removes GitHub link install, makes package operations owner-only, moves shared signed-list code to `src/distribution/`, and adds a separately released listing repository with its own key. Developers of applications need the release and listing steps; operators need the release guide's new check; the glossary and the design rules gain the new words and a fourth frozen contract.
- Why this should live in long-lived project docs: the listing file, the package file and the `requires` rule are frozen across AutoByteus versions (DESIGN.md rule 9), so the contract must be readable without the ticket; the listing repository, its key and its first release are release facts (RELEASE.md) that the next release owner needs.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | rule 9 (frozen contracts) and rule 13 (contract first) apply | Updated | the application listing contract is the **fourth** exception (the base's autobyteus-45 took the third: the devkit's engine entry); the package-file wording follows design C-2 (DOC-01) |
| `TESTING.md` | the ticket added test layers and a check | Updated (by implementation and API/E2E, reviewed here) | GraphQL operations row names `codegen:check` and `tests/architecture/web-generated-graphql-current.test.ts`; a bullet on the signed-list harness and on binding a desktop window to such a node; no numbered-rule collision after either merge (`grep -nE '^[0-9]+\. \*\*' TESTING.md`) |
| `RELEASE.md` | the guide must hold the listing's release facts | Updated | new "Applications listing check" before every beta and stable tag; new "AutoByteus applications listing" section in the Workflow Reference (repository, workflows, order for an entry, the key, rollback) |
| `GLOSSARY.md` | new words (listing, listing entry, listing ID, application package file, install kinds); "catalog" already meant installed applications | Updated | both Applications blocks kept at the merge (the base's devkit terms and the ticket's listing terms) |
| `autobyteus-server-ts/docs/modules/application_listing.md` | the new module doc: contract C-1/C-2, node behavior, developer override, release | Updated (new, by implementation) | "fourth exception" reference corrected; C-2 already said exactly one folder under `applications/` plus plain files at the root |
| `autobyteus-server-ts/docs/modules/applications.md` | package source kinds, registry records | No change here | already says four sources (`BUILT_IN`, `LOCAL_PATH`, `LISTING`, `FILE`), three record kinds, no repository-link install, `APPLICATION_PACKAGE_RECORD_NOT_READ` |
| `autobyteus-server-ts/docs/modules/extensions.md` | the signed-list code moved to `src/distribution/` | No change here | already points to `application_listing.md` and `src/distribution/` |
| `autobyteus-server-ts/docs/design/node_access_model.md` | owner actions (NA-7) and scenario rows | No change here | already lists application packages and the listing as owner actions; no `NAS-` ID collision (the base did not touch this file) |
| `autobyteus-web/docs/applications.md`, `autobyteus-web/docs/settings.md` | the Settings → Applications section, Open on the installed card | No change here | API/E2E DOC-01 read them against the source and the browser probe (round 2) |
| `docs/custom-application-development.md` | how a packed application reaches people | Updated | DOC-01: the released file holds exactly one `applications/<app-id>/` folder under `applications/` and may also hold plain files at its root, such as the devkit's `README.md` (design C-2) |
| `applications-repository/README.md` (ticket folder; published to `AutoByteus/autobyteus-applications` by OA-001) | the external repository's own contract text | No change | it already says "exactly one application folder named like the application part of the entry's id", which is true of the layout under `applications/` |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `DESIGN.md` | merge resolution and wording | rule 9 gains "The fourth exception: the application listing contract"; the base's third exception kept as it is | the base took the ordinal first |
| `GLOSSARY.md` | merge resolution and wording | both Applications blocks kept; "Application package file" says one `applications/<id>/` folder plus plain files at its root | DOC-01 |
| `docs/custom-application-development.md` | wording | the sentence on what a released file holds | DOC-01 |
| `autobyteus-server-ts/docs/modules/application_listing.md` | reference | "third exception" → "fourth exception" | follows the DESIGN.md renumbering |
| `RELEASE.md` | new rules | the Applications listing check (key equality, release `listing` assets, a built node verifies the real listing with `api-post-release-check.mjs`), and the "AutoByteus applications listing" section | the design assigned this section to delivery (S6); an app whose built-in key does not match the repository shows every listing as unverified |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The listing contract (frozen across versions) | listing file C-1, package file C-2, the `requires` rule, "Needs a newer AutoByteus" | `design-spec.md` C-1…C-4 | `application_listing.md`, `DESIGN.md` rule 9 (fourth exception) |
| The listing repository and its key | repository `AutoByteus/autobyteus-applications`, the two workflows, the order for an entry, the key's place (secret `APPLICATIONS_LISTING_SIGNING_KEY`, built-in public key), rollback | `design-spec.md` (S6), `requirements-doc.md` DEC-001, DEC-014, `solution-revision-record.md` | `RELEASE.md` |
| The pre-tag check of the built-in key and the real listing | what to run before every beta and stable tag | `probes/api-post-release-check.mjs`, API/E2E KEY-01 | `RELEASE.md` |
| Install state decided only by `ApplicationPackageCommandService` under the busy lock | one owner for already installed, busy and not installed | `design-spec.md` AR-006 | `application_listing.md` (node behavior) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| GitHub link install of an application package (the `GITHUB_REPOSITORY` record kind and the Application Packages box) | the signed listing, Install from a file, Install from a folder | `applications.md`, `application_listing.md`, `autobyteus-web/docs/settings.md` |
| Signed-list, checked download and safe unpack code inside `src/extensions/catalog/` | `src/distribution/` (shared by Extensions and the listing) | `extensions.md`, `application_listing.md` |
| `resolveTestDatabaseLocation` / `databaseUrlOverride` in the ticket's E2E harness | the base's `testRuntimeDatabase(runtimeRoot)` (autobyteus-623) | `TESTING.md` (the base's own text) |

## Delivery Continuation

- Result: `Pass` (docs are in line with the integrated, verified state; the `RELEASE.md` sentence on the first listing release was reworded to be true before the release and updated with the run and the check result after it ran: DEL-29, DEL-30)
- Next delivery action: none for docs; finalization and OA-002 are done (`release-deployment-report.md`).
- Notes: a long-lived doc found wrong outside this ticket: none new. The out-of-scope follow-ups are in `follow-ups.md`.
