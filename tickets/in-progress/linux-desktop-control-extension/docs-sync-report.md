# Docs Sync Report: Desktop Control (autobyteus-60)

## Scope

- Ticket: autobyteus-60, `tickets/in-progress/linux-desktop-control-extension`
- Trigger: `/code_reviewer`, ready for delivery again (CRR-008), delivery round `DR-002`
- Bootstrap base reference: `origin/personal` `3060fe3960`
- Integrated base reference used for docs sync: `origin/personal` `250b265b04` (core `4b5efb5136`); extensions
  `origin/main` `e971730062` (`b5d0e8cbb4`)
- Post-integration verification reference: `evidence/delivery/DR-002-rerun-after-refresh.log`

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
| `autobyteus-server-ts/docs/modules/extensions.md` | Contract version 6 | `Updated` | |
| `autobyteus-server-ts/docs/modules/desktop-control.md` | New module doc | `Updated` | |
| `autobyteus-server-ts/docs/modules/README.md` | Index row | `No change` | |
| `autobyteus-web/docs/settings.md` | Describes each card on Settings → Extensions | `Updated` | |
| extensions `README.md`, `DESIGN.md`, `TESTING.md` | Version 6, program files, release order, live tests | `No change` | Say 6 throughout; order: app, package, catalog entry |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `docs/modules/extensions.md` | Correction | Heading "versions 1 to 6"; a blank line between the version 4 and version 5 paragraphs | The heading said 1 to 5 above a version 6 paragraph; the two paragraphs ran together |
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
- Next delivery action: the user's desktop check (AC-007, AC-010, last part of AC-002)
- Notes: documentation only; no rerun needed for these edits
