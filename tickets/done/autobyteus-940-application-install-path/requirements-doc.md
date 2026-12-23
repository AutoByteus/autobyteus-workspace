# Requirements — autobyteus-940 Install an application by path

## Document Status

- Status: Approved
- Current solution revision ID: SR-002
- Package identifier: autobyteus-940-application-install-path
- Request / ticket: autobyteus-940
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) for Ryan
- Requirements owner: Solution Designer
- Date: 2026-12-23
- Approved by and reference: User (Ryan), 2026-12-23, his answer in the Solution Designer's conversation: "Yes, I want the button to disappear. I want to have a field … this field accepts only one absolute path … we don't need the dialogue anymore … this ticket needs a beta release."
- Exact approved baseline: SR-002
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: in "Install from file or folder" a `.tar.gz` can only be uploaded from the user's computer. A `.tar.gz` already on the node's machine cannot be installed; its path is refused as "not a directory".
- Desired outcome: the owner types one absolute path on the node, to a `.tar.gz` file or to a folder, and it installs. Nothing in this dialog opens the computer's file explorer.
- Success: Ryan installs `/home/…/rolepilot-0.1.0.tar.gz` on his Linux node by its path.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | Owner, Applications page, "Install from file or folder" | Types the path of a `.tar.gz` on the node, Install, agrees to the "Not checked by AutoByteus" warning -> installed; the card says "From a file" | UC-003 | New | No current supported behavior (refused) | As the steps say, on any node the window uses | Supported Normal: Ryan's request and screenshot |
| UC-002 | User | Owner, same dialog, the same application already installed from a file | Types the path of another `.tar.gz` of it -> asks to Replace -> replaced; data and settings kept | Cancel changes nothing | New | Only for an uploaded file | Same question for a path | Supported Normal: 774 UC-005 |
| UC-003 | User | Owner types a wrong path | The dialog stays open, keeps the path and says what is wrong | Nothing there; not a full path; a file that is not a `.tar.gz`; a broken or wrong application file; a file AutoByteus may not read; a folder that is no application package; larger than 100 MiB | Changed | A file gives "not a directory" | A clear message for each | Supported Normal: Task "wrong paths give a clear message" |
| UC-004 | User | Developer types a folder path | Folder used where it is; Reload later | UC-003 | Passing through | Works | Same as current | Supported Normal: 774 UC-006 |
| UC-005 | User | Owner uploads a `.tar.gz` from their own computer (file button), or picks a folder with Browse… | - | - | Removed | Works | Gone: no file button, no Browse…, no upload | Ryan, 2026-12-23 (DEC-001, DEC-004) |
| UC-006 | User | Owner chooses Reinstall on the card of a file install the node refused | Opens the same dialog, ready to give the file | As UC-003 | Changed | Focus on the file button | Focus on the path field | Supported Normal: autobyteus-816 |
| UC-007 | Contract | The published application devkit imports a folder into a running AutoByteus (`autobyteus-app dev`) | Folder linked and reloaded | Node's reason | Passing through | Works through the same node call | Same as current | Supported Normal: `studio-application-client.ts:79` |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why |
| --- | --- | --- |
| A `.zip` file | Unsupported | The package format is a `.tar.gz` (frozen contract). Ryan says "zip" for it; his file is a `.tar.gz` |
| A path typed for a different computer than the node | Unsupported | The path is always on the window's node; the field names that node |

## Scope Guardrail

- Out of scope: the application list, Update, Remove, Reload; the package file format; agent packages, skills and integrations dialogs and their Browse… buttons; the phone app; who may install (owner only stays).
- Non-goals: browsing a remote node's files; remembering the path of an installed file.
- Preserved behavior: UC-004, UC-007; the warning and Replace question; data and settings kept on Replace; an installed file is copied, so the original may be moved or deleted.
- Prerequisites: none.
- Project rule files (DESIGN.md, TESTING.md, RELEASE.md): no rule changes. Only the words that name the removed upload go from DESIGN.md.
- Review authority: a blocking finding cites a requirement, criterion or use case above; new behavior is a Requirement Gap.

