# Docs Sync Report — autobyteus-810 Applications in TypeScript

## Scope

- Ticket: `autobyteus-810-applications-typescript` (Project Task `autobyteus-810`); `task_size` Large, `architectural_risk` High, route `Code Review` (architecture review ARCH-REV-001..004, code review CRR-001..CRR-005, API/E2E API-REV-001 and API-REV-002).
- Trigger: the code reviewer's third ready-for-delivery message (after CRR-008, test-code review `Not Applicable`), which answers DR-001's block. Earlier messages: the first (CRR-003) was held by the Solution Designer for SR-008; the second (CRR-005) reached the licensing block. Round 1 delivered the product work; round 2 (SR-008) added one test-only change; round 3 (IR-004, CR-003) exempted the devkit's `starter-0.2.0` test fixture from the licensing check.
- Bootstrap base reference: `origin/personal` @ `a8d348cd22`.
- Integrated base reference used for docs sync: `a8d348cd22` (`git fetch origin` at the start of delivery and again when it resumed (DR-002): `origin/personal` had not moved; method `Already current`, no merge).
- Post-integration verification reference: not needed, no base commit came in (rerun plan: none). The one open item, API-09 (the implementation handoff's Step 0 reruns after the autobyteus-789 rebase), is `Not Tested` because 789 is not merged; whoever merges the second of the two runs it.

## Why Docs Were Updated

- Summary: the ticket changes what an application developer types and reads (`typecheck`, `test`, `release`, TypeScript layout, typed calls and declarations, stacks with `.ts` lines), and what the SDK release checks run. The implementation updated the developer-facing documents with the code; API/E2E corrected `TESTING.md`; delivery brought `RELEASE.md` in line with the final `verify-packed` and checked the three project documents and the rest against the final change.
- Why this should live in long-lived project docs: the guide, the package READMEs and the starter README are what a developer outside the repository reads; `RELEASE.md` and `TESTING.md` are what the next release and the next change run.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | project design document, read for rule 9's third exception (the devkit's engine entry) | No change | The ticket does not change the devkit's engine entry or any contract version (QR-001, confirmed by the code review). The design case it teaches (Case 24, a type that promises a value derived from a declaration instead of the code that produces it) is in `docs/design-cases.md`, added by the Solution Designer (committed `c965ccf2b0`). |
| `TESTING.md` | project testing guideline | Updated (by API/E2E, `86cb170e0e`; reviewed here) | The "Application SDK and devkit" and "In-repository applications" rows, the fresh-start paragraph and Rule 13 say what `verify-packed` and the apps now run, and that pnpm 11 and the latest are installed with npm. Checked against `scripts/application-sdk/verify-packed-packages.mjs` (header, lines 5-18, 204, 326). It does not say that `test:engine-config` needs a signed-in Antigravity CLI (or the scripted one): that is FU-007, a follow-up, not a statement made false by this ticket. After DR-001 API/E2E added (`32a63439ac`) that a change runs `python3 scripts/check_licensing.py` and `python3 scripts/check_repository_artifact_hygiene.py` as cheap gates (a tracked `package.json` without `license` or a Windows-unsafe path otherwise surfaces only at the release) and that a fresh-start build reads the whole release workflow, not only its build job; checked against `release-desktop.yml`'s `Resolve Release Metadata` step and the four workflows' `Check licensing consistency` steps. |
| `RELEASE.md` | project release guide | Updated (by delivery, `ba6c96048c`) | Lines 645-651 (checks before publishing) and 634-636 (the `--registry` step) were out of date: they said pnpm 11 and the latest come "through corepack" and that the starter step runs `pack` and `validate --target package`. They now say they are installed with npm into the script's scratch folder (corepack cannot start pnpm 12 and later) and list `typecheck`, `test`, the type-error `build` check, `build`, `validate` and `release`. No other rule changed. |
| `scripts/check_licensing.py` and `scripts/tests/test_check_licensing.py` (not documents; the release gate the four tag workflows repeat) | changed by the ticket's CR-003 fix (`df3d9a19ff`), reviewed here | Updated (implementation) | `MANIFEST_EXCLUDES` now also holds `autobyteus-application-devkit/tests/fixtures/starter-0.2.0/` (a starter as devkit 0.2.0 created it: a developer-owned manifest, like the template); two script tests (that fixture is skipped, another devkit fixture is still checked). `LICENSING.md` needs no change: it lists components, not fixture folders (the check passes on the tree). |
| `AGENTS.md` (root) | names the three documents | No change | No document was added. |
| `GLOSSARY.md` | terms of the product | Updated (implementation) | "Application declarations" and the package-file entry (the devkit's `release` writes it). |
| `docs/custom-application-development.md` | the developer guide | Updated (implementation); two placeholders left for the release step | New "TypeScript" section and "Release it, share it, list it" section; handler-errors paragraph; `dev` type-check paragraph; the starter layout. Left for the SDK release (design step 9.2): the compatibility-table row for SDK 0.3.0 and the sentence at line 227 ("the release after SDK 0.2.0"), which must name the AutoByteus beta that carries stacks. Checked against the starter's scripts (`autobyteus-application-devkit/templates/basic/package.json`: `typecheck`, `build`, `test`, `validate`, `dev`, `dev:studio`, `start`, `release`). |
| Package READMEs (contracts, frontend SDK, backend SDK, devkit) and the starter README | what npm shows | Updated (implementation) | Typed handlers, declared types, `./testing`, `typecheck`, `release`, `.ts` config. |
| `applications/*/README.md` | the examples | Updated (implementation) | TypeScript layout, `typecheck` and `test`. |
| `autobyteus-server-ts/docs/modules/application_engine.md`, `application_listing.md`, `applications.md` | server module docs | Updated (implementation) | The worker's stack report and its stderr echo, the package file produced by `autobyteus-app release` instead of hand `tar`, and the in-app tests. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `RELEASE.md` | Correction by delivery | See above | The final `verify-packed` differs from what the guide described (a discrepancy API/E2E's reports recorded). |
| `release-notes.md` (ticket folder) | New | User-facing notes for the beta that carries this ticket | Required for the release. |
| `docs/custom-application-development.md` | Delivery edit at the SDK step | Row `0.3.0` and the sentence naming the beta | Written after the beta exists (design step 9.2); recorded in the release/deployment report. |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Declared types | Tool inputs and settings are typed from `application.json` through a generated `.autobyteus/types/application-declarations.d.ts`, refreshed by every command and on every `dev` change; every non-secret settings value is `\| null` | `design-spec.md` D-1, D-3, SR-007, A-19 | `docs/custom-application-development.md` (TypeScript, configuration), backend SDK README, `GLOSSARY.md`, `docs/design-cases.md` Case 24 |
| Handler errors | The stack goes to the worker log and, in standalone `dev`/`start`, to the terminal; the caller still gets only the message; `build` carries no source maps | `design-spec.md` D-5; `requirements-doc.md` DEC-003, DEC-008 | guide ("Handler errors"), `application_engine.md` |
| `release` | One file `<app-id>-<version>.tar.gz`, printed path, sha256 and listing entry; publishes nothing | `design-spec.md` D-8; `requirements-doc.md` DEC-007 | guide, `application_listing.md`, `GLOSSARY.md` |
| SDK release checks | `verify-packed` creates a starter and runs its `typecheck`, `test`, the type-error `build` check, `build`, `validate` and `release` with npm and pnpm 10, 11, 12 | `implementation-handoff.md` IMP-02 | `RELEASE.md`, `TESTING.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Hand-made `tar` and checksum steps for a shareable file | `autobyteus-app release` | guide "Release it, share it, list it", `application_listing.md` |
| The unused `<TInput, TResult>` generics of `ApplicationQueryHandler` and `ApplicationCommandHandler` | Handler types taking the declared manifest, with a declared input kept | contracts README, release notes |
| JavaScript frontends of Brief Studio and Socratic Math Teacher; their five server unit tests of frontend modules | TypeScript frontends; the tests live in each app (`frontend-src/*.test.ts`, DEC-009) | the apps' READMEs, `TESTING.md` "In-repository applications" |
| "Corepack installs pnpm 11 and the latest" in the SDK checks | npm installs them into the script's scratch folder | `RELEASE.md`, `TESTING.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verification from the evidence, then finalization and the release (beta, then the SDK).
- Notes: AC-006 (sections exist and match the starter) is judged `Proven` here: the guide sections listed above exist and name the scripts the starter has. The two placeholders for the SDK release are completed at design step 9.2.
