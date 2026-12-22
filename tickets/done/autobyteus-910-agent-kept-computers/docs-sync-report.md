# Docs Sync Report

## Scope

- Ticket: autobyteus-910-agent-kept-computers
- Trigger: code review handoff after CRR-004 (test-code review, pass), on the reviewed route. Task size Medium,
  architectural risk High.
- Bootstrap base reference: `origin/personal` at `2adb47d78c`
- Integrated base reference used for docs sync: `origin/personal` at `e19bc82c07`, merged into the ticket branch as
  `bc9c5d22d6`
- Post-integration verification reference: rerun plan in `release-deployment-report.md`

## Why Docs Were Updated

- Summary: the ticket already updated the long-lived docs for the new behavior. Delivery added the one missing line that
  code review recorded as CR-003 (Low): the source file list of the computers module did not name
  `computer-browser-close.ts`.
- Why this should live in long-lived project docs: the list is how a reader finds which file owns the browser close
  before a stop.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/computers.md` | The module's own doc; CR-003 | `Updated` | File list line added; "Kept computers" and the tool behavior are accurate |
| `GLOSSARY.md` | New meaning of a computer that stays; changed on both sides of the merge | `No change` | Updated by the ticket; the merge kept both sides' paragraphs |
| `autobyteus-web/docs/workspace_layout.md` | Computers tab behavior | `No change` | Updated by the ticket |
| `docs/custom-application-development.md` | What an application's agent may do | `No change` | Updated by the ticket |
| `docs/design-cases.md` | Recorded design cases about computers | `No change` | Already correct in the ticket's state |
| `autobyteus-server-ts/docs/modules/extensions.md` | Mentions the Computer Engine and computers | `No change` | Says nothing this change makes untrue |
| `autobyteus-server-ts/docs/design/node_access_model.md` | A test on its rows changed | `No change` | No rule changed; NAS-86 stays unnamed by a test (FU-910-06, DEC-014) |
| `autobyteus-web/docs/settings.md`, `autobyteus-web/docs/terminal.md` | Mention computers or the Settings page | `No change` | Accurate |
| `applications/computer-desk/` docs | An application that uses the computer tools | `No change` | It creates temporary computers only |
| `DESIGN.md` | Project design rules | `No change` | No new project rule |
| `TESTING.md` | Project testing rules; the ticket's recorded red cases | `Needs follow-up` | Proposed fix to Rule 9, not edited here; see Delivery Continuation |
| `RELEASE.md` | Release rules used by this delivery | `No change` | Followed as written |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/computers.md` | Source file list | Added `computer-browser-close.ts`: closes a kept computer's browser over DevTools before its stop, so that a fresh login is written to disk | CR-003 |

The ticket's own commits also updated `GLOSSARY.md`, `computers.md`, `workspace_layout.md` and
`custom-application-development.md`.

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Browser close before a stop | Every Stop of a computer that stays closes its browser first, because Chromium writes a fresh login to disk late; engine stops do not | `design-spec.md`, `investigation-notes.md` (SR-013), DEC-017 | `computers.md` (in the ticket's commits and the line added here) |
| Agent-created computers that stay | A named computer is the user's: same list, limits and rules; only the user deletes it | `requirements-doc.md` (DEC-001, DEC-004) | `GLOSSARY.md`, `computers.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| "A kept computer is one the user made in Settings" | It is the user's, made in Settings or by an agent with `create_computer { name }` | `GLOSSARY.md` |
| Limit of 4 computers that stay | Limit of 8; 4 running, unchanged | `computers.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verification from the evidence, finalization into `personal`, beta release (DEC-016).
- Notes: proposed guide fix for the project owner, not made here: `TESTING.md` Rule 9 ("Fix every failure you hit")
  reads as if a ticket must repair failures of the base. Ryan's word of 2026-12-22 is that a team does its own ticket;
  DEC-015 applied that here. The delivery of autobyteus-912 proposed the same change.
