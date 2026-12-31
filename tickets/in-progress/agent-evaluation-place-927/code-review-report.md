# Code Review Report

Part 3 of autobyteus-927, the page Agent Builder. Part 1's review results are in the
[revision record](code-review-revision-record.md) (CRR-001 to CRR-004) and in this file's history.

**Result: `Fail`, 9.8/10, one small `Local Fix`.** Every use case's path is right and the structure follows the design.
One finding, CR-005: the change adds four small pieces that no product code uses.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: [requirements-doc.md](requirements-doc.md) (part 3 approved, DEC-064; DEC-065)
- Investigation Notes Reviewed As Context: [investigation-notes.md](investigation-notes.md), by the design's references
- Solution Revision Record Reviewed As Context: [solution-revision-record.md](solution-revision-record.md)
- Design Spec Reviewed As Context: [design-spec-part-3.md](design-spec-part-3.md)
- Supplemental Task Artifacts Reviewed As Context: the UI/UX spec of `autobyteus-web-design` at `623d5625`
  (`tickets/done/evaluations-927/ui-ux-spec.md`)
- Relevant Solution Revision IDs: `SR-084` to `SR-087`
- Design Review Report Reviewed As Context: [design-review-report.md](design-review-report.md)
- Architecture Review Revision Record Reviewed As Context: [architecture-review-revision-record.md](architecture-review-revision-record.md)
- Relevant Architecture Review Revision IDs: `ARCH-REV-007`, `ARCH-REV-008`
- Implementation Handoff Reviewed As Context: [implementation-handoff.md](implementation-handoff.md)
- Implementation Revision Record Reviewed As Context: [implementation-revision-record.md](implementation-revision-record.md)
- Relevant Implementation Revision IDs: `IR-004`
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-005`
- Current Review Round: 1 of part 3
- Review Scope: `Full Review`
- Trigger: `/implementation_engineer`, IR-004
- Prior Review Round Reviewed: none for part 3 (CRR-003 and CRR-004 are part 1's, both `Pass`)
- Latest Authoritative Round: this one

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none; a new stored fact, both run creation paths, New chat's draft
  owner taken apart

## Review Scope

- Changed implementation and behavior reviewed: `d32360cd5f..8c4d4a098e` without `tickets/`, 159 files, and DEC-065 (the
  words of a full node)
- Files / areas reviewed: all changed server and web source, tests, test catalog, docs and glossary
- Explicit exclusions: `probes/sandbox` (autobyteus-1050); generated GraphQL, checked by the codegen run (IMP-57)

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes
- Design spec's use cases and production paths verified against the implementation: yes, DS-101 to DS-106 traced in code
- Design review report and round confirmed: `ARCH-REV-008`, `Pass`; its Low AR-024 is in the design and the code agrees
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `pages/agent-builder.vue` → `agentBuilderStore` finds the builders by category, installs one draft (last model here, else the builder's default, else New chat's last, else the first), `useBuilderSide` opens the tab Builder |
| UC-002, UC-003 | Confirmed | field → `builderOrder` → `chatLaunchService` → run stores send `startedInAgentBuilder` and the title → the server records the run before any of the run's own records; a failed record refuses the start |
| UC-004, UC-007 | Confirmed | both history reads tell `agentBuilderRunsStore` first, then the lists are built; `topLevelRunSources` splits the runs once; rows below the menu item by the approved rule. A full node answers with the caller's own count (DEC-065) |
| UC-009 | Confirmed | the record is read once at server start; a row opens the app's own run view; **+** goes to the page |
| UC-011 | Confirmed | bin → question → stop when it works → leave the open one → delete; a refused stop keeps the conversation |
| UC-012 | Confirmed | New chat's rules compared one by one with the old store: order of the model choice, late answers, member defaults, retarget are the same |
| UC-016 | Confirmed | one sentence with both links; nothing is installed; a builder that arrives later gives the field without a reload |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-301 | UC-001 to UC-003 | User | the user | create or improve an agent | menu, page | Normal | table above | one marked run, titled, in its conversation | IMP-51, IMP-59, IMP-60 | Supported Normal Scenario | Use |
| SC-302 | UC-004, UC-007, UC-009 | User | the user | several pieces of work, and coming back | rows, restart | Normal | table above | rows below the menu item only | IMP-52, IMP-56 | Supported Normal Scenario | Use |
| SC-303 | UC-011 | User | the user | get rid of a conversation | the row's bin | Normal | table above | stopped, then deleted | IMP-46 | Supported Normal Scenario | Use |
| SC-304 | UC-012 | User | the user | a normal chat | New chat | Normal | table above | as before | New chat's specs, unchanged expectations | Supported Normal Scenario | Use |
| SC-305 | Core Principle 17 | Contract | — | no dead code in touched files | — | — | — | — | design-principles.md | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CG-301 | Four pieces of the change have no product reader | SC-305 | engineering contract | they stay as an interface that looks used; one is kept alive by its own test | sweep over all names the change adds, whole web and server source | Promote | This ticket | CR-005 |
| CG-302 | After a send, a Team member whom the user had reset to the composer's settings gets its own default model back (`agentBuilderStore.ts:101-122`, `runDraftEditing.ts:204`) | SC-301 | needs a builder team whose member has a default model, and that the user resets just this member, and starts a second conversation. The AutoByteus package's team has no member default | the member runs with its own default; the page shows it | code, package at `1a98f08` | Reject | — | Two rare conditions; suggestion 1 |
| CG-303 | `agentBuilder.list.other` writes `{count}` in single braces | SC-301 | — | — | the runtime replaces both forms | Reject | — | Not a defect |
| CG-304 | A second member with the tool and no instance is told to stop "one of those", which only the starting run can (DEC-065) | UC-007 | a builder team where two members list the tool; in the package only the creator does | the stop answers "not found", and the text then says to wait | `evaluation-instances.ts` | Reject | — | Not real use now; named in Known Risks |
| CG-305 | When the definitions can't be read, the page stays empty and says nothing | UC-016 | the node is unreachable | the app itself shows that state | `agentBuilderStore.ts`, `presence` | Reject | — | Better than a false "no builder" |
| CG-306 | `useBuilderConversationDeletion` hands five operations it doesn't offer to `useWorkspaceHistoryMutations` | — | — | works; the comment names it | `useBuilderConversationDeletion.ts:28-34` | Reject | — | A preference; suggestion 2 |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | traces above; refusals: record failed, message not delivered, stop refused, no builder | none |
| Behavior-defining supplemental artifacts | 1 | Pass | UI spec: rows, wait marks, field, tab, texts; the field's `clearDraft` after a send | none |
| Data contract followed | 2 | Pass | `agent_builder_runs.json`, `startedInAgentBuilder`, `initialSummary` as in the design; one writer | none |
| Persisted-data transition decision | 2 | Pass | `No Migration`: missing file is empty, unreadable file is moved aside, no old-shape reader | none |
| Reusable owned structures | 2 | Pass | `RunDraft`, `RunDraftActions`, `createLastModelPreference` | none |
| Shared-structure tightness | 2 | Pass | `RunDraft` has only what both pages use; New chat adds `listed` | none |
| Data-flow spine preserved | 3 | Pass | DS-101 to DS-106 | none |
| Off-spine concern clarity | 3 | Pass | recording is reached at run creation through a port, membership at the history read | none |
| Task design health assessment | 4 | Pass | handoff; New chat's owner was split before the page was added | none |
| Ownership boundaries | 4 | Pass | one owner each for the record, membership, the rows, the draft rules | none |
| Existing capability reuse | 4 | Pass | composer, launch service, history store, run list disclosure, mutations | none |
| Repeated coordination | 4 | Pass | `topLevelRunSources` is the only place that splits the runs | none |
| No unjustified duplication | 4 | Pass | none found | none |
| Empty indirection | 4 | Pass | the port `agent-builder-runs.ts` keeps run creation free of the feature | none |
| Authoritative Boundary Rule | 4 | Pass | no caller uses an owner and its internals | none |
| Dependency graph | 5 | Pass — deviation recorded, reason holds | IMP-47 at `8c4d4a098e`, exit 0: 0 new reciprocal pairs, base numbers kept. The 5 review findings have reasons in the handoff that hold | none |
| Visible dependencies | 5 | Pass | `DraftLaunchDeps` is passed in; an unbound port refuses the start | none |
| Interface clarity | 6 | Pass | `stopRun` and `stopTeam` answer whether the stop succeeded; delete needs it | none |
| File responsibility | 7 | Pass | — | none |
| File placement | 7 | Pass | the two moves (`stores/runRowStatus.ts`, `workspace/agent/BuilderPackage.vue`) put each piece below its readers and close no circle | none |
| Flat vs over-split | 7 | Pass | 8 small components, one job each | none |
| Naming | 8 | Pass | glossary: Agent Builder, Builder, Conversation of the Agent Builder, Subject | none |
| Patch-on-patch control | 9 | Pass | extraction in its own commit, before the page | none |
| Scenarios and assertions | 11 | Pass | assertions follow the approved behavior | none |
| Fixtures and helpers | 11 | Pass | `agentBuilderHistoryFixtures.ts` shared by four specs | none |
| No stale or compatibility-only tests | 11 | Pass | the case that tests the unused members goes with CR-005 | with CR-005 |
| Test plan: tests outside the picked groups | 11 | Pass | `None` | none |
| Test plan: folder and name of added or moved tests | 11 | Pass | 11 added, 1 moved (`run-list/runRowStatus.spec.ts`): right folder, right name | none |
| Test plan: catalog entries and check | 11 | Pass | new group `agent-builder`, 4 folders; my run: "3818 test files in 83 groups, 773 folder lines; OK" | none |
| Test plan: Group Evaluation | 11 | Pass | 14 groups answered; every group with a changed test has an answer, and the files bear it out | none |
| API/E2E readiness | 11 | Pass | built-app probes exist; what was not tried is named | none |

## Source File Size And Structure Audit (If Applicable)

Changed source files near the limit or with more than 220 changed lines. No changed file is over 500.

| Source File | Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-web/stores/runDraftEditing.ts` | 0 | 292 | Pass | 322, the planned split of the next file | Pass | Pass | — | none |
| `autobyteus-web/stores/chatDraftStore.ts` | 495 | 189 | Pass | 427, mostly removed | Pass | Pass | — | none |
| `autobyteus-web/stores/agentTeamRunStore.ts` | 488 | 490 | Pass | 12 | Pass | Pass | — | none |
| `autobyteus-web/stores/runHistoryStore.ts` | 500 | 388 | Pass | 145 | Pass | Pass | — | none |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | — |
| No legacy old-behavior retention in changed scope | Pass | — |
| Dead code removed in the touched files and modules | Fail | `3a8b21b587` removed the old dead code; the change adds four unused pieces: CR-005 |

