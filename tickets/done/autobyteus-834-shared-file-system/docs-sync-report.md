# Docs Sync Report

## Scope

- Ticket: autobyteus-834, Shared File System (`task_size=Large`, `architectural_risk=High`, reviewed route)
- Trigger: code review pass of the validated package (CRR-007 test-code review; CRR-006 source review; API-REV-002)
- Bootstrap base reference: `origin/personal` (AutoByteus), `main` (file server, extensions)
- Integrated base reference used for docs sync: AutoByteus `origin/personal` `cb88731622`, merged into the ticket branch
  as `d22c1200ad`; extensions `origin/main` `16d283b` and file server `main` `6fe01d6`, both already contained
- Post-integration verification reference: the merged base commits are ticket records of another ticket only, so no
  earlier result is reached and nothing was rerun (release-deployment report)

## Why Docs Were Updated

- Summary: the implementation had already written the module, design and release documents. Delivery corrected two
  statements the reviews found wrong or unclear, and added the two user-facing pages that did not mention the feature.
- Why this should live in long-lived project docs: they describe who may read the share list, what a phone's refused
  stream answers, where the shared folders appear in the chat, and what the Settings page does.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `RELEASE.md` | Project release guide; the ticket adds "AutoByteus file server" | No change | Its order (app, file server, `PROGRAM_SHA256`, package, catalog; macOS questions seen first) is the order of REQ-012 |
| `TESTING.md` | Testing guideline | No change | No command in it was found wrong by the ticket's reports |
| `DESIGN.md` | Design principles | No change | No new principle from delivery |
| `GLOSSARY.md`, `TEST-CATALOG.md` | Changed by the ticket | No change | Match the implemented names |
| `autobyteus-server-ts/docs/modules/file_shares.md` | Owner of the feature | Updated | CR-010 and one misplaced limit |
| `autobyteus-server-ts/docs/design/node_access_model.md` | NAS-101 | Updated | A phone's stream upgrade answers another code |
| `autobyteus-server-ts/docs/modules/{extensions,remote_collaboration,restart_resume,shared_network_workspaces}.md` | Changed by the ticket | No change | Accurate against the integrated source as far as read |
| `autobyteus-web/docs/chat.md` | The chat's folder menu has a new group | Updated | Missing |
| `autobyteus-web/docs/settings.md` | Settings → Extensions has a new card and page | Updated | Missing |
| File server `README.md`, `DESIGN.md`, `TESTING.md`, `RELEASE.md`, `docs/` | Changed by the ticket | No change | The three limits and the door's rule are there (CRR-006) |
| Extensions `README.md` | Changed by the ticket | No change | Holds "Shared File System's order" and the limits |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/file_shares.md` | Correction | The `fileShares` query is for the owner and his phones, not "(owner only)"; the unbounded-stall limit now says it is about folders outside a share | CR-010; the old sentence read as if shares had unbounded waits |
| `autobyteus-server-ts/docs/design/node_access_model.md` | Correction | NAS-101: a phone's stream upgrade answers 403 `PHONE_ACCESS_ROUTE_REFUSED` | Observed by API/E2E (R2-E31) |
| `autobyteus-web/docs/chat.md` | Addition | The menu's **Shared File System** group and the refused start | New visible behavior |
| `autobyteus-web/docs/settings.md` | Addition | Settings → Extensions → Shared File System | New visible behavior |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Shares, carrier, door, extension channel | Already promoted by implementation | `design-spec.md` | `file_shares.md`, `GLOSSARY.md`, file server `DESIGN.md` |
| Who reads the share list | Owner and phones; no phone screen shows it | CRR-006 (CR-010) | `file_shares.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| NFS Guide under Nodes, `autobyteus-web/docs/nfs_guide.md` | Shared File System extension | `file_shares.md`, `settings.md`, `RELEASE.md` |
| Standalone NFS setup tool (`autobyteus-nfs`) | The file server program in the same repository, to be renamed `autobyteus-file-server` | `RELEASE.md`, file server `README.md` |

## No-Impact Decision

Not applicable.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: commit, gates, push of the ticket branch
- Notes: two statements in these documents are checked by the release itself. The two sentences of the extension page
  about macOS permission are checked in release step 2, and the repository rename happens in step 3.

## Blocked Or Escalated Follow-Up

Not applicable.

## Round 2 (after IR-007: CRR-011, CRR-012, API-REV-004)

- Integrated base: AutoByteus `origin/personal` `4ecc58c695` (two merges into the ticket branch); extensions
  `origin/main` and file server `main` already contained in their ticket branches.
- Conflict resolved, documents only: both sides had added a Case 68 to `docs/design-cases.md`. Both are kept; this
  ticket's is **Case 69**.

| Doc Path | Result | What Changed / Why |
| --- | --- | --- |
| `autobyteus-server-ts/docs/modules/file_shares.md` | Updated | Known limits: a folder on a network drive cannot be shared; what a Mac that refused access does (AC-013, DEC-834-26, 27); the Files panel needs a reload after access was allowed |
| File server `README.md`; extensions `README.md` | No change by delivery | The implementation wrote the new behaviour there; reviewed (CRR-011) |
| `autobyteus-web/docs/settings.md`, `chat.md` | No change | They describe the page and the menu, not refusals or macOS states |
| `release-notes.md` (ticket) | Updated | The two new limits, for the next release that lists the feature |
| `RELEASE.md`, `TESTING.md`, `DESIGN.md` | No change | No step, command or principle was found wrong |

- Result: `Pass`

After the release (step 3 and 4):

- Extensions `README.md`: the sentence that called the program checksums placeholders now says they are copied from the
  published `v0.3.0` `SHA256SUMS` (commit `b7f97b9`).
- `file_shares.md`: the empty, locked folder has its own limit, not tied to a refused Mac; seen after Remove on a Mac
  that allows access and on Linux (AC-013: "gone or empty and locked").
- `release-notes.md`: the same correction, and the extension can now be installed.
