# Design Review Report — autobyteus-654 Small follow-ups (web, phone and cleanup round)

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/small-followups-654/requirements-doc.md` (Approved within the direction)
- Upstream Investigation Notes: `tickets/in-progress/small-followups-654/investigation-notes.md`
- Upstream Solution Revision Record: `tickets/in-progress/small-followups-654/solution-revision-record.md` (SR-002)
- Reviewed Design Spec: `tickets/in-progress/small-followups-654/design-spec.md` (SR-002; § "SR-002 Revisions" R-1 … R-5 govern)
- Supplemental Task Artifacts Reviewed: None; `follow-ups.md` (empty)
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `tickets/in-progress/small-followups-654/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: Solution Designer's revised package SR-002, commit `0700a2ec90`, 2026-11-30.
- Bar: the user's 9-out-of-10 bar for architecture.
- Prior Review Round Reviewed: 1 (`ARCH-REV-001`, Fail, AR-001 … AR-005)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: branch `codex/small-followups-654` at `0700a2ec90` (ticket docs only). Code read at the base `0fdf69b620` with `git show`:
  - **I1:**
    - `autobyteus-ts/src/agent/message/platform-input-preface-metadata.ts:1-50`;
    - `autobyteus-ts/src/agent/input-processor/memory-ingest-input-processor.ts:55-97`;
    - `autobyteus-server-ts/src/agent-execution/domain/agent-run-input-preface-dispatch.ts:16-45`;
    - `runtime-handover-notices/services/runtime-handover-notice-service.ts:60-92`;
    - `agent-execution/domain/system-task-notification-senders.ts:56`;
    - `run-history/projection/transformers/raw-trace-to-historical-replay-events.ts:137-241`.
  - **H2–H4:**
    - `autobyteus-web/services/runOpen/teamStreamAutoRecovery.ts:1-78`;
    - `services/liveStreamLifecycle/liveStreamReconnectScheduler.ts:1-128`;
    - `stores/teamStreamRecoveryStore.ts:1-42`;
    - `stores/runHistorySelectionActions.ts:49-110`;
    - `services/runHydration/teamRunContextHydrationService.ts:345-357`;
    - `services/agentStreaming/TeamStreamingService.ts:255-330`.
  - **L2:**
    - `services/runStatus/agentRuntimeStatusState.ts:1-78`, plus every caller of its helpers;
    - `services/runSubmission/localUserSubmission.ts:219-250`;
    - `stores/agentTeamRunStore.ts:335-352`;
    - `stores/runHistoryLoadActions.ts:300-364`;
    - `composables/useBackgroundTaskPanelView.ts:100-110`;
    - `stores/agentBackgroundTaskStore.ts:46-55`.

## Routing Classification Review

