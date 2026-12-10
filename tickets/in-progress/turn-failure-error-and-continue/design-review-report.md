# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/requirements-doc.md` (SR-007; behavior unchanged)
- Upstream Investigation Notes: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/investigation-notes.md`
- Upstream Solution Revision Record: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/solution-revision-record.md`
- Reviewed Design Spec: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-spec.md` (SR-007, commit `009b542a4f`; the "SR-007 revision" section)
- Supplemental Task Artifacts Reviewed: Product UI/UX spec `/home/autobyteus/workspace/autobyteus-web-prototype/tickets/done/turn-failure-error-and-continue/ui-ux-spec.md` (Approved, `0ac618ab`) and its runnable reference's phone world (`prototype/source-observation/mobile-world.mjs:59-66`); `handoff-architecture-review-sr-007.md`
- Relevant Solution Revision IDs: SR-001..SR-007
- Architecture Review Revision Record: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-004`
- Current Review Round: `4`
- Trigger: SR-007, answers to ARCH-REV-003
- Prior Review Round Reviewed: 3 (`ARCH-REV-003`, Fail)
- Latest Authoritative Round: 4
- Current-State Evidence Basis: base `211d405d3e` (branch code unchanged); every SR-007 renderer and flag holder opened at its lines; the Team row status sources (`workspaceHistoryTeamBranchStatus.ts:36-43`, `mobileRunListRows.ts:115-120`, `TeamAggregateStatusDot.vue` users).
- User decision recorded in round 3: the failure record stays in `turn_failures.jsonl`.

## Round 4 Summary

SR-007 resolves AR-012 and AR-011.
- The web keeps the flag in one place per status source: `context.state.lastTurnFailed`, `RunTreeRow.lastTurnFailed`, `runStatusStore.turnFailed`, and the task root view.
- Every renderer of an agent's status word or dot goes through `displayedRunStatus`.
- The liveness readers are listed as unchanged.
- `runStatusOf` is restored.

I checked the list against the code and it holds, including the phone header line from the user's report.

One decision in SR-007 contradicts the approved UI spec (AR-013). A Team's own row (its aggregate dot) is "unchanged by decision". The approved spec says the Team row "follows the Team rule" (UXJ-001). Its requirement-defining visual VIS-016 shows "red dots on failed runs **and on the Release Team**". The runnable reference builds that Team from a failed, not-live member ("the Team reads Error by the Team rule: busy > background > error > idle > offline", `mobile-world.mjs:59-66`). Under SR-007, a Team whose failed member is not live (a stopped Team, or the member stopped while its Team lives, the U-001 case) shows a grey or idle Team dot, not red. On the phone list, the collapsed Team row is where the user first sees that something failed.

## Routing Classification Review

- Task size `Large`, architectural risk `High`: confirmed. Independent review required: `Yes`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. Requirements unchanged.
- Every blocking finding traceable: `Yes`. AR-013 protects the approved behavior-defining supplement: UXJ-001 "its Team row follows the Team rule", VIS-016 "red dots on failed runs and on the Release Team", and the Implementation Fidelity Boundary.

