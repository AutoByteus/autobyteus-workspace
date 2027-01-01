# Docs Sync Report · autobyteus-162 `application-folder-reinstall`

## Scope

- Ticket: autobyteus-162, installing an application folder again, and Reload of a folder that is gone
- Trigger: API/E2E Pass, API-REV-002
- Bootstrap base reference: `9e355bd872`
- Integrated base reference used for docs sync: `origin/personal` `1f362658e1`, merged by delivery as `39e4de8ed7`
- Post-integration verification reference: [DEL-02-integration.log](evidence/DEL-02-integration.log)

## Why Docs Were Updated

- Summary: the change itself updates seven documents, and `IR-003` reconciled them with the terminal install of autobyteus-1028. Delivery made no further edit.
- Why: a second install of a folder now asks "Replace …?", and a reload of a package folder that cannot be read is refused. Delivery checked the merged wording against `application-package-command-service.ts` (`installOrReloadFolder`, `reload`, `installFolder`).

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/applications.md` | Terminal install, gone and unreadable packages | `Updated` (in the change) | Matches the code: the terminal install finds the folder by its path and does not ask the page's question |
| `autobyteus-server-ts/docs/modules/application_listing.md` | Install by path, error codes | `Updated` (in the change) | Matches |
| `autobyteus-server-ts/docs/modules/application_orchestration.md`, `application_backend_api_gateway.md` | `backend/reload` | `Updated` (in the change) | `409` on an unreadable package folder |
| `autobyteus-web/docs/applications.md` | The Replace question | `Updated` (in the change) | Matches |
| `docs/custom-application-development.md` | Developer guide, including terminal install | `Updated` (in the change) | Its terminal-install section stays true |
| `GLOSSARY.md` | "Gone application" | `Updated` (in the change) | Matches |
| `autobyteus-application-devkit/README.md` | `install` and `dev --host studio` | `No change` | Still true: the terminal install reloads an installed folder |
| `TESTING.md` | The new container fixture | `No change` | Its general rule is unchanged; `outside-container-node.mjs` serves one suite |
| `DESIGN.md`, `RELEASE.md` | Project rules | `No change` | Nothing here changes a rule or a release step |

## Docs Updated

By the change itself: the seven documents marked `Updated` above.

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Replace of a folder | It is a reload of the package, so settings, keys and data stay | design-spec.md, DEC-003 | `applications.md` |
| Unreadable package folder | Its applications are not "gone"; both reloads are refused; Remove still works | design-spec.md, DEC-005 | `applications.md`, `GLOSSARY.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| "Application package already exists." for an installed folder | `APPLICATION_ALREADY_INSTALLED` and the Replace question | `application_listing.md` |
| A deleted package folder counting its applications as gone on Reload | The reload is refused | `applications.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verification record, archive, finalization
- Notes: none
