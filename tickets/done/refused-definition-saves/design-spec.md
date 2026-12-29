# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-001`
- Approved requirements: `requirements-doc.md` at SR-001, approved by the Solution Designer within the Task's direction (user informed 2026-12-29)
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md` (F1 to F10)
- Authorities read: `references/design-principles.md`, the project's `DESIGN.md`, 2026-12-29
- Conflicts with the general principles: none

## Current-State Read

Saving an AgentOrg or a Team ends in one owner of the folder write, `DefinitionPackageTransaction.commit`: under a lock it checks the revision, prepares a staging folder next to the definition, validates it, writes a journal, swaps the folders, and removes the journal. Two gaps (F1, F4): what fails before the journal leaves the staging folder, and a broken file on disk looks like any other changed file.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`. Four source files (one new, about 35 lines), one new test file, two module docs.
- Architectural risk: `Low`. No stored shape, GraphQL schema, lock or save order changes. The only thing deleted is the folder the same call created. The refusal reuses a code and text the app already has.
- Escalation trigger: any change to a successful save, to `recover`, or to how definition folders are listed.

## Architecture Investigation Evidence

F1 to F10 in the investigation notes, with file and line or evidence path.

## Intended Change

A refused save removes the folder it prepared. A refused file write reads the definition's folder again and, when its files are broken, names the broken file instead of a conflict.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-003; the folder write, the two definition services' update, one new function, dead code in the touched files (F3), module docs.
- Derived consumers: `N/A`, no stored or shared structure changes.
- Deliberately left alone: `recover` and the swap; the listing and the watcher; the services' own check of a stale draft (it compares with the last working version, and refreshing does help there); Agents; the web.
- Follow-ups: FU-001, FU-002.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Production Path | Target Production Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001, UC-002 | Changed | GraphQL mutation → definition service → file provider → `commit`: stage, validate fails → `recover` finds no journal → error; the stage stays | same, but a failure before the journal removes the stage, then the same error | DS-001 |
| UC-003 | Changed | → `commit`: revision on disk differs → conflict error → GraphQL → web shows its text | → conflict error → the service calls `refuseDefinitionSave` → folder read again → its load issue becomes the error | DS-001, DS-002 |
| UC-004 | Passing through | → conflict | → conflict → read again, no issue → the same conflict error | DS-001, DS-002 |
| UC-005 | Passing through | stage → journal → swap | unchanged | DS-001 |
| UC-006 | Passing through | personal settings only; `fileStore.update` not called | unchanged | – |

## Relevant Supplemental Task Artifacts

`evidence/SD-01-*` (reproduction), `evidence/SD-02-*` (trial). The patch shows the design works; it is not normative.

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix`
- Current design issue found: `Yes`, small: the write's clean-up covers only the part after the journal.
- Structural triggers: none. Checked: a second owner of "is this file broken" (avoided by reusing the store's load issue, F6); a rule copied into two services (avoided by one function).
- Deviations from a principle: `None`
- Root cause classification: `Local Implementation Defect` (F1), `Missing Invariant` (F4)
- Refactor needed now: `No`; the owners are right.

## Data Contract

`Not Affected`: no stored or exchanged shape changes. The GraphQL error keeps its form (message, `extensions.code`); in UC-003 the code is the load issue's.

## Persisted Data / State Transition Decision

`Not Affected`. Folders left by earlier refused saves stay, listed with their path (DEC-002).

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001 to UC-005 | – | GraphQL mutation | Folder on disk | `DefinitionPackageTransaction` | The write |
| DS-002 | Return-Event | UC-003, UC-004 | DS-001 at the definition service, after `fileStore.update` fails | Write error | Error the user sees | `refuseDefinitionSave` | What the user is told |

**Area:** the four source files in the file mapping, and the store and reloader (kept).

- DS-001: `GraphQL resolver -> definition service -> file provider -> DefinitionPackageTransaction.commit -> disk`
- DS-002: `write error -> refuseDefinitionSave -> reloader.reloadFoldersNow -> store.getEntry().issue -> error -> GraphQL -> web`

## Ownership Map

```text
DefinitionPackageTransaction (collaboration-definition-admission/providers; existing, modified)
- Decides: when a folder write is complete, refused or in conflict
- Now: cleans up only after the journal is written
- After: before the journal it removes its own staging folder on any failure; after it, `recover` as today
refuseDefinitionSave (agent-package-definitions/services/refused-definition-save.ts; planned)
- Decides: whether a refused write is reported as the definition's load issue or as the write's own error
- Does not own: what a broken file is (the folder readers and the store)
AgentTeamDefinitionService, AgentOrgDefinitionService (existing, modified)
- After: pass a failed `fileStore.update` to `refuseDefinitionSave`; nothing else
```

## Existing Capability Reuse Check

| Need | Existing Holder | Decision |
| --- | --- | --- |
| Why a definition's files cannot be read | `DefinitionLoadIssue` in the store, filled by the reloader | Reuse |
| One place for the rule both services need | none (searched `agent-package-definitions/`, `collaboration-definition-admission/`) | Create `refused-definition-save.ts` beside the store and reloader it uses |

## Ownership Overlap Check (Mandatory)

| Pass | Item | Verdict | Reason |
| --- | --- | --- | --- |
| 1 | "The files on disk differ from the draft" (service's stale-draft check; `commit`'s check) | Separate owners, existing | One compares with the version the app shows, the other with the disk at the moment of writing |
| 1 | "The files are broken" | One owner | The folder readers; the new function only asks |

## Dependency Rules

| From | To | Used By | Verdict |
| --- | --- | --- | --- |
| Both definition services | `agent-package-definitions/services/refused-definition-save.ts` | DS-002 | Allowed; both already import `agent-package-definitions/services` |
| `refused-definition-save.ts` | `AgentPackageDefinitions` (types only) and the domain types | DS-002 | Allowed |
| `DefinitionPackageTransaction` | the store or reloader | – | Forbidden: the write must not know the loaded definitions |

Module cycles on the trial: no new folder pair.

## Interface Boundary Mapping

| Interface | Responsibility | Identity | Notes |
| --- | --- | --- | --- |
| `refuseDefinitionSave(definitions, kind: "agent_team" \| "agent_org", id, writeError): Promise<never>` | Throws the load issue as an error, else `writeError` | kind and ID | For a definition without its own folder (F10) it throws `writeError` and reads nothing |

The error: message `The definition's files cannot be read, so nothing was saved. <path>: <reason>`, `code` = the issue's code.

