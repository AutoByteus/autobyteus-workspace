# Docs Sync Report — autobyteus-204

## Scope

- Ticket: autobyteus-204, retire the old data migrations (Large / High, reviewed route)
- Trigger: API/E2E Pass (API-REV-001) and test-code review Pass (CRR-003), handed over by the Code Reviewer
- Bootstrap base reference: `origin/personal` `d6fab8c979` (tag `v1.5.21`)
- Integrated base reference used for docs sync: `origin/personal` `9b4e5689df`, merged into the ticket branch as `c43771de95`
- Post-integration verification reference: `evidence/DLV-01-merge-gates.log`

## Why Docs Were Updated

- Summary: implementation wrote the documentation inside the ticket (45 Markdown files outside `tickets/` changed). Delivery checked it against the integrated state and found nothing further to edit.
- Why this should live in long-lived project docs: the oldest version that updates directly, and how a migration is retired, bind every later release and migration.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `RELEASE.md` | New rule "Oldest Version That Updates Directly"; the released-order list and release-notes steps changed | No change | States v1.5.14, the v1.5.21 step, the line every release's notes keep, and who may raise the version |
| `DESIGN.md` | Its migration rule names frozen shapes and the guideline | No change | Still accurate; it points to the guideline |
| `TESTING.md` | It names `faithful-upgrade-ledger.ts` for upgrade tests; the helper has no importer now | No change | The instruction stays right for the next startup test on released data. The new gated test documents its own command in its header, as the other released-build test does |
| `autobyteus-server-ts/docs/design/data_migration_guideline.md` | Retiring a migration; section 4 | No change | Points to `RELEASE.md` for the declared version |
| `docs/design-cases.md` | One history entry still says a failed identity migration holds remote features back (`NODE_IDENTITY_NOT_MIGRATED`) | No change | It is a past case; the ticket added that retired migrations a case names are read at the v1.5.21 tag |

A search outside `tickets/` for the four removed waiting-state codes and `identity_pending` finds only that history entry. The other changed module, feature and web documents were read by the code reviewer (CRR-001, CRR-002: no new broken link or anchor) and are untouched by the base refresh.

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| None by delivery | — | — | Implementation's updates are complete |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Minimum direct-update version | v1.5.14; older data is opened once with v1.5.21 | `requirements-doc.md` (DEC-001, DEC-002) | `RELEASE.md` (done by implementation) |
| Retiring a migration | Only raising the declared version allows it; the retired IDs leave the released-order list | `design-spec.md` | `data_migration_guideline.md`, `RELEASE.md` (done by implementation) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The 72 app-data migrations v1.5.14 shipped and their frozen shapes | Nothing; v1.5.21 is the way in for older data | `RELEASE.md`; the guideline says to read retired code at tag `v1.5.21` |
| "Waiting for its data migration" states of node identity, Memory Sync, custom providers and Projects | Those features work from the first request | The module and feature documents of each |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket, commit, push, merge into `personal`
- Notes: none
