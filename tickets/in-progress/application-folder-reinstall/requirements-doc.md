# Installing an application folder again, and Reload of a folder that is gone

## Document Status

- Status: **Approved** (SR-001, 2026-12-30) by the Solution Designer, within Ryan's direction of the same day (DEC-001, his words in investigation-notes.md). Ryan was told in the conversation. No decision is open for him.
- Task **autobyteus-162**, requested by /project_task_manager. Package `application-folder-reinstall`. Base origin/personal `9e355bd872`.
- Evidence: investigation-notes.md E1–E9. S = `autobyteus-server-ts`.

## Problem And Desired Outcome

- **Second install.** A user installs an application folder that is already installed. The answer is "Application package already exists." and the installed application is gone, also after a restart (E1).
- **Reload of a folder that is gone.** The user moved or deleted the folder and presses Reload. Either the error does not name the folder (161, API-03), or, worse, the node answers "ok": the application disappears and its saved keys are deleted (E2).
- **A test that fails in a container** (E5).
- **Desired.** Installing again gives the user what the folder holds now, and never loses the application. Reload names the missing folder and changes nothing. The container test passes in a container.

## Use Cases

| ID | Actor and trigger | Now (evidence) | Desired outcome · refusals | Status · basis |
| --- | --- | --- | --- | --- |
| UC-001 | The user installs a folder that is installed already ("Install from file or folder") | Error; the application is gone (E1) | The dialog asks "Replace …?". Replace: the application is what the folder holds now, with its settings, keys and data. Cancel: nothing changes | Changed · Task, DEC-001, DEC-002 |
| UC-002 | As UC-001, but an application in the folder is broken | Error; the application is gone | The reason is shown; the installed application stays as it was | Changed · follows from DEC-001 |
| UC-003 | The user presses Reload on an application whose folder was moved, deleted, may not be read or no longer has `applications/` | E2 | "There is no file or folder at <path> on this node." (or the reason that fits). Nothing is stopped, removed or forgotten. When the folder is back, the application works and Reload works | Changed · Task |
| UC-004 | A developer's devkit reloads one application (`POST …/backend/reload`) whose package folder is gone | 200; the application and its keys are gone (E2) | Refused with the same text | Changed · the same fault, second entry |
| UC-005 | The user removes an application whose folder is gone | Removed, with its keys | Same as current | Passing through |
| UC-006 | An application was taken out of a package folder that is still there, then Reload | It is gone and loses its keys (autobyteus-39) | Same as current | Passing through |
| UC-007 | First install of a folder; install, update, replace from the list or a file | As today | Same as current | Passing through |
| UC-008 | A developer runs the container suite in a container | Fails: the Computer Engine is not offered there (E5) | Passes | Changed · Task |

### Rejected Or Unclear Scenarios

- Two installs of one folder at the same moment: one owner presses one button; the second answers "Another action … is running" as today. Whatever the order, a rollback removes only what its own install added.
- A folder that disappears between the check and the read: milliseconds; no design.

## Scope Guardrail

**In scope:** UC-001–UC-004 and UC-008, their tests, the module docs and glossary lines that describe them, and unused code in the touched files (E7).

**Out of scope**
- The same application from a **different** folder. It is a separate install with its own settings and data, by the documented rule of autobyteus-46 (DEC-010 there). Ryan was told; a change needs his word.
- Telling the user on his own that a folder is missing (161 FU-003), as the Task says.
- Agent packages: their second install does not lose the first (E6).
- Rule files, `app-data-migrations/frozen/`, a release or a tag.

**Preserved:** package IDs, `registry.json`, the settings key, GraphQL and REST shapes and the error codes. A file install's flow. Reload asks nothing.

**Review authority:** Ryan's standing rule: architecture review, then an independent code review.

**Prerequisites:** none.

## Requirements

