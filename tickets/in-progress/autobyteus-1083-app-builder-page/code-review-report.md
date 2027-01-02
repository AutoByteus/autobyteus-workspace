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
- Relevant Implementation Revision IDs: IR-004
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-003
- Current Review Round: 3
- Review Scope: `Targeted Delta Review`. IR-004 changes one composable and its spec, both within CR-007. All else is the code of round 2; its checks and evidence are carried
- Trigger: handoff of IR-004 by the implementation engineer
- Prior Review Round Reviewed: 2 (CRR-002, Fail)
- Latest Authoritative Round: 3
- Failure-origin and delivery fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Two stored records, two run starts, a socket message, deletion order and the shell change together.

## Review Scope

- Changed implementation and behavior reviewed: `5f7d379fff..7584353503`; HEAD `362babeadf` adds evidence and the handoff only. Rounds 1 to 3 together cover `6db0e7a26c..7584353503`.
- Files / areas reviewed: `W/composables/layout/useOpenNavRowInSight.ts`, its spec, the lists of `AppLeftPanel.vue` it reads, the clarified line on DS-008 in the design spec, evidence IMP-14 to IMP-16.
- Explicit exclusions: the agent package (on `autobyteus-agents` main, `e2f6860536`); live provider and desktop runs, which are API/E2E's.

Checks I ran (Node 22.23.1, HEAD `362babeadf`, `AUTOBYTEUS_TEST_VAULT` unset):

| Check | Result |
| --- | --- |
| Web: shell composables, builder, app builder, left panel, workspace selection | 23 files, 130 passed |
| `check_secrets.sh 5f7d379fff..HEAD`, `git diff --check`, commit identities, merge | Pass; role identities only; `origin/personal` has nothing newer than the base |

Reused: my wider runs of round 2 (web 1,356 passed with FU-004 red as on the base, server 461 passed), IMP-06 to IMP-13, IMP-15 for the real menu in Chrome, IMP-16 for types, catalog, hygiene and module cycles.

### Prior findings

| Finding | Result | Evidence in the current code |
| --- | --- | --- |
| CR-007 | Resolved | `openRowBelow` takes the last marked row that has a height and isn't leaving, else the open conversation by its run ID, else the first row. The spec uses the real rows, with the open conversation second of three, for both folds and unfolded; the old code fails both folds (IMP-14). In Chrome, at 870x738 and 1100x640, the conversation ends 4 px inside the menu with either fold (IMP-15) |
| CR-001 to CR-006 | Resolved in CRR-002 | Unchanged since |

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
| UC-015 | Confirmed | `useOpenNavRowInSight`: shown marked row → open conversation by run ID → first row | none |

### The rows (SR-006 to SR-009)

- **Row and arrow (AC-022):** as the design's table, in code and tests. "Show Task" opens without folding, because it doesn't go through the row's click.
- **What is unfolded (AC-023):** kept per page in `builderRunListStore`, so it outlives the menu in a narrow window, but not a restart. Only a click sets it.
- **The narrow menu:** closed by `BuilderWorkRows` only when an agent's selection keeps the address; otherwise the page change closes it. Folding sends no selection, so it stays open.
- **Motion (AC-021):** the rule "deeper than the folded row" is right: Vue removes hidden rows one by one, and IMP-11 shows the 26 px it prevents. The shared tree and its CSS are unchanged.
- **Reads:** a conversation that delegated nothing asks for nothing.
- **Marked row (AC-024):** right in the rows, and the menu finds the conversation when the marked member is folded away.

- **Only the team folded over the open member:** the conversation's row comes into sight, not the team's. The Solution Designer decided this (design spec, "In sight after a page change"); AC-019 holds.

