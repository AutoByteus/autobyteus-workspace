# Docs Sync Report — autobyteus-940 Install an application by one absolute path

## Scope

- Ticket: autobyteus-940-application-install-path (`task_size` `Medium`, `architectural_risk` `High`, reviewed route)
- Trigger: code review Pass after API/E2E (CRR-002; API-REV-001)
- Bootstrap base reference: `origin/personal` `959f3da568`
- Integrated base reference used for docs sync: `origin/personal` `959f3da568` (fetched 2026-12-24; not moved)
- Post-integration verification reference: N/A — already current

## Why Docs Were Updated

- Summary: a file is now installed by its path on the node. The upload route, the file button and Browse… are gone.
- Why this should live in long-lived project docs: the node API, the node-access cases, the user page and the
  developer guide all described the upload.

## Long-Lived Docs Reviewed

The implementation and API/E2E stages updated these; delivery read each change against the code and the screenshots.

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Named the package file upload | Updated (on branch) | Only that phrase removed |
| `TESTING.md` | Named the upload call; new container rule | Updated (on branch) | The rule: never start the user's stopped Docker Desktop for a container test |
| `TEST-CATALOG.md` | A test folder went away | Updated (on branch) | |
| `RELEASE.md` | "Install from a folder and from a file still work" (listing rollback) | No change | Still true |
| `GLOSSARY.md` | "Install from a file" wording | Updated (on branch) | |
| `autobyteus-server-ts/docs/modules/application_listing.md` | Node API and install lifecycle | Updated (on branch) | Matches `application-import-path.ts`: absolute path, folder or `.tar.gz`/`.tgz`, 100 MiB |
| `autobyteus-server-ts/docs/design/node_access_model.md` | NAS-60, NAS-61 named the upload route | Updated (on branch) | |
| `autobyteus-web/docs/applications.md` | The dialog and Reinstall | Updated (on branch) | |
| `docs/custom-application-development.md`, `docs/design-cases.md` | How a file or folder is installed | Updated (on branch) | |
| `autobyteus-application-devkit/README.md`, `templates/basic/README.md` | Dialog wording | Updated (on branch) | No npm publication planned by the design |

## Docs Updated

Delivery itself changed no long-lived doc: nothing was left to correct.

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Path install | The node reads the path itself; the file must be on the node; the install is a copy; the two questions | `design-spec.md` | `application_listing.md`, `applications.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `POST /rest/application-package-files`, `applicationPackageFileClient.ts`, file button, Browse… in this dialog | `importApplicationPackage` with `acceptUncheckedFile` and `replace` | `application_listing.md`, `applications.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket, finalize into `personal`, release the beta.
- Notes: none.
