# Implementation Coverage Investigation · autobyteus-100 (Task 98 Round 7)

Written before any check ran (TESTING.md "Choosing the path", step 3). Implementation Engineer, 2026-12-14 UTC.
Base `origin/personal` `4d7ac9f562` (the designer's). Re-fetched at the start: the tip is now `76002e753d`, one docs-only commit of another ticket (autobyteus-840: three files under its ticket folder, nothing in `autobyteus-web`, `autobyteus-server-ts` or any script). It does not overlap this change and I do not merge it; delivery refreshes the base at finalization. Worktree HEAD `3ae5d0d3af` (documents only). W = `autobyteus-web`.

## 1. What changes (compared with the base)

| Change | Kind |
| --- | --- |
| `W/components/chat/chatComposerMenus.ts` → `W/utils/chat/chatComposerMenus.ts` (`git mv`, content unchanged, 23 lines, no imports; exports `ChatTargetOption`, `initialsFor`, `filterTargets`, `filterWorkspaceOptions`) | Renamed |
| Eight import specifiers → `~/utils/chat/chatComposerMenus`: composables `agentInput/useComposerMentionMenu.ts:5`, `chat/useChatComposerOptions.ts:5`; components `chat/ChatTargetMenu.vue:56` (type only), `chat/ChatWorkspaceMenu.vue:215`, `run-settings/RunMemberRow.vue:190`, `RunSubjectHeader.vue:36`, `RunTargetSwitcher.vue:98`; the spec (static `:2`, dynamic `import()` `:37`) | Modified (specifier only) |
| `chatComposerMenus.spec.ts`: new `describe('initialsFor', …)` block | Added test cases |
| Nothing removed or renamed except the old path; no export, prop, event, store, route, GraphQL field or setting changes | — |

Preserved behavior boundary: menu content and order, keyboard navigation, `@` mentions, workspace filtering, avatar initials. No build step, script, tsconfig, alias or codegen change.

## 2. Impact trace (entry → shared code → consumers → what the user sees)

| Path | Entry → … → result | Reaches the change at |
| --- | --- | --- |
| P1 `@` mention menu | `AgentUserInputTextArea` / `ChatMessageInput` → `useComposerMentionMenu` → `filterTargets`, `initialsFor` → target list in `ChatTargetMenu` | composable :5, `ChatTargetMenu.vue:56` (type) |
| P2 chat entry options | `ChatNewSurface` / `AgentWorkspaceView` → `useChatComposerOptions` → `initialsFor` → options with initials | composable :5 |
| P3 workspace menu | `ChatNewSurface` / `RunSettingsCard` → `ChatWorkspaceMenu` → `filterWorkspaceOptions` | `ChatWorkspaceMenu.vue:215` |
| P4 run-settings avatars | `RunMembersSection` → `RunMemberRow`; `ExistingRunSettings` → `RunSubjectHeader`; `OrgLaunchPage` / `ChatTargetMenu` → `RunTargetSwitcher` → `initialsFor` | `RunMemberRow.vue:190`, `RunSubjectHeader.vue:36`, `RunTargetSwitcher.vue:98` |
| P5 structure | components/chat ↔ composables/agentInput and ↔ composables/chat (depths 2 and 3) | the move |

Other consumers searched (`git grep` over `autobyteus-web` including probes, fixtures and docs, and the other packages): the module path appears only in the eight importers, `docs/chat.md:196` (file name only, still true) and `docs/chat.md:635` (the spec's name). No test, probe, fixture or mock names the old path (no `vi.mock` of it). `initialsFor` has no direct test (E6). The server, core and message gateway do not read this file.

## 3. Hit classification of `chatComposerMenus` (`git grep`, before)

| Hit | Kind | After the change |
| --- | --- | --- |
| The 8 importers above (7 production specifiers + the spec's two) | Import specifiers | `~/utils/chat/chatComposerMenus` |
| `docs/chat.md:196`, `:635` | Docs by file or spec name | Unchanged and true (delivery's doc sync may add the folder) |
| `components/chat/__tests__/composer/chatComposerMenus.spec.ts` (file name) | The spec | Stays in its folder (DEC-003), specifiers changed |

## 4. Catalog groups (TEST-CATALOG.md) and search hits

| Group | Picked? | Why |
| --- | --- | --- |
| `composer` | Picked (web-nuxt, 26 files) | The spec lives here; the mention menu, `ChatComposer`, `ChatMessageInput`, `AgentUserInputTextArea.*` |
| `run-settings` | Picked (web-nuxt, 47 files) | Three changed importers (`RunMemberRow`, `RunSubjectHeader`, `RunTargetSwitcher`) and their specs |
| `workspaces` | Picked (web-nuxt) | `ChatWorkspaceMenu*.spec.ts` (four files), `AgentWorkspaceView.spec.ts` (uses `useChatComposerOptions`) |
| Search hits in other groups | Picked by file | `web-shell` (`pages/__tests__/web-shell/chat.spec.ts`, `WorkspaceAdaptiveLayout.spec.ts`: mount the chat surface), `teams` (`TeamFocusSendWorkflow.spec.ts`: mounts the composer), `orgs` (`AgentOrgWorkspaceConfigBoundary.spec.ts`), `app-pages` (`ApplicationAgentLaunchProfileEditor.spec.ts`, `ApplicationTeamLaunchProfileEditor.spec.ts`: mount `RunSettingsCard`/`RunMembersSection`) |
| `others` (always) | Picked | `pnpm check:test-catalog` (the spec stays in the `composer` folder) and the module-cycle tool's own checks |
| `conversation-view`, `agent-runs`, `streaming`, every server group, `ts-*` | Not picked | The change reaches neither the conversation transcript, run lifecycle nor streams: it moves four pure helpers within the web package; no server, core or contract file changes |
| `web-shell` beyond the two hits, `phone`, `desktop-shell` | Not picked | No shell, routing, i18n or build config change. The phone bundle and Electron share these web files, but their resolution of `~/utils/...` is the same alias every utils import already uses (typecheck and Nuxt tests prove it) |

The exact list is `evidence/IMP-scripts/imp-pick-web-specs.sh` → `evidence/IMP-scripts/web-specs-picked.txt` (98 files).

## 5. Candidate tests and decisions

| Test (file → case) | What it drives and asserts | Decision | Reason |
| --- | --- | --- | --- |
| `components/chat/__tests__/composer/chatComposerMenus.spec.ts` (`filterTargets`, `filterWorkspaceOptions`, skill menu) | The pure helpers | **Update** (two specifiers only) | The spec follows the module; its assertions stay |
| same file, new `describe('initialsFor')` | Cases of AC-003: two words, more than two, extra whitespace, one word, lower-case, empty or blank → `AI` | **Add** | `initialsFor` has no test (E6) |
| `components/chat/__tests__/workspaces/ChatWorkspaceMenu*.spec.ts` (4) | Menu content, filtering, keyboard | **Keep** unchanged | `filterWorkspaceOptions` consumer (UC-003) |
| `components/agentInput/__tests__/AgentUserInputTextArea.runMentions.spec.ts` (+ the other `AgentUserInputTextArea*` specs) | `@` mentions and keyboard choice through `useComposerMentionMenu` | **Keep** | UC-002 |
| `components/chat/__tests__/composer/ChatComposer.spec.ts`, `ChatMessageInput.spec.ts` | Composer and target menu mounting | **Keep** | UC-002 |
| `components/workspace/agent/__tests__/workspaces/AgentWorkspaceView.spec.ts` | `useChatComposerOptions` through the workspace view | **Keep** | P2 |
| `components/run-settings/__tests__/*.spec.ts` (`RunMemberRow.runtime`, `RunMemberRowModelRouting`, `ExistingRunSettings.*`, `OrgLaunchPage`, `RunSettingsCard.workspace`, `RunMembersLine`) and `components/workspace/config/__tests__/ExistingRunConfigEditor.*` | Mount the three run-settings importers | **Keep** | UC-004; they render avatars (initials come from `initialsFor`) but do not assert them: the new parity test pins the function |
| Probes `tests/e2e/composer/*-probe.mjs` (menus open upward, mention discoverability) | Real renderer dev path | **Keep**; two run as a render check if Chromium works in the sandbox (§7) | Real bundle resolves `~/utils/chat/...` |
| Tests that name the old path | none exist | — | — |

No test is removed or replaced.

## 6. Gaps and findings from the map

1. **`initialsFor` is unpinned by any test** (E6). The new parity block fixes that, and it is run against the base's module before the move so the cases describe today's behavior (AC-003). To prove the block can fail, a mutation of `initialsFor` (kept out of the product diff, reverted) is recorded.
2. **The run-settings specs mount the three changed components but never assert initials.** So the parity test is the only guard of those avatars' text; a moved-file typo would surface in the typecheck and the mount, not in an assertion. Accepted: the file moves verbatim (`git diff -M` shows 100% similarity) and the parity block covers the function.
3. A `.vue` file with a missed old specifier fails the web typecheck (the web typecheck compiles the app) and the vitest transform of every spec that mounts it. Both run. The `git grep` check (AC-001) also names every old-path hit.
4. The server typecheck is run although no server file changes: TESTING.md "Both typechecks, whatever the change touches" (TESTING.md:206) requires both for a TypeScript change in any workspace package, because each reads beyond its own package.
5. No gated live-provider test reads this file. Nothing needs the test vault.

## 7. Planned checks (private loopback-only namespace, scratch HOME)

| Planned ID | What | Proves |
| --- | --- | --- |
| IMP-01 | Before-state: `git grep` inventory of the module name and the eight specifiers; file has no imports | AC-001 (before) |
| IMP-02 | Before-state: `pnpm check:module-cycles --ticket` at the base (web D2 72, D3 81; totals 94/231/265) | AC-002 baseline |
| IMP-03 | Before-state: the picked web specs at the base (98 files) | AC-003 baseline |
| IMP-04 | Parity cases against the base module: the new block's text with only its import line changed to the old path, as a throwaway spec, before the move | AC-003 (cases describe today's behavior) |
| IMP-05 | After: `git mv` evidence: `git diff -M --stat`/`--summary`, `git grep` for old and new paths, the leaf has no import statements | AC-001 |
| IMP-06 | After: `chatComposerMenus.spec.ts` alone (with the parity block) | AC-003 |
| IMP-07 | After: the picked web specs (98 files) | AC-003 |
| IMP-08 | After: `pnpm check:module-cycles --ticket`: exactly the two pairs removed at D2 and D3 (web 72→70, 81→79), 0 new | AC-002, compare with `evidence/SD-01` |
| IMP-09 | Parity block mutations (3), each killed and reverted | the block can fail |
| IMP-10 | `pnpm -C autobyteus-web typecheck` and `pnpm -C autobyteus-server-ts typecheck` | AC-004 |
| IMP-11 | `pnpm check:test-catalog`, licensing, hygiene | repo gates |
| IMP-12 | Render check: the two composer probes in headless Chromium (private namespace), if they run | UC-002, UC-003 in a real renderer |
| IMP-13 | Scope oracle (a pure rename plus seven specifier files plus the spec), secret gate | Scope, safety |

Not planned: a fresh-clone start (DESIGN.md rule 12 is not triggered: no tsconfig, script, codegen or cross-package import change; the reviewer's instruction), `pnpm release:test`, server and core tests (no change), the phone and Electron suites, server E2E.

## 8. Execution notes (added after the checks ran; the decisions above were made before)

- **IDs as run.** IMP-03 ran as 03a (shared types), 03b (`nuxt prepare`) and 03c (the 98 specs at the base); IMP-05 as 05a (inventory after) and 05b (rename evidence); IMP-10 as 10a (web) and 10b (server); IMP-11 as 11a catalog, 11b licensing, 11c hygiene; IMP-12 became three runs of one probe (HEAD, the base, HEAD again).
- **IMP-04 ran without a throwaway spec.** The parity block was committed first (`16c2a022ad`, a test-only commit) while the module was still at `components/chat`, and the real spec ran against that module (11 tests pass). The move commit then changed only the two specifiers in that spec, so the same seven cases run before and after the move (`git diff -M` of the spec shows two removed lines).
- **Mutations (IMP-09):** four, not three: slice length, the `AI` fallback, upper-casing and the blank filter; each is killed by exactly the case that names it.
- **Render check (IMP-12):** only `composer-mention-discoverability` can run here (owned Nuxt dev server and HTTP doubles). `chat-composer-menus-open-upward-probe.mjs` needs a real backend and a logged-in `claude` CLI (it sends one message to a real Claude Agent SDK run), so it was not run; it is left to API/E2E. The probe passes B01 and B02 and fails B03 on the base source and on HEAD alike: recorded as follow-up FU-001 (urgent, a test that also fails on the base), sent to the Solution Designer.
- Nine specifier lines (7 production, 2 in the spec) in eight files: the design's "eight importers" counts files.