| UC ID | Review Status | Required Action |
| --- | --- | --- |
| UC-001..UC-006, UC-008..UC-015 | Confirmed | — |
| UC-007 | Needs Correction | AR-013 (a Team's own row) |

## Supplemental Artifact Coherence Verdict

| Artifact | Consistent With Core | Required Action |
| --- | --- | --- |
| Product UI/UX spec | Fail | The design keeps a Team's aggregate dot unchanged, against UXJ-001 and VIS-016 (AR-013) |
| Others | Pass | — |

## Task Design Health Assessment Verdict

Pass.

## Data Contract Verdict

Pass. All contracts as in round 3. The web's flag holders are named: `context.state.lastTurnFailed`, `RunTreeRow.lastTurnFailed`, `runStatusStore.turnFailed`, and the task root view. The reading rule is adopted: the flag is read only when `status` is `offline`. A Team's own shown status has no input for its members' flags (AR-013).

## Persisted-Data Transition Verdict

Pass.

## Spine Inventory Verdict

Pass for DS-001..DS-009, except DS-005's Team-row end (AR-013).

## Boundary, Reuse, Ownership, Dependency, Interface, Structures, Files, Removal, Legacy, Change Safety, Examples

Pass. Unchanged since round 3, plus the SR-007 web files. `displayedRunStatus` is one owner for the shown status of an agent; liveness readers keep the raw `status`.

## Design Walk Verdict

`Fail`. My walks against the code:

- **Pass:**
  - the phone header and phone Settings line (`MobileRunTargetView.vue:75-76`, `MobileRunSettings.vue:80-81`), from the context flag;
  - the desktop header (`AgentWorkspaceSurface.vue:15`, `TeamWorkspaceSurface.vue:15`);
  - the desktop list rows (`RunDefinitionGroups.vue:81`, `RunListRow.vue:37`);
  - `TeamMemberRow.vue:47`;
  - the stable and delegated rows (`WorkspaceStableExecutionRow.vue:61`, `WorkspaceDelegatedRunRow.vue:66-70` through `runTreeDisplayRows`);
  - the Org member tree;
  - the phone run rows (`mobileRunListRows.ts:98,115` → `MobileRunRow.vue:86-96`; the row's status is used only for display);
  - task roots;
  - the liveness readers.
- **Fail: a Team's own row when its failed member is not live.**
  - The Team row's status is the Team run's state from the feed (`teamRunStatus`, `workspaceHistoryTeamBranchStatus.ts:40-43`), folded on the server from the members' raw statuses. On the phone it is `mobileRunListRows.ts:115-120` (`teamRunStatus(entry.team)`); on the desktop, `TeamAggregateStatusDot` (`RunDefinitionGroups.vue:174,246`; `AgentOrgRunMemberTree.vue:62`, `resolveTeamStatus` for `org_team`).
  - A stopped Team gives `offline`. A live Team whose failed member's run stopped gives its other members' status (for example `idle`).
  - The approved visual (VIS-016) shows the Release Team red, and its reference builds exactly that case.

## Material Premise Validation

MP-001..MP-007: Reachable; responses in place.

### MP-008 — A Team whose failed member is not live, in the run list

- Related requirement: UI spec UXJ-001 ("its Team row follows the Team rule"), VIS-016 (requirement-defining: "red dots on failed runs and on the Release Team")
- Initiating basis kind: `User`
- Trigger: the user's own case. A Team member fails, and then either the Team stops (Stop, idle shutdown) or the member's run stops while the Team lives. The user opens the run list on the phone or desktop.
- Path: feed → the Team run state folded from raw member statuses (`offline`/`idle`) → `teamRunStatus` → the Team row dot, grey or idle.
- Reachability: `Reachable`.
- Response: AR-013.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Status |
| --- | --- |
| U-001 reproduction | Open (implementation, as designed) |

## Review Decision

`Fail`.

## Findings

### AR-013 — A Team's own row ignores its members' open failures, against the approved spec (High, category 1)

- Type: Design Impact. If the designer prefers to keep the Team dot unchanged, that is a change to the approved UI spec and needs the user's approval (`Requirement Gap`).
- Protects: UI spec UXJ-001, VIS-016, Implementation Fidelity Boundary. UC-007.
- Scope: Within Approved Scope. Changes approved behavior: the SR-007 decision does; the fix does not.
- Problem: SR-007 decides "A Team's aggregate dot: unchanged; the member row says Error (REQ-004 is about the agent)". The approved spec, a behavior-defining supplement, makes the Team row follow the Team rule over its members' shown status, with Error ranked above idle and offline. Its requirement-defining visual VIS-016 shows the Release Team red, built from a not-live failed member (`mobile-world.mjs:59-66`). Under SR-007, the Team row stays grey (stopped Team) or idle (member stopped, Team live). On the phone list, the collapsed Team row is how the user finds the failure; this is the user's original report, a failed member "in job application team".
- Evidence: `workspaceHistoryTeamBranchStatus.ts:36-43` (`teamRunStatus` from the feed's run state, folded on the server); `mobileRunListRows.ts:115-120`; `RunDefinitionGroups.vue:174,246`; `AgentOrgRunMemberTree.vue:62`; `foldTeamAggregateStatus` (`autobyteus-collaboration-stream-contracts/src/team-aggregate-status.ts:27-38`); UI spec lines 105, 255.
- Required update: give a Team row's shown status the Team rule over its members' shown statuses, for display only; the Team's liveness keeps reading the raw run state. Two possible places; choose one and name it:
  - (a) the feed's Team run state carries an aggregate `last_turn_failed` (any member with an open failure). The web shows `displayedRunStatus(teamStatus, teamLastTurnFailed)` with the Team rule's ranking;
  - (b) the web folds its members' shown statuses (feed `statuses` with `turnFailed` per agent) in `teamRunStatus` and `resolveTeamStatus`, for display.

  List the Team-row renderers with the change.
- Why proportionate: the same rule, one more level up; no new mechanism.
- Recipient: Solution Designer.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 7 | AR-013 (High) |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — (AR-012, AR-011 resolved) |

Overall: 9.7 (107/11). Category 1 at 7 fails the 9.5 bar.

## Classification

`Design Impact` (a `Requirement Gap` only if the designer wants the Team dot unchanged).

## Recommended Recipient

Solution Designer.

## Residual Risks

- With Model Routing on, a refused click whose claim is later released is re-offered only after a reload or the next status change (accepted).
- Per-row small-file reads in lists (stated).

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-001..MP-008 Reachable)
- Score: overall 9.7/10; category 1 = 7 (AR-013); every other category 10
- Notes: everything else is ready. AR-013 is new in this round.
