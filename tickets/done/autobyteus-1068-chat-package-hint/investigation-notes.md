# Investigation Notes

## Investigation Meta

- Package identifier: `autobyteus-1068-chat-package-hint`; ticket autobyteus-1068
- Repository mode: `Git`
- Task worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1068-chat-package-hint`, `codex/autobyteus-1068-chat-package-hint`
- Resolved base: `origin/personal` at `ab1bd81e79`; finalization target: `origin/personal`
- Bootstrap result: done, no blocker
- Current solution revision ID: `SR-005`
- Authorities read (2027-01-01): `requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `project-documents.md`, `handoff.md`; for design `design-principles.md` and the repository's `DESIGN.md`
- Status: complete

## Initial Request

- The user's words and the later comment on the wording are in the Task (`get_project_task`, autobyteus-1068). He wants the Agent Builder's kind of hint on the Chat page; words, place, look and closing are the Solution Designer's.

## Findings

All paths are below `autobyteus-web/` unless they name another folder.

| ID | Source | Finding | Established |
| --- | --- | --- | --- |
| INV-01 | `components/workspace/agent/BuilderPackage.vue`; `components/settings/AgentPackagesManager.vue:161-163, 250-254` | The Agent Builder's line: GitHub link, and a link to `/settings?section=agent-packages&source=<address>`. Settings fills the address in and puts the cursor there; the user presses Import Package | Read, Reproduced |
| INV-02 | `stores/agentBuilderStore.ts:14-17, 61-78` | That line shows when no top-level agent or team has the category `agent-builder`. The package's address is a constant of this store | Read |
| INV-03 | Repository `AutoByteus/autobyteus-agents`: `git log --diff-filter=A origin/main -- agent-teams/agent-package-creator-team/team-config.json` | The builder team was added on 2026-12-23. An earlier import that was not updated has no agent or team with the category | Measured |
| INV-04 | `autobyteus-server-ts/src/agent-packages/services/agent-package-mappers.ts:130-177`, `agent-package-service.ts:100-126`; the user's own package registry, read only | Each listed package has `source`: the repository's address for GitHub, the folder for a local one. The built-in entry is always in the list. The user has the package as a local folder `autobyteus-agents` | Read, Measured |
| INV-05 | `stores/agentPackagesStore.ts:91-98, 131-156`, `services/agentPackages/agentPackageDefinitionChangeFeed.ts:31-46, 64-68`, `app.vue:59` | The store reads the list only when Settings opens. Once loaded, it is read again after every package change on the node and after each reconnect or change of node. Import and removal in this window replace the list at once | Read, Reproduced |
| INV-06 | `git grep ChatNewSurface`: rendered by `pages/chat.vue` only; `utils/mobileFeatureGates.ts:20-32, 58-61`; `demo/graphql/unreachable-operations.json:95` | The phone does not show this page, and Settings is closed there | Read |
| INV-07 | Prototype (`evidence/prototype.patch`) in an isolated node and browser, `evidence/prototype-probe.mjs` | See below | Measured |
| INV-08 | `stores/agentDefinitionStore.ts:127-132` | The stores that New chat uses wait for the node with `windowNodeContextStore.waitForBoundBackendReady()` before their first read | Read |

## Prototype (INV-07)

Built server of this worktree, its own data root, Nuxt dev server, Chrome. Result: passed, no browser errors.

| Step | Observation |
| --- | --- |
| Fresh node, New chat | The line in English and Chinese with the words of REQ-002 |
| Field position | `y = 510.5`, height 68 at 1440x900, with the line and without it |
| 1024x640 and 390x780 | The line wraps to 2 and 3 lines; the page does not scroll and nothing is cut |
| Second link | Settings → Agent Packages with the address filled in |
| Another package imported | The line stays |
| The real package imported from GitHub | `source` is `https://github.com/AutoByteus/autobyteus-agents`; the line is gone on return |
| Removed by another client with New chat open | The line comes without a reload |
| A folder `autobyteus-agents` imported by another client | The line goes without a reload |
| Time of the list on the node with the real package | 4 ms |
| Not run in the prototype | A team chosen on New chat (its members line), an unreadable package list |

Checks on the prototype: `pnpm typecheck` passes; web boundary and localization guards pass; 248 of 249 tests pass in the chat, builder, packages store, web-shell page and localization folders. The one failure is expected: `BuilderPageParts.spec.ts:132` looks for the two links' old test IDs.

- Temporary diagnostics: the prototype's source changes, removed from the worktree after the run; kept as the patch.
- The worktree has dependencies installed and the server built. `autobyteus-application-sdk-contracts/dist/` and `autobyteus-application-backend-sdk/dist/` are untracked build output: never commit them.
- Playwright's own browser is not downloaded here; the probe ran with `--browser-executable` and the installed Chrome.

## Product Design Findings (SR-003, rejected by the user)

- Design repository ticket `chat-package-hint-1068`, design commit `637d5273`; request: `handoff-product-design.md`.
- Tried by the Solution Designer on the running design, 2027-01-01, in Chrome at 1440x900 and 1100x560, with pictures at 1280 and 390 px (Measured): the field at `y = 513` with and without the hint; keyboard order field, Send, Import in Settings, View on GitHub; a double-click on the button imports nothing; the address is filled in; the text in the field is kept on coming back; the hint is gone after the import and away while a message starts; no page errors.
- Not shown there, covered by the rules and AC-003, AC-005: an unreadable list, a failed import, a fork, a local folder.

## Product Design Findings (SR-005, approved by the user)

- Design commits `fab9507a` and `f94beac0`, tried in Chrome at 1440x900 beside the Agent Builder page (Measured): hint 20 px, text `gray-700`, links `blue-600` medium; title at `y = 319` with and without it; both links right; gone after the import; no page errors. Pictures at 1024x640, 390 px and 1100x560 with a team and a long text looked at: nothing overlaps.

## Supplemental Artifact Inventory

| Artifact | Purpose | Related IDs | Approval |
| --- | --- | --- | --- |
| `evidence/prototype.patch` | The tried code, a starting point for implementation | REQ-001 to REQ-006 | Not normative |
| `evidence/prototype-probe.mjs` | The journey that was run. It was started from `autobyteus-web/tests/e2e/agent-builder/` (its relative imports need that place) | AC-001, 002, 004, 006 | Not normative |
| `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/chat-package-hint-1068/ui-ux-spec.md` with `visual-references/` VIS-101 to VIS-114 (integrated `9ec2f303`) | The Product Team's specification and final references | REQ-001, REQ-002, REQ-005 | Approved by the user, 2027-01-01 |
| `evidence/*.png` | Pictures of the prototype of SR-001, superseded | AC-001, AC-006 | Not normative |
