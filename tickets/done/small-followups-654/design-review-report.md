# Design Review Report — autobyteus-654 Small follow-ups (web, phone and cleanup round)

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/small-followups-654/requirements-doc.md` (Approved within the direction)
- Upstream Investigation Notes: `tickets/in-progress/small-followups-654/investigation-notes.md`
- Upstream Solution Revision Record: `tickets/in-progress/small-followups-654/solution-revision-record.md` (SR-003)
- Reviewed Design Spec: `tickets/in-progress/small-followups-654/design-spec.md` (SR-003). § "SR-002 Revisions" R-1 … R-5 and § "SR-003 Revisions" R-6 … R-10 govern where earlier text conflicts.
- Supplemental Task Artifacts Reviewed: None; `follow-ups.md` (empty)
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003
- Architecture Review Revision Record: `tickets/in-progress/small-followups-654/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-003`
- Current Review Round: 3
- Trigger: Solution Designer's revised package SR-003, commit `ef3805b278`, 2026-11-30.
- Bar: the user's 9-out-of-10 bar for architecture.
- Prior Review Round Reviewed: 2 (`ARCH-REV-002`, Fail, AR-006 … AR-009, N-1)
- Latest Authoritative Round: 3
- Current-State Evidence Basis:
  - Branch `codex/small-followups-654` at `ef3805b278` (ticket docs only).
  - Code read at the base `0fdf69b620`. Rounds 1–2 cover the full basis. This round re-checked:
    - `runtime-memory-event-accumulator.ts:20-40, 275-277` (its recorded-sender set);
    - `runHistoryLoadActions.ts:300-319` (the sweep disconnects the stream before its cleanup);
    - `useBackgroundTaskPanelView.ts:18, 102` (`runStopped` is Offline only);
    - `requirements-doc.md:44, 80` (REQ-L2's wording);
    - `liveStreamReconnectScheduler.ts:51-65` (how `connectionLost` handles a hidden page).

## Routing Classification Review

- `Large` / `High`. Independent review is required: `Yes`. Correction required: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`. The requirements are unchanged.
- Scope guardrail: unchanged.
- Every prospective blocking finding traces to a requirement: N/A (none).
- Remaining material ambiguity: None.
- Statements about existing code: SR-003's new statements match the code, with one exception: R-8's reason for the list sweep (Note N-2, non-blocking).

| Behavior / Item | Kind | Design Alignment With Approved Intent | Current-State Evidence | Target Outcome / Path Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| I1 (R-1, R-6) | Persisted read-back + writer | Pass | Pass | Pass | Confirmed | — |
| K1 (R-2, R-7) | Core tool | Pass | Pass | Pass | Confirmed | — |
| H2–H4 (R-3, R-9, R-10) | State machine | Pass | Pass | Pass | Confirmed | Note N-3 |
| L2 (R-4, R-8) | One owner | Pass | Pass (N-2) | Pass | Confirmed | Note N-2 |
| L6 (R-5) and all other items | — | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

None.

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment, per-item owners, rounds | Pass | Unchanged; R-6 … R-10 revise only the flagged items | — |

## Prior Findings Resolution Check (Mandatory On Round >1)

