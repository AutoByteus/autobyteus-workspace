# Docs Sync Report: autobyteus-823

## Scope

- Ticket: `autobyteus-823-test-selection` (test catalog and organized test library), task_size `Large`, architectural_risk `High`, reviewed route.
- Trigger: code review CRR-005 (test-code review: `Not Applicable`) after API/E2E API-REV-002 (`Pass`).
- Bootstrap base reference: `origin/personal` `0c5c22e231`.
- Integrated base reference used for docs sync: `origin/personal` `fba99dbaf6` (merge `73af8c68f7`).
- Post-integration verification reference: `evidence/delivery/DEL-01` to `DEL-11`; release-deployment-report.md, "Initial Delivery Integration Refresh".

## Why Docs Were Updated

- Summary: implementation already added `TEST-CATALOG.md`, the TESTING.md catalog sections and the new test paths in module docs. Delivery found two gaps. The web and server package docs still placed tests directly in `__tests__`, or said nothing about groups, so a new test written as they describe could be refused by `check:test-catalog`. One TESTING.md sentence had come to say that the release workflows run the catalog check; no workflow does.
- Why this should live in long-lived project docs: these are the pages an engineer reads when adding a test.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `TESTING.md` | Testing guideline; the ticket adds to it | `Updated` | Committed on its own as `docs(testing)` (`bd9d7950fd`), as the file asks |
| `TEST-CATALOG.md` | New in this ticket | `No change` | 65 groups; `check:test-catalog` OK on the merged tree |
| `DESIGN.md` | Rule 12 applies to this ticket | `No change` | No design rule changed |
| `RELEASE.md` | Release guide | `No change` | Names no moved test path. The catalog check is not a pre-tag check |
| `AGENTS.md` (root) | Repository instructions | `No change` | Points to TESTING.md |
| `autobyteus-web/AGENTS.md`, `autobyteus-web/README.md`, `autobyteus-web/ARCHITECTURE.md` | Describe where web tests live | `Updated` | See below |
| `autobyteus-server-ts/AGENTS.md` | Describes server tests | `Updated` | See below |
| `autobyteus-server-ts/README.md` | "Tests" section | `No change` | Commands only; points to TESTING.md |
| `autobyteus-server-ts/docs/modules/agent_work_journal.md` | Changed by both sides | `No change` | Both changes present; no old test path |
| `autobyteus-ts/docs/agent_runtime_loop_and_interrupt.md`, `event_driven_core_design.md` | Arrived with the base | `No change` | No old test path |
| The module and feature docs whose test paths the ticket rewrote (under `autobyteus-server-ts/docs/`, `autobyteus-web/docs/`, `docs/`) | Moved paths | `No change` | A search of all tracked files outside `tickets/` for the 1,155 old paths finds none (`DEL-09`) |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `TESTING.md` | Correction | "No release workflow runs the catalog check"; the four release workflows run the licensing check, and only the desktop one runs the hygiene check | The added sentence made "release workflows run them" include `check:test-catalog`; the hygiene part was already loose on the base |
| `autobyteus-web/README.md` | Addition to "Test Organization" | Group sub-folders, the catalog and the check | New layout |
| `autobyteus-web/AGENTS.md` | Addition to "Testing Overview" | A test sits in its group's folder; run the check | Same |
| `autobyteus-web/ARCHITECTURE.md` | Addition to "How We Test" | Put a test in its group's sub-folder where one exists | Same |
| `autobyteus-server-ts/AGENTS.md` | Addition to "Testing" | Same | Same |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Picking tests | The catalog is the map of the impact investigation; where each role records its plan | design-spec.md, testing-md-proposal.md | `TESTING.md` "Using the test catalog" (implementation) |
| Librarian duty | One group per folder, lines never nest | DEC-008, DEC-013 | `TESTING.md` "Keeping the catalog true", `TEST-CATALOG.md` "How to use" (implementation) |
| Running a group | Each listed file carries the key of the command that runs it | DEC-016 | `TESTING.md` "Test layers" (implementation) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| 1,155 test files in mixed folders | `<folder>/<group>/` | `TEST-CATALOG.md`; move list in `catalog/move-list.tsv` |
| `tests/helpers/studio-reads.ts` and the E2E helper's own service list | `autobyteus-server-ts/tests/helpers/studio-services.ts` | The file |
| 4 library modules among the web probes | `autobyteus-web/tests/e2e/helpers/` | `catalog/helper-moves.tsv` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalization into `personal`; merge the skills pull request.
- Notes: the skill and template changes live in `AutoByteus/autobyteus-agents` (pull request #237), not in this repository.