- Task size: `Large`. Architectural risk: `High`. Independent review is required: `Yes`.
- Classification evidence or correction required: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`. The requirements are unchanged since SR-001. SR-002 revises the design only.
- Scope guardrail: unchanged.
- Each prospective blocking `Design Impact` finding traces to a requirement: `Yes`.
  - AR-006 → REQ-I1
  - AR-007 → REQ-K1, DEC-004
  - AR-008 → REQ-L2
  - AR-009 → REQ-H2, REQ-H4
- Remaining material ambiguity: None in the requirements.
- Statements about existing code: SR-002's new citations match, with two exceptions:
  - R-1 says native ingest can recognize the hand-over preface by its sender. The `autobyteus-ts` tag is generic and does not know that sender (AR-006).
  - R-4 says the cleanup path means "the run ended". The cleanup path also runs after a send the node never saw (AR-008).

| Behavior / Item | Kind | Design Alignment With Approved Intent | Current-State Evidence | Target Outcome / Path Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| I1 read-back (R-1) | Persisted read-back | Pass | Pass | Pass | Confirmed | — |
| I1 ingest (R-1) | Writer in `autobyteus-ts` | Pass | Fail | Fail (dependency direction) | Needs Correction | AR-006 |
| K1 (R-2) | Core tool | Pass | Pass | Fail (a line longer than the cap) | Needs Correction | AR-007 |
| H3 (R-3) | State machine | Pass | Pass | Pass | Confirmed | Note N-1 |
| H2, H4 (R-3) | State machine | Pass | Pass | Fail (wait length, missing scheduler call) | Needs Correction | AR-009 |
| L2 (R-4) | One owner | Pass | Fail | Fail (cleanup with status Error) | Needs Correction | AR-008 |
| L6 (R-5) | Removal | Pass | Pass | Pass | Confirmed | — |
| All other items | — | Pass | Pass | Pass | Confirmed (ARCH-REV-001) | — |

## Supplemental Artifact Coherence Verdict

None.

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment, per-item owners, rounds | Pass | Unchanged since ARCH-REV-001; R-1 … R-5 revise only the flagged items | — |

## Prior Findings Resolution Check (Mandatory On Round >1)

| Prior Round | Finding ID | Prior Type | Previous Required Action | Current Resolution Status | Evidence | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | AR-001 | Design Impact | The replay projection owns read-back, keyed on `sourceEvent`; keep the marker; the live rule stays separate; ingest skips only the hand-over preface; an example; tests | Resolved (read side); the ingest side → AR-006 | R-1 example (:142-147); three-part rule (:150-155); `isStoredMarkerEcho` stays separate (:156); tests (:157-160) | The read side is right: `isPrefaceOfInput` already keys native prefaces by `sourceEvent` (`:147-152`) |
| 1 | AR-002 | Design Impact | Cap on every read; a binary rule; byte-exact terminators; fix the citation | Resolved; one new edge → AR-007 | R-2 (:164-178): `stat`; refusal or partial result with continuation; the ≤ 2 MiB rule unchanged; 64 KiB prefix excludes an incomplete trailing sequence; `StringDecoder` plus today's split; parity tests | — |
| 1 | AR-003 | Design Impact | A transitions table with owners and lines | Resolved for H3; H2 and H4 → AR-009 | R-3 table (:182-188). H4's owner (`teamStreamAutoRecovery.attempt`, `:43-47`) is right: `connectionLost()` counts (`liveStreamReconnectScheduler.ts:51-64`) | — |
| 1 | AR-004 | Design Impact | Name the Offline entry forms that end tasks | Resolved for the live and snapshot paths; the cleanup path → AR-008 | R-4 table (:194-198) | — |
| 1 | AR-005 | Design Impact | Complete the removal list | Resolved | R-5 (:204-211) | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| I1: stored marker vs native preface trace | Pass | Pass | Pass | Pass | Pass | Pass (R-1 example; the three-part reader rule) |
| I1: the preface tag `platform_input_preface` (server → `autobyteus-ts`) | Fail | Pass | Fail | Fail | Fail | Fail: AR-006. Today the tag carries only `content`, `sender_id`, `original_content` and `notice_id`, and is generic by contract (`platform-input-preface-metadata.ts:8`). Nothing in it says "do not record" |
| K1: the tool's results and refusals | Fail | N/A | Fail | Pass | Pass | Fail: AR-007 (no result for a selected line longer than 2 MiB) |

## Spine Inventory Verdict

N/A as spines (independent local items). The high-risk paths are judged in the findings.

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Run replay projection (I1 read-back) | Pass | Pass | Pass | Pass | — |
| `LiveStreamReconnectScheduler` (H4) | Fail | Pass | Pass | Fail | AR-009: the call H4 needs does not exist; "add it if missing" leaves the shared scheduler's contract open |
| Run-ended tasks (`agentRuntimeStatusState`) | Pass | Pass | Pass | Pass | One helper; the panel branch is removed |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Dependencies Are Clear? | Forbidden Shortcuts Are Explicit? | Direction Is Coherent With Ownership? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| I1 ingest: `autobyteus-ts` `MemoryIngestInputProcessor` ↔ the server's `RUNTIME_HANDOVER_NOTICE_SENDER_ID` | Fail | Fail | Fail | Fail | AR-006. The constant lives only in `autobyteus-server-ts` (`system-task-notification-senders.ts:56`), and `autobyteus-ts` has no `runtime_handover` reference. Keying ingest on it hard-codes a server fact in the lower library |
| I1 read-back: server projection → `NATIVE_INPUT_TRACE_SOURCE_EVENT` | Pass | Pass | Pass | Pass | Already imported |

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `read_file` | Pass | Pass | Pass | Low | Fail: AR-007 (one case has no defined result) |
| `PlatformInputPreface` | Pass | Pass | Pass | Medium | Fail: AR-006 |

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Recognizing native's stored preface | Pass | Pass | N/A | Pass | R-1 |
| Waiting for a recovery's end (H2) | Pass | Pass | N/A | Pass | The store's `clear` is the commit-or-close signal (`teamStreamRecoveryStore.ts:3, 35-40`); the length of the wait is open (AR-009) |

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Team stream recovery (H2–H4) | Pass | Pass | Pass | Pass | Owners named per row |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Of Shared Structure Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `endRunTasksOnOffline` (L2) | Pass | Pass | Pass | Pass | — |

## Shared Structure Tightness Verdict

N/A, apart from AR-006, which is a field on a shared tag. Derived consumers and vocabulary: `Pass`.

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Responsibility Matches The Intended Owner/Boundary? | Re-Tightened After Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Per-item files | Pass | Pass | N/A | Pass | — |

## Subsystem / Folder / File Placement Verdict

`Pass` (unchanged since ARCH-REV-001).

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| L6 | Pass | N/A | Pass | Pass | R-5 |
| L2 panel stop branch (`useBackgroundTaskPanelView.ts:104-106`) | Pass | Pass | Pass | Pass | Its restart refresh stays |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| I1 old stored traces | No | Pass | Pass | A reader rule for stored data (Principle 5) |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Evidence Is Sufficient? | Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Native runs' stored hand-over preface traces | `Directly Usable — No Migration` | Pass | Pass | N/A | Pass | Under the three-part rule, the marker (`runtime_switch`) is never dropped |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Rounds, one commit per item | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| I1 records | Yes | Pass | Pass | Pass | — |
| K1 refusal and continuation | Yes | Pass | N/A | Pass | The regex at R-2 :176-177 is broken across two lines (a raw newline where `\n` should be). Fix it with AR-007 |
| H2–H4 transitions | Yes | Pass | N/A | Pass | — |

## Material Premise Validation (Only When Needed)

### `MP-003` — `read_file` on a 3 MiB minified bundle or a one-line JSON log (K1)

- Requirement: REQ-K1, DEC-004.
- Path:
  1. A whole-file read is refused with "start_line=1, end_line=2000".
  2. The agent follows the hint. Line 1 alone exceeds 2 MiB, so the range returns no lines.
  3. Per R-2, the result ends "stopped after line 0; continue with start_line=1". Following it repeats the same call.
- Consequence: an agent loop with no way forward. Minified JS/CSS, NDJSON without newlines and single-line JSON dumps are ordinary files in a workspace.
- Reachability: `Reachable`. Review consequence: AR-007.

### `MP-004` — A failed send to a member whose background task is running (L2)

- Requirement: REQ-L2 (the run's running tasks end *when the run ends*).
- Path: a Team member send fails with an ordinary error.
  - `agentTeamRunStore.ts:344-348`, through `failLocalSubmission`, calls `applyOfflineOrTerminalCleanup(context, AgentStatus.Error)`. `localUserSubmission.ts:240` does the same with `failedStatus`.
  - The failure is one "the node never saw" (`localUserSubmission.ts:248`), so the member's runtime and its task go on.
- With R-4's "cleanup path: Yes, always", the task shows `stopped` / `run_ended` while it still runs, until a later event for that task replaces it.
- Reachability: `Reachable`. Review consequence: AR-008.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`. About 8.5, up from 7.5. All five round-1 findings were taken up properly. The read-back rule, the K1 contract and the transitions table are now sound. Four narrow gaps remain, each a one- or two-sentence decision. AR-006 is the only structural one.