| Prior Round | Finding ID | Prior Type | Previous Required Action | Current Resolution Status | Evidence | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | AR-001 … AR-005 | Design Impact | — | Resolved (ARCH-REV-002) | R-1 … R-5 | Rulings hold |
| 2 | AR-006 | Design Impact | A generic "don't record" field on the preface tag, set by the server; native ingest keys on it; say whether the external accumulator needs it | Resolved | R-6 (:214-219): `recordAsNotice` (absent = `true`); the server sets it to `false` through `AgentRunPreface.presentation` and `combinePreface`; native ingest has no sender check and links to the input trace only. The external accumulator's claim is verified: `system.runtime_handover` is not in `RECORDED_SYSTEM_NOTICE_SENDER_IDS` (`runtime-memory-event-accumulator.ts:32-40, 277`) | — |
| 2 | AR-007 | Design Impact | Define a selected line longer than 2 MiB; fix the regex | Resolved | R-7 (:221-226): refused with the line's size, with the reason (a cut line would pass broken JSON or code as whole); a line after earlier lines stops first, then is refused, so nothing repeats empty; two tests. The regex is fixed (:176) | — |
| 2 | AR-008 | Design Impact | Cleanup ends tasks only when it applies Offline; a reason per Error caller | Resolved | R-8 (:228-235); a spec for a failed send and for a Stop | The reason given for the sweep is inaccurate: Note N-2 |
| 2 | AR-009 | Design Impact | H4's scheduler method and delay; H2's end of waiting | Resolved | R-9 (:237-240): `waitAndAttemptAgain()`, a fixed 10 s that leaves the count and the step alone; H2 waits at most 30 s and stops at once on `exhausted`; specs | Note N-3 |
| 2 | N-1 | Note | Parse-failure classification; `applySnapshot` rejection | Taken in | R-10 (:242-245) | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Stored marker vs native preface trace (I1) | Pass | Pass | Pass | Pass | Pass | Pass |
| `platform_input_preface.record_as_notice` (I1) | Pass (writer: the server's hand-over preface; reader: native ingest) | Pass (absent = `true`, so old messages and other producers are unchanged) | Pass | Pass | Pass | Pass |
| `read_file` results: refusals, partial result, continuation (K1) | Pass | N/A | Pass (whole-file read; a range; a range cut short; a long first line; a long later line) | Pass | Pass | Pass |

## Spine Inventory Verdict

N/A as spines (independent local items).

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Run replay projection (I1 read-back) | Pass | Pass | Pass | Pass | — |
| `LiveStreamReconnectScheduler.waitAndAttemptAgain()` | Pass | Pass | Pass | Pass | Note N-3 |
| `agentRuntimeStatusState` (run-ended tasks) | Pass | Pass | Pass | Pass | — |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Dependencies Are Clear? | Forbidden Shortcuts Are Explicit? | Direction Is Coherent With Ownership? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| I1: server → `autobyteus-ts` preface tag | Pass | Pass | Pass | Pass | The library stays generic; the server owns the hand-over fact |

Composition / Principle 16: `N/A`.

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `read_file` | Pass | Pass | Pass | Low | Pass |
| `PlatformInputPreface` | Pass | Pass | Pass | Low | Pass |

## Existing Capability / Subsystem Reuse Verdict

`Pass`. The projection's preface recognition, the shared reconnect scheduler and the recovery store's commit signal are each reused.

## Subsystem / Capability-Area Allocation Verdict

`Pass`.

## Reusable Owned Structures Verdict

`Pass`.

## Shared Structure Tightness Verdict

`Pass`. One field is added to the preface tag, with a single meaning. Derived consumers and vocabulary: `Pass`.

## File Responsibility Mapping Verdict

`Pass`.

## Subsystem / Folder / File Placement Verdict

`Pass`.

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| L6 | Pass | N/A | Pass | Pass | R-5 |
| The L2 panel stop branch, L1's hard-coded icons, A's Font Awesome `<i>` | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| I1 old stored traces | No | Pass | Pass | A reader rule for stored data (Principle 5) |
| `record_as_notice` absent = `true` | No | Pass | Pass | The field's default, not a compatibility path |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Evidence Is Sufficient? | Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Native runs' stored hand-over preface traces | `Directly Usable — No Migration` | Pass | Pass | N/A | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Three rounds, one commit per item; Round 3 waits for the founder (P) | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

`Pass`: the I1 records, the K1 refusals and continuation (regex fixed), and the H2–H4 transitions table.

## Material Premise Validation (Only When Needed)

| Premise | Status |
| --- | --- |
| MP-001 (an old native run reopened) | Resolved by R-1 |
| MP-002 (`start_line: 1` on a huge file) | Resolved by R-2 |
| MP-003 (a single line over 2 MiB) | Resolved by R-7 |
| MP-004 (a failed send with a running task) | Resolved by R-8 |

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`, about 9.

Each high-risk item now has a written data contract, one owner and a defined result for every case reached:

- I1 (reader keyed on `sourceEvent`; generic writer field);
- K1 (one cap, an explicit binary rule, exact terminators, long lines);
- H2–H4 (transitions with owners, a fixed wait cadence, a bounded click wait).

The small items, the honest drops and the rounds were sound from round 1.

## Findings

None blocking.

### Note N-2 (non-blocking) — R-8's reason for the list sweep's Error case is inaccurate

R-8 says that when the sweep applies Error, "the stream's own Offline (`applyLiveAgentStatusEvent`) ends them". That cannot happen: the sweep disconnects the run's stream first (`runHistoryLoadActions.ts:311-313`), so no live Offline follows.

The behavior is still within REQ-L2, which covers a live status going Offline (`requirements-doc.md:80`), and it matches today's panel, whose `runStopped` is Offline only (`useBackgroundTaskPanelView.ts:18`).

The implementer should keep the "Offline only" rule as designed. The Solution Designer may correct the sentence. If ending the tasks of an Error run that is no longer active is wanted, that is a follow-up.

### Note N-3 (non-blocking) — `waitAndAttemptAgain()` should behave like `connectionLost()` on a hidden page

Implement `waitAndAttemptAgain()` with the scheduler's existing states:

- `waiting` while the page is visible;
- `held` while it is hidden, so a page resume attempts at once;
- a no-op when it is already `waiting`, `held` or disposed (`liveStreamReconnectScheduler.ts:51-60`).

Add a scheduler spec for it.

## Classification

N/A (Pass).

## Recommended Recipient

Implementation Engineer. The Solution Designer gets an informational pass notification.

## Residual Risks

- DEC-004's 2 MiB threshold is a constant.
- K1's accepted difference: a large file with binary bytes only after 64 KiB reads as text with U+FFFD.
- J1 on file systems that report `ino` 0.
- M at Large and Extra large needs the named screenshots.
- P (Round 3) waits for the founder's layout choice (DEC-002).

## Latest Authoritative Result

- Review Decision: `Pass`
- Score: about 9.
- Material-Premise Gate: `Pass`.
- Notes: build to design-spec.md with § SR-002 and § SR-003 governing; N-2 and N-3 are implementation notes.
