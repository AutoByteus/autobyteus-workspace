# Code Review Report

Part 3 of autobyteus-927, the page Agent Builder. Part 1's review results are in the
[revision record](code-review-revision-record.md) (CRR-001 to CRR-004) and in this file's history.

**Latest result: `Fail`, 9.7/10 (CRR-007), after API/E2E round 4.** One defect of the change, CR-006: a parameter's name stops the web
app on the development server. It is a `Local Fix` for the implementation engineer. AC-006, partly not proven, is no defect of the app's
code; it goes to the Solution Designer. The source review's sections below stay as they were at CRR-006, except where CR-006 is named.

## API/E2E Failure-Origin Review (CRR-007)

- Review Entry Point: `API/E2E Failure-Origin Review`, API-REV-004
- Coverage Investigation, Execution Coverage Report and API/E2E Revision Record Reviewed:
  [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md),
  [api-e2e-execution-coverage-report.md](api-e2e-execution-coverage-report.md), [api-e2e-revision-record.md](api-e2e-revision-record.md)
- Failing Case IDs: R4-15 (UC-012, UC-001), finding F-1. Placed too: R4-09 (AC-006, in part)
- Exact Failing Commands: `pnpm dev` and a browser; `pnpm -C autobyteus-web test:e2e:send-delivery --cases SDD-10`
- Failure Evidence Paths: `evidence/R4-15-dev-server-module-error.log`, `evidence/R4-15-new-chat-on-dev-server.png`,
  `evidence/R4-09-evaluate-own-agent.log`
- Routing: `Large` / `High`, unchanged

**Reality check, R4-15.** Every developer of the web app starts `pnpm dev` and opens Chat (`autobyteus-web/README.md`), and the repository's
own browser probes do the same. It needs no coincidence and happens each time. The test held and scripted nothing. Passed.

**Reality check, R4-09.** A user has his own agent evaluated and reads the answer: UC-002 and UC-005, a real model, nothing held. Passed.

### F-1: an implementation defect of this change

| Step | What is there | Evidence |
| --- | --- | --- |
| 1 | Nuxt imports the exports of `stores/` by itself. Its scanner reads text, and takes the property `actions:` of some stores for an export | run of the scanner on `stores/semanticMemoryFolderStore.ts`: it answers `actions`, which the file does not export |
| 2 | `useChatDraftModelControls(draft, actions)` uses a name that its scan does not see as declared, because it is a parameter | `components/chat/chatDraftModelControls.ts:12`, `:24`, `:26`; new in `f3652e391c` |
| 3 | An import of `actions` from that store is written into the served module. A browser refuses a module with a missing export; the release build only warns, and the parameter hides the import | the served module and the build log in `R4-15-…log` |
| 4 | `/`, `/chat` and `/agent-builder` end in "Error 500" on the development server | same log; the same code with the parameter renamed opens all three, and SDD-10 passes |

- **Origin:** implementation defect. The trap in step 1 is older, but on the base nothing falls into it: this file did not name `actions`.
- **Users of a release are not affected.** The built app passed its journeys.
- **More of the same:** none. The build log names no other missing export, and all three routes open after the rename.
- **Could source review have seen it?** Not from the source: the code is correct TypeScript, and the type gate and 8106 specs pass.
  It could have been seen in the build log: the warning stood in the implementation's own build output, and the handoff did not name it.
  I did not ask for that output. Next time I compare the build's warnings with the base when a change adds or splits web modules.

### AC-006: not a defect of the app's code

- The app does its part: it opens the files an agent links. The builder linked only its report, and packed the outputs as `.tgz`, which the
  app cannot show.
- The builder's skill already says "Give the user the paths of the outputs" (`agent-package-evaluation/SKILL.md:72`, `autobyteus-agents`
  `1a98f08`). In this run it named them in the report and linked none.
- So the criterion is approved and critical, and nothing in this repository can meet it. The user kept further changes of the builder's skill
  out of this ticket (DEC-048). Whether the skill changes now, AC-006 changes, or the gap is accepted and becomes a Task of its own is a
  decision of the Solution Designer: `Requirement Gap`. It does not hold up the fix of F-1.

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
- Relevant Implementation Revision IDs: `IR-004`, `IR-005`
- Code Review Revision Record: [code-review-revision-record.md](code-review-revision-record.md)
- Current Code Review Revision ID: `CRR-007`; this section describes CRR-006
- Current Review Round: 2 of part 3
- Review Scope: `Targeted Delta Review` (round 1 was the `Full Review`)
- Review Scope Evidence (round >1): the source delta `8c4d4a098e..36def37ba7` is `311d46d559`: 6 files, +7/−19, all of them named in
  CR-005. Checks and scores outside category 10 are carried from CRR-005
