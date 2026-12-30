# Investigation Notes

## Investigation Meta

- Package identifier: `autobyteus-1032-clean-settings-lines`
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1032-clean-settings-lines` (Git)
- Branch: `codex/autobyteus-1032-clean-settings-lines`
- Base: `origin/personal` at `952947ea34cac57b4fef7d3ae1bf2dc4ca3bf0bd` (fetched 2026-12-30)
- Finalization target: `origin/personal`
- Bootstrap result: done; no blocker
- Current solution revision: `SR-001`
- Authorities read (2026-12-30): `requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `design-principles.md`, `project-documents.md`, `handoff.md`, `reality-check.md`; the project's `DESIGN.md` and `TESTING.md` (layers, choosing the path, catalog, cheap gates)
- Status: complete. Everything below was established by reading (`Read`); nothing was run in the app.

## Initial Request And Clarifications

- The Task's description and its one comment (Claude rows show raw IDs; ask the user before changing that). The Task Manager repeated the comment by message.

## Source Log (paths relative to `autobyteus-web/` unless stated)

| Source | Finding |
| --- | --- |
| `components/mobile/views/MobileTeamMemberRow.vue:16-19` | Phone row: the word, then `settingSummary` |
| `components/mobile/views/MobileRunSettings.vue:190-205` | Computes `customized` only for that word; `preview` colours an unsaved change |
| `components/run-settings/RunMemberRow.vue:44-60` | Two branches: saved Team (`teamScope`, wraps, uses `settingSummary` plus approval) and all others (blue word or child count, then the truncated local `summary`) |
| `components/run-settings/RunMemberRow.vue:234-235` | The model list is loaded only for `teamScope` rows; `RunSettingsCard.vue:247` loads it for any opened row |
| `components/run-settings/RunMemberRow.vue:251-267` | `customized` also decides the row's Reset; `summary` has no Thinking |
| `components/run-settings/RunMembersLine.vue:5-23` | Text with a count, Edit, Reset; else "All {n} members …" |
| `components/run-settings/RunMembersSection.vue:4-16,75` | `customizedCount` only decides "Reset all" |
| `components/run-settings/useRunSettingsPresentation.ts:52-59` | `settingSummary`: model, runtime, Thinking when active, other settings that are on |
| `components/run-settings/TeamChangeDetails.vue:10,33` | Uses `settingSummary`; no word to remove |
| `components/chat/chatThinkingMenu.ts`, `utils/llmConfigSchema.ts:180-188` | With no chosen level the summary is the schema's default, so the default effort is visible without the note |
| Users of the row | `ChatNewSurface.vue`, `OrgLaunchPage.vue`, `ExistingRunSettings.vue`, `RunMemberSettingsDrawer.vue`, `ApplicationTeamLaunchProfileEditor.vue` |
| `utils/modelSelectionLabel.ts` | Codex label = the node's name; Claude label = canonical ID |
| `../autobyteus-server-ts/src/agent-execution/backends/codex/codex-app-server-model-normalizer.ts:85-86,125-139` | Adds the note; the default is also in the config schema (`default_value`) |
| Readers of the server's `display_name` | `run-model-selection-service.ts:57`, `model-metadata-provisioning-service.ts:112`, `available-agent-runtimes-service.ts:77`, `application-agent-conversation-model-names.ts:25`: all pass it on as text; none parses it |
| `../autobyteus-server-ts/src/llm-management/services/model-config-schema-validation.ts:63-71` | The tool's settings view states each setting's `default` |
| `localization/messages/{en,zh-CN}/runSettings.ts` | Keys `runSettings.members.customizedLabel`, `runSettings.members.customizedCount`, `runSettings.chat.customizedMembers` |
| `localization/messages/{en,zh-CN}/workspace.ts:129-130` | `…TeamScopeConfigEditor.customized` and `.inherited`: the component no longer exists; a search of `autobyteus-web` finds the prefix only in these two files, so the keys are dead |
| `tickets/done/claude-sdk-canonical-model-ids/requirements-doc.md` | The user approved exact Claude IDs on 2026-09-24: "great. this is what user want to see. approved" |
| `docs/agent_orgs.md:240-252`, `docs/applications.md:279-280` | Describe the word and the count |

## Tests That State The Old Texts (search of all test folders)

- Web unit: `components/run-settings/__tests__/RunMembersLine.spec.ts:39-45`; `composables/chat/__tests__/run-settings/useChatModelCatalog.spec.ts:48,65` (fixture name with the note).
- Web probes: `tests/e2e/composer/chat-draft-rows-live-probe.mjs:360`; `tests/e2e/run-settings/run-settings-live-probe.mjs:362,373,638`; `tests/e2e/run-settings/fresh-run-auto-approval-probe.mjs:431-442` (counts rows by the word); `tests/e2e/run-settings/settings-model-drill-in-cases.mjs:49-50` (comment and prefix check).
- Server: `tests/e2e/applications/app-pages/application-agent-conversation-switch.e2e.test.ts:309`; `tests/unit/agent-execution/backends/codex/codex-app-server-model-normalizer.test.ts` does not assert the name.
- Other probes read `run-member-summary` or `data-customized`; the attribute stays.

## Persisted Data And State Facts

Not affected: selections store the model ID; names are read live.

## Supplemental Artifact Inventory

None.

## Assumptions, Unknowns, And Risks

- Risk (low): a row for a runtime whose model list is not loaded shows the ID and no Thinking until it arrives. The design loads it for every shown row.
