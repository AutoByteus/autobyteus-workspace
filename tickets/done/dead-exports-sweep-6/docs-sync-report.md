# Docs Sync Report · autobyteus-161 `dead-exports-sweep-6`

## Scope

- Ticket: autobyteus-161 (Round 37, part of autobyteus-98), dead-exports sweep part 6
- Trigger: API/E2E Pass, API-REV-001
- Bootstrap base reference: `952947ea34`
- Integrated base reference used for docs sync: `origin/personal` `4eafa32e6b`, merged by delivery as `3c495e0044`
- Post-integration verification reference: [DEL-01-integration.log](evidence/DEL-01-integration.log)

## Why Docs Were Updated

- Summary: the change itself corrects two sentences in one server module document. Delivery made no further edit.
- Why: it said a managed media URL is built from the configured base URL, and listed `ingested_context/` as if it were still written. A URL is the path `/rest/files/<category>/<file>` without a host, and nothing writes that folder now (the delete route still reaches it). Delivery checked both against `media-storage-service.ts`.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/FILE_RENDERING_AND_MEDIA_PIPELINE.md` | Describes media storage | `Updated` (in the change) | Matches the code |
| `autobyteus-server-ts/docs/modules/application_listing.md` | Names the application package GraphQL operations and source kinds | `No change` | The GraphQL schema is unchanged, the `sourceKind` input field included |
| `TESTING.md`, `DESIGN.md`, `RELEASE.md`, `TEST-CATALOG.md` | Project rules | `No change` | No rule, build input or test group changes; the catalog check passed |

A search of every `*.md` outside ticket folders for the removed names that no longer exist in server source finds nothing.

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `diagnostics` and `refreshedAt` of the application package registry, which nothing showed | Nothing. The catalog still reports a broken application in a package folder it can read | [requirements-doc.md](requirements-doc.md), DEC-006; the gap is FU-003 |
| Metadata label `tool_list_update_notice` on a tool list notice | Nothing: a notice is recognised by its sender ID | [requirements-doc.md](requirements-doc.md), DEC-005 |
| `resetInstance` on eight services | The test helper `forgetProcessInstance` | [requirements-doc.md](requirements-doc.md), DEC-007 |
| `ingestLocalFileForContext` and `storeMediaAndGetPath` of the media storage service | Nothing called them | [investigation-notes.md](investigation-notes.md) |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket and finalize into `personal`.
