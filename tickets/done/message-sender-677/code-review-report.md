# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (REQ-001…005, AC-001…005; DEC-002 is the founder's one-time migration)
- Design Spec Reviewed As Context: `design-spec.md` (SR-003: S-1…S-7, W-1, W-2, walks)
- Design Review Report: `design-review-report.md` (ARCH-REV-002 Pass; N-2…N-6). It is untracked and was left as found.
- Implementation Handoff / Revision Record / Migration Checklist: IR-001; `migration-checklist.md` (guideline §2)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-003`. Round 3 is a `Targeted Delta` review of IR-002 (`ff9d725104`), the fix for CR-001.
- Round 2 (`CRR-002`) was the `API/E2E Failure-Origin Review` of API-REV-001 F-1:
  - code tested: `4e8f1d9fbf`;
  - API/E2E's commits: `f05efb973a`, `ddfbcdad91`.

  Round 1 below stays as recorded.
- Previous: `CRR-002`
- Current Review Round: `3`
- Review Scope: `Full Review` of `a6fbab07eb..4e8f1d9fbf` (code `31475fac2b`…`67f9349d08`)
- Trigger: implementation engineer, IR-001, Large / High

## Routing Classification Review

Large / High: a startup migration rewrites users' stored traces, plus contract additions across three packages. `Implementation Review`. Confirmed.

## Review Scope

- **Read:**
  - the migration (`message-sender-marks-app-data-migration.ts`, `-trace-conversion.ts`, `-trace-files.ts`, `released-sender-shapes.ts`, `-predecessors.ts`), its registry entry, and where startup runs it (`server-runtime.ts`: app-data migrations finish before `buildStudioServer`, so no run can append meanwhile);
  - `post-as-notice.ts`, `team-run-message-delivery.ts`, `standalone-root-message-delivery.ts`, the usage-limit switch (N-2);
  - `run-agent-access.remoteOwnerUserMessage` (the only writer of `peer_owner`, from the authenticated peer's node name);
  - `peer-owner-metadata.ts` and its readers (the memory recorders, admission state, member input builders);
  - the web `UserMessage.vue`, `AgentEventMonitor.vue`, `AgentConversationFeed.vue`, `EventMonitorLatestRow.vue`, `teamStreamDtoAdapters.ts` and `SystemTaskNotificationSegment.vue`.
- **Re-run by me at `4e8f1d9fbf`:**
  - server: `app-data-migrations`, `agent-execution`, `remote-collaboration`, `run-events`, `agent-team-execution` and the recording spec; 260 files and 2,435 tests passed (6 skipped);
  - autobyteus-ts: 5 files and 32 tests passed;
  - web: conversation, agent workspace, streaming, hydration and demo; 73 files and 612 tests passed.
- **Excluded:** the built-server E2E, the two-node and migration startup runs, the founder-size cost run and the rendered probe (IMP-04…IMP-07 used).

## Upstream Behavior And Production-Path Basis Confirmation

Behavior-basis status: `Confirmed`.

| Behavior | Status | Evidence |
| --- | --- | --- |
| REQ-002 (a delegation packet is a "New task" notice, live and read back, every run kind) | Confirmed | `buildTaskAssigneeWorkPacket` is tagged present-as-notice from `system.task_delegation`. `postAsNotice` posts through the run's own input path (standalone `postUserMessage`; members through `executeAgentCommand post_message` with post options) and publishes the notice once forwarded. The recorder records it as a notice; the model's input is unchanged. The delegation-only key and its adapter branch are deleted |
| REQ-003 (a peer owner's message is "Owner of node <name>") | Confirmed | `peer_owner { node_name }` is set only by `remoteOwnerUserMessage`, from the authenticated `RemoteOwner`. It is carried as `peerOwnerNode` on the user trace, replay, pending entries (`sender_peer_node`) and member input. The web shows the localized label with the default icon, and never this node's picture |
| REQ-001 (the picture and "You" only for this node's person) | Confirmed for runs of this node | Peer runs follow 674's rule (W-2, deviation 3); see FU-002 |
| REQ-004 (the one-time migration) | Confirmed | See "Migration safety" below |
| REQ-005 (674's privacy) | Confirmed | No picture address enters a request, frame, memory or journal (IMP-07: 674's PA-E2E-002 passes) |

### Migration safety (S-6)

- **Startup order:** registered last, with the four first-user-trace readers as prerequisites and every other predecessor classified. It runs before the server builds runs (`server-runtime.ts`), and a failed attempt warns and retries at the next start.
- **Scope:** every `raw_traces*.jsonl` under `memory/`. It skips `imports/` (Memory Sync's mirror), dot entries and the run folders that hold no traces (`context_files`, `work_journal`).
- **Matching:** frozen copies of every released task-header shape (v1.4.91…, v1.5.5…, the node reply variants, Task lines) and of the one peer heading. It matches only a whole header, a `user` trace with no `sender_id`, attachments or media. A near miss stays the person's own message.
- **Conversion:** untouched lines are returned as the same string. Only matched lines are re-serialized, keeping key order and the same id, ts, turn and content. A converted trace is no longer recognized, so a retry finds the file current (idempotent).
- **Per file:**
  1. a byte copy into `app-data-migration-backups/<id>/`, written atomically;
  2. an atomic rewrite (a temporary file, `fsync`, `rename`);
  3. a re-read that must equal what was written;
  4. the copy deleted.

  A failure restores from the copy, checked byte for byte, before the copy is deleted. Only a copy whose restore failed is kept, and then the backup folder stays. When nothing is kept, the backup folder (and the shared one, if empty) is removed. A stale temporary file is removed first.
- **Unparseable files:** a line that is not a JSON object leaves the whole file exactly as it is, counted, with up to 20 examples in a warning.
- **Cost:** a byte pre-check (`SENDER_SHAPE_MARKERS`) means most files are never decoded. On a founder-size root (7,514 files, 8.6 GB, largest file 42 MB) the first run took 21.6 s and a retry 15.3 s (IMP-05).

## Supported Product Scenario And Reachability Gate

| ID | Scenario | Validity | Use |
| --- | --- | --- | --- |
| S-1 | A delegation to a standalone agent, a Team or an Org member, live and after a reload, desktop and phone | Supported Normal | Use |
| S-2 | Another node's owner posts into a run here | Supported Normal | Use |
| S-3 | The founder's data root starts on this build (the migration) | Supported Normal | Use |
| S-4 | Viewing a run another node runs (a peer run) | Supported Normal | Investigate |

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | In a peer run, that node's owner's own messages still read "You". Only this window's messages are really "You" | Follow-up (FU-002) | It predates this change. The design's W-2 scopes the rule to runs of this node and leaves peer runs on 674's rule, and deviation 3 follows it. Fixing it needs a way to recognize this node's own posts robustly (node names need not be unique) |
| C-2 | The conversion decodes a candidate file as UTF-8. An invalid byte sequence on an untouched line would be re-encoded as U+FFFD, so those bytes would change | Reject (note) | Node's writers never produce invalid UTF-8. A crash-truncated line is invalid JSON, so that file is left untouched. Cheap hardening if ever wanted: treat a file whose bytes do not survive `Buffer.from(text)` as unparseable |
| C-3 | The migration reads each candidate file whole | Reject (note) | The largest measured file is 42 MB. A file of several hundred MB would cost memory once, at startup |
| C-4 | A typed message that reproduces a released header exactly, or starts with `From the owner of node "X":\n\n`, would be converted | Reject | Contrived: the full multi-line header and its exact reply line are required |
| C-5 | Deviations 1, 2, 4 and 5 | Pass, deviation recorded, reason holds | 1: the observer has no run, so the publisher is passed in, and the options builder is shared with the usage-limit switch. 2: an optional `sender_id` on Team and Org system notices (the contract dist was rebuilt, and `check:contract-dist` passes); other platform notices gain live labels too. 4: the release script records the order. 5: the Org direct-agent path follows S-4 |

## Structural / Design Checks

All pass:
- one notice helper for delegations and the usage-limit switch;
- one owner of the peer mark (writer and reader);
- the migration in its own folder with frozen shapes and a classified-predecessors file;
- the delegation key, its adapter branch and its helpers removed;
- every changed source file under the size limit;
- the specs red on the base (IMP-02).

## Legacy / Compatibility

Pass. The migration replaces any read-time rule (no recognizer in the runtime: AR-001), and the contract fields are optional additions as built (rule 9).

## Docs-Impact Verdict

Yes, done in the change: `agent_execution_architecture.md`, `agent_management.md`, design case 35, and `migration-checklist.md`.

## Review Scorecard

- Overall: 9.4 / 10; every category ≥ 9.3.

## Round 2 Failure-Origin Finding (CRR-002)

### CR-001 (F-1): autobyteus-ts's golden event-sequence snapshots are red: an ordinary message's ingest options gained `peerOwnerNode: null`

- **Severity:** Low for users (the stored trace writes `peer_owner_node` only when it is set, and API/E2E's upgrade E2E shows a person's lines byte-identical). But a repository suite is red: `autobyteus-ts/tests/integration/agent/agent-loop-event-sequence.test.ts` fails 12/12 on the branch and passes 12/12 on the base `a6fbab07eb`.
- **Where:** `autobyteus-ts/src/agent/input-processor/memory-ingest-input-processor.ts:56-61`. The `identity` object passes `peerOwnerNode: readPeerOwnerNode(original.metadata)`, which is `null` for this node's person. Its siblings `messageId` and `dedupeKey` are `undefined` when absent, and the snapshot serialization drops undefined keys, so the options were `{}` and are now `{ "peerOwnerNode": null }`.
- **Origin:** implementation, `Local Fix`. The intended contract ("absent for this node's person", as on the trace and the `RawTraceItem` option) is unchanged, so the goldens should not change.
- **Required action:**
  - `peerOwnerNode: readPeerOwnerNode(original.metadata) ?? undefined`, like its siblings;
  - the golden file is green again unchanged;
  - run `pnpm -C autobyteus-ts test` (unit and integration) and record it.
- **Review gap I own:** CRR-001 re-ran only 32 autobyteus-ts unit tests, and IMP-03 ran only `tests/unit`. For a touched package, its whole `test` script (integration included) must run.
- **Evidence:** `evidence/api-e2e/API-004-suites/F-1-*.txt`.
- **Not affected:** every acceptance criterion is proven by API/E2E. That includes AC-004 on data written by the released base build, in place, with the read-only failure and the retry (UP-001, UP-002), plus the rendered probe 7/7.

## Round 3 Targeted Delta Review (CRR-003): IR-002

- **Delta read:** `ff9d725104`.
  - `memory-ingest-input-processor.ts`: `peerOwnerNode: readPeerOwnerNode(original.metadata) ?? undefined`, absent like its siblings.
  - The unit spec's two exact expectations are back to their base form, so a stray `null` fails them (`toHaveBeenCalledWith` treats an `undefined` key as absent, but not a `null`). Rule 11: the IR-001 edits that pinned the defect are reverted, not loosened.
  - The goldens are unchanged.
- **Sweep:** the other `?? null` peer fields in the diff (`sender_peer_node` on member input, GraphQL `peerOwnerNode`, replay) are declared nullable wire or DTO fields with their own tests, not optional options pinned by snapshots. No other instance of CR-001.
- **Re-run by me at `ff9d725104`:** the whole `pnpm -C autobyteus-ts test`, with my normal environment, where a local LM Studio is reachable.
  - 404 files passed and 4 failed; all 4 are live LM Studio integration tests. The implementer's `env -i` run skipped them.
  - On the base `a6fbab07eb` (a throwaway worktree, now removed), 3 of them fail identically: `agent-dual-flow` (the model wrote no file in 20 s), `lmstudio-single-agent-run-bash-flow` (macOS `/private/var` realpath) and `memory-tool-call-flow` (a 20 s timeout). They are environment and model conditions, unrelated to this change.
  - The fourth, `lmstudio-llm` "should emit tool calls", timed out at 120 s under the full parallel run. Re-run alone on the branch it passes, together with the goldens (12/12) and the unit spec: 3 files, 24 tests passed.
- **Evidence:** `evidence/code-review/CRR-003/`.
- **Result:** CR-001 resolved. No new findings.

## Findings

Round 1: none. Round 2: CR-001 (above). Round 3: CR-001 resolved; none new.

## Follow-ups

- FU-002 (added): peer-run labels for the run's own node's owner. FU-001 is the implementer's (notices on earlier trace pages).

## Recommended Recipient

Round 3: `/api_e2e_engineer` (re-run the autobyteus-ts suite; then the test-code review). Round 2 was `/implementation_engineer` (CR-001); round 1 was `/api_e2e_engineer`.

## Residual Risks

- C-2 and C-3 (notes).
- IMP-07: seven Org-root e2e tests fail identically on the base `a6fbab07eb` (a base condition).

## Latest Authoritative Result

- Review Decision: `Pass` (round 3, CRR-003: Targeted Delta of IR-002; CR-001 resolved)
- Review Entry Point: `Implementation Review`
- Score Summary: 9.4 / 10 (restored; cleanup completeness back to ≥ 9.3)
- Recommended Recipient: `/api_e2e_engineer`
- Round 2 result (CRR-002, superseded): `Fail`, CR-001, `Local Fix`, to `/implementation_engineer`.
- Round 1 result (CRR-001, superseded): `Pass`, `Implementation Review`, 9.4 / 10, to `/api_e2e_engineer`.
