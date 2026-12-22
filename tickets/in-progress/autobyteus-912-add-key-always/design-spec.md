# Design Spec — autobyteus-912: "Add key" is always there

- Solution revision `SR-001`; requirements SR-001, approved. Design status: `Ready`. User approval of the design: `Not required`.
- Evidence: `investigation-notes.md`. Authorities read 2026-12-22: `references/design-principles.md`, project `DESIGN.md`. Conflicts: none.

## Task Size And Architectural Risk

- `Small`: one component, `VaultKeyList.vue`, and its tests. `Low`: view state only; no store, API, stored data or owner changes.
- Escalation trigger: a change is needed in the store or in how a key is saved.

## Current State And Change

`VaultKeyList` owns which rows are open. It keeps one flag and has a separate branch for "no key" (E-1, E-2). The flag becomes a list of open rows, and the two branches become one list.

- `openRows`: the open new rows, each with an ID of its own and whether it is the "Default" row.
- **Always a row:** when the list may be edited, has no keys and no open row, one "Default" row is opened. This covers opening the page, removing the last key and disconnecting.
- **Add key** closes an open Remove question, as today, and appends a row.
- **Save** and **Cancel** take exactly their row out of the list.
- **Remove** no longer touches open rows (DEC-002).
- Another provider, connecting or disconnecting: all open rows go, as today.
- **Cancel** is offered when there is a saved key or more than one open row.

## Use Cases And Path

One path for all: `Button or row event -> VaultKeyList (openRows) -> rows`; saving goes on as today: `VaultKeyNewRow -> VaultKeyField -> useVault.saveKey -> node -> view(keyring) -> saved rows`.

| UC | On that path |
| --- | --- |
| UC-001 | No keys, no open row -> the "Default" row; the button depends only on "not connected and not unknown" |
| UC-002 | Append; the new row focuses its name (E-4) |
| UC-003 | `saved` of row X -> remove X from `openRows`; the others keep their components, because each is keyed by its ID in the same list |
| UC-004, 005 | As above |
| UC-006 | The branches "unknown" and "connected without a key" stay before the list; the button is not rendered when connected |

## Details That Matter

- The rows must stay in one `v-for` keyed by ID, before and after the first key is saved. Otherwise typed keys are lost (E-3).
- "No key in use. Choose one." must not appear for a provider without any key.
- The row's columns and the button's place and styles stay. With the bar the button is below the open rows, before the note.

## Removal

The branch for "no key" and the flag `adding`. The sentence on the first row in `VaultKeyNewRow.vue`'s comment is brought up to date.

## Data

`Not Affected`: nothing stored or exchanged changes.

## Change Scope

- `autobyteus-web/components/settings/vault/VaultKeyList.vue`; the comment in `VaultKeyNewRow.vue`; tests in `KeyVault.spec.ts` (AC-001 to AC-006) and the browser probe.
- `docs/settings.md` only if it describes the button.
- Left alone: `VaultKeyField.vue`, the store, `VaultKeysTab.vue`, `VaultOptionKeys.vue`.
- Baseline fix, its own commit: `autobyteus-web/localization/messages/{en,zh-CN}/serverSettingDescriptions.ts`, one entry each for `AUTOBYTEUS_MODEL_ROUTING_TIME_LIMIT_MINUTES`; the English equals the text in `server-settings-service.ts`.
- Follow-ups: none open (FU-912-01 became the baseline fix).

## Design Health

Behavior change; the owner is right. No refactor beyond merging the two branches. Rejected: keeping the "no key" branch and adding a button to it, because the "Default" row would be created anew at the first save of another row and lose its text (AC-003).

## Design Walk

UC-001 to UC-006 walked. Found: the lost text when another row is saved first, and Remove closing open rows; both are covered.