## Dead / Obsolete / Legacy Items Requiring Removal

| Item / Path | Type | Evidence | Why It Must Be Removed | Required Action |
| --- | --- | --- | --- | --- |
| `StartSurfaceSide.over`, `.drawer`, `.open` (`composables/layout/useStartSurfaceTools.ts:57-61`, `components/layout/WorkspaceToolShell.vue:239-241`) | `DeadCode` | `BuilderMain.vue` and `BuilderList.vue` read `width` and `closeDrawer` only | the shell publishes facts nobody asks for | remove, with their assertions and the stubs in `BuilderPageParts.spec.ts:39` |
| Test case "tells the page that the tools open over it, and lets it close them" (`WorkspaceToolShell.agentBuilder.spec.ts:80`) | `UnusedTest` in part | its `over`, `drawer` and `open` steps test the unused members | it is what keeps them alive | keep the part for `width` and `closeDrawer`; open with the button, as the other cases do |
| `focusField` in what `agentBuilderStore` returns (`stores/agentBuilderStore.ts:202`) | `DeadCode` | used only inside the store | a second way to ask for the cursor | leave it out of the returned object |
| Size `'card'` of `components/builder/BuilderAvatar.vue:9,21` | `DeadCode` | callers pass `small` (2) and `header` (1) | an unreachable branch and a default nobody uses | remove it; make `size` required |

