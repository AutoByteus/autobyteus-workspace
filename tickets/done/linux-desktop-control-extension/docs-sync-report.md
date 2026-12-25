# Docs Sync Report: Desktop Control (autobyteus-60)

## Scope

- Ticket: autobyteus-60, `tickets/in-progress/linux-desktop-control-extension`
- Trigger: `/code_reviewer`, ready to release on contract version 7 (CRR-010), delivery round `DR-003`; first synced
  in `DR-002`
- Bootstrap base reference: `origin/personal` `3060fe3960`
- Integrated base reference used for docs sync: `origin/personal` `19397e0ec8` (core `118d3ddc72`); extensions
  `origin/main` `3dc7559` (`426a2e4`)
- Post-integration verification reference: `evidence/IMP-27-merge-gates-v7.log` to `IMP-33-*` (API-R08)
- `DR-003` change: the two lines that still said contract version 6 for Desktop Control now say 7 (CR-005):
  `autobyteus-web/docs/settings.md` and the extensions `README.md` table. Implementation renumbered the rest.

## Why Docs Were Updated

- Summary: implementation's documents cover the role, the tools and the contract. Against the merged state, one heading
  was stale, one test list was incomplete, and the Settings guide had no entry for the new card.
- Why this belongs in long-lived docs: each is what a later reader uses to find the contract range, the tests and the
  behavior of a card on Settings → Extensions.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | The extension contract grows | `No change` | Its exception names no version numbers |
| `TESTING.md` | New section on desktop session behaviour | `No change` | Matches how API/E2E ran it |
| `RELEASE.md` | A new extension is released | `No change` | The order per extension is in the extensions `README.md`, which the guide points to |
| `GLOSSARY.md` | New terms | `No change` | Three terms, correct on the merged state |
| `TEST-CATALOG.md` | Group `desktop-control` | `No change` | `check:test-catalog` passes on the merged tree |
| `autobyteus-server-ts/docs/modules/extensions.md` | The new contract version | `Updated` | |
| `autobyteus-server-ts/docs/modules/desktop-control.md` | New module doc | `Updated` | |
| `autobyteus-server-ts/docs/modules/README.md` | Index row | `No change` | |
| `autobyteus-web/docs/settings.md` | Describes each card on Settings → Extensions | `Updated` | |
| extensions `README.md`, `DESIGN.md`, `TESTING.md` | The contract version, program files, release order, live tests | `Updated` (`DR-003`, one table row) | Say 7 for Desktop Control; order: app, package, catalog entry |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `docs/modules/extensions.md` | Correction | Heading range (now 1 to 7); a blank line between the version 4 and version 5 paragraphs | The heading was one behind; the two paragraphs ran together |
| `docs/modules/desktop-control.md` | Completion | Names the integration and built-node tests | API/E2E added them after the doc was written |
| `autobyteus-web/docs/settings.md` | Addition | "Extensions → Desktop Control" | The new card was missing from the guide |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The card's behavior | Allow, Stop, Resume, Forget, Remove, lock, idle end, where it is not available | `requirements-doc.md`, `design-spec.md` | `autobyteus-web/docs/settings.md` |

## Removed / Replaced Components Recorded

`None`: no product component is removed or replaced.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalization and release (DEC-013)
- Notes: documentation only; no rerun needed for these edits