## Requirements

| ID | Requirement | UCs | Priority |
| --- | --- | --- | --- |
| REQ-001 | One field takes one absolute path, of a `.tar.gz` file or of a folder, on the window's node, and names that node | UC-001, UC-004 | Must |
| REQ-002 | A `.tar.gz` given by path installs like an uploaded one: same package checks and 100 MiB limit, same warning before anything is installed, same Replace question, same "From a file" card | UC-001, UC-002 | Must |
| REQ-003 | A path that cannot be installed keeps the dialog open with the path in it and a message that names the reason | UC-003 | Must |
| REQ-004 | It works the same when the node is another machine | UC-001, UC-004 | Must |
| REQ-005 | Installing by path stays an owner action | UC-001 | Must |
| REQ-006 | Reinstall of a file install opens the dialog at the path field | UC-006 | Must |
| REQ-007 | The dialog has no button that opens the computer's file explorer, and the node no longer takes an uploaded application file | UC-005 | Must |
| REQ-008 | The change ships in a beta release | UC-001 | Must |

## Acceptance Criteria

| ID | REQ | UC | Trigger | Expected Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-002 | UC-001 | Path of a valid `.tar.gz` on the node | Warning first; after agreeing it is installed, "From a file", and opens | Server test and page probe on a real node |
| AC-002 | REQ-002 | UC-002 | Path of a second version of it | Replace question; after agreeing the new version runs with its data and settings | Server test and probe |
| AC-003 | REQ-001 | UC-004 | Folder path | Installs in place and reloads as today | Existing probe case P09 |
| AC-004 | REQ-003 | UC-003 | Each wrong path of UC-003 | Its own clear message; nothing installed; path kept | Server tests per case; probe for a missing path and a broken file |
| AC-005 | REQ-004 | UC-001 | The window uses a node in a Linux container, the file only there | Installs by path | Probe against a throwaway Linux container node built from the branch; never one of Ryan's nodes |
| AC-006 | REQ-005 | UC-001 | A phone credential | Refused | Server test |
| AC-007 | REQ-006 | UC-006 | Reinstall on a refused file install | Dialog opens with the path field focused | Web spec |
| AC-008 | REQ-007 | UC-005 | Open the dialog, in the desktop app's own node window and in a connected node's window | One field and Install; no file button, no Browse…; the upload route is gone | Web spec, probe, server test |
| AC-009 | REQ-008 | UC-001 | After the merge | A beta that holds this change is published per RELEASE.md | Release report |

## Data Continuity

No stored shape changes: a file installed by path is the existing `FILE` record with its `fileName`.

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Keep or remove the file button (upload from your own computer)? | He was shown the cost: a file on his own computer must first be copied to a node on another machine, and on Windows a file must be in a folder shared with AutoByteus. He chose removal: one field, one absolute path | Ryan | Decided 2026-12-23 |
| DEC-002 | One field or two? | The node can tell a file from a folder, so the user need not choose first. One field | Solution Designer | Decided |
| DEC-003 | Does a file given by path get the "Not checked by AutoByteus" warning? | It is as unchecked as an uploaded file, so yes. A folder has no warning today and gets none | Solution Designer | Decided |
| DEC-004 | Does the folder Browse… button go too? | He wants no file explorer here and a field that takes only a path; Browse… could pick only folders for a field that also takes files. It goes from this dialog; other dialogs keep theirs. Told to Ryan with the approval | Solution Designer | Decided |
| DEC-005 | "We don't need the dialogue anymore": which dialogue? | Read as the file explorer, which he describes in the same sentence. The install window that holds the field, the warning and the Replace question stay. Told to Ryan | Solution Designer | Decided |
| DEC-006 | Release | Ryan asked for a beta in this ticket. A stable release is not asked for | Ryan | Decided 2026-12-23 |

## Assumptions

None.

## Readiness

- Content ready for approval: Yes. Approved basis ready for design: Yes. Remaining blocker: none.