The points of the first handoff (send into a conversation, deletion, feed, direct opening) are carried from CRR-001, the rest of this section from CRR-002; that code is unchanged.

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal | Entry Surface | Shape | Forward Path | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-5 | UC-005, 015; AC-019, AC-022 to AC-024 | User | Person whose App Builder conversation has a working team | Looks at a member, folds the rows away, goes on elsewhere and comes back | Left menu, then the browser's Back; or "open" on the Task's worker in Projects, while the conversation is still folded | Normal | Member open → arrow folds → another page → Back to `/chat?id=…` with the member still open | The open conversation's row is in sight | UI spec, "The open page's row comes into sight": "when one of the rows below it is open, that one"; "Without a click a conversation is folded" (AC-023) | Supported Normal Scenario | Use |

S-1 to S-4 of round 1 belong to resolved findings (see CRR-001).

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation | Scenario | Reality Check | Consequence | Evidence | Disposition | Scope | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-14 | `item.querySelector('ul')` instead of the direct child only | UC-015 | N/A | Would matter only if a nested list came first | `AppLeftPanel.vue`: every list below a menu row is a direct child, and none stands before it | Reject | | Same list in every case |

C-1 to C-13 of rounds 1 and 2 are settled (see CRR-001, CRR-002).

## Structural / Design Checks

| Check | Cat. | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | CR-007 resolved; the other paths traced right | none |
| Matches approved supplemental artifacts | 1 | Pass | UI spec, "The open page's row comes into sight", as clarified for folds | none |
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
| Dependency graph | 5 | Pass | IMP-16: 0 new reciprocal pairs; six notices explained and right; planned edges only, no forbidden one | none |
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
| API/E2E readiness | 11 | Pass | Required runs listed in the handoff | none |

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
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | |
| 2 | `Data Contract And Data-Model Tightness` | 10 (carried from CRR-002) | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 (carried from CRR-002) | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 (carried from CRR-002) | |
| 5 | `Dependency Graph And Direction` | 10 (carried from CRR-002) | |
| 6 | `API / Interface / Query / Command Clarity` | 10 (carried from CRR-002) | |
| 7 | `Separation Of Concerns And File Placement` | 10 (carried from CRR-002) | |
| 8 | `Naming Quality And Local Readability` | 10 (carried from CRR-002) | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 (carried from CRR-002) | |
| 10 | `Cleanup Completeness` | 10 (carried from CRR-002) | |
| 11 | `Tests And API/E2E Readiness` | 10 (carried from CRR-002) | |

Overall: 10 / 10. Every category is at or above the bar. Category 11 was looked at again for the changed spec.

## Findings

None open. CR-007 is resolved; its text is in the version of this report at `5f7d379fff`.

## Follow-ups

- Follow-ups this review added: None. FU-001 to FU-006 stand as recorded; FU-004 (the one red test) was sent on

## Classification

`Pass`.

## Recommended Recipient

`/api_e2e_engineer`; afterwards a note for information to `/implementation_engineer`.

## Residual Risks

For API/E2E, as the handoff lists: real DS-001b with files and an unsent text in the conversation, real DS-006, two apps of one name with a real link, both record files over a restart, install, new version, broken version and removal within 2 seconds, desktop, phone and demo build. In addition:
- Switch between the two builder pages in the real window, both ways.
- The case of CR-007 in the real window at 870x738 and 1100x640, with both folds, and opened from a Task in Projects. IMP-15 had the real panel, but alone and with controlled data.
- Folding in the whole menu: narrow menu, keyboard, a part finishing beside a folded one. The frame check of AC-021 ran with temporary scripts; nothing in the repository would notice if `builderRows.css` stopped working. The design's guidance builds such a check on `tests/e2e/run-list/run-expand-motion-probe.mjs`.
- The three changed application probes were only checked for syntax.
- The `application-backend` integration tests need the SDKs and Brief Studio built; 43 cases could not run in round 1.
- Use `autobyteus-agents` main for real-app checks. No merge is left there.

## Latest Authoritative Result

- Review Decision: **Pass**
- Findings: none open. CR-001 to CR-007 are resolved.
- Score: 10 overall, every category 10
- Notes: next are the executable checks named above.