| ID | Use cases | Requirement |
| --- | --- | --- |
| REQ-001 | UC-001 | Installing a folder that is an installed package's folder changes nothing until the owner agrees to replace it: `APPLICATION_ALREADY_INSTALLED` with the package's ID and name, as for a package file. |
| REQ-002 | UC-001 | After he agrees, the application is what the folder holds now, under the same identity: settings, keys and data stay. There is one install, not two. A running application is stopped first, and the question says so. |
| REQ-003 | UC-002, UC-007 | A failed folder install never removes an install that was there before. |
| REQ-004 | UC-003, UC-004 | A reload whose package folder is gone or cannot be read is refused with a text that names the folder, before anything is stopped or changed. The application, its settings, keys, link trust and computers stay. |
| REQ-005 | UC-005, UC-006 | Remove works without the folder and takes the keys. An application missing from a folder that can be read is gone, as before. |
| REQ-006 | UC-008 | The container suite runs its four cases in a container and outside one, with no production code for it. |

## Acceptance Criteria

| ID | Requirement | Condition → outcome | Verification |
| --- | --- | --- | --- |
| AC-001 | REQ-001 | Second install without an answer: refused with code, package ID and name; the application, its text, key and note are there, also after a restart | Built server; fails before |
| AC-002 | REQ-002 | Folder changed (one more setting), install again, Replace: the new setting shows, one LOCAL_PATH install, text, key and note kept, also after a restart | Built server; fails before |
| AC-003 | REQ-002 | The dialog shows the Replace question for a folder, names the application, or the folder when it holds several, and the card says "Replaced" | Web test, and the page in a browser |
| AC-004 | REQ-003 | Broken manifest in the folder, Replace: refused; the application stays | Built server; fails before |
| AC-005 | REQ-004 | Folder moved, Reload: the text names it, the vault entry stays; folder back: application and Reload work | Built server; fails before |
| AC-006 | REQ-004 | The same through `POST …/backend/reload`: 409 with the text | Built server; fails before |
| AC-007 | REQ-004 | `applications/` missing or unreadable: refused, folder named | Unit; the unreadable case as a user who is not root |
| AC-008 | REQ-005 | Folder gone, Remove: removed, vault empty. One application deleted from the folder, Reload: only its key goes | Built server |
| AC-009 | REQ-006 | The container suite: 4 passed in a container | Fails before |
| AC-010 | All | Typecheck at its baseline; cycle totals 75/217/248, no new pair | Gates |

## Data Continuity

- Nothing stored changes its shape: `Not Affected`. The change keeps data that was deleted before (E2).

## Decisions

| ID | Reasoning and decision | Owner |
| --- | --- | --- |
| DEC-001 | The Task asks to refuse the second install. Ryan, 2026-12-30: "since you're installing a new application, right, I think removing the existing and putting the new there is the right approach". So a second install replaces. | User |
| DEC-002 | How: AutoByteus already asks "Replace …?" for a package file of an installed application, and says when it stops a running one. A folder gets the same question: one rule for both, no surprise stop, and without an answer nothing changes, which also meets the Task's text. | Solution Designer, within DEC-001; Ryan told |
| DEC-003 | A folder install is linked in place, so "the new one" is what the folder holds now. Replacing is therefore a reload of that package, not a removal and an install, which would delete the keys. | Solution Designer |
| DEC-004 | Broken contents are refused before anything changes, as for a file. (Reload shows such an application as unavailable, as today.) | Solution Designer |
| DEC-005 | autobyteus-39 read a deleted package folder as "its applications are gone" and deleted their keys on Reload (MP-B01, a design note under Ryan's delegation). With the Task's "Reload names the missing folder" that no longer fits: a refused reload changes nothing. The keys go with Remove, which works without the folder, so none is left behind. | Solution Designer, within the Task |
| DEC-006 | The single-application reload has the same fault and gets the same check. | Solution Designer |
| DEC-007 | Container test: a host that is no container, instead of a skip. The suite then keeps checking its four cases where our agents work. | Solution Designer, a choice the Task gives |

## Traceability

UC-001 → REQ-001, REQ-002 → AC-001–AC-003 · UC-002 → REQ-003 → AC-004 · UC-003 → REQ-004 → AC-005, AC-007 · UC-004 → REQ-004 → AC-006 · UC-005, UC-006 → REQ-005 → AC-008 · UC-007 → REQ-003 → the existing suites · UC-008 → REQ-006 → AC-009
