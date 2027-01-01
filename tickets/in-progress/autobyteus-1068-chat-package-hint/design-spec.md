# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-003`
- Approved requirements: `requirements-doc.md` at SR-003, approved by the Solution Designer within the direction; with the Product Team's design, commit `637d5273`
- User approval of the design: `Not required`
- Design status: `Needs Revision` (SR-004: look and place)
- Investigation notes: `investigation-notes.md`
- Authorities read (2027-01-01): `design-principles.md`, repository `DESIGN.md`. No conflict found

## Intended Change

New chat shows one hint, a sentence with a button and a link, while the node's package list lacks the AutoByteus agent package. The package's identity and the way to its import get one owner, used by this hint and the Agent Builder's line.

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
| UC-001 | New | none | New chat opens → packages store reads the list once → hint → Settings or GitHub | DS-001 |
| UC-002 | New | Settings imports; the store takes the returned list | unchanged; the line follows the store | DS-002 |
| UC-003 | New | none | as UC-001; the package is found, no line | DS-001 |
| UC-004 | New | change feed → `reloadIfLoaded` (only after Settings was opened) | the same; New chat has loaded the list | DS-002 |
| UC-005 | Refactored | `BuilderPackage.vue` takes the address from `agentBuilderStore` and writes the route itself | the same markup; address and route come from the package's utility | DS-003 |
| UC-006 | Passing through | `ChatNewSurface.vue` → `RunDraftComposer.vue` | the same | - |

## Task Design Health Assessment (Mandatory)

- Change posture: `Feature`. Current design issue found: `No`.
- Structural triggers: *Ownership overlap*: the package's address and the route to its import get a second user. Response: one owner, the utility. The two hints' markup stays separate: one is a sentence with links inside it that stands in the field's place, the other a row with a button; their words, look and order of actions already differ and change for different reasons (the user wants the Builder's left as it is). The component of SR-001 that served both is dropped.
- Root cause classification: `No Design Issue Found`. Refactor needed now: `Yes`, only moving the address and the route.

## Data Contract / Persisted Data

`Not Affected`: the existing `agentPackages` query is used as it is, and nothing is stored.

## Data-Flow Spines

| Spine ID | Scope | Use Cases | Attached At | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001, UC-003 | - | User opens New chat | The line, and Settings with the address | `agentPackagesStore` for the fact, `ChatNewSurface` for showing it |
| DS-002 | Return/Event | UC-002, UC-004 | DS-001 at `agentPackagesStore` | The node's package list changes | The line comes or goes | `agentPackagesStore` |
| DS-003 | Primary | UC-005 | - | User opens Agent Builder without a builder | GitHub, or Settings with the address | `BuilderMain` (unchanged) |

- DS-001: `ChatNewSurface (mounted) -> agentPackagesStore.readOnce -> waitForBoundBackendReady -> GetAgentPackages -> agentPackagesStore.autobyteusPackageMissing -> ChatPackageHint -> /settings?section=agent-packages&source=…`
- DS-002: `package change on the node -> agentPackageDefinitionChangeFeed -> agentPackagesStore.reloadIfLoaded -> autobyteusPackageMissing -> line`; an import in this window sets the list directly (`importAgentPackage`).
- DS-003: `BuilderMain / AgentEventMonitor -> BuilderPackage -> /settings?…`

## Ownership

```text
agentPackagesStore (stores/agentPackagesStore.ts; existing, modified)
- Decides: now: nothing about a certain package. After: whether the AutoByteus package is missing
  (`autobyteusPackageMissing`: the list was read and no entry is that package)
- Holds or writes: the list, as now. Starts: one read on request (`readOnce`), none when the list is loaded
- Does not own: the package's address and name

utils/agentPackages/autobyteusAgentPackage.ts (planned)
- Decides: the package's address (`AUTOBYTEUS_AGENT_PACKAGE_URL`), the route to its import
  (`AUTOBYTEUS_AGENT_PACKAGE_IMPORT_ROUTE`: `/settings`, section `agent-packages`, source the address) and which
  `source` is that package
- Holds, creates, starts, publishes: none

ChatPackageHint (components/chat/ChatPackageHint.vue; planned)
- Decides: the hint's words, look, place below the field and the order of its two actions
- Does not own: when it is shown (ChatNewSurface)

ChatNewSurface (existing, modified)
- Decides: after: shows the hint while the package is missing and no message is being started; asks for the list when it opens
```

