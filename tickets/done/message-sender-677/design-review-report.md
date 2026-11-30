# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/message-sender-677/tickets/in-progress/message-sender-677/requirements-doc.md` (SR-003, Approved; REQ-004/AC-004 rewritten by the founder's DEC-002 of 2026-11-30)
- Upstream Investigation Notes: `/Users/normy/autobyteus_org/autobyteus-worktrees/message-sender-677/tickets/in-progress/message-sender-677/investigation-notes.md`
- Upstream Solution Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/message-sender-677/tickets/in-progress/message-sender-677/solution-revision-record.md`
- Reviewed Design Spec: `/Users/normy/autobyteus_org/autobyteus-worktrees/message-sender-677/tickets/in-progress/message-sender-677/design-spec.md` (SR-003)
- Supplemental Task Artifacts Reviewed: None
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003
- Architecture Review Revision Record: `/Users/normy/autobyteus_org/autobyteus-worktrees/message-sender-677/tickets/in-progress/message-sender-677/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: Solution Designer's revised package (SR-003), 2026-11-30
- Prior Review Round Reviewed: 1 (`ARCH-REV-001`, Fail: AR-001, AR-002, AR-003)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: branch `codex/message-sender-677` at `bea44edeca` (SR-003; SR-002 `966e633576`; SR-001 `b1d2fef0e2`). Round 1's evidence still holds. Opened in addition:
  - `autobyteus-server-ts/docs/design/data_migration_guideline.md` §2 checklist items 4–6, §5 (any extra backup needs an approved contract), §6 (dispositions), §7 (persistence and retry), and the sealed area's import rules;
  - `src/app-data-migrations/` (registry, runner, `frozen/`, `released-migration-order.json`);
  - `agent-run-input-admission-state.ts:363-375` (`pendingSnapshot()` lists every admitted input, notices included, with its `senderType`);
  - `task-execution-input.ts:84` (the packet is `SenderType.SYSTEM`);
  - web `userMessageProjection.ts:108` (`upsertPendingUserMessage` skips entries whose `sender_type` is not `user`), so the design's "a present-as-notice packet is not a pending user row" holds;
  - `usage-limit-switch-listener.ts:124` (its notice is also `SenderType.SYSTEM`).

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Classification rationale reviewed: it changes how inputs are recorded and streamed on every runtime and stream kind, adds contract fields (tracked `dist`), and now adds a registered migration that rewrites stored traces.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None. The rationale's wording is stale ("replay with the read-time rules", "a read-time interpretation of stored data"); the classification is unchanged. Editorial (see Residual Risks).

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`.
- Approved requirements / intended behavior understood: Yes.
  - REQ-001: the picture and "You" only for the person's own messages.
  - REQ-002: a delegation packet as a "New task" notice, live and read back, in standalone, Team and Org runs.
  - REQ-003: a peer owner's message as "Owner of node <name>", live and read back.
  - REQ-004 (SR-003, the founder's DEC-002): old runs are converted once by a registered migration; each backup is removed automatically by the migration after its file verifies; on failure the file is restored and the migration retries at the next start; the runtime holds no old-shape rule.
  - REQ-005: 674's privacy.
- Relevant existing behavior and evidence confirmed: Yes.
- Scope guardrail confirmed: Yes. "No migration" is replaced by the founder's decision, quoted in DEC-002.
- Every prospective blocking finding is traceable: `Yes`. None remains.
- Statements about existing code the design relies on:
  - **S-2:** post options travel through `executeAgentCommand` `post_message` (`team-member-execution-command.ts:9`, `configured-agent-execution-handle.ts:156-157`, `live-agent-org-container.ts:152`). Confirmed in round 1.
  - **S-7:** `agentPendingInputSchema` (`agent-input-state-dto.ts:18-26`) gains an optional field, written by `pendingSnapshot()` from the input's `peer_owner` and read by `upsertPendingUserMessage`. Confirmed.
  - **Walks:** "the input state never shows [the packet] as a user row". The pending snapshot does list it, but as `sender_type: "system"` (`task-execution-input.ts:84`), and the web reader skips non-user entries (`userMessageProjection.ts:108`). Confirmed.
  - **S-6:** a sealed migration with a frozen matcher; per-file backup, atomic rewrite, verify, backup deleted. The backup has the independent basis §5/§7 require: an approved contract (DEC-002). Confirmed, with the notes below.

| Behavior / REQ | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 (picture and "You" only for the person's own) | User | Pass | Pass | Pass (S-7 carries the peer owner on the pending entry) | Confirmed | — |
| REQ-002 (packet as "New task", live and read back, every run kind) | User | Pass | Pass | Pass (S-2 through the command path; walks for standalone, Team local and remote, Org) | Confirmed | — |
| REQ-003 (peer owner as itself, live and read back) | User | Pass | Pass | Pass (pending entry and `MEMBER_INPUT_MESSAGE`; trace `peerOwnerNode`) | Confirmed | — |
| REQ-004 (old runs converted once; backups removed automatically) | User | Pass | Pass (DEC-002 quoted) | Pass (S-6) | Confirmed | N-3…N-6 for implementation |
| REQ-005 (674's privacy) | Preserved | Pass | Pass | Pass | Confirmed | — |

## Supplemental Artifact Coherence Verdict

None.

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present and evidence-backed | Pass | The delegation key has one live reader; recorded and standalone paths miss it (read; a rendered screenshot) | — |
| Refactor decision explicit | Pass | One mechanism (`present_as_notice`) replaces the delegation-specific key; one helper for the notice, shaped around a post function | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked Through It, With An Example Per Case? | Checked Against Existing Data And Real Dependencies It Relies On? | The Layers Above Follow It Without Mappings, Recomputed Facts Or Second Copies? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| Delegation input metadata (`present_as_notice`, sender `system.task_delegation`) | Pass | Pass | Pass (walks table) | Pass | Pass | Pass |
| Peer owner input metadata `peer_owner { node_name }` | Pass | Pass | Pass | Pass | Pass | Pass |
| Raw trace `peerOwnerNode` (optional) | Pass | Pass | Pass | Pass (old traces gain it by the migration) | Pass | Pass |
| `RECORDED_SYSTEM_NOTICE_SENDER_IDS` + `system.task_delegation` | Pass | Pass | Pass | Pass | Pass | Pass |
| `MEMBER_INPUT_MESSAGE.sender_peer_node` (Team, Org) | Pass | Pass | Pass | Pass | Pass | Pass |
| `AGENT_INPUT_STATE` pending entry `sender_peer_node` (every stream) | Pass (writer `pendingSnapshot()`, readers named) | Pass | Pass | Pass | Pass | Pass |
| Stored raw traces after `message-sender-marks` | Pass (task packet → notice trace with the same content, ts, turn and identity; peer heading → `peerOwnerNode`; all else byte-identical) | Pass | Pass (both shapes) | Pass: the shape inventory comes from the two text owners; see N-5 for the fixture source | Pass (the runtime reads current shapes only) | Pass |

## Spine Inventory Verdict

| Spine ID | Scope | Readable? | Narrative Clear? | Facade Vs Owner? | Naming? | One Owner Per Node, In Order? | Off-Spine Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Delegation → packet (`present_as_notice`) → delivery (standalone / Team / Org) → `postAsNotice(post, message)` → AgentRun → forwarded → `showNotice` → notice frame + recorded notice | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| Peer owner → `remoteOwnerUserMessage` (`peer_owner`) → AgentRun → live (pending entry / `MEMBER_INPUT_MESSAGE`) → recorded `peerOwnerNode` → replay | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| Startup → runner → `message-sender-marks` (scan traces → classify by frozen matcher → backup → atomic rewrite → verify → delete backup) → runtime replay of current shapes only | Primary | Pass | Pass | Pass | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear? | Internals Stay Internal? | Bypass Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `postAsNotice(post, message)` (one owner of "publish the notice once forwarded") | Pass | Pass | Pass (every run kind passes its own post function) | Pass | — |
| Sealed migration area (`message-sender-marks`, `frozen/`) | Pass | Pass | Pass, provided it imports no current code (N-5) | Pass | — |

## Dependency Direction / Forbidden Shortcut Verdict

`Pass`. Principle 16: `Pass`. The migration's matcher must be its own frozen copy (S-6 says so; N-5 aligns the stale N-1 line).

## Interface Boundary Verdict

| Interface | Subject Clear? | Singular? | Identity Explicit? | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `postAsNotice(post: (message, postOptions) => Promise<…>, message)` | Pass | Pass | Pass | Low | Pass |
| Delivery `post(message, agentRunId, postOptions)` | Pass | Pass | Pass | Low | Pass |

Empty indirection check: `Pass`.

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked? | Decision Sound? | New Piece Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Present as notice (autobyteus-646) | Pass | Pass | N/A | Pass | — |
| Post options on the Team command path | Pass | Pass | N/A | Pass | — |
| App data migration runner, registry and `frozen/` layer | Pass | Pass | Pass (a new registered migration) | Pass | — |

## Subsystem / Capability-Area Allocation Verdict

`Pass` (server: input, delivery, memory, adapter, contracts, app-data migration; web: rows).

## Reusable Owned Structures Verdict

`Pass`.

## Shared Structure Tightness Verdict

`Pass`. `peerOwnerNode` and `sender_peer_node` have one meaning each. Derived consumers are listed, including the pending entry and its two readers.

## File Responsibility Mapping Verdict

`Pass`.

## Subsystem / Folder / File Placement Verdict

`Pass` (`app-data-migrations/migrations/message-sender-marks/`, at the end of the registry and of `released-migration-order.json`).

## Removal / Decommission Completeness Verdict

| Item | Named? | Replacement Clear? | Scope Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The delegation key and its helpers; the adapter's delegation branch | Pass | Pass (`present_as_notice`) | Pass | Pass | — |
| SR-001's read-time rules | Pass | Pass (the migration) | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Old `user` traces that are packets or peer headings | No: converted once by the migration; the runtime has no recognizer (AC-004 checks it) | Pass | Pass | — |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Evidence Sufficient? | Choice Proportionate? | Migration Safety | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Stored raw traces (agents, Team and Org members) | A one-time registered migration; per-file backup removed automatically after the file verifies; restore and retry on failure (DEC-002, the founder) | Pass | Pass: the backup's basis is the founder's approved contract (§5, §7) | Pass, with N-3 (retry and leftover backups) and N-4 (dispositions) | Pass | Cost measured on a synthetic data root (§9) |

## Change / Refactor Safety Verdict

`Pass`.

## Example Adequacy Verdict

`Pass` (the walks table covers each run kind, live and read back).

## Material Premise Validation (Only When Needed)

### `MP-001` — A peer node's owner posts into a standalone run on this node, while this node's person watches it

- Round 1: `Reachable`; it drove AR-003.
- Round 2: the pending entry now carries `sender_peer_node` (S-7), and the walks table covers the standalone live path. Resolved.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass`

