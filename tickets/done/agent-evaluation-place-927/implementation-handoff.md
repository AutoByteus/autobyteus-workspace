# Implementation Handoff

Part 3 of autobyteus-927: the page **Agent Builder**, with the words of a full node (DEC-065). Back for source review
after CR-006.
Part 1's handoff (delivered) is in git history: `git show d32360cd5f:tickets/in-progress/agent-evaluation-place-927/implementation-handoff.md`.

## Upstream Artifact Package

All paths are in this ticket folder unless absolute.

- Upstream review applicability and handoff-rule result: independent architecture review was selected (size `Large`,
  risk `High`) and passed; the rule for such a package returns `/code_reviewer`.
- Requirements doc: `requirements-doc.md` (part 3 approved, DEC-064; current SR-087)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec (required on every route): `design-spec-part-3.md` (SR-086, with "A Full Node (DEC-065)" from SR-087)
- Supplemental task artifacts: the approved look, words and motion, with 59 pictures, in
  `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/evaluations-927/ui-ux-spec.md` (`personal` at `623d5625`)
- Design review report: `design-review-report.md` (ARCH-REV-008, `Pass`, 9.95/10; AR-024 Low)
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: none for the page; DEC-065 from `evidence/IMP-43-two-conversations-instance-limit.log`

## Current Implementation Summary

A new menu place, **Agent Builder**: a page where the user says what he wants made or improved, to the agent or team of
the category `agent-builder`, with the field, model and workspace controls of New chat and, at the right, the node's
agents and teams. What he sends starts an ordinary run that the server records as started there; such conversations stand
below the menu item and nowhere else. Without a builder on the node the page says which package is needed. New chat's
draft rules and field were first taken apart from New chat so both pages use one of each. The refusal of a full node of
evaluation instances now says what to do.

- Implementation cycle: `Local Fix` after API/E2E round 4 (API-REV-004) and its failure-origin review (CRR-007)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-006`
- Related solution revision IDs: `SR-084`, `SR-085`, `SR-086`, `SR-087`
- Related architecture-review revision IDs: `ARCH-REV-007`, `ARCH-REV-008`
- Related code-review revision IDs: `CRR-005`, `CRR-006`, `CRR-007` (part 3)
- Related API/E2E revision IDs: `API-REV-004` (part 3)
- Related delivery revision IDs: `N/A` (part 3)
- Triggering finding IDs: CR-006 (this round: the web app did not open on the development server; evidence
  `evidence/R4-15-dev-server-module-error.log`); before it CR-005, AR-024 and IMP-43 (DEC-065)
- Code: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-evaluation-place-927`, branch
  `codex/autobyteus-927-agent-evaluation-place`, not pushed. Part 3 is `d32360cd5f..HEAD`. In reading order:
  `e62dce6e05` (server), `4010828b91` (the missing New chat test), `f3652e391c` (extraction, alone), `468622aa84`
  (lists), `6e5c98b3a3` (page), `6dc4d93367` (row stop buttons' type), `3a8b21b587` (dead code), `b0a69cf9ee`
  (DEC-065), `8c4d4a098e` (two pieces moved so no import circle), `311d46d559` (CR-005), `27b9c9fb92` (CR-006). The
  other commits are ticket documents and API/E2E's tests (`5ccd9b7c6b`).

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section / evidence reference: `design-spec-part-3.md`
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: 159 files outside the ticket folder, 29 of them new sources; a new stored file, new API fields, and a refactor of
  New chat's start path. The escalation trigger (how runs are stored or opened, or changed New chat behavior) did not
  occur: run records and opening are unchanged, and New chat's tests pass with the same expectations.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None` open (IMP-43 was raised and decided, DEC-065)

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Opens the place | menu item `agentBuilder` → `pages/agent-builder.vue` → `agentBuilderStore` (builder found by category) → `BuilderMain`, `BuilderInfo`, `BuilderList` | Built app: AC-001, AC-011 (IMP-58, IMP-59); a changed package takes effect in the running app, AC-014, AC-016 (IMP-58) |
| UC-002, UC-003 | Improve; create | field → `builderOrder` → `chatLaunchService` (`DraftLaunchDeps`) → run stores → create mutations with `startedInAgentBuilder` → `AgentBuilderRunService.recordStart` before the run's records → row | Real models: a new agent was created and answers in New chat (AC-002, IMP-52, IMP-62); an agent sent without a word gave a result and the question (AC-003, IMP-52, IMP-55) |
| UC-004, UC-007 | Follows; several at once | history rows with the flag → `topLevelRunSources` (two sets) → `agentBuilderRunListStore` → `BuilderWorkRows`; full node: `EvaluationInstances.start` | Two at once, both gave a result (AC-007): the one refused on the full node said it was waiting, tried again 4 minutes later and finished (IMP-52) |
| UC-006 | Keeps a new version or not | the builder's question in an ordinary conversation | No: files unchanged. Yes: only the asked agent's `agent.md` changed, equal to the draft (AC-005, IMP-55) |
| UC-009 | Comes back | row → the app's own opening of a run | After an app restart all rows are there, none under Workspaces, one continued (AC-008, IMP-56) |
| UC-011 | Stops, deletes | `useBuilderConversationDeletion`: stop, leave the page of it, delete | Built app, the open one while it worked (IMP-46) |
| UC-016 | No builder | `BuilderPackage` on the page and in the run view; GitHub, or Settings with `?source=` | AC-015 (IMP-59); the sentence in place of the field in an earlier conversation (IMP-58) |
| UC-012 | Normal chats unchanged | `runDraftEditing`, `RunDraftComposer`; the ordinary list is what has no flag | New chat's specs pass with the same expectations (IMP-54); Agents and `@` still offer the builder's agent (IMP-62) |
| UC-005, 008, 010, 015 | The builder's part | text in an ordinary conversation | Carried by the conversation. Not tried as cases of their own (AC-006, AC-009, AC-010) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Server (`autobyteus-server-ts/src`): `agent-builder/{stores,services}` (the stored fact,
  `<data folder>/agent-builder/agent_builder_runs.json`), `run-history/domain/agent-builder-runs.ts` (the port),
  `compositions/agent-builder-runs-composition.ts`, the two run creation services, the two history services, three
  GraphQL type files; `evaluation-instances/evaluation-instances.ts` (`full()`).