Ownership overlap check, one pass: "the package's address" had one owner that would get a second user, so it moves to the utility and leaves `agentBuilderStore`. "Is the package there" (`agentPackagesStore`) and "is there a builder" (`agentBuilderStore.presence`, `:75-78`) stay separate: different inputs (package list, definitions' category) and different answers today for a user with an older import (INV-03) or with a builder from another package.

## Details That Are Decided

- **Recognition.** The last part of `source`, split at `/` and `\`, without `.git`, case ignored, equals `autobyteus-agents`. This covers GitHub, a fork and a local clone.
- **Unknown.** The built-in entry is always in the list (INV-04), so an empty list means "not read": `autobyteusPackageMissing` is false. A failed read is logged and leaves it so; the next opening of New chat reads again.
- **`readOnce`** waits for the node like the definition stores (INV-08), then uses the existing `fetchAgentPackages`. It must not reject: New chat does not depend on it. Do not read the list on each opening; the feed keeps it current.
- **Place and look.** As the design's `components/chat/ChatPackageHint.vue` at `637d5273`: the composer's wrapper in `ChatNewSurface.vue` is `relative`, the hint is `absolute inset-x-0 top-full` in it. So it stands below the members line and takes no part in the centring. Sentence and the pair of actions wrap as two groups. Take its classes as they are.
- **Not in `RunDraftComposer.vue`.** The members line and "Starting …" stand there, but the Agent Builder uses it too; the hint is New chat's only.
- **When.** `draft && !draft.starting && packages.autobyteusPackageMissing`.
- **Words.** `chat.package.{missing,import,github}` in `localization/messages/{en,zh-CN}/chat.ts`, texts of REQ-002. The `chat.new.package.*` keys of SR-001 go.
- **Test IDs.** `chat-package-hint`, `chat-package-import`, `chat-package-github`. The Builder's `builder-package`, `builder-package-github` and `builder-package-settings` stay as on the base.
- **From the design repository** only the component, its place and the words are taken. Its package state, storage key and use of `agentBuilderStore` are that repository's stand-in for the node.

## Dependency Rules

| From | To | Used By | Rule |
| --- | --- | --- | --- |
| `ChatNewSurface.vue` | `agentPackagesStore`, `ChatPackageHint.vue` | DS-001 | Allowed |
| `agentPackagesStore` | `autobyteusAgentPackage.ts`, `windowNodeContextStore` | DS-001 | Allowed |
| `ChatPackageHint.vue`, `BuilderPackage.vue` | `autobyteusAgentPackage.ts` | DS-001, DS-003 | Allowed |
| `autobyteusAgentPackage.ts` | any store or component | - | Forbidden (it takes a string) |
| `ChatNewSurface.vue`, `ChatPackageHint.vue`, `agentPackagesStore` | `agentBuilderStore` | - | Forbidden |

## File Mapping And Change Inventory

| File (`autobyteus-web/`) | Change | Concern |
| --- | --- | --- |
| `utils/agentPackages/autobyteusAgentPackage.ts` | Add | The package's identity and the route to its import |
| `components/chat/ChatPackageHint.vue` | Add | The hint of New chat |
| `components/agentPackages/AutobyteusPackageLine.vue` (only on this branch, SR-001) | Remove | Replaced by `ChatPackageHint.vue`; the Builder's line has its own markup again |
| `stores/agentPackagesStore.ts` (334 lines now, about 350 after) | Modify | `readOnce`, `autobyteusPackageMissing` |
| `components/chat/ChatNewSurface.vue` | Modify | Shows the hint |
| `components/workspace/agent/BuilderPackage.vue` | Modify | Base markup; address and route from the utility |
| `stores/agentBuilderStore.ts` | Modify | `BUILDER_PACKAGE_URL` removed |
| `localization/messages/en/chat.ts`, `zh-CN/chat.ts` | Modify | The words |
| `components/builder/__tests__/{BuilderPageParts,BuilderConversation}.spec.ts`, `components/workspace/team/__tests__/TeamWorkspaceView.spec.ts` | Modify | Mocks without the removed constant |
| `tests/e2e/agent-builder/agent-builder-page-probe.mjs` | Keep (back to the base) | The Builder's link IDs do not change |
| `docs/chat.md`, `docs/agent_builder.md` | Modify | New chat: the hint, when it shows, how the package is recognized. Agent Builder: that its question is another one |
| `components/builder/BuilderMain.vue`, `components/workspace/agent/AgentEventMonitor.vue`, `services/agentPackages/agentPackageDefinitionChangeFeed.ts`, `components/settings/AgentPackagesManager.vue` | Keep | On the spines |

Removal: `BUILDER_PACKAGE_URL` → `AUTOBYTEUS_AGENT_PACKAGE_URL`. No old name is kept. No dead code was found in the touched files.

## Design Walk

| UC | Walk | Result |
| --- | --- | --- |
| UC-001 | Fresh node: list has the built-in entry only → missing → line → Settings with the address. List unreadable → no line, New chat works | Holds (INV-07; the unreadable list is for a test, AC-005) |
| UC-002 | Import answers with the new list → not missing → no line on return. Failed import: the list is unchanged | Holds (INV-07) |
| UC-003 | GitHub, old import, fork, local clone: recognized by `source`, never by content | Holds; the walk over an old import turned down the `agent-builder` category (DEC-002) |
| UC-004 | The feed reloads only loaded lists; `readOnce` marks it loaded | Holds (INV-07) |
| UC-005 | Same markup as on the base; only the source of address and route changes | Holds |
| UC-006 | The hint is outside the flow: same field position; away while a message starts; menus open upward and cover nothing below | Holds (INV-07). The members line of a team is inside the wrapper, so the line stands below it; measure it (AC-006) |

## Guidance For Implementation

- The commits `7d1e5dda9a` and `eb1f0629f2` on the branch stay the base: recognition, `readOnce`, `autobyteusPackageMissing` and their tests are right as they are. Replace the line by the hint, put the Builder's markup and IDs back, and bring tests and both documents in line. `evidence/prototype.patch` is superseded.
- Tests: recognition table (AC-003); store: missing, present, unknown, failed read, one read only; New chat: the hint with its two ways in both languages, absent when the package is there, unknown, or a message starts (AC-001, AC-005, AC-006); the builder's tests as on the base (AC-007).
- For API/E2E: `evidence/prototype-probe.mjs` holds the browser journey for AC-001, 002, 004 and 006. Where a lasting browser case belongs is its decision under `TEST-CATALOG.md`.