## Docs-Impact Verdict

- Docs impact: `Yes`, done
- Why: new page, record and terms; no document or source names a moved or removed piece any more
- Files or areas likely affected: `docs/agent_builder.md` and `docs/modules/agent_builder.md` are new; `GLOSSARY.md`, chat, teams,
  layout and run history documents are changed. CR-005 changes no document

## Additional Material Premise Validation (When Required)

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-007 | Confirmed | a draft that is left keeps receiving its members' defaults; the test was written before the extraction (`4010828b91`) |

New or reclassified premises: `None`.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | — |
| 2 | `Data Contract And Data-Model Tightness` | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 10 | — |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 8 | CR-005 |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

Overall: 9.8/10. Category 10 is below the bar of 9.2.

## Findings

### CR-005 — The change adds four pieces that nothing uses

- Severity and category: `Medium`, category 10 (dead code in the touched files)
- Protects: Core Principle 17; candidate CG-301
- Problem: the four items of the table above came over from the UI reference and have no product reader. The shell's
  three extra members are the ones that matter: they look like a contract other pages may build on, and a test keeps
  them. No behavior is wrong.
- Required action: remove them as the table says. Then run the specs of the touched files and the web type gate. That
  is the whole fix; it changes no behavior and no document.
- Classification and owner: `Local Fix`, `/implementation_engineer`

I looked for more of the same in every name the change adds, web and server: these four are all.

## Verdicts The Handoff Asked For

- **DEC-065 (a):** "Stop an instance … when its test is done" is right; "it" no longer meant the instance.
- **DEC-065 (b):** accepted, CG-304.
- **Choices beyond the design, 1 to 5:** all accepted. For 5 (settings stay after a send), see suggestion 1.

Suggestions, not required:

1. After a send, take the members' settings over without filling in defaults again, so that a member the user had reset
   stays reset (CG-302).
2. Let `useWorkspaceHistoryMutations` take only the operations a caller offers (CG-306).

## Follow-ups

- Follow-ups this review added: None

## Classification

`Local Fix`, implementation-owned.

## Recommended Recipient

- `/implementation_engineer`. The next round is a `Targeted Delta Review`.

## Residual Risks

- **Merge with `origin/personal` (`ccaac1c5e4`, 71 commits ahead):** one conflict, in `AgentEventMonitor.vue`, where both sides add
  lines to the setup; both stay. That base makes the tool for asking the user opt-in; the builder asks in plain text
  (DEC-016), so the page does not depend on it.
- Not tried yet: AC-004, AC-006, AC-009, AC-010, AC-018, and a first send on a node without a provider key.
- Known base reds in the web suite: 4 (FU-012, FU-014).

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: 9.8/10; category 10 is 8 (CR-005)
- Recommended Recipient: `/implementation_engineer`
- Notes: a small removal; no design or requirement question is open