## Findings

### Prior Finding Resolution

| Finding | Round 1 | Round 2 status | Evidence |
| --- | --- | --- | --- |
| AR-001 (Requirement Gap) | The read-time rule conflicted with the migration guideline | Resolved | The founder chose option (a) (DEC-002, quoted). REQ-004 and AC-004 rewritten. S-6 is a registered, sealed migration, and the runtime keeps no old-shape rule |
| AR-002 (Design Impact) | No observer could reach Team/Org members | Resolved | S-2: `postAsNotice(post, message)`; the delivery's `post` gains `postOptions`, routed through `executeAgentCommand` `post_message`; walks for local and remote packets and Org-hosted Teams |
| AR-003 (Design Impact) | The peer owner showed as "You" live on standalone runs | Resolved | S-7: `sender_peer_node` on the pending entry, written at admission, read by `upsertPendingUserMessage` and the Team/Org handler |

No new blocking findings.

## Classification

None (Pass).

## Recommended Recipient

Implementation Engineer (`/implementation_engineer`); the Solution Designer is informed.

## Residual Risks

Non-blocking; for implementation:

- **N-2 (kept):** the usage-limit switch adopting `postAsNotice` keeps its exact `message_id`, `turn_id` and suppression key. A spec names it.
- **N-3, retry and leftover backups (§7):** the atomic per-file writer stays the commit.
  - A retry recognizes already-current files: a converted trace is no longer `user`, and a peer trace that already has `peerOwnerNode` is skipped. It re-derives only the remaining ones.
  - A backup left by an interrupted attempt is never restored over a current file. It is replaced or removed, and the folder is removed when the migration completes.
  - No journal.
