# Design Review Report — autobyteus-654 Small follow-ups (web, phone and cleanup round)

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/small-followups-654/requirements-doc.md` (Approved within the direction, SR-001)
- Upstream Investigation Notes: `tickets/in-progress/small-followups-654/investigation-notes.md`
- Upstream Solution Revision Record: `tickets/in-progress/small-followups-654/solution-revision-record.md` (SR-001)
- Reviewed Design Spec: `tickets/in-progress/small-followups-654/design-spec.md` (Ready, SR-001)
- Supplemental Task Artifacts Reviewed: None; `handoff-architecture-review.md`; `follow-ups.md` (empty)
- Relevant Solution Revision IDs: SR-001
- Architecture Review Revision Record: `tickets/in-progress/small-followups-654/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: Solution Designer handoff "Architecture Design Complete", `Large`/`High`, 2026-11-30.
- Bar: the user's 9-out-of-10 bar for architecture (set during autobyteus-646).
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/small-followups-654`, branch `codex/small-followups-654` at `a2dc7cbc97` (ticket docs only). Code read at the base `0fdf69b620` with `git show`:
  - Server: `services/agent-streaming/agent-stream-sequence.ts:35-60, 91`; `agent-memory/services/runtime-handover-reader.ts:1-30`; `agent-memory/services/runtime-switch-recorder.ts:20-45`; `run-history/projection/transformers/raw-trace-to-historical-replay-events.ts:138-160, 222-240`.
  - `autobyteus-ts`: `agent/input-processor/memory-ingest-input-processor.ts:12-95`; `tools/file/read-file.ts:1-150`.
  - Web: `services/agentStreaming/TeamStreamingService.ts:46-48, 252-290, 300-360, 425-460`; `stores/runHistorySelectionActions.ts:45-75`; `services/runStatus/agentRuntimeStatusState.ts` (exports and callers); `composables/useBackgroundTaskPanelView.ts:95-110`; `stores/agentBackgroundTaskStore.ts:51`.
  - Drop evidence: the two definition forms (`grep -c .`), `autobyteus-web/docs/settings.md` headings, and the references to `ClaudeRunViewProjectionProvider`.

## Routing Classification Review

- Task size: `Large` (about 30 items across four packages). Architectural risk: `High` (I1 persisted-trace read-back; K1 a core tool; H2–H4 a stream state machine).
- Independent Architecture Review required by the classification: `Yes`.
- Classification evidence or correction required: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`. Each item carries its verdict and evidence.
- Spot-checked drops (all hold):
  - **J2:** `AgentDefinitionForm.vue` has 495 non-empty lines and `AgentTeamDefinitionForm.vue` 499.
  - **O:** `docs/settings.md` holds real Settings sections (Overview, Provider Credential Settings, Server Settings…, Nodes).
  - **N:** per the notes' scan.
