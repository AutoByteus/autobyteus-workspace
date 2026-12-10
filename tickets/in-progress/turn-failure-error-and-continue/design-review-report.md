# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/requirements-doc.md` (SR-006; behavior unchanged from SR-005)
- Upstream Investigation Notes: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/investigation-notes.md`
- Upstream Solution Revision Record: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/solution-revision-record.md`
- Reviewed Design Spec: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/design-spec.md` (SR-006, commit `1081a9a630`; "SR-006 revision" supersedes SR-005's "Status" subsection)
- Supplemental Task Artifacts Reviewed: Product UI/UX spec `/home/autobyteus/workspace/autobyteus-web-prototype/tickets/done/turn-failure-error-and-continue/ui-ux-spec.md` (Approved, `0ac618ab`); `handoff-architecture-review-sr-006.md`; probes; `follow-ups.md`
- Relevant Solution Revision IDs: SR-001..SR-006
- Architecture Review Revision Record: `/home/autobyteus/workspace/.codex/worktrees/turn-failure-error-and-continue/tickets/in-progress/turn-failure-error-and-continue/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: `3`
- Trigger: SR-006, answers to ARCH-REV-002
- Prior Review Round Reviewed: 2 (`ARCH-REV-002`, Fail)
- Latest Authoritative Round: 3
- Current-State Evidence Basis: base `211d405d3e` (branch code unchanged); the round-1 AST module graph reused; every SR-006 producer and every web component that renders a status word or dot opened at its lines.
- User decision during this round (2026-12-10): asked whether the failure record should live in the raw traces instead of `turn_failures.jsonl`. After the trade-offs were discussed, the user chose the separate file. Not a finding.

## Round 3 Summary

SR-006 answers AR-001, AR-004 and most of AR-011 correctly.
- `status` keeps one meaning (live or not) everywhere, so no liveness reader changes, and `team-leaf-agent-statuses.ts` is untouched.
- The open failure travels as its own field, `last_turn_failed`.
- Every server producer is named, including the run status feed (`offlineAnswerOf(memoryDir)`).
- The rule is decided in one place on each side: `turnFailedOf` on the server, `displayedRunStatus` on the web.

One gap remains, on the web side of the new field (AR-012). The design names only some of the components that render the status word or dot, and some of the named readers don't render it:
- `runStatusOf`'s `lastKnownStatus` is shown by no component;
- the open run's context keeps no `lastTurnFailed` field.

As specified, these places would still read "Stopped" for a stopped failed run:
- the phone run header, the exact line from the user's report ("Stopped · in job application team");
- the desktop run header;
- the desktop run list rows.

## Routing Classification Review

