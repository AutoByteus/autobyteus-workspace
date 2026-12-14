# Investigation Notes · autobyteus-100 (Task 98 Round 7) · module-dependency-r7-chat-menus

## Investigation Meta

- Date: 2026-12-14 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r7-chat-menus`, branch `codex/module-dependency-r7-chat-menus`, created right after `git fetch origin personal` from origin/personal `4d7ac9f562f97fced3f83d7f5911ba2452bb2c2b`.
- W = `autobyteus-web`.

## Initial Request And Clarifications

- User, 2026-12-14: "you decide … just follow the same approach and do it slowly and steady … this approach really works … it will gradually improve our code base architecture". I chose the next item of autobyteus-98's ranked plan, **rank 4, first cut** (tickets/done/module-dependency-analysis/analysis.md:78; that ticket's follow-ups.md FU-003). Ranks 1–3 and their follow-ups are done (Rounds 1–6).
- Project Task Manager created **autobyteus-100** (part of 98). Done-when, verbatim: "Menu filtering lives in a leaf that the components and the two composables use; no composable imports it from a component; behaviour is unchanged (menu content and order, keyboard navigation and mentions identical, shown by the existing specs plus a parity test where the existing ones do not cover it). The autobyteus-98 module-cycle check shows the targeted web pairs removed and no pair added. Merged on origin/personal, docs synced where they name the module, worktree and branches cleaned up, follow-ups recorded." Constraints as for 99. Manager's note: "the five component importers include run-settings/ files, outside components/chat/: check the leaf does not create a new pair for them."

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | W/components/chat/chatComposerMenus.ts (23 lines) has **no imports**. It exports `ChatTargetOption` (type), `initialsFor`, `filterTargets` and `filterWorkspaceOptions`: pure functions, no Vue and no state. | Read |
| E2 | Importers: composables/agentInput/useComposerMentionMenu.ts:5 (`filterTargets`, `initialsFor`, `ChatTargetOption`) and composables/chat/useChatComposerOptions.ts:5 (`initialsFor`, `ChatTargetOption`), the two composable → component edges. Also components/chat/ChatTargetMenu.vue:56 (type), ChatWorkspaceMenu.vue:215, components/run-settings/RunMemberRow.vue:190, RunSubjectHeader.vue:36 and RunTargetSwitcher.vue:98 (`initialsFor`), and the spec components/chat/__tests__/composer/chatComposerMenus.spec.ts:2,37 (relative `../../chatComposerMenus`). | `git grep` |
| E3 | The leaf home. W/utils/chat/ holds chatDefaults.ts and chatLastModelPreference.ts and imports nothing outside itself. It is already imported by components/chat, components/run-settings, components/workspace, composables/chat, stores, services and pages/chat.vue. A precedent sits beside it: the skill menu's pure logic is already a utils leaf (W/utils/skills/skillTagMenu.ts: `detectMenuTrigger`, `rankSkills`), and the same composer spec tests it. | Read |
| E4 | **Measured by experiment.** In a throwaway worktree at the base: `git mv` to W/utils/chat/chatComposerMenus.ts, import paths only (8 files), committed, frozen offline install, then `node scripts/module-cycles/check.mjs --ticket`. Web depth 2 went 169/978/72 → 169/977/70 and depth 3 212/1228/81 → 212/1227/79; totals depth 1 94, depth 2 231 → 229, depth 3 265 → 263. **New pairs: 0.** Removed: components/chat ↔ composables/agentInput and components/chat ↔ composables/chat, at depths 2 and 3. "review: no finding". Depth 1 is unchanged, as the analysis predicted: other type-only imports keep components ↔ composables. The run-settings importers gain no pair (manager's note). The experiment worktree and branch were removed. | Measured (evidence/SD-01-move-experiment-cycle-check.log) |
| E5 | Behavior is unchanged by construction: the file moves verbatim and only import specifiers change. | E4 |
| E6 | Existing coverage of the behavior that uses the module: `filterTargets` and `filterWorkspaceOptions` (chatComposerMenus.spec.ts); the workspace menu's filtering, order and keyboard (components/chat/__tests__/workspaces/ChatWorkspaceMenu*.spec.ts, four files); @-mentions and keyboard choice through `useComposerMentionMenu` (components/agentInput/__tests__/AgentUserInputTextArea.runMentions.spec.ts:65–120); the composer (components/chat/__tests__/composer/ChatComposer.spec.ts). **Not covered directly:** `initialsFor` (no test calls it; specs only use an `initials` fixture field). | `git grep` |
| E7 | Docs that name the module: W/docs/chat.md:196 (`filterWorkspaceOptions` (`chatComposerMenus.ts`), by file name, still true) and :635 (the spec's name, unchanged). TEST-CATALOG.md:258 lists the folder `components/chat/__tests__/composer/`, which is unchanged if the spec stays. | Read |

## Persisted Data And State Facts

None (web code only; no stored data or wire change).

## Supplemental Artifact Inventory

None.

## Assumptions, Unknowns And Risks

- None material. Nuxt's `~` alias resolves `~/utils/chat/...` like other utils imports.

## Requirement Implications

- Move the module verbatim to `utils/chat/`; repoint the eight importers; add a parity test for `initialsFor`; the existing specs prove the rest.

## Notes For Architecture Design

- Keep the spec in `components/chat/__tests__/composer/`. It is the composer-menus spec and already tests a utils module (the skill menu). Moving it would change the test catalog for no gain.
- Move the whole file, not only the filtering. `initialsFor` and the `ChatTargetOption` type are what the composables import, so the leaf must hold them all, and splitting a 23-line pure file would add nothing.
