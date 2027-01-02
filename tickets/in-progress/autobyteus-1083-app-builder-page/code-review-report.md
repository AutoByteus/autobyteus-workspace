# Code Review Report: autobyteus-1083

T = this ticket folder, W = `autobyteus-web`, S = `autobyteus-server-ts/src`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-009; approved SR-003, SR-006 and SR-008)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-009)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`; approved `ui-ux-spec.md` in `autobyteus-web-design/tickets/done/app-builder-page-1083/`, design code at `83086760`
- Relevant Solution Revision IDs: SR-003, SR-005 to SR-009
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002, ARCH-REV-004
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-002, IR-003
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-002
- Current Review Round: 2
- Review Scope: `Targeted Delta Review`. IR-002 stays within CR-001 to CR-006. IR-003 adds one approved behavior in one component, a CSS file and one store field; no shared interface, data shape or spine changes. The structural checks were run again on this delta; the rest of the code is the same as in round 1 and its evidence is carried
- Trigger: handoff of IR-003, with IR-002, by the implementation engineer
- Prior Review Round Reviewed: 1 (CRR-001, Fail)
- Latest Authoritative Round: 2
- Failure-origin and delivery fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Two stored records, two run starts, a socket message, deletion order and the shell change together.

## Review Scope

- Changed implementation and behavior reviewed: `b1e1878230..13b9418378`; HEAD `5565c7174c` adds evidence and the handoff only.
- Files / areas reviewed: every changed source file, test, probe, text and doc of that delta, and what reads the rows that now stay in the page; evidence IMP-06 to IMP-13.
- Explicit exclusions: the agent package (on `autobyteus-agents` main, `e2f6860536`); live provider and desktop runs, which are API/E2E's.

Checks I ran (Node 22.23.1, HEAD `5565c7174c`, `AUTOBYTEUS_TEST_VAULT` unset):

| Check | Result |
| --- | --- |
| Web: app builder, builder, composables, layout, left panel, applications, chat, run history, run list, builder stores, localization | 170 files: 1,356 passed, 1 failed. The failure is FU-004, which also fails on the base (IMP-08) |
| Server `tests/unit/api`, `tests/architecture/others` | 88 files, 461 passed, with `agent-team-run.test.ts` (CR-003) |
| Menu and rows together (temporary spec, removed) | **Fails as CR-007**: `evidence/CRR-002-menu-sight.txt` |
| `check_secrets.sh 6db0e7a26c..HEAD`, artifact hygiene, `git diff --check`, commit identities, merge | Pass; role identities only; `origin/personal` has nothing newer than the base |

Reused: IMP-06 to IMP-09 for the picked groups, IMP-11 for the motion in Chrome with its two counter-checks, IMP-13 for types, guards and module cycles.

### Prior findings

| Finding | Result | Evidence in the current code |
| --- | --- | --- |
| CR-001 | Resolved | `useBuilderSide` takes page, tab and panel in `onMounted`, when the page before has given them back. `BuilderPageSwitch.spec.ts` goes both ways in the real `NuxtPage`, with the panel open and closed |
| CR-002 | Resolved | `useOpenNavRowInSight` watches `route.path` and `builderRunId`; its spec covers a query change after an own scroll |
| CR-003 | Resolved | `types/builder-page.ts` registers the enum; all three modules import it; the Team input test passes |
| CR-004 | Resolved | No "Enter", "进入" or "Configure" left in the texts of Applications |
| CR-005 | Resolved | Comments stand where they belong; the fields have descriptions, also in the generated types |
| CR-006 | Resolved | `docs/applications.md` and the three comments; what is left there is about the phone |

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes
- Design spec's use cases and production paths verified against the implementation: Yes
- Design review report and round confirmed: Yes, ARCH-REV-004, Pass; SR-008 (texts) and SR-009 (two details) needed no round
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Evidence |
| --- | --- | --- | --- |
| UC-001, 002, 006 | Confirmed | `pages/app-builder.vue` → `AppBuilderMain` → `BuilderPageFrame` → `appBuilderComposerTarget` → `chatLaunchService` → run stores with `builderPage` | none |
| UC-003 | Confirmed | `AppBuilderMain` holds `builtAppsStore.retain()`; the list joins exact folders; `builtAppState` decides the line | none |
| UC-004, 008 | Confirmed | `useApplicationOpening`: running → in; readiness read → in or settings; a failed read → settings | none |
| UC-005, 013 | Confirmed | `builderRunsStore.pageOf` → `topLevelRunSources.forPage` → `builderRunListStore(page)` → `BuilderWorkRows`; trees held there and in `AgentWorkspaceSurface`. Row: open and unfold, or fold when it is the open one itself (`list.unfolded`, `selectedChild`); the arrow only folds | none |
| UC-007 | Confirmed | `pages/applications/index.vue`, link "Build an app" | none |
| UC-009 | Confirmed as basis | Page, record file and storage keys unchanged | none |
| UC-010 | Confirmed | `applicationLink` → `useApplicationLinks` → `useApplicationOpening`; the phone through `mobileFeatureGate.global.ts` | none |
| UC-011 | Confirmed | See "Points the handoff asked about" | none |
| UC-012 | Confirmed | `useBuilderConversationDeletion`: conversation → each live child → leave → delete | none |
| UC-014 | Confirmed | `commitPreparedCatalogSlice` → revision → feed → `runningApplicationsStore` → `fetchApplications(true)` | none |
| UC-015 | Confirmed as basis | `useOpenNavRowInSight` | CR-007 |

### The rows (SR-006 to SR-009)

- **Row and arrow (AC-022):** as the design's table, in code and tests. "Show Task" opens without folding, because it doesn't go through the row's click.
- **What is unfolded (AC-023):** kept per page in `builderRunListStore`, so it outlives the menu in a narrow window, but not a restart. Only a click sets it.
- **The narrow menu:** closed by `BuilderWorkRows` only when an agent's selection keeps the address; otherwise the page change closes it. Folding sends no selection, so it stays open.
- **Motion (AC-021):** the rule "deeper than the folded row" is right: Vue removes hidden rows one by one, and IMP-11 shows the 26 px it prevents. The shared tree and its CSS are unchanged.
- **Reads:** a conversation that delegated nothing asks for nothing.
- **Marked row (AC-024):** right in the rows themselves; what the menu makes of it is CR-007.

The points of the first handoff (send into a conversation, deletion, feed, direct opening) are carried from CRR-001; that code is unchanged.

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal | Entry Surface | Shape | Forward Path | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-5 | UC-005, 015; AC-019, AC-022 to AC-024 | User | Person whose App Builder conversation has a working team | Looks at a member, folds the rows away, goes on elsewhere and comes back | Left menu, then the browser's Back; or "open" on the Task's worker in Projects, while the conversation is still folded | Normal | Member open → arrow folds → another page → Back to `/chat?id=…` with the member still open | The open conversation's row is in sight | UI spec, "The open page's row comes into sight": "when one of the rows below it is open, that one"; "Without a click a conversation is folded" (AC-023) | Supported Normal Scenario | Use |

S-1 to S-4 of round 1 belong to resolved findings (see CRR-001).

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario | Reality Check | Consequence | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-10 | The menu measures the hidden row of the open member | S-5 | Three ordinary clicks and Back, in a window so low that the menu scrolls. Folding is what this delta builds | The menu doesn't bring App Builder and its conversation into sight | `evidence/CRR-002-menu-sight.txt`; IR-002's rows pass the same steps | Promote | This ticket (caused by IR-003) | CR-007 |
| C-11 | A second click right after the opening one folds the rows again | UC-005 | A double click on a row | The rows fold; one click brings them back | `open()` in `BuilderWorkRows.vue` | Reject | | A Team's row does the same; DEC-015 |
| C-12 | `unfolded` keeps the IDs of deleted conversations | N/A | Needs no act | A few characters until the window closes | `builderRunListStore.ts` | Reject | | No effect |
| C-13 | Below depth 8 a fold would fade | UC-013 | Eight levels of handed-on work | A fade of 200 ms | `builderRows.css` | Reject | | Contrived, and accepted in the design |

C-1 to C-9 of round 1 are settled (see CRR-001).

## Structural / Design Checks

| Check | Cat. | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Fail | CR-007; the other paths traced right | CR-007 |
| Matches approved supplemental artifacts | 1 | Fail | UI spec, "The open page's row comes into sight" | CR-007 |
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
| Dependency graph | 5 | Pass | IMP-13: 0 new reciprocal pairs; six notices explained and right; planned edges only, no forbidden one | none |
| Visible dependencies | 5 | Pass | The enum has its own module; `BuilderWorkRows` uses the three stores the design allows | none |
| Interface clarity | 6 | Pass | `readOpenConversation`, `sendDraftToRun`, `resolveApplicationLink` have one subject each | none |
| Separation of concerns | 7 | Pass | | none |
| File placement | 7 | Pass | As in the design's file mapping | none |
| Flat vs over-split | 7 | Pass | | none |
| Naming | 8 | Pass | "Open", "Settings" and "Improve" everywhere on the desktop | none |
| Patch-on-patch | 9 | Pass | | none |
| Scenarios and assertions clear | 11 | Pass | The send, the deletion order, the unread lists and the link redraw are proved at their decision points | none |
| Fixtures and helpers | 11 | Pass | `applicationCatalogFixture`, `agentBuilderHistoryFixtures` reused | none |
| No stale tests | 11 | Pass | No retired name left in tests | none |
| Tests outside the picked groups | 11 | Pass | None | none |
| Group folder and name | 11 | Pass | Seven specs in `app-builder`, `application-project-folder.test.ts` in `app-catalog` | none |
| Catalog entries | 11 | Pass | New group and folder lines; check OK (IMP-03) | none |
| Group Evaluation borne out | 11 | Pass | Answers fit the groups' files | none |
| API/E2E readiness | 11 | Pass | Required runs listed; waits for CR-007 | none |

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
| `W/components/builder/BuilderWorkRows.vue` | 171 | 226 | Pass | Pass | Pass | Pass | none | none |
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

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: App Builder, builder page record, direct opening, catalog revision
- Files or areas likely affected: updated are both module docs, `agent_builder.md`, `chat.md`, `workspace_layout.md`, the glossary, the catalog and `W/docs/applications.md`. Nothing missing.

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
| 1 | `Runtime Correctness And Behavioral Fidelity` | 8 | CR-007 |
| 2 | `Data Contract And Data-Model Tightness` | 10 (carried from CRR-001) | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 10 | |
| 11 | `Tests And API/E2E Readiness` | 10 | |

Overall: 9.8 / 10. Below the bar in category 1.

## Findings

### CR-007: With a member open and its rows folded away, the menu doesn't bring the conversation into sight (`Medium`, category 1)

- Protects: REQ-017, AC-019, UC-015; candidate C-10, scenario S-5. Caused by IR-003.
- Problem: `W/composables/layout/useOpenNavRowInSight.ts:24` takes the last `[aria-current]` or `[aria-selected="true"]` below the builder. IR-003 changed both in `BuilderWorkRows.vue`:
  1. The folded rows now stay in the page, hidden (`v-show`, line 48), and the open member among them keeps `aria-selected="true"`. A hidden row has an empty box at 0, so the menu computes a place at its very top.
  2. The conversation's own row has no `aria-current` while a member is open (line 10), so nothing visible is found in its place.
- What he sees: he opens a member, folds the rows, goes to another page and comes back with Back. In a low window App Builder and his conversation stay out of sight; the menu doesn't move. The same can happen when he opens a Task's worker from Projects and the conversation is still folded.
- By reading, a close relative: when only the team's own arrow is folded, its rows are gone from the page, and the first conversation below the builder is taken instead of the open one.
- Evidence: `evidence/CRR-002-menu-sight.txt`. Same steps, real components, geometry simulated: conversation at 330 to 360 in a part 100 high; unfolded it is in sight, and with IR-002's rows also folded. Not measured in a real browser.
- Required action: only a row that is shown may count. When the open member is not shown, the row that stands for it counts: the deepest shown one above it, at least the open conversation's own row. Keep `aria-current` as AC-024 wants it. Add a test with the real rows for both folds (the conversation, the team inside it). The test DOM doesn't know `:scope > ul`, so a test with real rows must deal with that, or it measures only the builder's own row.
- Why `Medium`: an approved criterion fails, but only with a member open, folded, in a low window, and nothing is lost.
- Classification: `Local Fix`, implementation engineer.

## Follow-ups

- Follow-ups this review added: None. FU-001 to FU-006 stand as recorded; FU-004 (the one red test) was sent on

## Classification

`Local Fix`. The design is sound; no finding needs a change of requirements or design.

## Recommended Recipient

`/implementation_engineer`, by the rule for an implementation-owned Local Fix before executable coverage.

## Residual Risks

For API/E2E after the next pass, as the handoff lists: real DS-001b with files and an unsent text in the conversation, real DS-006, two apps of one name with a real link, both record files over a restart, install, new version, broken version and removal within 2 seconds, desktop, phone and demo build. In addition:
- Switch between the two builder pages in the real window, both ways.
- CR-007 in the real window at 870x738 and 1100x640, with a member open and folded.
- Folding in the whole menu: narrow menu, keyboard, a part finishing beside a folded one. The frame check of AC-021 ran with temporary scripts; nothing in the repository would notice if `builderRows.css` stopped working. The design's guidance builds such a check on `tests/e2e/run-list/run-expand-motion-probe.mjs`.
- The three changed application probes were only checked for syntax.
- The `application-backend` integration tests need the SDKs and Brief Studio built; 43 cases could not run in round 1.
- Use `autobyteus-agents` main for real-app checks. No merge is left there.

## Latest Authoritative Result

- Review Decision: **Fail**
- Findings: CR-007 (Medium). CR-001 to CR-006 are resolved.
- Score: 9.8 overall; category 1: 8, the others 10
- Notes: the new row behavior and the motion are right as designed; what is left is one place that reads these rows.