- **N-4, dispositions (§6):** separate a file that cannot be parsed or read from a failed write.
  - Preserve an unparseable or malformed trace file byte-identical and count it as skipped (`SUCCEEDED_WITH_WARNINGS`), so one bad file does not make the migration fail at every start.
  - Only a failed rewrite or a failed verification is `FAILED` (restore, then retry).
  - Answer checklist item 4 in the notes.
- **N-5, frozen sources:** the matcher is the migration's own frozen copy of the two generated shapes (S-6). The design's N-1 line ("built from the real `buildTaskWorkText` and `remoteOwnerUserMessage`") must not mean importing them, in the migration or its specs.
  - Generate the full-shape samples once from today's builders and check them in as frozen fixtures, for the header and for the peer heading.
  - Keep the near-miss case: a person's own message that quotes the header stays `user`.
- **N-6, coverage:** scan active and archived raw-trace files of standalone runs and of Team and Org members. Place the migration last in the registry and in `released-migration-order.json`. It runs before any runtime access.
- **Editorial:** the design spec still says "the data migration guideline (no migration: read-time rule)" (Basis, line 6), "replay with the read-time rules" (Size) and "a read-time interpretation of stored data" (Risk). Update them to the migration on the next touch.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-001 resolved by S-7)
- Notes: AR-001 is resolved by the founder's decision: a sealed, registered migration, with each backup removed automatically after its file verifies. AR-002 is resolved: the post options travel the command path to Team and Org members. AR-003 is resolved: the pending entry carries the peer owner. N-2…N-6 and the editorial wording go to implementation.