## Target File Mapping

| Path (`autobyteus-server-ts/`) | Change | Responsibility / what changes |
| --- | --- | --- |
| `src/collaboration-definition-admission/providers/definition-package-transaction.ts` | Modify | Copy or create the stage, write, validate and write the journal in one `try`; on failure remove the stage and rethrow. The swap keeps its own `try` with `recover`. Delete `read`, the conflict error's two fields and its `export` (F3) |
| `src/agent-package-definitions/services/refused-definition-save.ts` | Add | `refuseDefinitionSave` and its error class (not exported) |
| `src/agent-org-definition/services/agent-org-definition-service.ts` | Modify | `fileStore.update(candidate).catch(…refuseDefinitionSave…)` |
| `src/agent-team-definition/services/agent-team-definition-service.ts` | Modify | The same; drop `?? "shared"` at line 397 (F3) |
| `tests/unit/collaboration-definition-admission/refused-definition-saves.test.ts` | Add | From SD-01, plus the personal-only save (AC-006) |
| `docs/modules/agent_team_definition.md` (atomic save), `docs/modules/agent_orgs.md` (saves) | Modify | A refused save leaves nothing; a broken file is named instead of a conflict |
| `agent-package-definition-{store,reloader}.ts`, the two file providers, the web | Keep | – |

## Legacy Removal Policy And Removal Plan (Mandatory)

- Compatibility wrappers kept: `None`.

| Item Removed | Why | Replaced By |
| --- | --- | --- |
| `DefinitionPackageTransaction.read` | no caller | nothing |
| `DefinitionRevisionConflictError.expectedRevision`, `.actualRevision`, its `export` | never read | nothing |
| `?? "shared"` | the value is never null | the plain comparison |

## Alternatives Rejected

- Check the store's issue before the write: misses a break not yet noticed, and could refuse a save that works today (F7).
- Validate the broken folder inside `commit`: the write's validation is stricter than the reader, so a readable but unusual file that really changed would be called broken; and it would be a second judge of "broken".

## Design Walk

| UC | Walk | Result |
| --- | --- | --- |
| UC-001, UC-002 | Validation throws before the journal → stage removed → same error. If removing fails, the original error is still reported | Pass (SD-02) |
| UC-003 | Conflict → folder read again → issue → message with path and reason; nothing written | Pass (SD-02, both kinds, both files) |
| UC-003, file missing | `commit` or `locate` fails with its own error → read again → "org.md is missing." | Pass by reading |
| UC-004 | Conflict → read again, no issue → conflict | Pass (SD-02) |
| UC-005, UC-006 | No failure, or no write: the new code is not reached | Pass; 404 existing tests on the trial |
| Org-owned Team | Provider refuses "only through their atomic parent AgentOrg save" → no own folder → same error | Pass (existing test covers the refusal) |

## Risks

- During a refused save the staging folder is on disk for a moment, as in a valid save, so the watcher may see it come and go. AC-003 checks the list afterwards on a running server.

## Guidance For Implementation

- Start from SD-01: see it fail on the base, then make it pass.
- Test impact plan: group `team-org-definitions` (code and new test file); `agent-packages` (new source file under its code); the unit folder `tests/unit/personal-settings`. Follow `TESTING.md` and `TEST-CATALOG.md`.
- API/E2E: AC-003 and AC-004 through GraphQL on a running test server, own data folder. Never a user node.
- No rule file changes. No release.
