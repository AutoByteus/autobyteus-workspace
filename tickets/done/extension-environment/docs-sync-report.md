# Docs Sync Report: extension-environment (autobyteus-94)

## Scope

- Ticket: `extension-environment` (autobyteus-94). `Medium` / `High`, reviewed route.
- Trigger: `/code_reviewer`, CRR-002 `Pass` after API-REV-001.
- Bootstrap base reference: AutoByteus `origin/personal` `a7fef927d4`; extensions `origin/main` `ae4dba9`.
- Integrated base reference used for docs sync: the same two commits (neither target had advanced).
- Post-integration verification reference: not needed (already current).

## Why Docs Were Updated

- Summary: the implementation wrote the documents for `requires`. Delivery closed the two open review findings and put the new section where it does not split another one.
- Why this should live in long-lived project docs: the extension contract is frozen across versions and is the only description an extension author has.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/extensions.md` | The extension contract | `Updated` | CR-001, CR-002, section order |
| `autobyteus-web/docs/settings.md` | The Extensions card | `No change` | Implementation's text matches the pictures of the built app |
| `GLOSSARY.md` | New term "User's desktop" | `No change` | Entry present |
| `TEST-CATALOG.md` | New test folder | `No change` | Line present; `check:test-catalog` passed (API-11) |
| `TESTING.md` | A test node now refuses an extension that declares a desktop | `Updated` | One factual note at "A node that reads a signed list"; no rule added or reworded |
| `DESIGN.md` | Rule 9 (contract grows by optional fields), rule 12 | `No change` | The change follows both as written |
| `RELEASE.md` | Release order and checks | `No change` | Followed as written |
| extensions `README.md` | Desktop Control's row, section, release order | `No change` | Updated by implementation |
| extensions `RELEASE.md`, `DESIGN.md`, `TESTING.md` | Package and catalog steps | `No change` | Still accurate |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/extensions.md` | Correction | Says the node reads only GNOME's version, so another desktop with a `minVersion` never fits (CR-002); removed "The list, Install and Update each read it once." (CR-001); moved "What the computer must have" below "The form of a tool", which had ended up under its heading | A true contract document |
| `autobyteus-server-ts/src/extensions/services/extension-manager.ts` | Source comment only | The comment on `host()` no longer claims one request never reads the desktop twice (CR-001) | This ticket introduced it; one comment line, no code |
| `TESTING.md` | Note | A node started by a test sees no user's desktop unless the variables are given | The next test of such an extension needs it |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| `requires.desktop` | Form, what fits, unknown forms, what belongs in it | `design-spec.md` | `extensions.md` |
| Reading the user's desktop | Variables, `gnome-shell --version`, what is kept | `design-spec.md` | `extensions.md` |

## Removed / Replaced Components Recorded

None: nothing was removed or replaced.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: build-only runs, archive the ticket, finalize, release (DEC-009).
- Notes: docs commit `f3eb01b1e1`.
