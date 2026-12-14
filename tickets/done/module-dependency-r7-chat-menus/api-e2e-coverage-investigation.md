# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision go in the execution coverage report.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (Approved, SR-001)
- Investigation Notes: `investigation-notes.md` (E1–E7)
- Solution Revision Record: `solution-revision-record.md`
- Design Spec (required on every route): `design-spec.md` (SR-002)
- Supplemental Task Artifacts: `None`
- Design Review Report: `design-review-report.md` (ARCH-REV-001, Pass 10/10, no findings; standing user rule DEC-004)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-001)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-001, Pass 10/10, no findings; ran in parallel under DEC-004)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record (delivery re-entry only): `N/A — not applicable`
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: implementation handoff IR-001 from `/implementation_engineer` (direct route, Small / Low)
- Prior Investigation Reviewed: `None` for this ticket. The implementer's `implementation-coverage-investigation.md` was read only after the Independent Group Pick below was written and saved.
- Latest Authoritative Investigation: this file
- Project testing guideline read: `TESTING.md` (repository root; "Choosing the path", "Using the test catalog", "Browser probes", Rules 1, 2, 3, 5, 6, 9, 12) and `TEST-CATALOG.md`; `autobyteus-web/AGENTS.md`; DESIGN.md rule 12 (fresh start). No closer `TESTING*.md`.
- Commit validated: `2edae06279` at the start of my work (it adds only the code-review documents to the implementer's `1b2e9a1686`). The product tree equals the product commit `f1c24425b7`: `git diff --name-only f1c24425b7 2edae06279 -- . ':!tickets'` from the repository root is empty. Base `4d7ac9f562` (origin/personal has since moved to `76002e753d`, a docs-only commit of another ticket with no overlap; delivery refreshes before the merge).

## Independent Group Pick

Written before I read `implementation-coverage-investigation.md`, as TESTING.md ("Using the test catalog") requires. Basis: the diff paths (one renamed web file, seven web importers, one web spec), `TEST-CATALOG.md` ("Changes that reach other features" and each group's Code/Folders), and my own searches:

- The changed paths and their direct users, by name: `git grep` over every tracked file outside `tickets/` for `chatComposerMenus`, `initialsFor`, `filterTargets`, `filterWorkspaceOptions`, `ChatTargetOption`, `useComposerMentionMenu`, `useChatComposerOptions`, `ChatTargetMenu`, `ChatWorkspaceMenu`, `RunMemberRow`, `RunSubjectHeader`, `RunTargetSwitcher` (29 files: 16 source, 13 specs: the composer-menus spec, four `ChatWorkspaceMenu*.spec.ts`, six run-settings specs, `AgentWorkspaceView.spec.ts`, `ExistingRunConfigEditor.savedSnapshot.spec.ts`).
- The same by import graph: my own script (a regular-expression import graph over `autobyteus-web`, `~/` and relative specifiers, dynamic imports and `vi.mock` included, plus Nuxt's auto-imported component tags) gives every file that reaches `utils/chat/chatComposerMenus.ts` through any chain: 130 files, of which 51 are source (the composer, the target and workspace menus, the run-settings components, `AgentUserInputForm`/`TextArea`, the agent/team/org event monitors and workspace views, the conversation failure picker, the phone run screen, `default.vue`, `chat.vue`, `index.vue`, `mobile.vue`, `workspace.vue`, `applications/[id].vue`) and 79 are tests: 68 specs and 11 browser-probe fixture pages. The 68 specs fall in 15 catalog groups: `composer` 8, `run-settings` 12, `workspaces` 9, `app-pages` 7, `phone` 6, `conversation-view` 5, `orgs` 5, `web-shell` 5, `teams` 4, `agent-runs` 2, and one each in `compaction`, `agent-definitions`, `runtime-switch`, `run-history`, `remote-collaboration`.
- The 11 fixture pages and the probes that install them: `composer-mention-discoverability` (composer), `fresh-run-auto-approval` and `existing-run-model-config` (run-settings), `agent-org-draft-retention` (orgs), `workspaces-sidebar-dock` (workspaces), `task-agent-sibling-sidebar` (collaboration), `composer-voice-lifetime` (extensions), `background-agent-renderer-contention` (streaming), `interrupt-result-presentation` and `notice-row-presentation` (conversation-view), `runtime-error-transport` (agent-runs). Each reaches the module through `ChatTargetMenu`, `ChatWorkspaceMenu` or `RunSubjectHeader` (shortest chains read from my script).
- The phone's production bundle reaches the module too (`pages/mobile.vue` → … → `AgentUserInputTextArea` → `ChatTargetMenu`), and a phone case chooses a teammate with `@` on a Team member's run screen (`mobile-run-reachability-738-cases.mjs`, MSP-738-1).
- Catalog rule 4 and the others of "Changes that reach other features": no server, GraphQL, status, storage, runtime or test-infrastructure change here, so none applies. The change moves the web files and repoints imports: the groups that read the behavior are the ones above.
- The module graph (`pnpm check:module-cycles`) and the gates that compile the changed files: web typecheck (and server typecheck, because the web typecheck's cross-package project compiles server source).
- DESIGN.md rule 12 (fresh start) is about build inputs: no manifest, script, tsconfig, workflow or generated-code path changed, and the web `~` alias resolves `utils/` the same as before; I still run the web checks on a fresh clone because the moved file is read through Nuxt's alias and its `.nuxt` types.

Picked groups, with what I run from each:

| Group | Why picked | Files / checks I run |
| --- | --- | --- |
| `composer` | The mention menu, `useComposerMentionMenu` and `AgentUserInputTextArea` are the composer; the module's `filterTargets` and `initialsFor` serve it | all `web-nuxt` files of the group (26); the group's browser probes that need no provider: `composer-mention-discoverability` (the other composer probes need a real backend and a logged-in runtime CLI: `Not Tested` unless a safe alternative shows) |
| `run-settings` | `RunMemberRow`, `RunSubjectHeader`, `RunTargetSwitcher` and `useChatComposerOptions` are run-settings rows and the new-chat options | all `web-nuxt` files of the group (47); the fixture probes `fresh-run-auto-approval` and `existing-run-model-config` |
| `workspaces` | `ChatWorkspaceMenu` and its four specs (`components/chat/__tests__/workspaces/`) and `AgentWorkspaceView` | the 9 closure specs and the four menu specs (the server layers of the group are not reached); the fixture probe `workspaces-sidebar-dock` |
| `conversation-view`, `orgs`, `teams`, `agent-runs`, `app-pages`, `phone`, `web-shell`, `compaction`, `agent-definitions`, `runtime-switch`, `run-history`, `remote-collaboration` | Each has specs that import a component or composable that reaches the module (closure) | only the closure specs of each group (the 68-spec closure above), not the whole group: the rest of those groups does not reach the module; the fixture probes `agent-org-draft-retention` (orgs), `interrupt-result-presentation` and `notice-row-presentation` (conversation-view), `runtime-error-transport` (agent-runs) |
| `phone` (browser layer) | The phone bundle renders the same composer and mention menu | the phone probe module `mobile-run-reachability-738-cases.mjs` (MSP-738-1: the `@` mention on a Team member's run screen of the production bundle, on a real node from this worktree with a scripted AGY CLI); the other phone modules do not reach the menus |
| `others` (always) | Every ticket; includes the web boundary guard, localization guard, module-cycle tests, catalog check and the harnesses | all `others` folders by layer key; `pnpm check:test-catalog`; `pnpm check:module-cycles --ticket`; licensing; hygiene |
| Fresh-start proof (TESTING.md "Fresh-start build") | The moved file is read through Nuxt's `~` alias and the web typecheck | clean clone, `pnpm install --frozen-lockfile`, `pnpm -C autobyteus-web exec nuxt prepare`, web typecheck, server typecheck |

Not picked, one line each:

| Group | Reason |
| --- | --- |
| `build-release` | No build step, script, workflow, tsconfig or package file changed; the build is exercised by the fresh-start proof; no release path runs a changed gate (design: rule 12 not triggered, no release) |
| `agent-runs` (server layers), `streaming`, `teams`, `orgs`, `collaboration`, `app-runtime`, `runtime-switch` (beyond the one closure spec), the runtime groups (`*-runtime`) | Catalog rule 4 and rules 1 to 3, 5 to 10 do not apply: no server, status, stored-data, schema or runtime change; their web specs that reach the module are the closure specs above |
| `memory`, `work-journal`, `skills`, `migrations`, `token-usage`, `agent-tools`, `mcp-and-tool-lists`, `llm-providers`, `settings`, `updates`, `server-lifecycle`, `message-gateway`, `context-files`, `user-files`, `file-explorer`, `terminal`, `projects`, `computers`, `node-access`, `remote-access`, `extensions` (beyond fixture reach), `desktop-shell`, `*-app`, `ts-*` | Not on the path of the changed files; no stored value, API, schema, startup order or shared test infrastructure changed |

Files to run are the "Files / checks" column; `pnpm test-catalog:files <group>…` supplies the exact list per layer key.

### Union After Reading The Implementer's Plan

I read `implementation-coverage-investigation.md` after saving the pick above.

- **The implementer's plan:** the whole `composer`, `run-settings` and `workspaces` web-nuxt layers plus the search-hit specs in `web-shell`, `teams`, `orgs` and `app-pages` (98 spec files); one browser probe (`composer-mention-discoverability`); the repository gates; four mutations of `initialsFor`. Not picked by them: `conversation-view`, `agent-runs`, `phone` and `desktop-shell` closure specs, the other fixture probes, the phone case, the open-upward probe, a rendered check of each menu, and a fresh clone.
- **Union I run (131 spec files):** my 122 (whole `composer` + `run-settings` web-nuxt layers = 73, the 68 closure specs, the four `ChatWorkspaceMenu*` specs) plus their 98, minus one `.vue` that my script listed as a spec. 34 of mine are not in their list (applications, conversation, phone/mobile, layouts, team/org workspace, agent-runs, compaction and others reaching the module through a shared component); 10 of theirs are not in mine (name-search hits). Nothing in their list is dropped.
- **What I add beyond their evidence:** (1) a fresh clone with a frozen install, so no earlier build hides a missing input; (2) the parity block run against the base-path module (the block was committed first, tests-first: it must pass on both sides of the move); (3) my own mutations of all three functions (they ran four for `initialsFor`), plus a wiring mutation (an importer back at the old path), and the surviving mutations run against the whole composer layer; (4) a rendered differential of the menus at the base commit and at HEAD in the same clone, because the only behavior this ticket can break is what users see through the import path: the `@` menu, the New-chat target switcher, the workspace menu, the Team member rows and the run subject header; (5) every existing fixture probe whose fixture page reaches the module, each rerun at the base when it was red, with its cause found (TESTING.md Rule 9); (6) the phone case MSP-738-1 on the production phone bundle (a different bundler path than the dev server) and the open-upward cases U01/U02 against a real backend; (7) the `others` group by layer key.

## Current Requirement And Design Basis

A pure structural move (Small / Low, direct route; DEC-004 asks architecture review and code review, both passed with no findings: ARCH-REV-001 10/10, CRR-001 10/10). `autobyteus-web/components/chat/chatComposerMenus.ts` becomes `autobyteus-web/utils/chat/chatComposerMenus.ts` unchanged (R100, 23 lines, no imports, exports `ChatTargetOption`, `initialsFor`, `filterTargets`, `filterWorkspaceOptions`); the seven importers (`composables/agentInput/useComposerMentionMenu.ts`, `composables/chat/useChatComposerOptions.ts`, `components/chat/ChatTargetMenu.vue`, `ChatWorkspaceMenu.vue`, `components/run-settings/RunMemberRow.vue`, `RunSubjectHeader.vue`, `RunTargetSwitcher.vue`) and the owner spec change one specifier each. The behavior must not change (REQ-003): menu content and order, keyboard navigation, mentions, workspace filtering, initials. Two module-cycle pairs (`components/chat` ↔ `composables/agentInput`, `components/chat` ↔ `composables/chat`) must disappear at depths 2 and 3 with none added (REQ-002, AC-002). A parity block pinning `initialsFor` (seven cases) was committed before the move (tests first) and must pass on both sides of it (AC-003). No persisted data, API, schema, server or runtime change (Persisted data: Not Affected); no release (DEC-001, DEC-005).

Acceptance criteria to prove: AC-001 (grep, leaf has no imports, R100 rename), AC-002 (module cycles: exactly two pairs removed, 0 new, compared with SD-01), AC-003 (existing specs unchanged, parity block passes at the base module and after the move), AC-004 (web typecheck at baseline with 0 production errors, server typecheck unchanged, docs still true). REQ-001 is the structure; REQ-003 is the only behavioral surface and the one a user could see.

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001 (structure), UC-002 (user types `@` and picks a target by keyboard), UC-003 (user searches the workspace menu), UC-004 (run-settings rows, headers and target switcher show initials).
- Real-use scenarios added from investigating the implemented behavior (each entered through its real trigger in the rendered app): UC-002: typing `@` in the composer, typing a name fragment, an id that is not in the name (`@product-team`), an upper-case fragment, a fragment that matches nothing, choosing with Enter/Tab, and the phone's `@` on a Team member's run screen on the production bundle (MSP-738-1); UC-002 layout: `@` and `/` menus open above the composer at four wide viewports (open-upward U02); UC-003: the New-chat workspace menu search with a blank query, upper-case, padded and path-only queries and a query that matches nothing; UC-004: the New-chat target switcher options (agent `AA`, team `AT`), the Team members drawer rows (`L`, `R`), and the run subject header for two-word, many-word, padded, one-word, lower-case, blank and empty names and for the team and org kinds (icon, no initials).
- Scenarios that fit no listed use case (recorded under Ambiguities Or Reroute Triggers): `None`.
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): none recorded by the designer.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 module structure | Changed | requirements-doc UC-001, REQ-001/002, AC-001/002; SD-01 | Prove by grep, leaf import count, R100 and checksum, module-cycles at base vs HEAD; typecheck on a fresh clone; no importer can still reach the old path (wiring mutation) |
| UC-002 `@` mention menu | Refactored | UC-002, REQ-003, AC-003 | Prove unchanged: owner spec, composer specs, rendered `@` menu at base and HEAD, phone production bundle, open-upward U02 |
| UC-003 workspace menu | Refactored | UC-003, REQ-003 | Prove unchanged: four `ChatWorkspaceMenu*` specs, rendered New-chat workspace menu at base and HEAD |
| UC-004 run-settings rows, headers, switcher | Refactored | UC-004, REQ-003 | Prove unchanged: the parity block at both sides of the move, run-settings specs, rendered switcher, member rows and subject header at base and HEAD |
| Production phone bundle (build boundary) | Passing through | design: same `~` alias, no build input changed | `build:mobile-web` on the fresh clone and MSP-738-1 |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | none | server typecheck, server-unit layer | none | none |
| API / transport / contract | No | none | none needed | none | none |
| Frontend component / state | Yes | one module's path; seven importers | web-nuxt specs (131 files), typecheck | a specifier that resolves in Vitest but not in the Nuxt/Vite app build, or an initials/filter change nobody pins | rendered probes at base and HEAD |
| Browser integration / user journey | Yes (import path only) | the same menus must render the same | existing fixture probes (some red on base for older reasons) | menus' content and order as a user sees them | differential render, phone MSP-738-1, open-upward U02 |
| Authentication / session / permissions | No | none | none | none | none |
| Desktop renderer / web-equivalent UI | Yes | same renderer code | the web-equivalent browser probes | none beyond the above | covered by the web surface |
| Desktop shell / Electron-specific integration | No | none (no preload, IPC, window or packaging file) | none | none | none |
| Process / lifecycle | No | none | none | none | none |
| Persisted-data transition | No | none | none | none | none |
| Worker / queue / distributed coordination | No | none | none | none | none |
| External integration | No | none | none | none | none |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r7-chat-menus` (branch `codex/module-dependency-r7-chat-menus`); the cases ran in a fresh clone of `2edae06279` under `/tmp/api100r7/gate/clone` (removed at the end)
- Project type and runtime stack: pnpm monorepo; Nuxt web (`autobyteus-web`, Vitest 3.2.7 via `test:nuxt`), Node server (`autobyteus-server-ts`, Vitest 4.1.12), core `autobyteus-ts`; Node v22.23.5, pnpm 10.28.2, Linux aarch64
- Project testing guideline path(s): `TESTING.md` (root), `TEST-CATALOG.md`, `autobyteus-web/AGENTS.md`; no closer `TESTING*.md`
- Conflicting, missing, or unclear project instructions: the phone probe's header says the node serves `autobyteus-web/dist/public` at `/mobile` while `build:mobile-web` writes `dist-mobile/public`; the probe nevertheless passed after `build:mobile-web` (the case reads the bundle it was given), so the header is stale text, not a blocker. The offline sandbox cannot let corepack download pnpm, which breaks one catalog test (control with a cached pnpm, case API-13a2).
- Changed build-input paths (the guideline's list compared with `git diff --name-only <base>...HEAD`): `None` (all nine paths are web source or one spec). The fresh-start proof is still run (API-01, API-02) because the rule-12 reason is there for the moved file's alias.
- Required environment variables or secrets available: `N/A` (no provider keys, no model, no user data; the vault is deliberately unset)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | project testing guideline | choosing the path; `test-catalog:files`; browser probes get a fresh `--output-dir`; Rule 2 never test against the user's running AutoByteus; Rule 5 stop what you started; Rule 6 assertions first; Rule 9 a failure is not pre-existing without its cause |
| `TEST-CATALOG.md` / `scripts/test-catalog/files.mjs` | which tests belong to which change | run from the worktree root; layer keys `web-nuxt`, `web-probe`, `server-unit`, `scripts-node`, `package:*`, `harness:*` |
| `autobyteus-web/package.json` | web commands | `test:nuxt <files> --run --maxWorkers=2` after `nuxt prepare`; `test:e2e:<probe>`; `build:mobile-web` |
| `autobyteus-web/tests/e2e/**` | browser probe headers | fixture-page probes own a Nuxt dev server, HTTP doubles and headless Chromium; live probes need a real backend |
| `AGENTS.md` | repository rules | real provider keys only through the test vault (not needed here); respect DESIGN.md, TESTING.md, RELEASE.md |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Fresh clone sandbox | `/tmp/api100r7/gate/clone` | `bin/clone` then `bin/prepare gate` (frozen install, scripts not run) | uid 65534, private loopback-only network namespace, `env -i`, disposable HOME | `uid=65534 ... HEAD=<sha>` header on every log | `rm -rf /tmp/api100r7` at the end |
| Nuxt dev server per fixture probe | `autobyteus-web` | started by the probe (`nuxi dev --host 127.0.0.1 --port <free>`) | one at a time | probe's HTTP readiness poll | the probe's own `finally` (process group), no leftover process checked |
| Headless Chromium 156 | n/a | `/usr/bin/chromium` through `playwright-core` | no sandbox flag by the probes | page load | closed by the probe |
| Real node for the phone probe | `autobyteus-server-ts` | `pnpm -C autobyteus-server-ts build`, then the probe starts `dist/app.js` on a scripted AGY CLI in its own temp root | no keys, no model | the probe's own pairing | the probe's `finally` |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Agent / team / workspace definitions for the menus | the fixture probes' own GraphQL doubles | no real data; backend port is a dead or doubled loopback port in a private namespace | removed with the sandbox |
| Mention candidates (`Code Reviewer`, `Product Team`) | `composer-mention-discoverability` HTTP double | n/a | removed with the probe |
| Node access credential for the phone and open-upward nodes | `tests/e2e/fixtures/probe-node-access.mjs` (launch credential generated per run) | stays in the probes' temp roots; not copied into evidence | removed with the sandbox |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Not Affected` (no stored shape, API or setting changes).
- Design-spec and implementation-handoff references: design-spec "Persisted data: Not Affected"; implementation-handoff `Persisted Data Transition Check`.
- Evidence planned: none needed; the module holds pure functions.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `components/chat/__tests__/composer/chatComposerMenus.spec.ts` | ranks skills; detects `/` and `@`; filters targets by name or id; filters workspaces; (new) 7 `initialsFor` cases | REQ-003, AC-003 | Still Valid (two specifiers repointed; new block added by the implementer) | API-06, API-07 | None |
| `components/chat/__tests__/workspaces/ChatWorkspaceMenu*.spec.ts` (4) | workspace menu search, projects, folder, remove | UC-003 | Still Valid | API-05; MUT-07 killed by `ChatWorkspaceMenu.spec.ts` | None |
| composer web-nuxt layer (26) incl. `AgentUserInputTextArea*.spec.ts` | the composer and the `@` runs | UC-002 | Still Valid | API-05 | None |
| run-settings web-nuxt layer (47) incl. `RunMemberRow*.spec.ts`, `OrgLaunchPage.spec.ts`, `ExistingRunSettings.runtime.spec.ts` | run-settings rows, headers, switcher | UC-004 | Still Valid | API-05 | None |
| the 68 closure specs and the 6 `others` web-nuxt files | features that reach the module through shared components | passing through | Still Valid | API-05, API-13c | None |
| `tests/e2e/composer/composer-mention-discoverability-probe.mjs` + fixture | `@` menu, selection, upload, held send | UC-002 | Needs Update (B03 reads `conversation.messages`; the accepted send is in `pendingMessages` since autobyteus-688 C-3) | API-08a/b/c | Follow-up FU-001 (not this ticket); diagnostic patch only |
| `tests/e2e/run-settings/fresh-run-auto-approval-probe.mjs` | New chat approval boundary | UC-004 | Needs Update (double lacks `GetExtensions`) | API-09a, API-09a2 | Follow-up FU-002 |
| `tests/e2e/run-settings/existing-run-model-config-probe.mjs` | existing-run model settings | UC-004 | Needs Update (double lacks `GetExtensions` and response fields) | API-09b | Follow-up FU-002 |
| `tests/e2e/conversation-view/notice-row-presentation-probe.mjs` | notice rows | passing through | Needs Update (unanswered `GetExtensions`) | API-09f | Follow-up FU-002 |
| `tests/e2e/collaboration/task-agent-sibling-sidebar-probe.mjs` | task agent siblings | passing through | Needs Update (missing field `application`) | API-09g | Follow-up FU-002 |
| `tests/e2e/workspaces/workspaces-sidebar-dock-probe.mjs` | sidebar dock drag | passing through | Needs Update (unexpected `GetRunTree`, `CollaborationParticipantMessages`) | API-09d | Follow-up FU-002 |
| `tests/e2e/composer/chat-composer-menus-open-upward-probe.mjs` | menus open above the composer | UC-002 | U02 Still Valid; U01 Needs Update (absolute `HEADING_TOP` reference 10 px stale) | API-12 | Follow-up FU-002 |
| `tests/e2e/orgs/agent-org-draft-retention-probe.mjs`, `conversation-view/interrupt-result-presentation-probe.mjs`, `extensions/composer-voice-lifetime-probe.mjs`, `streaming/background-agent-renderer-contention-probe.mjs` | fixture probes whose pages reach the module | passing through | Still Valid | API-09c, API-09e, API-09h, API-09i | None |
| `tests/e2e/phone/mobile-run-reachability-738-cases.mjs` (MSP-738-1) | phone `@` mirror font sizes on the production bundle | UC-002 | Still Valid | API-11 | None |
| `tests/e2e/agent-runs/runtime-error-transport-probe.mjs` | AGY error transport; reaches the module only through a page | passing through | Out Of Scope for this change (invoked by the real-server AGY suite) | Not Tested | listed under Not Tested |
| `test-support/native-input-history/native-accepted-input-history.integration.test.ts` | harness | none | Needs Update (imports a module deleted by `c17a11f2ef`) | API-13d | Follow-up FU-004 (Task autobyteus-827) |

## Planned Cases

The first five were fixed when I started; the rest were added as the evidence showed what was still open (the progress log has the order and times).

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-001, AC-004 | repository | Existing Test (inspection) | fresh clone of the commit, state before install | no earlier build can hide a missing input |
| API-02 | AC-004 | web and server typecheck | Existing Test | frozen install; `pnpm -C autobyteus-web typecheck`; `pnpm -C autobyteus-server-ts typecheck` | baseline comparison |
| API-03 | AC-001, scope | repository | Existing Test (inspection) | my own grep, leaf import count, sha256 before/after, per-importer diff, docs, scope | my own proof, not the implementer's |
| API-04 | AC-002 | module graph | Existing Test | `check:test-catalog`, `check:module-cycles --ticket`, licensing, hygiene | AC-002 |
| API-05 | AC-003, UC-002..004 | web-nuxt | Existing Test | 131 spec files `test:nuxt ... --run --maxWorkers=2` | union of both picks |
| API-06 | AC-003 | parity block | Existing Test | detach at `16c2a022ad`, run the owner spec verbose, diff the spec against HEAD's | the block must pass on both sides of the move |
| API-07 | REQ-003 | mutation | Temporary Probe | 8 mutations of the module, 1 wiring mutation, 2 survivors against the 26 composer specs | what pins the behavior |
| API-08 | UC-002 | mention probe | Temporary Probe | unmodified probe at HEAD; patched at HEAD and base | cause of B03 (Rule 9) |
| API-09 | UC-002..004 | fixture probes | Existing Test | each reaching fixture probe at HEAD; red ones again at base and with a diagnostic patch | rendered coverage and Rule 9 |
| API-10 | UC-002..004 | rendered differential | Temporary Probe | R7D scenario (New chat), R7D case (mention), subject-header page; HEAD vs base | what the user sees, same output |
| API-11 | UC-002 | production phone bundle | Existing Test | server build, `build:mobile-web`, `test:e2e:mobile-shell --cases=MSP-738-1` | different bundler path |
| API-12 | UC-002 | open-upward | Existing Test | `--cases U01,U02` at HEAD and base | real backend, real app |
| API-13 | others | `others` group | Existing Test | by layer key; control for the offline-pnpm test | every ticket |
| API-14 | cleanup | clone state | Existing Test (inspection) | final state, leftovers | Rule 5 |
| API-15 | scope | secrets | Existing Test | `scripts/check_secrets.sh 4d7ac9f562..HEAD`, `gitleaks dir` on the ticket folder, after my reports are committed | the evidence and reports must hold no secrets |

- Test progress log needed (more than one case, or a long case): `Yes` (`api-e2e-test-progress.md`)

## Durable Coverage To Add

None. The parity block is the implementer's and it is sufficient for the move; the two spec gaps I found (FU-003) and the stale probes (FU-001, FU-002) are not this ticket's scope (they are follow-up rows), and the diagnostic patches I used were reverted after each run.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| `chat-composer-menus-open-upward` U03–U06 | need a logged-in `claude` CLI (the probe header says so); U06 sends a real message | low: they cover the model/workspace/Thinking menus' placement and the phone sheet; the module's functions are not on those paths except the workspace filter, rendered in API-10a | No (needs the user's login) | none |
| `runtime-error-transport` fixture probe | invoked by the real-server AGY suite with a server-suite-owned manifest; reaches the module only through a page | low | No | none |
| `web-probe` `native-video-node.mjs` (others) | needs ffmpeg and a device | none for this change | No | none |
| Electron desktop shell | no shell file changed | none | No | none |
| Desktop production build (`nuxt generate`/Electron package) | not a build input of this change; the same `~` alias and sources were built by `build:mobile-web` | very low | No | delivery's refreshed strict `module-cycles` and the project's own release gates |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| Implementer's FU-001: mention probe B03 fails on base too, cause was unknown | Local Fix (probe, not this ticket) | API-08: stale fixture/probe, the product is right | follow-up Task autobyteus-784 (FU-001) |
| Six more browser probes red on base | Local Fix (probes, not this ticket) | API-09a/b/d/f/g, API-12 | FU-002 |
| `filterTargets` spec gap | Local Fix (test, not this ticket) | API-07 MUT-05/06 | FU-003 |
| `native-input-history` red on base | Local Fix | API-13d | FU-004, Task autobyteus-827 |

No requirement gap, no design impact, nothing unclear.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: written in two steps (the independent pick first, the rest while the round ran). The `Planned Cases` rows API-06 to API-14 were added when earlier cases showed what remained open; no case was dropped.
