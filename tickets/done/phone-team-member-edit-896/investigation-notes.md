# Investigation notes: autobyteus-896

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/phone-team-member-edit-896`, branch `codex/autobyteus-896-phone-team-member-edit`, base `origin/personal` 4f85e08da4. Target `origin/personal`.
- Current revision: SR-001. Authorities read 2026-12-22: `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `design-principles.md`, the repository's `DESIGN.md`.
- Request: Task autobyteus-896 with two Android screenshots (the founder's data: never copy or publish them). They show a stopped Product Team, two members, and Save under a Team-wide edit.

## Findings (all by reading, at 4f85e08da4; nothing was run)

Paths are under `autobyteus-web/`.

| ID | Source | Finding |
| --- | --- | --- |
| A-01 | `components/mobile/views/MobileRunSettings.vue:72-84` | **The cause.** Each member is an `<li>` with text and no button or handler. A tap cannot do anything, for any Team. `docs/settings.md:1139-1140` says the phone has "a read-only list of members", so it was built that way in autobyteus-729 |
| A-02 | same file, `:49-59`, `change()`, `shown` | The screen edits one scope: the opened agent, or `/` in Team settings. `MobileRuntimeModelRows` are the rows for it |
| A-03 | `components/run-settings/RunMemberRow.vue:13-24, 143-174`; `RunMembersSection.vue` (`expandedKeys`) | The desktop row toggles its settings in place, several at once; locked rows show `runSettings.team.locked` with the member's name |
| A-04 | `services/runConfigEditing/existingTeamModelConfigDraft.ts:46-60`; `planExistingTeamModelConfigPatches` | One draft holds the Team and every member. A direct member edit keeps its own choice through a later Team edit. Only changed scopes are sent |
| A-05 | `stores/existingRunConfigStore.ts:108-131, 374-384`; `utils/runSettings/teamScopeEditable.ts` | `updateTeamScopeModelConfig(address, …)` accepts a member when `teamScopeAccess` allows it; `canSave` refuses when a changed scope is locked |
| A-06 | `MobileRunSettings.vue` `canSave`; `stores/existingRunConfigEditActions.ts:32` | The store counts a changed runtime as ready even with an empty model. The view checks only the shown scope's model. A member edit from the Team view could therefore be saved without a model: REQ-005 |
| A-07 | `components/mobile/newRun/MobileRuntimeModelRows.vue` (`mobile-run-…` literals, `id-prefix="mobile-run"`); `MobileSettingRowShell.vue` (`:id="`${testId}-label`"`) | The rows use fixed test IDs and a DOM ID. Two instances on one page need different prefixes |
| A-08 | `MobileRunSettings.vue` `memberRows`, `restarted` | Rows already carry the lock, the dot, the preview and the "started again" name for members |
| A-09 | `tests/e2e/phone/mobile-every-run-settings-cases.mjs` (MSP-67, MSP-729-1); `mobile-shell-probe.mjs:697` | The probe runs the phone bundle with `isMobile` and `hasTouch`; its Settings cases use `click()`. Other cases use `tap()` |

- Persisted data: not affected; the same Team save operation and stored shape.
- Unknown: none that blocks the design. A quick reproduction is AC-001's unit test, red on the base.
- Supplements: none.