- Task size `Large`, architectural risk `High`: confirmed. Independent review required: `Yes`.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`. Requirements unchanged (SR-005 basis; DEC-016..DEC-018).
- Every blocking finding traceable: `Yes` (REQ-004, AC-002, AC-003; UI spec UXJ-001, UXJ-007, VIS-001, VIS-017, VIS-021).

| UC ID | Review Status | Required Action |
| --- | --- | --- |
| UC-001..UC-006, UC-008..UC-015 | Confirmed | — |
| UC-007 | Needs Correction | AR-012 |

## Supplemental Artifact Coherence Verdict

| Artifact | Consistent With Core | Required Action |
| --- | --- | --- |
| Product UI/UX spec | Fail | UXJ-001/UXJ-007 require Error "in the chat header, the run list rows, a Team member's row, the Settings badge, the phone header and rows". The design maps only the tree rows (feed) and the Settings badge to `displayedRunStatus` (AR-012). |
| Others | Pass | — |

## Task Design Health Assessment Verdict

Pass (unchanged).

## Data Contract Verdict

| Record / Message | Verdict | Notes |
| --- | --- | --- |
| `TURN_FAILED`, `turn_failures.jsonl`, `CONTINUE_TURN`/`CONTINUE_TURN_RESULT`, row `preface`, `fallbackLaunchSuggestion` | Pass | unchanged since round 2 |
| `last_turn_failed` on `AgentStatusPayload`, run status feed answer, list items, Org unit rows, task root views | Pass | One meaning: the latest turn failed and is open. Its producer is `turnFailedOf`. `buildAgentStatusPayload` makes it required, so every caller decides it (`agent-run.ts:214,535`, `lifecycle-status-event-transformer.ts:63`, `agent-run-command-status-overlay-store.ts:64`, `agent-run-status-projection-service.ts:182`, `agent-run-event-message-mapper.ts:14`, `agent-stream-members.ts:43`). Suggestion: for a live agent it repeats `status === "error"`, which `displayedRunStatus` already reads; document that the field is only read when `status === "offline"`. |
| Web context state | Fail | The open run's context (`context.state`) has no `lastTurnFailed`. The design says "a stopped run's context reads status: offline with lastTurnFailed: true" but names neither the field nor the stream handler that sets it (AR-012). |

## Persisted-Data Transition Verdict

Pass (unchanged).

## Spine Inventory Verdict

| Spine | Verdict | Notes |
| --- | --- | --- |
| DS-001..DS-004, DS-006..DS-009 | Pass | — |
| DS-005 | Fail | The server half of the spine is complete. The web end ("web displayedRunStatus → status word") does not reach the header and list-row renderers (AR-012). |

## Boundary Encapsulation Verdict

Pass.

## Existing Capability / Subsystem Reuse Verdict

Pass.

## Ownership Overlap Verdict

| Item | Verdict | Notes |
| --- | --- | --- |
| Liveness | Pass | `status` only, unchanged everywhere |
| Open failure shown to a client | Pass | `turnFailedOf` (server); `displayedRunStatus` (web) |
| One continue per failure; continue text; fallback binding | Pass | unchanged |

## Dependency Graph Verdict

Pass. New edges: producers → `turn-failure-records.ts`; the listener → `turn-failure-store.ts`. `projects → agent-execution` is a new direct edge inside an existing strongly connected component; it follows DS-005 forward and is not a break. No new pair. Kept cycles: FU-005.

## Interface Boundary Verdict

Pass.

## Subsystem / Allocation, Reusable Structures, File Responsibility, Placement Verdicts

Pass, except the web file mapping misses the status renderers (AR-012).

## Shared Structure Tightness Verdict

Pass. The two meanings now have two carriers (AR-004 resolved). Derived consumers listed with a decision: `Pass` on the server; on the web, see AR-012.

## Removal / Legacy / Change Safety / Examples

Pass.

## Design Walk Verdict

`Fail`. My walks against the code:

- **Phone, stopped failed run opened (AC-002, UXJ-001, VIS-017; the user's screenshot line).** The run screen's bar and the phone Settings screen build "Stopped · in <Team>" from `mobileRunSubjectLine({ status: context.state.currentStatus, … })` (`MobileRunTargetView.vue:76`, `MobileRunSettings.vue:81`, `utils/mobile/mobileRunSubjectLine.ts`). The context's `currentStatus` stays `offline` (SR-006). Nothing in the design passes `lastTurnFailed` there, so it reads "Stopped".
- **Desktop, the same run opened (AC-002, UXJ-007 "the chat header").** `AgentWorkspaceSurface.vue:15` and `TeamWorkspaceSurface.vue:15` render `AgentStatusDisplay :status="target.context.state.currentStatus"`. Not mapped, so it reads "Stopped".
- **Desktop run list rows (AC-002, VIS-001 "the run rows with red dots").** `RunDefinitionGroups.vue:81` and `runList/RunListRow.vue:37` render `StatusDot :status="run.currentStatus"`. `currentStatus` is the list item's `status`, normalized (`runHistoryReadModel.ts:234`, `runListProjection.ts:57`). The design's named reader, `runStatusOf(status, lastTurnFailed)`, changes only `lastKnownStatus`, and no component renders that (it appears only in `runTreeProjection` and `runHistoryNavigationProjection.ts:105`). So the dot stays grey.
- **Desktop Team member row (AC-003).** `workspace/running/TeamMemberRow.vue:47` reads `memberContext.state.currentStatus ?? memberStatus`. Not mapped.
- **Delegated and stable execution rows.** `WorkspaceDelegatedRunRow.vue:70,268` and `WorkspaceStableExecutionRow.vue:61,156` read `row.currentStatus`. Whether their rows come from the feed or the list is not stated.
- **Pass:** the phone run list rows and the desktop Team, Task and Org trees (feed, `useMobileRunTree.ts:79-84`, `MobileRunRow.vue:86`), the Settings badge, and every liveness reader (`BackgroundTaskPanel.vue:137`, `MobileActivity.vue:48`, `ChatComposer.vue:107`, `AgentUserInputTextArea.vue:141` keep reading `status`, which is correct). Also pass: restart, Continue, Model Routing, native, preface, and the suggestion (all unchanged since round 2).

## Material Premise Validation

MP-001..MP-006: Reachable; their responses are in place.

### MP-007 — The user opens a stopped failed run

- Related requirement: REQ-004, AC-002 ("reload, open on the phone … status Error each time"), AC-003 ("member header show Error")
- Initiating basis kind: `User`
- Trigger: after the failure the run stops (Stop, idle shutdown); the user opens it on the phone or desktop.
- Path: connect → `AGENT_STATUS` with `status: offline`, `last_turn_failed: true` → the stream status handler → `context.state.currentStatus = offline` (no field for the flag) → `mobileRunSubjectLine` / `AgentStatusDisplay` → "Stopped".
- Reachability: `Reachable`.
- Response: AR-012.

## Unresolved Approved-Behavior Or Current-State Gaps

| Item | Status |
| --- | --- |
| U-001 reproduction | Open (implementation, as designed) |

## Review Decision

`Fail`.

## Findings

### AR-012 — The web's status renderers don't read `last_turn_failed` (High, category 11)

- Type: Design Impact. Protects REQ-004, AC-002, AC-003, UC-007; UI spec UXJ-001, UXJ-007, VIS-001, VIS-017, VIS-021. Scope: Within Approved Scope. Changes approved behavior: No.
- Problem: SR-006's server side carries the open failure to every client contract. On the web, only the feed's tree rows and the Settings badge are mapped to `displayedRunStatus`. The run headers (phone and desktop), the desktop run list rows and the desktop Team member row render `currentStatus` directly. The named reader for list items (`runStatusOf`) changes only `lastKnownStatus`, which no component shows. The open run's context gets no field for the flag at all. So the user's reported line, the phone header "Stopped · in job application team", would still read "Stopped".
- Evidence: see the Design Walk (`MobileRunTargetView.vue:76`, `MobileRunSettings.vue:81`, `mobileRunSubjectLine.ts`, `AgentWorkspaceSurface.vue:15`, `TeamWorkspaceSurface.vue:15`, `RunDefinitionGroups.vue:81`, `RunListRow.vue:37`, `TeamMemberRow.vue:47`, `WorkspaceDelegatedRunRow.vue:70`, `WorkspaceStableExecutionRow.vue:61`, `runHistoryReadModel.ts:99-108,234`).
- Required update:
  - name where the web keeps the flag: `context.state.lastTurnFailed`, set by the agent/team/org stream status handlers from `last_turn_failed`; the run tree row gets a `lastTurnFailed` from the list item, merged with the context in `mergeHistoryRowWithContext`;
  - list every status renderer with its change: the headers via `mobileRunSubjectLine` and `AgentStatusDisplay`, the row dots `StatusDot` and `TeamMemberRow`, the delegated and stable execution rows. Each renders `displayedRunStatus(status, lastTurnFailed)`;
  - correct the `runStatusOf` row.

  A census by the renderer (`grep currentStatus`, `<StatusDot`, `AgentStatusDisplay`, `mobileRunSubjectLine`, `mobileRunActivityLabel`) is the proportionate check.
- Why proportionate: no new mechanism; the same function at the remaining renderers.
- Relation to AR-001: AR-001's required update (the server-side status sites, including the feed) is met by SR-006, so AR-001 is resolved. AR-012 is the web consumer side of the new carrier SR-006 introduced.
- Recipient: Solution Designer.

### AR-011 — Stale text (Low, category 11; still open)

- Design spec line 176 (Data Contract Validation) and line 526 (walk) still say `TURN_ALREADY_SWITCHED`; the outcome is `already_switched` (`CONTINUE_TURN_RESULT`).

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — (the web context field is scored under AR-012) |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — (AR-004 resolved) |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 7 | AR-012 (High), AR-011 (Low) |

Overall: 9.7 (107/11). The bar is 9.5 in every category, so category 11 at 7 fails the review.

## Classification

`Design Impact`.

## Recommended Recipient

Solution Designer.

## Residual Risks

- The live value of `last_turn_failed` repeats `status === "error"`. Harmless, because `displayedRunStatus` reads `status` first; document it.
- With Model Routing on, a refused click whose claim Model Routing later releases is re-offered only after a reload or the next status change (accepted by the design).
- Per-row small-file reads in lists (stated).

## Latest Authoritative Result

- Review Decision: `Fail`
- Material-Premise Gate: `Pass` (MP-001..MP-007 Reachable)
- Score: overall 9.7/10; category 11 = 7 (AR-012 High, AR-011 Low); every other category 10
- Notes: the server design is ready. What remains is a complete list of the web renderers of the status word and where the web keeps the flag. AR-012 is new in this round (first revision next).
