# Docs Sync Report

## Scope

- Ticket: autobyteus-72, an application can require an extension
- Trigger: test-code review Pass (CRR-002); reviewed route; size Medium, risk High
- Bootstrap base reference: `origin/personal` 1ef51a4a18
- Integrated base reference used for docs sync: `origin/personal` f0dc55a149
- Post-integration verification reference: merge fade176b4e; `release-deployment-report.md`

## Why Docs Were Updated

- Summary: a new key of the public application package, a new SDK call, two new node routes, one new
  phone permission and a new notice. Developers, node maintainers and users each need their part.
- Why this should live in long-lived project docs: it is a published contract and an access rule.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `docs/custom-application-development.md` | Developer contract | `Updated` (on the branch) | "Required extensions"; the 0.7.0 version row and note added at the SDK release (936aa960a4) |
| `GLOSSARY.md` | New term | `Updated` (on the branch) | "Required extension" |
| `autobyteus-server-ts/docs/modules/applications.md`, `extensions.md` | Server behavior | `Updated` (on the branch) | |
| `autobyteus-server-ts/docs/design/node_access_model.md` | New routes and phone permission | `Updated` (on the branch) | NAS-104, NAS-105; merged with the base's NA-4 change |
| `autobyteus-server-ts/docs/features/remote_access.md` | Phone | `Updated` (on the branch) | |
| `autobyteus-web/docs/applications.md`, `settings.md` | The notice and the settings link | `Updated` (on the branch) | |
| SDK contracts, frontend SDK and devkit READMEs | Public packages | `Updated` (on the branch) | |
| `applications/computer-desk/README.md` | The sample declares an extension | `Updated` (on the branch) | |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | Project rules | `No change` | No rule changed; the probes' unstated host inputs are FU-007 |
| `TEST-CATALOG.md` | New tests | `No change` | The new files are in existing groups' folders; `check:test-catalog` passes |

## Docs Updated

All updates were written on the branch by implementation and reviewed (CRR-001). Delivery read the
developer documentation, the glossary and the package READMEs against the built behavior shown in the
evidence and changed nothing.

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| A required extension only informs | No entry, launch or update depends on it | `design-spec.md`, `requirements-doc.md` (DEC-001) | `GLOSSARY.md`, server `applications.md` |

## Removed / Replaced Components Recorded

None.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: none; finalized and released (`release-deployment-report.md`)
- Notes: none
