# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-001`
- Approved requirements: `requirements-doc.md` at SR-001, approved by the Solution Designer within the direction
- User approval of the design: `Not required`
- Design status: `Needs Revision` since SR-002: the place, look and words of the line are with the Product Team
- Investigation notes: `investigation-notes.md`
- Authorities read (2027-01-01): `design-principles.md`, repository `DESIGN.md`. No conflict found

## Intended Change

New chat shows one line with two links while the node's package list lacks the AutoByteus agent package. The Agent Builder's line and this one share one component and one owner of the package's identity.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-005. Areas: New chat's surface, the agent packages store, the Agent Builder's line.
- Derived consumers: N/A, no stored or shared structure changes.
- Deliberately left alone: the server; Settings → Agent Packages; `agentBuilderStore.presence` (it asks another question: is there a builder); the Agent Builder's words; the phone.
- Project rule files (`DESIGN.md`, `TESTING.md`, `RELEASE.md`): **not changed**.
- Follow-ups: None.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`. One new component, one small utility, three edited source files and two message files in `autobyteus-web`, plus tests and two documents.
- Architectural risk: `Low`. No contract, stored data, security, concurrency or ownership boundary changes. The list, its query and its live updates exist; the prototype proved the whole path on a real node (INV-07).
- Escalation trigger: a server change, a stored value, or any change to what Settings or Agent Builder does.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | New | none | New chat opens → packages store reads the list once → line → GitHub or Settings | DS-001 |
| UC-002 | New | Settings imports; the store takes the returned list | unchanged; the line follows the store | DS-002 |
| UC-003 | New | none | as UC-001; the package is found, no line | DS-001 |
| UC-004 | New | change feed → `reloadIfLoaded` (only after Settings was opened) | the same; New chat has loaded the list | DS-002 |
| UC-005 | Refactored | `BuilderPackage.vue` holds the markup | `BuilderPackage.vue` passes its words to the shared line | DS-003 |
| UC-006 | Passing through | `ChatNewSurface.vue` → `RunDraftComposer.vue` | the same | - |

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`. Current design issue found: `No`.
- Structural triggers: *Capability-area reuse* and *Ownership overlap*: a second line with the same two links and the same address. Response: one shared component; the address and the recognition of the package get one owner. *Empty indirection*: `BuilderPackage.vue` stays as the place of its words and look, used by two callers (`BuilderMain.vue`, `AgentEventMonitor.vue`); it is no empty layer.
- Root cause classification: `No Design Issue Found`. Refactor needed now: `Yes`, only the extraction above.

## Data Contract / Persisted Data

`Not Affected`: the existing `agentPackages` query is used as it is, and nothing is stored.

## Data-Flow Spines

| Spine ID | Scope | Use Cases | Attached At | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001, UC-003 | - | User opens New chat | The line, and Settings with the address | `agentPackagesStore` for the fact, `ChatNewSurface` for showing it |
| DS-002 | Return/Event | UC-002, UC-004 | DS-001 at `agentPackagesStore` | The node's package list changes | The line comes or goes | `agentPackagesStore` |
| DS-003 | Primary | UC-005 | - | User opens Agent Builder without a builder | GitHub, or Settings with the address | `BuilderMain` (unchanged) |

- DS-001: `ChatNewSurface (mounted) -> agentPackagesStore.readOnce -> waitForBoundBackendReady -> GetAgentPackages -> agentPackagesStore.autobyteusPackageMissing -> AutobyteusPackageLine -> /settings?section=agent-packages&source=…`
- DS-002: `package change on the node -> agentPackageDefinitionChangeFeed -> agentPackagesStore.reloadIfLoaded -> autobyteusPackageMissing -> line`; an import in this window sets the list directly (`importAgentPackage`).
- DS-003: `BuilderMain / AgentEventMonitor -> BuilderPackage -> AutobyteusPackageLine -> /settings?…`

## Ownership

```text
agentPackagesStore (stores/agentPackagesStore.ts; existing, modified)
- Decides: now: nothing about a certain package. After: whether the AutoByteus package is missing
  (`autobyteusPackageMissing`: the list was read and no entry is that package)
- Holds or writes: the list, as now. Starts: one read on request (`readOnce`), none when the list is loaded
- Does not own: the package's address and name

utils/agentPackages/autobyteusAgentPackage.ts (planned)
- Decides: the package's address (`AUTOBYTEUS_AGENT_PACKAGE_URL`) and which `source` is that package
- Holds, creates, starts, publishes: none

AutobyteusPackageLine (components/agentPackages/AutobyteusPackageLine.vue; planned)
- Decides: the two links, where each leads, and their look. Words come as props, text style as a class
- Does not own: when it is shown (its page), the words (the page's message file)

ChatNewSurface (existing, modified)
- Decides: after: where the line stands, and asks for the list when it opens
```

