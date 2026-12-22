# Design: phone, change one member from Team settings (autobyteus-896)

- Revision SR-001. Basis: `requirements-doc.md` SR-001, approved 2026-12-22. Status: Ready. User approval of the design: not required by the Task.
- Authorities read 2026-12-22: `references/design-principles.md`; the repository's `DESIGN.md`. No conflict found. Evidence IDs (A-*) are in `investigation-notes.md`.

## Size and risk

- `task_size`: **Small**. One phone view, one new row component, one new property on an existing component; tests and docs.
- `architectural_risk`: **Low**. No contract, stored data, node, store rule, security or concurrency change. The store and the node already accept a member's change (A-04, A-05).
- Escalate if the store, `teamScopeAccess` or the node must change.

## Change scope

- In: UC-001 to UC-004, on the phone's Team settings.
- Left alone: the desktop; the store and its lock rule; the confirmation; Orgs; Reset (autobyteus-892); the "This agent" view, apart from the shared Save rule.
- Follow-ups: FU-896-01.

## Current state and design health

The phone's Team view edits only `/` and draws members as text (A-01, A-02). The draft, the save plan and the lock rule already work per member (A-04, A-05).

- Posture: bug fix that adds the missing interaction. Root cause: No Design Issue Found in the owners; the view does not offer an action they support.
- Refactor now: No. `MobileRunSettings.vue` has 273 lines; the row moves to its own file, so the view stays about as large.
- Triggers: several kinds or forms (started Team and delegated copy both load as `kind: 'team'`, one path); capability reuse (existing rows, texts, lock rule, store action). None other fires. Deviations: none.

## Data contract and persisted data

Not affected. The same draft, Team save operation and stored tree.

## Use cases and spines

| Spine | Use cases | Path | Owner |
| --- | --- | --- | --- |
| DS-001 (primary) | UC-001, 002, 004 | tap row > `MobileTeamMemberRow` opens > `MobileRuntimeModelRows` emits > `MobileRunSettings.changeTeamScope(address, patch)` > `existingRunConfigStore.updateTeamScopeModelConfig` > Save > `store.save` > node Team save > back to the conversation | the store (draft and save) |
| DS-002 (return, at the store in DS-001) | UC-001 to UC-005 | draft or run status changes > `memberRows` > row: setting, blue preview, lock | `MobileRunSettings` (view model) |
| DS-003 (bounded local, at the row in DS-001) | UC-001, 003 | tap > open or closed | `MobileTeamMemberRow` |

UC-003 is DS-003 and DS-002 only: the row opens with its fields disabled. UC-005 and UC-006 keep today's path.

## Owners

- **`MobileTeamMemberRow.vue`** (new, `components/mobile/views/`). Decides: how one member looks, and whether it is open. Holds: `open`. Publishes: `change(patch)`. Does not own: the draft, the lock rule, saving.
- **`MobileRunSettings.vue`** (modified). Now: draws the members. After: gives each row its facts and writes a row's change to that member's address. Still owns the screen, the stop and Save.
- **`MobileRuntimeModelRows.vue`** (modified). After: takes `idPrefix`, default `mobile-run`, for all its test IDs and element IDs.
- **`existingRunConfigStore`, `teamScopeAccess`** (keep). They own the draft, the save and who may change. The row reads the result; it never works out the lock itself.

Overlap check, one pass: "may this member change" has one owner (`teamScopeAccess`); "is the page busy" is one computed value in the view, used by the Team rows and the member rows. Nothing else is decided twice.

## Interfaces

`MobileTeamMemberRow`
- props: `row` = `{ id, name, badge, selection, savedModelIdentifier, customized, preview, lock, editable }`
- emits: `change` with `Partial<ExistingAgentRunSelection>`