- Trigger: `/implementation_engineer`, IR-005
- Prior Review Round Reviewed: CRR-005, `Fail`
- Latest Authoritative Round: this one

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none; a new stored fact, both run creation paths, New chat's draft
  owner taken apart

## Review Scope

- Changed implementation and behavior reviewed: round 1, `d32360cd5f..8c4d4a098e` without `tickets/`, 159 files, and DEC-065
  (the words of a full node); round 2, `311d46d559`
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
| CG-301 | Four pieces of the change have no product reader | SC-305 | engineering contract | they stay as an interface that looks used; one is kept alive by its own test | sweep over all names the change adds, whole web and server source | Promote | This ticket | CR-005, resolved |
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
| No stale or compatibility-only tests | 11 | Pass | the case for the tools over the page now tests only `width` and `closeDrawer` | none |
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
| Dead code removed in the touched files and modules | Pass | `3a8b21b587` removed the old dead code, `311d46d559` the four unused pieces of the change (CR-005) |

## Dead / Obsolete / Legacy Items Requiring Removal

`None`. The four items of round 1 are gone (CR-005).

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
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-006 |
| 2 | `Data Contract And Data-Model Tightness` | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 10 | — |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 10 | — |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

Overall: 9.7/10. Category 1 was scored again after API-REV-004 (10 → 7, CR-006). At CRR-006, category 10 was scored again (8 → 10, CR-005 resolved); the others are carried from CRR-005.

## Findings

### CR-006 — The web app does not open on the development server

- Severity and category: `High`, category 1: preserved behavior on a supported path is broken. Developers and browser probes, not users of
  a release
- Protects: UC-012, UC-001; the project's development setup. Basis: the failure-origin review above
- Problem: `components/chat/chatDraftModelControls.ts:12` names a parameter `actions`; the framework then imports a name that does not exist
- Required action: rename the parameter there (for example `draftActions`), with a short comment why the name `actions` does not work.
  Changing a store would not help: the scanner finds the name in several. No new test is needed, because `test:e2e:agent-builder` and
  `test:e2e:send-delivery` run on the development server
- Check: open `/`, `/chat` and `/agent-builder` on `pnpm dev`, and see that a build log has no `is not exported by` line
- Classification and owner: `Local Fix`, `/implementation_engineer`

CR-005 (`Medium`, category 10, dead code) is resolved in `311d46d559`:

- `StartSurfaceSide` has only `width` and `closeDrawer`, both read by the page; the shell provides only these
- the shell's spec opens the drawer with its button and checks `width` and `closeDrawer`
- `agentBuilderStore` no longer returns `focusField`
- `BuilderAvatar` takes `small` or `header`, and `size` is required; all three callers pass it

Evidence: IMP-64, 288 passed and 3 failed (FU-014, red on the base too); IMP-65, web type gate `PASS`, 0 production errors.

## Verdicts The Handoff Asked For

- **DEC-065 (a):** "Stop an instance … when its test is done" is right; "it" no longer meant the instance.
- **DEC-065 (b):** accepted, CG-304.
- **Choices beyond the design, 1 to 5:** all accepted. For 5 (settings stay after a send), see suggestion 1.

Suggestions, not required:

1. After a send, take the members' settings over without filling in defaults again, so that a member the user had reset
   stays reset (CG-302).
2. Let `useWorkspaceHistoryMutations` take only the operations a caller offers (CG-306).

## Follow-ups

- Follow-ups this review added: FU-019 (the auto-import finds exports that do not exist)

## Classification

- CR-006: `Local Fix`, implementation-owned
- AC-006: `Requirement Gap`, Solution Designer

## Recommended Recipient

- `/implementation_engineer` for CR-006; `/solution_designer` for AC-006

## Residual Risks

- **Merge with `origin/personal`, which now has autobyteus-1050 (`e787c92280`):** two files conflict, both sides stay:
  `evaluation-instance-tool-contract.ts` and `AgentEventMonitor.vue`. Two lines of `release-notes.md` are out of date. After the merge: one
  real evaluation started from the page in a sandboxed instance, and two at once with a full node (SR-088, `design-spec-part-3.md`,
  "Meeting autobyteus-1050 At The Merge").
- Not run: Windows and Linux; AC-018 on a clean computer (its tools were only hidden on this Mac).
- The durable tests of `5ccd9b7c6b` get their test review after the fix.
- Known base reds: FU-012, FU-014, FU-017, FU-018.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: 9.7/10; category 1 is 7 (CR-006)
- Failure Origin: implementation defect (F-1); for AC-006, the builder's package outside this repository
- Recommended Recipient: `/implementation_engineer`; for AC-006 `/solution_designer`
- Notes: after the fix, source review of the delta, then API/E2E: R4-15, R4-06, R4-05