Ownership overlap check, one pass: "the package's address" had one owner that would get a second user, so it moves to the utility and leaves `agentBuilderStore`. "Is the package there" (`agentPackagesStore`) and "is there a builder" (`agentBuilderStore.presence`, `:75-78`) stay separate: different inputs (package list, definitions' category) and different answers today for a user with an older import (INV-03) or with a builder from another package.

## Details That Are Decided

- **Recognition.** The last part of `source`, split at `/` and `\`, without `.git`, case ignored, equals `autobyteus-agents`. This covers GitHub, a fork and a local clone.
- **Unknown.** The built-in entry is always in the list (INV-04), so an empty list means "not read": `autobyteusPackageMissing` is false. A failed read is logged and leaves it so; the next opening of New chat reads again.
- **`readOnce`** waits for the node like the definition stores (INV-08), then uses the existing `fetchAgentPackages`. It must not reject: New chat does not depend on it. Do not read the list on each opening; the feed keeps it current.
- **Place.** The composer's wrapper in `ChatNewSurface.vue` becomes `relative`; the line is `absolute inset-x-0 top-full` in it, `px-4 pb-4 pt-6 text-center text-sm leading-6 text-gray-500`. It stands below the members line and the "Starting …" line, which are inside the wrapper, and takes no part in the centring.
- **Words.** `chat.new.package.{before,link,after,action,end}` in `localization/messages/{en,zh-CN}/chat.ts`, texts of REQ-002.
- **Test IDs.** The line on New chat: `chat-new-package`. The links in the shared component: `autobyteus-package-github`, `autobyteus-package-settings`; the two `builder-package-…` IDs go. `builder-package` stays.

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `ChatNewSurface.vue` | `agentPackagesStore`, `AutobyteusPackageLine.vue` | DS-001 | Allowed |
| `agentPackagesStore` | `autobyteusAgentPackage.ts`, `windowNodeContextStore` | DS-001 | Allowed |
| `AutobyteusPackageLine.vue` | `autobyteusAgentPackage.ts` | DS-001, DS-003 | Allowed |
| `BuilderPackage.vue` | `AutobyteusPackageLine.vue` | DS-003 | Allowed |
| `autobyteusAgentPackage.ts` | any store or component | - | Forbidden (it takes a string) |
| `ChatNewSurface.vue`, `agentPackagesStore` | `agentBuilderStore` | - | Forbidden |

## File Mapping And Change Inventory

| File (`autobyteus-web/`) | Change | Concern |
| --- | --- | --- |
| `utils/agentPackages/autobyteusAgentPackage.ts` | Add | The package's identity |
| `components/agentPackages/AutobyteusPackageLine.vue` | Add | The sentence with its two links |
| `stores/agentPackagesStore.ts` (334 lines now, about 350 after) | Modify | `readOnce`, `autobyteusPackageMissing` |
| `components/chat/ChatNewSurface.vue` | Modify | Shows the line |
| `components/workspace/agent/BuilderPackage.vue` | Modify | Its words and look, through the shared line |
| `stores/agentBuilderStore.ts` | Modify | `BUILDER_PACKAGE_URL` removed |
| `localization/messages/en/chat.ts`, `zh-CN/chat.ts` | Modify | The words |
| `components/builder/__tests__/{BuilderPageParts,BuilderConversation}.spec.ts`, `components/workspace/team/__tests__/TeamWorkspaceView.spec.ts` | Modify | Mocks without the removed constant; new link IDs |
| `tests/e2e/agent-builder/agent-builder-page-probe.mjs` | Modify | New link IDs (`:314`, `:316`) |
| `docs/chat.md`, `docs/agent_builder.md` | Modify | New chat: the line, when it shows, how the package is recognized. Agent Builder: the shared line |
| `components/builder/BuilderMain.vue`, `components/workspace/agent/AgentEventMonitor.vue`, `services/agentPackages/agentPackageDefinitionChangeFeed.ts`, `components/settings/AgentPackagesManager.vue` | Keep | On the spines |

Removal: `BUILDER_PACKAGE_URL` → `AUTOBYTEUS_AGENT_PACKAGE_URL`; the markup in `BuilderPackage.vue` → the shared line. No old name is kept. No dead code was found in the touched files.

## Design Walk

| UC | Walk | Result |
| --- | --- | --- |
| UC-001 | Fresh node: list has the built-in entry only → missing → line → Settings with the address. List unreadable → no line, New chat works | Holds (INV-07; the unreadable list is for a test, AC-005) |
| UC-002 | Import answers with the new list → not missing → no line on return. Failed import: the list is unchanged | Holds (INV-07) |
| UC-003 | GitHub, old import, fork, local clone: recognized by `source`, never by content | Holds; the walk over an old import turned down the `agent-builder` category (DEC-002) |
| UC-004 | The feed reloads only loaded lists; `readOnce` marks it loaded | Holds (INV-07) |
| UC-005 | Same words, classes and links through the shared line | Holds |
| UC-006 | The line is outside the flow: same field position; menus open upward and cover nothing below | Holds (INV-07). The members line of a team is inside the wrapper, so the line stands below it; measure it (AC-006) |

## Guidance For Implementation

- `evidence/prototype.patch` applies to the base and passed the type check; take it as a start and finish it: comments in the files' style, tests, documents.
- Tests: recognition table (AC-003); store: missing, present, unknown, failed read, one read only; New chat: the line with its two links, absent when present or unknown (AC-001, AC-005); the builder's tests with the new IDs (AC-007).
- For API/E2E: `evidence/prototype-probe.mjs` holds the browser journey for AC-001, 002, 004 and 006. Where a lasting browser case belongs is its decision under `TEST-CATALOG.md`.