## Findings

### AR-006 — I1 ingest: `autobyteus-ts` should not know the server's hand-over sender; make "don't record" a field of the preface tag

- Type: `Design Impact`; severity: Medium.
- Protects: REQ-I1; Principle 9 (dependency direction); the stated contract of the preface tag.
- Problem:
  - R-1 has `MemoryIngestInputProcessor` (autobyteus-ts) skip "a preface notice trace whose sender is `system.runtime_handover`".
  - That sender is a server constant (`autobyteus-server-ts/.../system-task-notification-senders.ts:56`), and `autobyteus-ts` has no reference to it.
  - The tag is generic by contract: "The tag is generic: it carries no knowledge of what the notice is about" (`platform-input-preface-metadata.ts:8`).
  - So the rule either hard-codes a server string in the library, or leaves the implementer to invent a mechanism.
- Required update:
  - The server owns the fact that this notice's history row already exists: the hand-over preface's presentation *is* the marker (`runtime-handover-notice-service.ts:78`, `content: state.marker.markerText`).
  - Carry that fact as a generic field on the tag, for example `PlatformInputPreface.recordAsNotice: boolean` (stored as `record_as_notice`; absent reads as `true`). The server sets it to `false` for the hand-over preface, through `AgentRunPreface.presentation` and `combinePreface` (`agent-run-input-preface-dispatch.ts:33-38`).
  - Native ingest then skips the notice trace when the field is `false`. It still records the input trace and links the working-context entry to that trace only (`recordInputRawTraceIds([inputTraceId])`).
  - State whether the external accumulator (`runtime-memory-event-accumulator.ts:83`) needs the field. The design says external is unchanged, so say why.
  - The read-back rule stays keyed on the sender, since stored traces carry no tag.
