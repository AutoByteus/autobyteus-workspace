# Docs Sync Report: autobyteus-839

## Scope

- Ticket: `autobyteus-839-testing-everywhere` (one testing approach in Lead Radar, Proofline and the website). task_size `Medium`, architectural_risk `Low`, direct route.
- Trigger: API/E2E `API-REV-002` `Pass`; test-code review `Not Required — direct low-risk route`.
- Bootstrap base reference: Lead Radar `93fdd25`, Proofline `bed662f`, website `5827380`; this ticket's documents from `origin/personal` `90f0c0c3df`.
- Integrated base reference used for docs sync: Lead Radar `main` `93fdd25` and Proofline `main` `bed662f` (unmoved); website `main` `6346051` (merged by implementation round 2, unmoved since); `origin/personal` `76002e753d` (merged as `713b03e641`).
- Post-integration verification reference: API/E2E round 2 ran on these repository heads. The `personal` merge reaches no file this ticket changes outside `tickets/`, so nothing reran.

## Why Docs Were Updated

- Summary: the ticket's own changes already bring each repository's documents up to date (implementation). Delivery corrected one sentence in Lead Radar's `TESTING.md`: it said a suite with missing inputs is skipped and the command exits 0, but a missing Codex login fails the run (API/E2E `E-17`).
- Why this should live in long-lived project docs: an engineer reading "What Runs" must know which missing input fails and which skips silently.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| Lead Radar `TESTING.md` | testing guideline, changed by the ticket | `Updated` | one clause in "What Runs" (commit `20900be`) |
| Lead Radar `TEST-CATALOG.md`, `DESIGN.md`, `README.md` | catalog and moved paths | `No change` | every test path they name exists |
| Lead Radar `RELEASE.md` | moved paths in its checks | `No change` | names two old paths on purpose (where the gitleaks hits were committed), beside the new ones; step 3 versus `TESTING.md` is FU-001 |
| Proofline `TESTING.md`, `TEST-CATALOG.md`, `DESIGN.md`, `RELEASE.md`, `README.md` | guideline, catalog, moved paths | `No change` | every test path they name exists |
| Website `TESTING.md`, `TEST-CATALOG.md`, `DESIGN.md`, `RELEASE.md`, `README.md` | guideline, catalog, moved paths, the whole browser run before a tag | `No change` | every test path they name exists |
| Website `CHANGELOG.md` | changes since the last release | `No change` | tests and documents only: nothing a visitor or operator sees |
| Main product `TESTING.md`, `DESIGN.md`, `RELEASE.md` | the approach's source | `No change` | the main product is not changed |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| Lead Radar `TESTING.md` | correction | "a missing Codex login does not skip a suite, it fails it"; the skip rule now names the inputs in the table | observed behavior (`E-17`). This departs from the design's Appendix B wording by that one sentence |

## Durable Design / Runtime Knowledge Promoted

None beyond what the ticket's own documents changes already carry: the catalogs, the steps and the run rules are in each repository.

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Path-based rules for the slow suites (for example "any change under `src/backend/`") | slow suites chosen by the picked catalog groups; whole once per release candidate | each `TESTING.md` "What Runs" and "After A Merge And Whole Suites" |
| Tests in layer folders or flat | `<layer>/<group>/` folders, checked by the normal test command | each `TEST-CATALOG.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: merge each repository to `main`.
- Notes: the repositories' own ticket folders (`tickets/in-progress/test-catalog/` in Proofline and the website) moved to `tickets/done/`.