- Scope guardrail confirmed: in scope are the REQ rows in three rounds. Out of scope: F and G (the Task's DO NOT START), stored-name changes, a release, 656, 547's wording, 661. No behavior change for C and Q.
- Every prospective blocking `Design Impact` finding is traceable: `Yes` (AR-001 → REQ-I1; AR-002 → REQ-K1, DEC-004; AR-003 → REQ-H2/H3/H4; AR-004 → REQ-L2; AR-005 → REQ-L6).
- Remaining material ambiguity: None in the requirements; the gaps are in the design.
- Statements about existing code, with two inaccurate:
  - "the size is known today, :29" (K1): `read-file.ts:29` is a parameter definition, and nothing `stat`s the file today;
  - I1 proposes reusing `isStoredMarkerEcho` at read-back (AR-001).
  The other citations match.

| Behavior / Item | Kind | Design Alignment With Approved Intent | Current-State Evidence | Target Outcome / Path Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| I1 | Persisted read-back | Pass | Pass | Fail | Needs Correction | AR-001 |
| K1 | Core tool | Pass | Fail (wrong citation) | Fail | Needs Correction | AR-002 |
| H2–H4 | State machine | Pass | Pass | Fail (not specified) | Needs Correction | AR-003 |
| L2 | One owner | Pass | Pass | Fail (entry forms) | Needs Correction | AR-004 |
| L6 | Removal | Pass | Pass | Fail (incomplete) | Needs Correction | AR-005 |
| A, B, C, D, E, I2, I3, J1, K2, K3, L1, L3–L5, L7–L11, M, P, Q | Local | Pass | Pass | Pass | Confirmed | — |
| O, J2, N (dropped); H1 (done elsewhere); F, G (not started) | — | Pass | Pass | N/A | Confirmed | — |

## Supplemental Artifact Coherence Verdict

None.

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present; per-item owner and delta; rounds smallest first | Pass | § Per-item design; DEC-003 (no split without a crossed limit) has evidence | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| I1: stored native hand-over preface trace (`system_task_notification`, sender `system.runtime_handover`, `source_event: LLMUserMessageReadyEvent`) versus the stored switch marker (same type and sender, `source_event: runtime_switch`, the marker turn) | Fail | Fail | Fail | Fail | Fail | Fail: AR-001. The two records share type and sender, and only `source_event` (and the marker's turn) tells them apart. The design never writes them down, and the predicate it proposes would hide the marker |
| J1: ETag value | Pass | N/A | Pass | N/A | Pass | Pass (an opaque validator; no stored data) |
| K1: the tool's output and refusals (agent-facing) | Fail | N/A | Fail | Fail | Pass | Fail: AR-002 |

## Spine Inventory Verdict

N/A as spines. These are independent local items; the design maps each to its owner. The three high-risk paths are judged in the findings.

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Run replay projection (`raw-trace-to-historical-replay-events.ts`) | Fail | Pass | Pass | Fail | AR-001: the design leaves the owner open ("extend the server's projection, or reuse…"). The projection already owns native preface recognition (`:138-152`) |
| `ToolCallIndicator` → `toolActivityStatusPresentation` (L1) | Pass | Pass | Pass | Pass | — |
| Run-ended tasks (L2) | Pass | Pass | Fail | Fail | AR-004 |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Dependencies Are Clear? | Forbidden Shortcuts Are Explicit? | Direction Is Coherent With Ownership? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| I1: server projection ↔ `autobyteus-ts` (`NATIVE_INPUT_TRACE_SOURCE_EVENT`) | Pass | Pass | Pass | Pass | The server already imports the constant (`:5`) |
| L2: `services/runStatus` → `agentBackgroundTaskStore` | Pass | Pass | Pass | Pass | Services already reach stores (`backgroundTaskHandler.ts:7`) |

Composition / Principle 16: `N/A` (no new owners wired).

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `read_file` (agent tool contract) | Pass | Pass | Pass | Medium | Fail: AR-002 (the refusal rule depends on which arguments are given, not on output size) |
| `user-file-reply.ts` `versionOf` (J1) | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `N/A`.

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Recognizing native's preface at read-back | Fail | Fail | N/A | Fail | AR-001: `isPrefaceOfInput` already does it by `source_event`; the live `isStoredMarkerEcho` is a different fact |
| Iconify icons (A), the literal audit (B, E), rem scale (M) | Pass | Pass | N/A | Pass | — |

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Voice store split (C): modules composed by the one public store | Pass | Pass | Pass | Pass | — |
| Team stream recovery (H2–H4) | Fail | Pass | Pass | Fail | AR-003 |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Of Shared Structure Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The marker / preface predicate (I1) | Pass | Fail | Fail | Fail | AR-001: the live echo and the stored preface are two facts. One shared predicate is the wrong extraction |

## Shared Structure Tightness Verdict

N/A (no shared types change).

Derived consumers: `Pass`, with AR-005 as the exception. Vocabulary (Principle 15): `Pass` (Q aligns "copy" with "delegated run" / "task agent" per GLOSSARY).

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Responsibility Matches The Intended Owner/Boundary? | Re-Tightened After Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Per-item files | Pass | Pass | N/A | Pass | `stores/voiceInput/voiceRecording.ts`, `localVoiceInput.ts` are under the public store |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `stores/voiceInput/` (C) | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal / Decommission Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| L6: `ClaudeRunViewProjectionProvider` | Pass | N/A | Fail | Fail | AR-005: also `typecheck-baseline.json:259` (its test's entry) and the second mention in `run_history.md` (`:1036` and `:1174`) |
| L1 hard-coded icons; L2 duplicate stop branch; A Font Awesome `<i>` | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| I1 old stored traces | No | Pass | Pass | A read-back rule for stored data is a reader, not a compatibility path (Principle 5) |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Evidence Is Sufficient? | Choice Is Proportionate? | Migration Safety Is Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Native runs' stored hand-over preface traces (I1) | `Directly Usable — No Migration` | Fail | Pass | N/A | Fail | AR-001: the read-back rule as proposed drops the marker too. With the rule keyed on `source_event`, the decision holds |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| Three rounds, one commit per item; Round 3 stops for the founder | Pass | Pass | Fail (AR-005) | Fail |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained When Helpful? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| I1: the two stored records side by side | Yes | Fail | N/A | Fail | AR-001 |
| K1: refusal text; output for a CRLF file and for a range | Yes | Fail | N/A | Fail | AR-002 |
| H2–H4: transitions | Yes | Fail | N/A | Fail | AR-003 |

## Material Premise Validation (Only When Needed)

### `MP-001` — A run switched to native AutoByteus before this change is reopened after it (I1)

- Requirement: REQ-I1 ("an existing stored run with the old trace shows one row").
- Trigger: a person switched a run to AutoByteus before this change. Its active file starts with the marker (`source_event: runtime_switch`) and then holds the native preface (`source_event: LLMUserMessageReadyEvent`, `memory-ingest-input-processor.ts:76`), both with sender `system.runtime_handover`.
- Path with the design's suggested predicate: `isStoredMarkerEcho` matches `SYSTEM_TASK_NOTIFICATION` with sender `system.runtime_handover` (`agent-stream-sequence.ts:47-48`). Applied at read-back, it drops both stored records.
- Consequence: no "Runtime changed" row at all. The marker is also what `readPendingRuntimeHandover` detects (`runtime-handover-reader.ts:7-8`).
- Reachability: `Reachable`. Review consequence: AR-001.

### `MP-002` — `read_file` with `start_line: 1` on a 200 MB log (K1)

- Requirement: REQ-K1, DEC-004 ("2 MiB of text … only fills the context or fails late").
- Path (design): this is a line-range read, so it is not refused. It streams to the end and returns the whole file.
- Consequence: DEC-004's purpose is bypassed by an argument agents commonly pass.
- Reachability: `Reachable`. Review consequence: AR-002.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Fail`. At the 9 bar the design is about 7.5. The small items are well chosen and owned, and the drops are honest. The high-risk items I1 and K1 have real defects, and H2–H4 are not specified enough to build without guessing.

## Findings

### AR-001 — I1's read-back rule would hide the marker too

- Type: `Design Impact`; severity: High.
- Protects: REQ-I1 (one "Runtime changed" row, for new and existing runs).
- Problem: MP-001.
  - The stored marker and the stored native preface share trace type and sender. Only `source_event` (`runtime_switch` versus `LLMUserMessageReadyEvent`) and the marker's turn tell them apart.
  - The design proposes sharing the live stream's `isStoredMarkerEcho`, which keys on the sender only. Applied to stored traces, it removes both records.
  - The design also leaves the owner open ("extend the server's projection, or …").
- Required update:
  - Read-back is owned by the run replay projection (`raw-trace-to-historical-replay-events.ts`), which already recognizes native's preface pair by `source_event` (`isPrefaceOfInput`, `:138-152`). There, drop a stored `system_task_notification` whose sender is `system.runtime_handover` and whose `source_event` is `NATIVE_INPUT_TRACE_SOURCE_EVENT`. The marker (`source_event: runtime_switch`) stays.
  - Keep the live echo rule separate; it is a different fact.
  - Native ingest skips only the hand-over sender's preface trace (other platform prefaces stay), and the working-context entry keeps the preface text the model saw.
  - Write both stored records in the spec as an example.
  - Tests: a new native switch shows one row live and after a reload; a stored run with marker plus old preface shows exactly the marker row.
- Recipient: Solution Designer.

### AR-002 — K1: the refusal should follow the output, and streaming must keep today's text exactly

- Type: `Design Impact`; severity: Medium.
- Protects: REQ-K1, DEC-004; the tool's existing behavior for small files (preserved).
- Problem:
  - **(a) A wrong citation.** The design says "the size is known today (:29)", but `read-file.ts:29` is a parameter definition and nothing `stat`s the file.
  - **(b) Ranges bypass the limit.** Only "whole-file" reads are refused, so `start_line: 1` with no `end_line` returns a file of any size (MP-002).
  - **(c) Binary detection changes meaning.** Today a file is binary when the whole file has a NUL byte and is not valid UTF-8 (`:109-115`). A "bounded prefix" can cut a multi-byte character, so valid text would read as binary. It also misses binary bytes after the prefix.
  - **(d) Streaming changes output.** All line-range reads would stream, but `readline` drops `\r` and line terminators. Today's split (`:118`) keeps them exactly, so CRLF files and the last-line newline would change.
- Required update:
  - Decide the limit on the returned text, the same for every read. Above 2 MiB, return the lines up to the limit and say "stopped at line N; continue with start_line=N+1", or refuse with that hint; state which.
  - State the binary rule for streamed reads, for example: end the prefix on a UTF-8 boundary, and treat a chunk with a NUL that is not valid UTF-8 as binary.
  - Split on `\n` only, keeping `\r` and terminators, so output is byte-identical to today. Add a parity test on small CRLF and LF files.
  - Fix the citation.
- Recipient: Solution Designer.

### AR-003 — H2–H4: write the state machine's transitions, current and target

- Type: `Design Impact`; severity: Medium.
- Protects: REQ-H2, REQ-H3, REQ-H4.
- Problem: three changes to a high-risk state machine get one line each. What the code shows:
  - **H3:** today an invalid message on a ready stream (not a candidate) is caught and only logged (`TeamStreamingService.ts:255-262`); a gap goes through `enterReopenRequired`. The design doesn't say whether only an invalid *snapshot* or any invalid message enters `reopen_required`, or whether it notifies (`enterReopenRequired(notify)`).
  - **H4:** the selection feedback already maps `TEAM_STREAM_RECOVERY_WAIT` to `'wait'` (`runHistorySelectionActions.ts:55`). The design doesn't name which counter or notice still treats it as a failure.
  - **H2:** "retries the member inspection once on the context that recovery committed" names neither the owner nor the trigger (the recovery's commit event).
- Required update: a short transitions table (phase/event → current → target, owner), citing the lines for each of H2–H4, plus the specs that prove each.
- Recipient: Solution Designer.

### AR-004 — L2: which Offline transitions end the run's tasks

- Type: `Design Impact`; severity: Low.
- Protects: REQ-L2 ("whether or not the Activity panel is open").
- Problem: `agentRuntimeStatusState.ts` has three entry forms to Offline:
  - `applyLiveAgentStatusEvent` (a live status);
  - `applyMemberOrHistoryStatusSnapshot` (a snapshot);
  - `applyOfflineOrTerminalCleanup` (stop or termination, called from five stores).
  The design says only "when a run's live status becomes Offline", so a Stop through the cleanup path may not end the tasks (Principle 1: each entry form).
- Required update: name the transitions that end tasks (at least live Offline and terminal cleanup), and say why a history snapshot does or doesn't. Add a spec per entry form.
- Recipient: Solution Designer.

### AR-005 — L6's removal plan is incomplete

- Type: `Design Impact`; severity: Low.
- Protects: REQ-L6; Principle 7.
- Problem: besides the provider and its test, `autobyteus-server-ts/typecheck-baseline.json:259` lists the test file, and `run_history.md` mentions the provider twice (`:1036`, `:1174`).
- Required update: add both to the removal plan.
- Recipient: Solution Designer.

## Classification

`Design Impact` (AR-001 … AR-005). Route: Solution Designer.

## Recommended Recipient

Solution Designer.

## Residual Risks

- **K1's 2 MiB threshold (DEC-004)** is the Solution Designer's call within the direction. If the founder expects a different number, it is one constant.
- **J1** adds `ino` to the validator. On file systems that report `ino` 0 the validator still changes through `mtimeMs`/`ctimeMs`.
- **M** is only pixel-identical at the default size. Large and Extra large need the screenshots the design names.
- **P** waits for the founder's choice (DEC-002).

## Latest Authoritative Result

- Review Decision: `Fail`
- Score: about 7.5; 9 with AR-001 … AR-005 resolved.
- Material-Premise Gate: `Pass`. MP-001 and MP-002 are reachable.
- Notes: keep the per-item owners, the rounds, the honest drops and DEC-001/DEC-003.