- Recipient: Solution Designer.

### AR-007 — K1: a selected line longer than 2 MiB has no defined result

- Type: `Design Impact`; severity: Medium.
- Protects: REQ-K1, DEC-004.
- Problem: MP-003. R-2 returns whole lines until the next line would pass 2 MiB. When the first selected line alone is larger, the result is empty and the continuation points back at the same line.
- Required update: define this case. Options:
  - refuse with "line N is <size>, longer than the 2 MiB read_file limit; it cannot be read with read_file" (the agent can then use another tool);
  - or return the line cut at 2 MiB on a UTF-8 boundary, with an explicit "[line N cut at 2 MiB]" marker.
  Add a test. Also fix the broken regex at R-2 :176-177.
- Recipient: Solution Designer.

### AR-008 — L2: the cleanup path also runs after a failed send; end tasks only when it applies Offline

- Type: `Design Impact`; severity: Low.
- Protects: REQ-L2.
- Problem: MP-004. `applyOfflineOrTerminalCleanup` takes a status. Every caller passes either Offline (stop, terminate, a run no longer active: `agentRunStore.ts:405`, `agentTeamRunStore.ts:238`, `agentOrgExecutionContext.ts:268`, `runHistoryLoadActions.ts:315/359`) or Error. The Error callers are failed sends (`agentTeamRunStore.ts:348`, `localUserSubmission.ts:240`) and a list sweep of runs no longer active that showed Error (`runHistoryLoadActions.ts:317/361`). R-4's "always" ends tasks after a failed send too.
- Required update: end the tasks in the cleanup path when the status it applies is Offline. For Error, give the reason per caller:
  - the list sweep (`:317`, `:361`): the run is no longer active, so its tasks end;
  - a failed send: they don't end.

  For example, pass the reason explicitly, or end tasks in the sweep callers only. Add a spec for the failed send.
- Recipient: Solution Designer.

### AR-009 — H4's scheduler call and H2's wait need their limits

- Type: `Design Impact`; severity: Low.
- Protects: REQ-H4, REQ-H2.
- Problem:
  - **H4:**
    - `LiveStreamReconnectScheduler` has no "retry without counting" call. R-3 says "add it if missing", and it is missing, so this is a new method on a scheduler shared by five stream owners.
    - Its wait is not given. With `failures` still at 0, the cadence's first step is 1 s (`RECONNECT_DELAYS_MS[0]`). That means one checkpoint request per second for the whole long turn ("15 s+" in the spec, minutes in practice).
  - **H2:**
    - The open action waits for `teamStreamRecoveryStore.clear`, which happens only at the commit or the close.
    - While the recovery is `exhausted`, attempts go on and may not commit for a long time. Meanwhile the click shows as loading (`store.openingRun`), with no message.
- Required update:
  - **H4:** name the scheduler method and its delay. For example, `waitWithoutCounting()`: it waits the cadence's current step, or a fixed wait such as the 30 s cap, without incrementing `failures` or reporting a persistent failure. Say which delay, with the reason.
  - **H2:** when the recovery is `exhausted` (or after a bound you name), stop waiting and show today's message. Add a spec.
- Recipient: Solution Designer.

### Note N-1 (non-blocking) — H3: classifying a message that fails to parse

R-3 classifies the failed message "by its `type`". When `parseTeamStreamServerMessage(raw)` throws, the type has to come from the raw JSON. Say so: read `type` from `JSON.parse(raw)` when possible, and otherwise log and drop. The `applySnapshot` rejection (`TeamStreamingService.ts:321`) also counts as an invalid snapshot. The rest of R-3's H3 row is right: today's `handleMessage` only logs (`:255-262`).

## Classification

`Design Impact` (AR-006 … AR-009). Route: Solution Designer.

## Recommended Recipient

Solution Designer.

## Residual Risks

- DEC-004's threshold; J1 on file systems that report `ino` 0; M at large sizes; P waits for the founder.
- K1's accepted difference: a large file with binary bytes only after 64 KiB reads as text with U+FFFD. Acceptable and stated.

## Latest Authoritative Result

- Review Decision: `Fail`
- Score: about 8.5; 9 with AR-006 … AR-009 resolved.
- Material-Premise Gate: `Pass`. MP-003 and MP-004 are reachable.
- Notes:
  - Keep R-1's read-back rule, R-2's cap, binary rule and terminators, R-3's H3 row, R-4's live and snapshot rows, and R-5.
  - The next round only needs to check AR-006 … AR-009.