- Web (`autobyteus-web`): `pages/agent-builder.vue`, `components/builder/`, `components/chat/RunDraftComposer.vue`,
  `stores/agentBuilder{,Page,Runs,RunList}Store.ts`, `stores/runDraftEditing.ts`, `types/chat/RunDraft.ts`,
  `composables/builder/`, `utils/builder/`; the two lists in `stores/topLevelRunSources.ts` and the run-history stores;
  the tab Builder in the right-side files.
- Documents: `autobyteus-web/docs/agent_builder.md`, `autobyteus-server-ts/docs/modules/agent_builder.md` (both new).

## Choices Made Beyond The Design

For the reviewer to judge; none changes approved behavior.

1. `stores/runRowStatus.ts` is `components/workspace/history/workspaceHistoryTeamBranchStatus.ts`, moved: the new list
   store needs what a row shows, and a store importing from `components/` closed three new folder pairs.
2. The package notice is `components/workspace/agent/BuilderPackage.vue`, not `components/builder/`: the builder's rows
   use the workspace area's status dots, so the run view there cannot import from `components/builder`.
3. The start tool's description says "Stop an instance … when its test is done" instead of "Stop it …": after the two
   new sentences, "it" no longer meant the instance. The design's quoted words are as written.
4. `useWorkspaceHistoryMutations` has `stopRun` and `stopTeam`, which answer whether the stop succeeded, because delete
   must wait for that answer; the row actions still return nothing.
5. After a send the field empties and its settings stay, the members' among them, as the UI reference does
   (`clearDraft`).

## Important Assumptions

- The app limits how many evaluation instances run; how many one conversation asks for is the builder's skill's choice.
- A builder's category, not its name, makes it a builder (design).

## Known Risks

- **A full node (DEC-065)** is answered with words only; no queue and no limit per conversation. It held in one live
  trial (IMP-52); another model or another day may read the words differently.
