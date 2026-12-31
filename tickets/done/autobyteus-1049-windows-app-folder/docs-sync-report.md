# Docs Sync Report

## Scope

- Ticket: autobyteus-1049, Windows: the program in its own `App` folder.
- Trigger: delivery after API/E2E `Pass` and code review; `task_size` Medium, `architectural_risk` High.
- Bootstrap base reference: `origin/personal` `f942368f1d`.
- Integrated base reference used for docs sync: `origin/personal` `f942368f1d` (not moved since).
- Post-integration verification reference: none needed; the branch was already current.

## Why Docs Were Updated

- Summary: implementation changed the Windows folder layout, the installer's handling of older copies, the
  drive the first start proposes, the sharing refusal and the uninstall question, and updated
  `autobyteus-web/docs/electron_packaging.md` with them. Delivery checked that text against the requirements
  and the Windows evidence and found nothing to change.
- Why this should live in long-lived project docs: a later change to the installer must know that the
  uninstaller removes the program folder whole, so data must never be inside it.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/electron_packaging.md` | the Windows section describes this behaviour | `Updated` | by implementation on this branch; accurate |
| `autobyteus-web/docs/github-actions-tag-build.md` | mentions the Windows installer | `No change` | says nothing about folders |
| `DESIGN.md` | design rules | `No change` | no new project rule from this ticket |
| `TESTING.md` | Windows checks | `No change` | the Windows-only test failure is FU-1049-05 (autobyteus-1052) |
| `RELEASE.md` | release and build rules | `No change` | its build-only run for Windows packaging was done (BLD-01) |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/electron_packaging.md` | behaviour | folder layout, where the program and the data are, older copies, drive proposal, sharing rule, uninstall question | AC-019 |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Program and data folders | the data is never inside `App` | requirements DEC-001, design spec | `electron_packaging.md`, "Where the program and the data are" |
| Copies from before this ticket | setup never runs their uninstaller | requirements DEC-006 | `electron_packaging.md`, "Copies from before autobyteus-1049" |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Program directly in the chosen folder | program in `App` inside it | `electron_packaging.md` |
| Data only in `<drive>:\AutoByteus` | the install folder on the program's drive, else `<drive>:\AutoByteus` | `electron_packaging.md` |

A requirements note says autobyteus-843's record should say its default data folder is replaced; that record
is not changed on this branch (the Solution Designer's).

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket and merge into `personal`.
