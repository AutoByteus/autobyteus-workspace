# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/requirements-doc.md` (SR-008; behavior unchanged since SR-005)
- Upstream Investigation Notes: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/investigation-notes.md`
- Upstream Solution Revision Record: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/solution-revision-record.md`
- Reviewed Design Spec: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-spec.md` (SR-008, commit `86faf825d9`; the "SR-005".."SR-008 revision" sections, the later one winning)
- Supplemental Task Artifacts Reviewed: Product UI/UX spec `/home/autobyteus/workspace/autobyteus-web-prototype/tickets/done/turn-failure-error-and-continue/ui-ux-spec.md` (Approved, `0ac618ab`); `handoff-architecture-review-sr-008.md`; probes; `follow-ups.md`
- Relevant Solution Revision IDs: SR-001..SR-008
- Architecture Review Revision Record: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-005`
- Current Review Round: `5`
- Trigger: SR-008, answer to ARCH-REV-004 AR-013
- Prior Review Round Reviewed: 4 (`ARCH-REV-004`, Fail)
- Latest Authoritative Round: 5
- Current-State Evidence Basis: base `211d405d3e` (branch code unchanged); the round-1 AST module graph reused; `run-status-service.ts:138-150,193-199` and every reader of `teamRunStatus`, `teamDefinitionGroupStatus` and `teamBranchStatus` opened.
- User decision recorded in round 3: the failure record stays in `turn_failures.jsonl`.

## Round 5 Summary

SR-008 resolves AR-013. It withdraws SR-007's Team-dot decision and follows the approved UI. A Team's shown status is the Team rule over its members' shown statuses, for display only:
- `displayedTeamStatus(teamStatus, anyMemberLastTurnFailed)` gives Error over idle and offline, and leaves running and background as they rank today;
- the flag travels on the feed's `RunState.lastTurnFailed`, set by the server beside the unchanged fold and included in `tellState`'s change check;
- the web's own folds (`teamBranchStatus`, an Org's mounted team, delegated Team rows) use the members' SR-007 flags.

Every reader of `teamRunStatus` and `teamDefinitionGroupStatus` is display-only: `RunListRow.vue:38`, `RunDefinitionGroups.vue:176,248`, `mobileRunListRows.ts:120`. The Team's liveness keeps reading its raw run state. No finding remains. The design is ready for implementation.

## Routing Classification Review

- Task size `Large`, architectural risk `High`: confirmed. Independent review required: `Yes`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. Requirements unchanged; every UC-001..UC-015 row `Confirmed`.
- Material ambiguity: none.

## Supplemental Artifact Coherence Verdict

| Artifact | Consistent With Core | Notes |
| --- | --- | --- |
| Product UI/UX spec | Pass | UXJ-001 "its Team row follows the Team rule" and VIS-016 are now met (SR-008); DEC-017's added text is recorded |
| Requirements, investigation notes, probes, `follow-ups.md` | Pass | — |

## Task Design Health Assessment Verdict

Pass: Missing Invariant (failure not part of the run's record), plus the bounded refactor (nullable switch cause, `LiveAgentRoots`).

## Data Contract Verdict

Pass. `TURN_FAILED`; `turn_failures.jsonl` (`failure`, `continued`, `closed`); `CONTINUE_TURN` / `CONTINUE_TURN_RESULT`; row and trace `preface`; `fallbackLaunchSuggestion` with `exclude`. `last_turn_failed` on `AgentStatusPayload`, the feed's agent answer and `RunState`, list items, Org unit rows and task roots; read only when `status` is `offline`. Each field has a meaning, a writer and a reader; old runs have no file (QR-003).

## Persisted-Data Transition Verdict

Pass: `Directly Usable — No Migration` (a new additive file; an optional trace field).

## Spine Inventory Verdict

Pass: DS-001..DS-009. DS-005 now reaches every status renderer, including Team rows.

## Boundary Encapsulation Verdict

Pass: `turn-failure-records.ts` (reads), `TurnFailureStore` (writes, claims), `FailedTurnContinuation`, `LiveAgentRoots`.

## Existing Capability / Subsystem Reuse Verdict

Pass: lifecycle state extended; `PROCESS_FALLBACK_LAUNCH` reused; the Team rule (`workspaceTeamAggregateStatus.ts`) reused for display.

## Ownership Overlap Verdict

Pass. Each item has one owner:
- "turn failed": the lifecycle state;
- one continue per failure: `TurnFailureStore.claim`/`claimOpen` (DEC-016);
- liveness: raw `status`;
- the shown status: `displayedRunStatus` and `displayedTeamStatus`;
- the continue text: `continue-notice-text.ts`;
- the fallback binding: one port.

## Dependency Graph Verdict

Pass. No new module pair. The new direct edge `projects → agent-execution` lies inside an existing strongly connected component and follows DS-005 forward. Collaborators: the store is passed in; reads are plain imports; the port fails loudly. Kept cycles: FU-005.

## Interface Boundary Verdict

Pass. Empty indirection check: Pass.

## Subsystem / Structures / File Mapping / Placement Verdicts

Pass. The web files of SR-007 and SR-008 are listed with their renderers; the derived consumers are listed with a decision.

## Removal / Legacy / Change Safety / Examples Verdicts

Pass.

## Design Walk Verdict

`Pass`. My walks against the code:
- **The user's case:** the collapsed Team row on the phone, after a member's turn failed and its run stopped. The feed's `RunState.lastTurnFailed` → `teamRunStatus` → `displayedTeamStatus` gives Error; the member row and the phone header ("Error · in …", from the context flag) give Error.
- **A stopped Team** (VIS-016): Error. **A busy member beside a failed one:** Running. **A Team with background tasks:** background, as today.
- **Liveness:** Stop, `isRunLive`, `team.isActive` and the background panel read the raw state.
- **The other use cases:** UC-001..UC-015, AC-001..AC-017 and MP-001..MP-008 as walked in rounds 1–4. Restart, Continue and its refusals, Model Routing with the shared claim, native failures, the preface on all three row kinds, the suggestion: Pass.

## Material Premise Validation

MP-001..MP-008: all `Reachable`; each has its response in the design.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Status |
| --- | --- |
| U-001 (why the phone said "Stopped") | Open by design: implementation reproduces it first in `/mobile` and records which site answered; the design covers every candidate |

## Review Decision

`Pass`.

## Findings

None open. Resolved across rounds: AR-001..AR-013 (see the revision record).

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: 10/10. Pass bar (9.5 in every category): met.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation engineer (primary pass handoff); Solution Designer informed.

## Residual Risks

For implementation and validation:
- **Turn-end rendering.** Every runtime's turn shape passes through the web's new turn-end handling. Walk Codex, Claude (compaction mid-turn) and native, live and after a reload; the design's Guidance gives the census.
- **Native merged user messages.** One merge for all providers; validation includes one real provider request with the sequence.
- **Per-row reads in lists.** One small synchronous file read per not-live agent per answer; measure if lists grow large.
- **Model Routing release.** A click refused by Model Routing's claim, which is later released (R-18), is re-offered only after a reload or the next status change (accepted).
- **The implementer's dependency check.** Compare the base and branch module graphs; a new two-way module pair is a Design Impact.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10/10; every category 10
- Notes: no `Low` finding to fix in passing.