- The refusal counts the **conversation's** instances, but only the run that started one can stop it. A second member of
  a team that has the tool and no instance of its own is told to stop "one of those" and cannot. In the builder's package
  only the creator lists the tool.
- **The first model on a fresh node:** the field showed `claude-fable-5 · AutoByteus` on a test node with no provider key
  (New chat's rule, as designed). A first send with it was not tried; the live runs chose Claude Agent SDK models.
- **Test runs on the user's computer:** in one live run the builder reported that Codex opened a skill file in the
  user's home folder by itself, so its text went to OpenAI (FU-016, evidence for autobyteus-1050). Not part of this page.
- The builder's skill is written for Git repositories (DEC-048, FU-011).
- AC-018 (a computer with only the app and `python3`) was not tried: this Mac has Git, `gh` and Node. The kept version
  was of an agent in a local folder without Git.
- Building the rows takes 1.5 ms instead of 0.8 ms (median) with 1233 runs, 31 of them the page's (IMP-40).
- From the design, to tell the user: a single-agent builder whose first message fails before the conversation exists
  has no row until it is sent; an older app version on the same data shows these conversations in Workspaces.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: `N/A` (`design-spec-part-3.md` has no separate assessment section)
- Reviewed refactor decision: `Refactor Needed Now` (New chat's draft rules and field used by two pages)
- Implementation matched the reviewed assessment: `Yes`; the extraction is its own commit (`f3652e391c`)
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: one fix found by the design is in: a Team's stored title is no longer replaced by a member's first
  message (E-64).

### Module cycle findings (`check.mjs --ticket`, exit 0, IMP-47)

No new reciprocal folder pair; the totals equal the base's (75, 217, 248). Five review findings, **accepted**:

- Server, depths 1 to 3: the new `agent-builder` folders join the server's existing cyclic group. They use the
  persistence writer, the logger and the port in `run-history`, all members already; `compositions` binds them.
- Web, depths 2 and 3: `types/chat` joins the web group through type-only edges (the draft's types).

The check failed at `b0a69cf9ee` with four new pairs; `8c4d4a098e` removed them (choices 1 and 2).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (`3a8b21b587`: unused methods, types,
  imports and 16 text keys in files the part edits; compiler with `noUnusedLocals`, and a search for each name; IMP-41,
  IMP-42). Source review found four unused pieces the change itself added, which that search did not cover: three members
  of `StartSurfaceSide`, `focusField` in the store's returned object and the avatar's size `card` (CR-005, removed in
  `311d46d559`)
- Dead code found elsewhere, added to `follow-ups.md`: none beyond FU-003
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within size guardrails: `Yes`. None is over 500 non-empty lines. The one
  delta over 220 lines is the planned split of `chatDraftStore.ts` into it and `runDraftEditing.ts`.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Directly Usable — No Migration` (the design says `No Migration`: new data only)
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision: `Yes`
- Direct-use evidence: a missing file is empty; an unreadable one is moved aside and never blocks a start (unit tests of
  the store)
- Migration implementation and focused checks: `N/A`
- Deviation: `None`

## Environment Or Dependency Notes

- The web type gate and the desktop build run from a checkout outside `/Users/normy/autobyteus_org` (FU-002). That
  checkout and the untracked `dist/` folders are removed again.
- `pnpm isolated-app start` without `--build` or `--from-worktree` starts the **installed** app. I did that once with the
  kept test data, stopped it and started the worktree build; the final-build checks on that data ran after it.
- A phone cannot reach a test app on `127.0.0.1`; the phone check gave the test instance this Mac's LAN address and
  turned Phone Access off again. The phone folds older conversations behind "Show older".
- My test instances are stopped, their data is deleted, and no evaluation instance folder of theirs is left.

## Test Impact Plan

Written 2026-12-31 before the first source change of part 3, at `d32360cd5f`, from the worktree's `TEST-CATALOG.md`.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `agent-builder` (new) | The feature: the stored fact, the page, its stores and rows | — |
| `agent-runs`, `teams` | Run creation records the fact; a Team run takes a title; the web run stores carry the mark | 3, 5 |
| `run-history`, `run-list` | A new row field, the listing limit, "Archive all", two projections, a stored Team title wins | 3, 5, 6 |
| `composer`, `run-settings`, `model-routing` | New chat's draft rules and field are taken apart; its types move | 3 |
| `conversation-view` | The launch service changes; a missing builder shows in place of the field | 3 |
| `web-shell`, `agent-packages`, `user-action-requests`, `workspaces` | Menu item, rows, right side, tab row, `?source=`, the hand's marks, ＋ | — |
| `projects`, `server-lifecycle`, `migrations`, `nodes`, `remote-collaboration`, `app-runtime` | One more call in the server composition | 9 |
| `collaboration`, `team-org-definitions`, `user-files`, `orgs` | Their tests construct a changed server owner or ask the changed history queries | 5 |
| `streaming`, `compaction`, `restart-resume`, `settings`, `person-profile`, `phone` | Their specs import a changed store, query or view; the phone must list as before | — |
| `build-release` | A new icon name, if one is added, and the demo's row shape (demo operation coverage) | — |
| `others` | Always | — |

Unaffected areas: the other groups. The runtime, tool, skill, memory, account, node-access, Key Vault, app and library
groups build no run with the two new optional inputs, assert no changed list, menu or field, and none of their code
changes.

Because the changed web stores are imported by specs of most web groups, the whole web unit suite runs once rather than
only the picked folders.

Search (names that move or go, and owners whose behavior changes; `git grep -lP` over tracked tests):

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `markStarting`, `clearStarting` (leave the store) | `\b(markStarting\|clearStarting)\b` | `ChatDraftRows.spec.ts`, `chatDraftStore.spec.ts`, `chatLaunchService.spec.ts` |
| `launchAgentChat`, `launchTeamChat` (new deps) | `\blaunch(Agent\|Team)Chat\b` | `chatLaunchService.spec.ts`, `tests/integration/run-history/workspace-history-draft-send.integration.test.ts` |
| Moved draft types | `ChatDraft`, `ChatTarget`, project-choice names | `chatDraftStore.spec.ts`, `chatLaunchService.spec.ts`, `chatDraftProjectChoice.spec.ts` |
| `topLevelRunSources` (answers two sets) | by name | a comment in one browser probe only |
| `patchTeamMember`, `buildTeamNodes` | by name | none |
| Create inputs | `PrepareAgentRun\b\|CreateAgentTeamRun\b` | `agentRunStore.spec.ts`, `TeamCanonicalPlus.spec.ts`, two live probes |
| Changed server owners | `new (TeamRunService\|AgentRunProvisioningService\|AgentRunService)\(`, history services, `composeCollaboration` | 40 files of `agent-runs`, `teams`, `run-history`, `app-runtime`, `collaboration`, `remote-collaboration`, `server-lifecycle`, `team-org-definitions`, `user-action-requests`, `user-files` |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| Server: the store and service of the fact | agent-builder | Add | REQ-010, AC-014 | Missing file, unreadable file moved aside, invalid entry, repeated record, not composed |
| `agent-run-provisioning-service.test.ts` | agent-runs | Needs Update | UC-002 | Recorded before the run's records; a failed record refuses the start; not recorded without the field |
| `team-run-service.test.ts` | teams | Needs Update | UC-002 | The same, and the given title |
| `agent-run-history-service.test.ts`, `team-run-history-service.test.ts` | run-history | Needs Update | AC-014, AC-019 | The flag; page runs neither use up nor suffer the limit; "Archive all" skips them |
| `waiting-runs-stay-listed.test.ts`, the other history tests | run-history, user-action-requests | Still Valid | — | Nothing is recorded there, so every run is ordinary |
| `chatDraftStore.spec.ts`: members of a team draft he left | composer | Add | UC-012 (MP-007) | Written and seen green before the extraction |
| `chatDraftStore.spec.ts`, `ChatDraftRows.spec.ts` (the two marks) | composer | Needs Update | — | They call the functions; same expectations |
| `chatLaunchService.spec.ts` | conversation-view | Needs Update | UC-012 | The replaced store loses the marks; the deps are passed in |
| `workspace-history-draft-send.integration.test.ts` | run-history | Needs Update | — | Passes the deps |
| `chatDraftProjectChoice.spec.ts` | projects | Still Valid | — | Calls the same functions; only type names move |
| `agentRunStore.spec.ts`, `TeamCanonicalPlus.spec.ts` | agent-runs, teams | Still Valid | — | No field is sent without the mark |
| Page: order text, store (builder found, subject, first model, send), membership, rows shown, delete | agent-builder | Add | AC-001, 003, 007, 008, 011, 015, 016, 021, 022 | New owners |
| Lists: both reads tell membership; two projections; a stored Team title stays | run-history, run-list, agent-builder | Add | AC-014, AC-019 | New behavior of existing owners |
| Menu, strip, right-side tab, tools open state, tab pinned, `?source=`, ＋, missing builder, phone | web-shell, agent-packages, conversation-view, workspaces, teams, phone, user-action-requests | Needs Update / Add | AC-001, 016 | One case where each behavior is added |
| the rest of the picked groups | as picked | Still Valid | — | Guard that New chat, lists and views behave as before |

Added with SR-087 (DEC-065), before its source edit:

| Group | Reason | Test And Decision |
| --- | --- | --- |
| `evaluation-instances` | The refusal's text counts the calling conversation's instances; the start tool's description changes | `evaluation-instances.test.ts`: Add, instances of two conversations and a third with none, the whole sentence (AC-007, UC-007). `evaluation-instance-tools.test.ts`: Still Valid, its own stand-in text moves off the old words. The `e2e/evaluation-instances` suites assert no text of this refusal |

Added after the module-cycle check failed (two shared pieces moved, no behavior change): `run-list`, the spec of the
run-row status readers moves with them to `stores/__tests__/run-list/runRowStatus.spec.ts` (Needs Update, imports only);
`agent-builder` and `teams` specs stub the package notice by name (Still Valid).

Added for CR-005 (IR-005), before its source edit (four unused pieces go, no behavior change):

| Group | Reason | Test And Decision |
| --- | --- | --- |
| `web-shell` | `StartSurfaceSide` loses `over`, `drawer` and `open` | `WorkspaceToolShell.agentBuilder.spec.ts`: Needs Update, the steps on these members go; `width` and `closeDrawer` stay, the drawer is opened with its button. `WorkspaceToolShell.taskLocate.spec.ts`: Still Valid, it uses `useStartSurfaceTools` only |
| `agent-builder` | `focusField` leaves the store's returned object; `BuilderAvatar`'s `size` becomes required | `BuilderPageParts.spec.ts`: Needs Update, its stand-in for the side drops the three members. `AgentBuilderPage.spec.ts`, `agentBuilderStore.spec.ts`: Still Valid |

Added for CR-006 (IR-006), before its source edit (one parameter renamed, no behavior change):

| Group | Reason | Test And Decision |
| --- | --- | --- |
| `composer` | the parameter `actions` of `useChatDraftModelControls` is renamed | `RunDraftComposer.spec.ts`: Still Valid, it gives the composer its `actions` prop, which keeps its name. `test:e2e:send-delivery` (SDD-10) runs on the development server: API/E2E's rerun |
| `agent-builder`, `web-shell` | the page and New chat load that composer | `AgentBuilderPage.spec.ts`, `BuilderPageParts.spec.ts`, `chat.spec.ts`: Still Valid. `test:e2e:agent-builder`: API/E2E's, added in `5ccd9b7c6b` |

No new test: a unit spec is compiled without the development server's export scan, and the two probes above already run
on that server.

- Selected to run: IMP-34 to IMP-69 (below).

### Group Evaluation

Test files per group (`*.spec.*`, `*.test.*`) at `d32360cd5f` and now. 11 files added, 32 changed or moved.

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `agent-builder` | 0 → 9 | new group | A new feature: the stored fact, the page, its stores and rows, nothing else |
| `agent-packages` | 29 → 29 | Still one feature | One case: the address filled in from the page's link, on the packages screen |
| `agent-runs` | 123 → 123 | Still one feature | Creating, restoring and streaming agent runs |
| `collaboration` | 149 → 149 | Still one feature | One store stand-in gained a field |
| `composer` | 26 → 27 | Still one feature | The new spec is of the field that New chat's composer became |
| `conversation-view` | 50 → 50 | Still one feature | The launch of a draft into its conversation |
| `evaluation-instances` | 7 → 7 | Still one feature | One case on a full node |
| `phone` | 63 → 63 | Still one feature | Which features the phone leaves out |
| `run-history` | 93 → 93 | Still one feature | What the history lists and reads |
| `run-list` | 53 → 53 | Still one feature | The run list's rows; the moved status spec was already of this group |
| `streaming` | 62 → 62 | Still one feature | A renamed fake of an existing case |
| `teams` | 81 → 81 | Still one feature | Team creation, store and view |
| `web-shell` | 62 → 63 | Still one feature | Menu, strip, tabs and texts of the shell; the new spec is the tool shell with the page's tab |
| `workspaces` | 34 → 34 | Still one feature | The agent view's header action |

## Checks Run

"Mac" = this Mac, macOS 25.6.0 arm64, Node 22.23.1. "Built app" = the desktop app built from the named commit, in an
isolated instance, real models on the host's sign-ins. `27b9c9fb92` (CR-006) is the last commit that changes source.
The built-app rows ran before it and `311d46d559`: one removes code nothing uses, the other renames a parameter.
Evidence files are in `evidence/`. Rows of part 1 are in part 1's handoff.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-34 | `pnpm -C autobyteus-server-ts test:unit` | server source of `e62dce6e05` | Mac, `env -i` | server unit layer | UC-002, AC-014 | Pass, one known gap | `IMP-34-server-unit.log` | 12139 passed; the 1 failure was the web codegen not yet run (IMP-36) |
| IMP-35 | `pnpm -C autobyteus-server-ts test:integration` | same | Mac, `env -i` | server integration layer | UC-002 | Pass | `IMP-35-server-integration.log` | 626 passed, 72 skipped (live gates) |
| IMP-40 | `probes/implementation/rows-timing.spec.ts` at base and head | source of `6e5c98b3a3` | Mac | the two lists | — | Pass | `IMP-40-rows-build-time.log` | 0.8 → 1.5 ms median |
| IMP-41 | web and server type gates | source of `3a8b21b587` | Mac, outside checkout | types | — | Pass | `IMP-41-type-gates.log` | 0 production errors |
| IMP-42 | server and web tests of what the removals touched | `3a8b21b587` | Mac | the removals | — | Pass, one base red | `IMP-42-tests-after-removals.log` | 1 failure: FU-012 |
| IMP-43 | two conversations at once | built app, `3a8b21b587` | Mac | page, instances | AC-007 | Finding (DEC-065) | `IMP-43-two-conversations-instance-limit.log` | one held all 6, the other gave up |
| IMP-44 | unit folders of `evaluation-instances` | `b0a69cf9ee` | Mac, `env -i` | instances, tools | AC-007 | Pass | `IMP-44-full-node-units.log` | 49 passed |
| IMP-45 | server type gate | `b0a69cf9ee` | Mac | server | — | Pass | `IMP-45-server-typecheck-after-dec065.log` | 711 test errors, the baseline; 0 production |
| IMP-46 | delete the open conversation while it works | built app, `3a8b21b587` | Mac | deletion, instances | UC-011, AC-023 | Pass | `IMP-46-delete-working-conversation.log` | the probe's own folder count was empty; the real one is below it: 6 → 0 |
| IMP-47 | `scripts/module-cycles/check.mjs --ticket` | `8c4d4a098e` | Mac | folder edges | — | Pass | `IMP-47-module-cycles-whole-part.log` | 0 new pairs; 5 review findings |
| IMP-49 | web type gate | `8c4d4a098e` | Mac, outside checkout | web | — | Pass | `IMP-49-web-typecheck-after-moves.log` | 84 test errors, the baseline; 0 production |
| IMP-51 | two starts, members with different models | built app, `b0a69cf9ee` | Mac | launch, rows | AC-019 | Pass | `IMP-51-built-app-two-starts.log` | builder `sonnet`, reviewer `haiku`; Workspaces empty |
| IMP-52 | two conversations at once | built app, `b0a69cf9ee` | Mac | instances, tool, rows | AC-007, DEC-065 | Pass | `IMP-52-live-full-node-two-conversations.log` | refused 13:23:19, waits, succeeds 13:27:25 |
| IMP-53 | catalog check, licensing, artifact hygiene, icons, boundary and localization guards | `8c4d4a098e` source | Mac | repository rules | — | Pass | `IMP-53-static-gates-final.log` | `exit 0` seven times |
| IMP-54 | whole web unit suite | `8c4d4a098e` source | Mac | web | — | Fail (base reds only) | `IMP-54-web-whole-suite-final.log` | 4 failed, 8106 passed: FU-012 (1), FU-014 (3) |
| IMP-55 | keep or not: fingerprints of all definition files | built app, `b0a69cf9ee` | Mac | — (the builder's part) | AC-005 | Pass | `IMP-55-live-keep-or-not-files.log` | only the asked agent's `agent.md` after "Yes" |
| IMP-56 | restart the app, continue a conversation | built app, `b0a69cf9ee` | Mac | stored fact, rows | AC-008 | Pass | `IMP-56-built-app-restart.log` | 5 checks passed |
| IMP-57 | codegen currency, demo coverage spec, `prepare-demo-web.sh --build` | `8c4d4a098e` source | Mac | GraphQL types, demo | — | Pass | `IMP-57-codegen-and-demo.log` | 285 compiled operations answered |
| IMP-58 | second builder; package names an agent; no builder | built app, `b0a69cf9ee` | Mac | builder choice, run view | AC-011, AC-014, AC-016 | Pass | `IMP-58-built-app-which-builder.log` | `MARMALADE`; the choice comes and goes |
| IMP-59 | first use on a fresh instance | built app, `8c4d4a098e` | Mac | page, Settings link | AC-001, AC-011, AC-015 | Pass | `IMP-59-final-build-first-use.log` | 14 passed, 0 console errors |
| IMP-60 | field, sentences, list, drag, tabs | built app, `8c4d4a098e` | Mac | page, right side | AC-003, AC-021, AC-022 | Pass | `IMP-60-final-build-field-and-list.log` | 26 passed |
| IMP-61 | Chinese, window sizes, delete question | built app, `8c4d4a098e` | Mac | page, rows | — | Pass | `IMP-61-final-build-look.log` | 11 passed |
| IMP-62 | Agents, `@`, and the new agent in New chat | built app, `8c4d4a098e` | Mac | New chat | AC-002, AC-011 | Pass | `IMP-62-final-build-agent-found-and-new-agent.log` | the file it was told to write is there, after its two questions |
| IMP-63 | a paired phone lists the conversations | built app, `8c4d4a098e` | Mac, headless Chrome | run lists | — | Pass | `IMP-63-final-build-phone.log` | 9 passed; no Agent Builder entry on the phone |
| IMP-64 | the 32 specs that name a CR-005 file or the files around them | `311d46d559` content | Mac | shell, builder, event monitor | — | Pass, one base red | `IMP-64-cr005-related-specs.log` | 288 passed; the 3 failures are FU-014 |
| IMP-65 | web type gate | `311d46d559` content | Mac, outside checkout | web | — | Pass | `IMP-65-cr005-web-typecheck.log` | 84 test errors, the baseline; 0 production |
| IMP-66 | `probes/implementation/devserver-pages.mjs`, before and after the fix | `27b9c9fb92` content | Mac, outside checkout, headless Chrome, `nuxi dev` with no node | `/`, `/chat`, `/agent-builder` | UC-012, UC-001 | Pass (before: Fail on all three) | `IMP-66-cr006-dev-server-pages.log` | the injected import of `actions` is gone |
| IMP-67 | `generate:electron`, lines with `is not exported by`, before and after | `27b9c9fb92` content | Mac, outside checkout | the desktop web build | — | Pass | `IMP-67-cr006-build-warning.log` | 1 line before, 0 after |
| IMP-68 | web type gate | `27b9c9fb92` content | Mac, outside checkout | web | — | Pass | `IMP-68-cr006-web-typecheck.log` | 84 test errors, the baseline; 0 production |
| IMP-69 | composer and builder specs and the others that load the composer | `27b9c9fb92` content | Mac, outside checkout | composer, page, shell | UC-012 | Pass | `IMP-69-cr006-specs.log` | 91 passed |

- Base merged this round: `No`
- Superseded and left out: IMP-36 by IMP-57; IMP-37 and IMP-38 by IMP-54; IMP-39 (the base's reds) stands behind FU-012
  and FU-014; IMP-48 (specs after the two moves) by IMP-54; IMP-50 by IMP-59; IMP-49 and IMP-65 by IMP-68.
- After `b0a69cf9ee` only two pieces moved (`8c4d4a098e`), so IMP-51, 52, 55, 56 and 58 were not repeated. The run
  view's notice, which moved, was seen in the built app before the move (IMP-58) and by its spec after it (IMP-54).
- After CR-005 only its specs and the web type gate were run again, as CRR-005 asks.
- After CR-006 the checks CRR-007 asks for were run (IMP-66 to IMP-69). A build only warns when a module imports a
  name that does not exist, and the development server fails on it: read a build log for `is not exported by`.
  My own app build logs of part 3 already held this warning, and I did not look for it.
- Not run, and why:
  - server E2E suites and browser probes as a whole: API/E2E's (the E2E and integration files the removals edited ran, IMP-42)
  - Windows and Linux builds: no machine; no platform code changed
  - AC-004, AC-006, AC-009, AC-010, AC-018: see Trace and Known Risks

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys: menu item and collapsed strip; the page (two headings, title, builder choice, field,
  sentences, the tab Builder with the list, drag); rows below the menu item and delete; a conversation's run view without
  a builder; Settings → Agent Packages with the address filled in; New chat (same field component); the phone's list.
- Approved references: `ui-ux-spec.md` and its pictures.
- Shared components and neighbors reviewed: New chat's composer (now `RunDraftComposer`, used by both), the run rows of
  the left panel, the right side's tab row, Agent Packages.
- Surface used: the built desktop app (`pnpm isolated-app`), driven over its control port; a headless Chrome as phone.
- States, layouts and interactions inspected: no builder, one, two; agent and team in the field; own words and a clicked
  sentence; drag; delete question; rows working, waiting and idle; English and Chinese; 1440×900, 1280×600, 870, 780 and
  390 wide; narrow window drawer, Escape, focus.
- Comparison with the pictures: 25 of the 59 compared with the app (101 to 107, 109 to 111, 116 to 118, 123 to 125, 130,
  132 to 134, 136 to 139, 147). Layout and words match. Differences:
  - 116 underlines the package link; the app's notice is the same as on the page (106), which has no underline
  - 111: the members line reads as the base app now words it
  - the left menu's height in a small or resized window (123) is the panel's existing behaviour (FU-015); the test data
    also had the panel's divider set, so the menu is lower than in the pictures
  - each node's own agents and model; no microphone (voice input is not installed in the test app)
  - 132 and 138 show the app with the create sentences, the pictures with an agent in the field: same layout, other state
  - the remaining 34 pictures, mostly conversations in progress, were not compared one by one
- Issues found and corrected: no visual or interaction defect that needed a code change.
- Not rendered again after CR-005: every caller of `BuilderAvatar` passes `small` or `header`, so the classes drawn are
  the same, and the other three removals draw nothing.
- After CR-006: the three pages were opened on the development server with no node (IMP-66), each with the message
  field. A renamed parameter draws nothing different, so the built app was not looked at again.

## Downstream Coverage Hints / Suggested Scenarios

- A node with no provider key: the first send on a fresh install (Known Risks; AC-001, "can be sent at once").
- A Team builder whose members need different runtimes, sent from the page and reopened.
- An evaluation whose outputs the user opens from the conversation, old next to new (AC-006); "test it again" (AC-009).
- The older installed version and this one on the same data folder, one after the other: the user updates, and the beta
  user goes back.

## API / E2E / Executable Coverage Investigation And Execution Still Required

All of it: the independent coverage of `AC-001` to `AC-022` that are part 3's, server and web E2E suites for the changed
create inputs and history rows, and the packaged beta on macOS and, where the release guide asks, the other platforms.
The probes in `probes/implementation/page-*.mjs` drive a built app and can be reused; they are not sign-off.
