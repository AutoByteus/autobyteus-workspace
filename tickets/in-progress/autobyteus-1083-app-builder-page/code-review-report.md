# Code Review Report: autobyteus-1083

T = this ticket folder, W = `autobyteus-web`, S = `autobyteus-server-ts/src`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (approved SR-003)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-005)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`; approved `ui-ux-spec.md` in `autobyteus-web-design/tickets/done/app-builder-page-1083/`, design code at `5abfcb0d`
- Relevant Solution Revision IDs: SR-003, SR-005
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (as corrected in `a2eead406a`)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-001
- Current Review Round: 1
- Review Scope: `Full Review`
- Trigger: handoff of IR-001 by the implementation engineer
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1
- Failure-origin and delivery fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Two stored records, two run starts, a socket message, deletion order and the shell change together.

## Review Scope

- Changed implementation and behavior reviewed: `6db0e7a26c..88eba14167` (201 files). `eea89cce97` and `a2eead406a` change documents and evidence only.
- Files / areas reviewed: every changed source file of server and web, all new specs, the changed fixtures and docs, evidence IMP-01 to IMP-05.
- Explicit exclusions: the agent package (already on `autobyteus-agents` main, `e2f6860536`); live provider and desktop runs, which are API/E2E's.

Checks I ran (Node 22.23.1, source `88eba14167`, `AUTOBYTEUS_TEST_VAULT` unset):

| Check | Result |
| --- | --- |
| Server `tests/architecture`, `tests/unit/{api,application-orchestration,agent-builder}` | **1 failed**, 851 passed (127 files): CR-003 |
| Server unit `run-history`, `agent-execution`, `agent-team-execution`, `application-bundles`, `projects`, `compositions`, and integration `api`, `application-orchestration`, `run-history`, `application-backend` | 3,810 passed, 43 failed. All 43 are in `application-backend` and come from parts not built in this worktree (Brief Studio's `dist/importable-package`; a module the worker can't resolve). Not counted against the change; API/E2E runs them built |
| Web: layout, builder, app builder, applications, chat, composables, stores, middleware, pages, running-applications, send and link folders | 348 files, 3,206 passed |
| Page switch with Nuxt's own `NuxtPage` (temporary spec, removed) | **Fails as CR-001**: `evidence/CRR-001-page-switch.txt` |
| `scripts/check_secrets.sh 6db0e7a26c..HEAD`; commit identities; merge | Pass; role identities only; `origin/personal` has nothing newer than the base |

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes
- Design spec's use cases and production paths verified against the implementation: Yes
- Design review report and round confirmed: Yes, round 2, Pass
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001, 002, 006 | Confirmed | `pages/app-builder.vue` → `AppBuilderMain` → `BuilderPageFrame` → `appBuilderComposerTarget` → `chatLaunchService` → run stores with `builderPage` | Coming from Agent Builder: CR-001 |
| UC-003 | Confirmed | `AppBuilderMain` holds `builtAppsStore.retain()`; the list joins exact folders; `builtAppState` decides the line | The tab with the list is missing after CR-001 |
| UC-004, 008 | Confirmed | `useApplicationOpening`: running → in; readiness read → in or settings; a failed read → settings | none |
| UC-005, 013 | Confirmed | `builderRunsStore.pageOf` → `topLevelRunSources.forPage` → `builderRunListStore(page)` → `BuilderWorkRows`; trees held there and in `AgentWorkspaceSurface` | none |
| UC-007 | Confirmed | `pages/applications/index.vue`, link "Build an app" | none |
| UC-009 | Confirmed as basis | Page, record file and storage keys unchanged | Coming from App Builder: CR-001 |
| UC-010 | Confirmed | `applicationLink` → `useApplicationLinks` → `useApplicationOpening`; the phone through `mobileFeatureGate.global.ts` | none |
| UC-011 | Confirmed | See "Points the handoff asked about" | none |
| UC-012 | Confirmed | `useBuilderConversationDeletion`: conversation → each live child → leave → delete | none |
| UC-014 | Confirmed | `commitPreparedCatalogSlice` → revision → feed → `runningApplicationsStore` → `fetchApplications(true)` | none |
| UC-015 | Confirmed as basis | `useOpenNavRowInSight` | CR-002 |

### Points the handoff asked about

- **Overtaken Task read:** `readOpenConversation` ignores the empty answer and decides from the store's current list; a list still pending, failed or unread refuses the send. Right.
- **History not available:** never read, pending or failed refuses, so no second conversation starts. The draft stays (`clearDraftStarting` in `finally`). Right.
- **DS-001b:** the files are taken from the page's own draft owner; `draft: null` leaves the conversation's own unsent text alone. With `draft: null` a failed send is thrown (`localUserSubmission.ts`, `failLocalSubmission`), so `sendDraftToRun` keeps the page's draft and doesn't navigate. Right.
- **DS-006:** the order is the design's, and a refused stop or an unread tree says so and keeps the row. Right.
- **Feed refresh:** of two reads the later one counts, and a click that waits follows the newer one. A restarted node, or a reconnect that missed a change, reads again. Right.
- **Direct opening:** the check starts nothing; a node change while it runs opens nothing. Right.

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal | Entry Surface | Shape | Forward Path | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001, 003, 009; AC-004, AC-018 | User | Person with at least one app | Goes from one builder to the other | The two menu items | Normal | Click in the left menu → `NuxtPage` → the other page | The page with its own tab, open or closed as he left it there | Both items stand in the menu; the UI spec gives each page its own tab and its own remembered side | Supported Normal Scenario | Use |
| S-2 | UC-015, AC-019 | User | Person with a low window | Scrolled the menu, then opens an agent from the list | Left menu, page Agents | Normal | Own scroll → click on a card → `/agents?view=detail&id=…` | The menu stays | UI spec: "A page is its address without what follows the question mark"; AC-019 | Supported Normal Scenario | Use |
| S-3 | UC-008, AC-017 | User | Person at Applications | Reads the texts | Setup page, replacing an app from a file | Normal | Text shown | No "Enter" in the texts | AC-017, D13 of the UI spec | Supported Normal Scenario | Use |
| S-4 | Engineering contract | Contract | Whoever loads the Team run resolver | A schema that builds | `agent-team-run.ts` | Normal | Import → schema build | The input type stands without another module | Existing test | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario | Reality Check | Consequence | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | The page that leaves closes the state the new one has just set | S-1 | One click between two neighbouring kinds of page; no timing needed, it happens every time both lists are read | Own tab missing on both pages; the side panel is remembered as closed though he closed nothing | Reproduced with the real `NuxtPage` | Promote | This ticket | CR-001 |
| C-2 | The menu follows `route.fullPath` | S-2 | One person, two ordinary steps | The menu jumps back | `useOpenNavRowInSight.ts:46`, `pages/agents.vue` | Promote | This ticket | CR-002 |
| C-3 | The enum is registered in another module | S-4 | The existing unit test does it | The schema can't be built; a red test | Test run | Promote | This ticket | CR-003 |
| C-4 | "Enter" left in four texts | S-3 | Replacing a running app, a setup with something missing | AC-017 not met | Text files | Promote | This ticket | CR-004 |
| C-5 | Comments moved away from what they describe; missing field descriptions | Design's naming check | N/A | Misleading to read | Lines in CR-005 | Promote | This ticket | CR-005 |
| C-6 | Docs and comments that describe what was replaced | Engineering contract | N/A | Misleading to read | Lines in CR-006 | Promote | This ticket | CR-006 |
| C-7 | A send while the history is being read is refused and not delayed | UC-011 | A read takes a moment; he must press Send in just that moment | "Please try again", the draft stays | `builtAppsStore.ts` | Reject | | The design review allows it; nothing is lost |
| C-8 | For a stopped, old conversation whose tree isn't held, the state of its children may be unknown at deletion | UC-012 | Needs a conversation he stopped by itself, older than a day, beyond the newest five, with a team still alive | The server refuses to delete it while the team works | Design spec "Who Reads And Holds"; `DelegatedWorkGuard` | Reject | | Contrived, and guarded |
| C-9 | Several messages ask for the never-read list at once | UC-010 | Normal | One shared read (`pendingRead`) | `applicationStore.ts` | Reject | | No problem |

## Structural / Design Checks

| Check | Cat. | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail | CR-001, CR-002; the other paths traced right | Fix both |
| Matches approved supplemental artifacts | 1 | Fail | UI spec, "A page is its address …" | CR-002 |
| Data contract followed | 2 | Pass | `builderPage` replaces the Boolean everywhere; `projectFolder`, `localApplicationId` on both catalog types; the revision is a strict integer | none |
| Persisted-data decision followed | 2 | Pass | The Agent Builder file, path and format are unchanged; a second file beside it; no migration, no dual read | none |
| Reusable owned structures | 2 | Pass | `builderPages.ts` is the one table of page facts | none |
| Shared-structure tightness | 2 | Pass | `BuilderStart { page, title }`; no parallel shape | none |
| Spines preserved | 3 | Pass | DS-001 to DS-008 run through the designed owners | none |
| Off-spine concerns | 3 | Pass | Note, sentences, link rules are pure files | none |
| Design health preserved | 4 | Pass | Refactor as decided; no old path left | none |
| Ownership boundaries | 4 | Pass | `builderConversationStatus` is the one owner of "works"; `buildersOf` of a page's builders | none |
| Capability reuse | 4 | Pass | Existing feeds, run tree, stop, run opening | none |
| Repeated coordination | 4 | Pass | Both pages share frame and draft | none |
| No unjustified duplication | 4 | Pass | The two page files differ only where the pages do | none |
| Empty indirection | 4 | Pass | none found | none |
| Authoritative Boundary Rule | 4 | Pass | Card, list and links call `useApplicationOpening`, never `enterApplication` | none |
| Dependency graph | 5 | Pass | IMP-03: 0 new reciprocal pairs; six notices explained and right; planned edges only, no forbidden one | none |
| Visible dependencies | 5 | Fail | CR-003: `agent-team-run.ts` and `agent-run.ts` need `run-history.ts` to have been loaded | CR-003 |
| Interface clarity | 6 | Pass | `readOpenConversation`, `sendDraftToRun`, `resolveApplicationLink` have one subject each | none |
| Separation of concerns | 7 | Pass | | none |
| File placement | 7 | Pass | As in the design's file mapping | none |
| Flat vs over-split | 7 | Pass | | none |
| Naming | 8 | Fail | CR-004 (Medium), CR-005 (Low) | Fix |
| Patch-on-patch | 9 | Pass | | none |
| Scenarios and assertions clear | 11 | Pass | The send, the deletion order, the unread lists and the link redraw are proved at their decision points | none |
| Fixtures and helpers | 11 | Pass | `applicationCatalogFixture`, `agentBuilderHistoryFixtures` reused | none |
| No stale tests | 11 | Pass | No retired name left in tests | none |
| Tests outside the picked groups | 11 | Pass | None | none |
| Group folder and name | 11 | Pass | Seven specs in `app-builder`, `application-project-folder.test.ts` in `app-catalog` | none |
| Catalog entries | 11 | Pass | New group and folder lines; check OK (IMP-03) | none |
| Group Evaluation borne out | 11 | Pass | Answers fit the groups' files | none |
| API/E2E readiness | 11 | Pass | Required runs listed; waits for the fixes | none |

## Source File Size And Structure Audit

No changed source file is over 500 effective lines, and none grew by more than 220. The largest and the new ones:

| Source File | Before | After | `>500` | `>220` | SoC | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `W/stores/agentTeamRunStore.ts` | 490 | 491 | Pass | Pass | Pass | Pass | none | none |
| `W/stores/runHistoryLoadActions.ts` | 451 | 454 | Pass | Pass | Pass | Pass | none | none |
| `S/application-bundles/providers/file-application-bundle-provider.ts` | 449 | 452 | Pass | Pass | Pass | Pass | none | none |
| `W/stores/agentRunStore.ts` | 439 | 442 | Pass | Pass | Pass | Pass | none | none |
| `S/application-bundles/services/application-bundle-service.ts` | 368 | 381 | Pass | Pass | Pass | Pass | none | none |
| `W/stores/applicationStore.ts` | 285 | 305 | Pass | Pass | Pass | Pass | none | none |
| `W/components/conversation/segments/renderer/MarkdownRenderer.vue` | 270 | 306 | Pass | Pass | Pass | Pass | none | none |
| `W/stores/builderPageDraft.ts` | 0 | 158 | Pass | Pass | Pass | Pass | none | none |
| `W/components/builder/BuilderPageFrame.vue` | 0 | 134 | Pass | Pass | Pass | Pass | none | none |
| `W/stores/builtAppsStore.ts` | 0 | 93 | Pass | Pass | Pass | Pass | none | none |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | The Boolean is gone from schema, stores and tests |
| No legacy old-behavior retention in changed scope | Pass | |
| Dead code removed in the touched files and modules | Pass | |

## Dead / Obsolete / Legacy Items Requiring Removal

None as code. Stale text: CR-006.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: App Builder, builder page record, direct opening, catalog revision
- Files or areas likely affected: updated are both module docs, `agent_builder.md`, `chat.md`, `workspace_layout.md`, the glossary and the catalog. Missing: `W/docs/applications.md` (CR-006).

## Additional Material Premise Validation

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-1 | Confirmed (resolved: `AppBuilderMain` retains the store) | |
| MP-2 | Confirmed (resolved: the link reads the list itself and holds the feed) | |
| MP-3 | Confirmed (Not Reachable) | |

New premises: None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-001, CR-002 |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 8 | CR-003 |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 8 | CR-004, CR-005 |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 9.5 | CR-006 |
| 11 | `Tests And API/E2E Readiness` | 10 | |

Overall: 9.3 / 10. Below the bar in categories 1, 5 and 8.

## Findings

### CR-001: Going from one builder page straight to the other loses the page's own tab (`High`, category 1)

- Protects: UC-001, UC-003, UC-009, AC-018; candidate C-1, scenario S-1.
- Problem: Nuxt sets up the new page **before** it takes down the old one (`NuxtPage` renders in a `Suspense`). Both pages write the same store.
  1. The new page sets `page.state = 'ready'` and its tab in its setup (`pages/app-builder.vue:33-38`, `pages/agent-builder.vue:33-44`).
  2. Then the old page's `onBeforeUnmount(() => { page.state = 'closed' })` runs (`app-builder.vue:41`, `agent-builder.vue:47`). Nothing sets it back.
  3. `useBuilderSide` has the same order problem. The new page remembers the other builder's tab and panel as "before". The old page's `setRightPanelVisible(before.visible)` then closes the panel, and the new page's own watcher stores that as his choice.
- What he sees: with his apps already read, App Builder opened from Agent Builder has no tab Apps, so his list of apps is not offered there. If his panel is closed in chats, the side also closes and stays remembered as closed. The way back does the same to Agent Builder, which worked before this ticket. On a first visit, with the list still unread, it can come right by itself, so it is easy to miss.
- Evidence: `evidence/CRR-001-page-switch.txt`, the two real pages in the real `NuxtPage`.
- Required action: a page that leaves may only close or restore what is still its own. What the new page remembers as "before" must be the state outside the builder pages. Cover the switch in both directions, with the panel open and closed in chat, in a test where the new page is set up before the old one goes; mounting a page alone doesn't show it.
- Classification: `Local Fix`, implementation engineer.

### CR-002: The menu jumps back after his own scroll when only the address's query changes (`High`, category 1)

- Protects: UC-015, AC-019; candidate C-2, scenario S-2.
- Problem: `W/composables/layout/useOpenNavRowInSight.ts:46` watches `route.fullPath`. The approved rule: "A page is its address without what follows the question mark: another conversation in App Builder or Agent Builder is another page, another conversation in Chat is not." The design code watches `route.path`. In the product, opening an agent or a team and its tabs only change the query (`/agents?view=detail&id=…`, `/agent-teams?view=…`, `/agent-orgs?view=…`). Each such click starts the following again and pulls the menu back to the open row, though he had scrolled it.
- Why `fullPath` was chosen is clear: a builder conversation is `/chat?id=…` here. That case needs its own part of the key.
- Required action: follow the path, plus the open builder conversation (`builderRunId` of `useShellPrimaryNavigation`). Add a small test of when it follows again and when not. It is `High` only because it breaks an approved rule on a normal path; the effect is small, and so is the fix.
- Classification: `Local Fix`, implementation engineer.

### CR-003: The Team run input type works only if another module was loaded first (`Medium`, category 5)

- Protects: the engineering contract that a module brings what it needs; candidate C-3, scenario S-4.
- Problem: `registerEnumType(BuilderPage, …)` stands in `S/api/graphql/types/run-history.ts:21`. `agent-team-run.ts` and `agent-run.ts` use the enum in their inputs and don't import that file. An existing test that builds a schema from the Team resolver alone now fails:
  `tests/unit/api/graphql/types/teams/agent-team-run.test.ts` > "requires runtimeKind on every full-hierarchy Team and Agent input": "Cannot determine GraphQL input type for 'builderPage' of 'CreateAgentTeamRunInput' class."
  The Test Impact Plan picked its group (`teams`), but IMP-01 did not run this file.
- Required action: register the enum in one small GraphQL file that all three import. Then run the unit tests of the groups the plan picked, not only the changed files.
- Classification: `Local Fix`, implementation engineer.

### CR-004: "Enter" still stands in Applications texts (`Medium`, category 8)

- Protects: REQ-008, AC-017; candidate C-4, scenario S-3.
- Problem: one act now has two words. Left over, in English and Chinese:
  - `applications.ts:147` (`noticeEffect`): "so you can't enter it yet" / "还不能进入"
  - `applications.ts:41` (`unavailableModelBeforeEntry`): "before entering the application" / "在进入应用前"
  - `applicationsPage.ts:86` / zh `:83` (`file.replaceStops`): "the next time you enter it" / "下次进入时". The same sentence was changed in `stopBody`.
- Required action: say "open" / "打开" there, and search both languages once more for the old words.
- Classification: `Local Fix`, implementation engineer.

### CR-005: Comments stand at the wrong line, and the folder field doesn't say what it is (`Low`, category 8)

- Protects: the design's naming check (`design-spec.md:330`, "Say so in the field's description"); candidate C-5.
- Problem:
  - `W/components/chat/RunDraftComposer.vue`: "The page has something to send with an empty field." now describes `continuing`; it belongs to `sendable`.
  - `W/composables/layout/useStartSurfaceTools.ts`: "Closes the tools when they are open over the page." now describes `open`.
  - `W/components/AppLeftPanel.vue`: the comment on the selected Draft row now stands over `useOpenNavRowInSight(…)`.
  - `W/components/builder/BuilderDeleteDialog.vue`: the comment on `stillWorks` stands over an import.
  - `projectFolder` and both `builderPage` inputs have no GraphQL description; the inputs had one before.
- Required action: put the comments back, say in one line what `continuing`, `needsWords` and `open` mean, and add the descriptions (then generate the web's GraphQL types again).
- Classification: `Local Fix`, implementation engineer.

### CR-006: Docs and comments still describe what was replaced (`Low`, category 10)

- Protects: the docs rule of the project; candidate C-6.
- Problem:
  - `W/docs/applications.md` still describes Enter and Configure (among others lines 138, 148, 162, 176-179, 204, 219, 241-246, 261-275, 304-316, 334-342) and not the direct opening.
  - `S/builder-pages/stores/builder-page-run-store.ts`: the class comment names only Agent Builder's file.
  - `W/composables/builder/useBuilderConversationDeletion.ts`: the comments know only Agent Builder and not the stop of delegated runs.
  - `W/stores/builderPageStore.ts`: `missing` is explained as "no builder is on this node", but App Builder also sets it when there are no apps yet.
- Required action: bring these texts up to date. The phone keeps its own words; don't change what is said of its screens.
- Classification: `Local Fix`, implementation engineer.

## Follow-ups

- Follow-ups this review added: None

## Classification

`Local Fix`. The design is sound; no finding needs a change of requirements or design.

## Recommended Recipient

`/implementation_engineer`, by the rule for an implementation-owned Local Fix before executable coverage.

## Residual Risks

For API/E2E after the next pass, as the handoff lists: real DS-001b with files and an unsent text in the conversation, real DS-006, two apps of one name with a real link, both record files over a restart, install, new version, broken version and removal within 2 seconds, desktop, phone and demo build. In addition:
- Switch between the two builder pages in the real window, both ways (CR-001).
- Two desktop probes still click a menu entry "Configure": `app-config/application-required-extensions-probe.mjs:325`, `app-config/application-configuration-probe.mjs:290`. It is "Settings" now.
- The `application-backend` integration tests need a built worktree; here 43 cases could not run.
- Use `autobyteus-agents` main for real-app checks. No merge is left there.

## Latest Authoritative Result

- Review Decision: **Fail**
- Findings: CR-001 (High), CR-002 (High), CR-003 (Medium), CR-004 (Medium), CR-005 (Low), CR-006 (Low)
- Score: 9.3 overall; category 1: 7, category 5: 8, category 8: 8, category 10: 9.5, the others 10
- Notes: server record, feed, send into an existing conversation, deletion order, links and opening are right as read and tested.