`MobileRunSettings`
- `busy` = saving, loadingCanonical, reconciling or reconciliationRequired. `canEdit` uses it; no other change to `canEdit`.
- A member's `editable` = `teamScopeAccess(draft, address).editable && !busy`. It must not use `live`: that is the Team's state in this view, and a stopped member of a running Team can change (UC-002).
- `changeTeamScope(address, patch)`: reads that address's current draft selection from the store, merges the patch, calls `updateTeamScopeModelConfig`. Today's `change()` uses it for its Team case. It must read the store at each call: a runtime change arrives as three events in a row (runtime, empty model, empty settings).
- `canSave` = `store.canSave`, the shown scope has a model (as today), and every entry of `store.patches` has an `llmModelIdentifier` (REQ-005, A-06). An agent run has no patches, so its rule is unchanged.

## The row

- `<li>` with one full-width `<button type="button">`: dot, name, setting line as today, and at the right the desktop's `heroicons:chevron-down`, turned when open (no animation with reduced motion). `aria-expanded`; no `aria-label`, so its name is its visible text and the status. At least 52 px high, as today; pressed colour as the other phone rows.
- Open: under the button, indented to the name, `MobileRuntimeModelRows` with `idPrefix` `mobile-member-<agent run id>`, the member's draft values, its saved model as `seedModelIdentifier`, `disabled` when not editable. Render it only while open.
- When `lock` ends with `_running`: the existing lock line, `runSettings.team.locked` with the member's name.
- No new texts. Several rows can be open.

## Dependencies

| From | To | For | |
| --- | --- | --- | --- |
| `MobileRunSettings.vue` | `MobileTeamMemberRow.vue` | DS-001 | Allowed |
| `MobileTeamMemberRow.vue` | `MobileRuntimeModelRows.vue`, `useRunSettingsPresentation`, `useLocalization` | DS-001, DS-002 | Allowed |
| `MobileTeamMemberRow.vue` | the store, `teamScopeEditable`, `runStatusStore` | none | Forbidden |
| phone components | desktop `RunMemberRow.vue`, `RunSettingsCard.vue` | none | Forbidden |

## Files

| Path under `autobyteus-web/` | Change |
| --- | --- |
| `components/mobile/views/MobileTeamMemberRow.vue` | Add |
| `components/mobile/views/MobileRunSettings.vue` | Modify: use the row; `busy`, `changeTeamScope`, `canSave`; the inline member markup goes |
| `components/mobile/newRun/MobileRuntimeModelRows.vue` | Modify: `idPrefix` |
| `components/mobile/views/__tests__/MobileRunSettings.spec.ts` | Modify: AC-001, 003 to 006. AC-006 and the three-event runtime change run on the real store |
| `tests/e2e/phone/mobile-every-run-settings-cases.mjs`, and its case list in `mobile-shell-probe.mjs` | Modify: a new case for AC-001 to AC-003, with `tap()` |
| `docs/settings.md:1139-1140`, `docs/remote_access.md:25` | Modify: AC-007 |
| `stores/existingRunConfigStore.ts`, `utils/runSettings/teamScopeEditable.ts`, `components/mobile/newRun/MobileModelSettingRows.vue`, `MobileChoiceSheet.vue`, `MobileTeamChangeSheet.vue` | Keep |

## Removal

- The inline member markup in `MobileRunSettings.vue`, replaced by the row. No dead code was found by reading the touched files; implementation checks again.
- No compatibility path.

## Walk

| Case | Result |
| --- | --- |
| UC-001 | Tap opens the tapped address's row; edits go to that address; one patch is sent; reload shows it. Refusal: the existing red card, the draft stays |
| UC-002 | `editable` follows the member, not the Team, so it works while the Team's own rows are locked. Member starts again: `member_started` locks the row; `restarted` names it; `store.canSave` is off |
| UC-003 | Fields disabled, the lock line under them |
| UC-004 | The member's `directlyEdited` keeps its choice; the confirmation is unchanged |
| UC-005, 006 | Same calls as today; default `idPrefix` keeps every existing test ID |

The walk added REQ-005: without it a member could be saved with no model from this view.

## Order and guidance

1. Write AC-001's unit test first; it fails on the base.
2. `idPrefix`, then the row, then the view, then the probe case and docs.
3. Look at the opened row at 412 px width with a long model name, in English and Chinese.

Risk: the page gets long with several members open. That is the same on the desktop.
