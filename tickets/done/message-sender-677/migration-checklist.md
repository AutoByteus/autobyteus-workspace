# `20261130_message_sender_marks`: data migration guideline §2 (autobyteus-677 S-6)

The implementation's answers to `autobyteus-server-ts/docs/design/data_migration_guideline.md` §2, as the design asked
(S-6, N-3 … N-6). Code: `autobyteus-server-ts/src/app-data-migrations/migrations/message-sender-marks/`. Tests:
`tests/app-data-migrations/message-sender-marks/` and `tests/e2e/agent-collaboration/message-sender-built-server.e2e.test.ts`
(MS-E2E-004).

1. **Need.** A change of meaning: a stored `user` trace holding a delegation's work packet, or another node's owner's
   message, says "the person wrote this", which is false. The runtime now records such inputs as a notice and as a
   `user` trace with `peer_owner_node`. Without the migration, a reader rule would be needed to recognize the old texts
   (rejected by the founder's DEC-002 in favour of a one-time migration). No tolerant reader can absorb it: the fact
   ("not the person's") is only in the old text's shape.
2. **Availability.** Display only. Opening the application, new work and recovery do not depend on it. A run whose file
   is not converted (failed, unparseable, or the migration not run) shows its old rows, as today. It holds back no
   capability, and startup does not wait on history beyond the one pass (§9 below).
3. **Source and target (shape inventory).** Read from every released build of the two text owners (git tags v1.4.91 …
   v1.5.15-beta.4; `released-sender-shapes.ts` lists them):
   - packet header, v1.4.91 … v1.4.99: `Task delegator address:` / `Task delegator AgentRun ID:` / `` / `Description:`;
   - packet header, v1.5.5 on: three sender lines (address and run id; run id; run id on a node, from v1.5.8), each with
     its released reply line (the node reply in two forms: up to v1.5.14-beta.2, and from v1.5.14-beta.7), then `` and,
     for a saved Task from v1.5.9-beta.9, the two Task lines, then `Description:`;
   - peer heading, v1.5.9-beta.3 on: `From the owner of node "<name>":` and a blank line (one shape);
   - the record shapes: native (`LLMUserMessageReadyEvent`, empty `media`, `rt_<ms>` ids that can repeat) and external
     (`AgentRun.postUserMessage`, no `media`); an agent-to-agent delivery carries `sender_id`.

   Fixtures: `fixtures/*.jsonl`, generated once by the released recorders from inputs with their released metadata (the
   README says how), covering every listed header and both record shapes, the person's own message, a near miss and a
   delivery. The founder's data was not read. Target: the current recorders' shapes (a `system_task_notification` trace
   from `system.task_delegation` keeping id, ts, turn, seq, content, source event and message id; a `user` trace with
   `peer_owner_node`).
4. **Disposition.**
   - converted: a file with at least one released packet or heading;
   - already current: no released shape left (a converted packet is no longer `user`; a marked heading has
     `peer_owner_node`), so a retry and a second start change nothing;
   - excluded: Memory Sync's `memory/imports/` (the other node converts and syncs its own runs); a `user` trace with a
     released header but `sender_id`, file attachments or media is not a packet and stays (`isPacketTrace`);
   - unparseable (N-4): a file with a line that is not a JSON object is left byte-identical and counted
     (`SUCCEEDED_WITH_WARNINGS`), so one damaged file never fails every start;
   - failed: only a failed rewrite or a re-read that differs from what was written; the original is restored from its
     copy and the attempt is `FAILED` (the next start retries). The aggregate status says what the attempt did; it is
     not an admission rule: no reader checks it.
5. **Commit and retry.** The commit is the per-file atomic writer (a temporary file in the same folder, `fsync`ed,
   renamed over the original). The per-file copy is the founder's rule (DEC-002): written before the rewrite, deleted
   once the re-read matches; restored only when this attempt's rewrite or re-read fails. A copy left by an interrupted
   attempt is never restored over a current file: a retry re-converts an unconverted file (its copy is replaced) and
   skips a converted one; `app-data-migration-backups/<id>/` (and the shared folder, left empty) is removed when the
   attempt completes (N-3). A leftover temporary file goes when its file is scanned. No journal, no hash.
6. **Current-only boundary.** The runtime holds no old-shape rule; replay reads current traces only. The migration's
   matchers and the current sender id are frozen inside its folder; it imports only node APIs and `domain/` (the
   boundary test passes). It is appended last; its date (20261130) is after the newest released entry. Earlier
   migrations, every one classified in `message-sender-marks-predecessors.ts` (a registry test fails on a missing one):
   - **readers** of a run's first `user` trace (its history summary): `20260521_run_history_index_v2`,
     `20260521_team_run_history_index_v2`, `20260814_team_run_execution_tree_v1`,
     `20260905_agent_org_history_first_message_summary_v1`. They are this migration's prerequisites: it converts only
     after they have finished, so none meets a converted packet, and no follow-up is needed;
   - **relocators**: move, rename or rewrite other fields of trace files under `memory/` (raw-trace layout and name,
     member folders, delegated runs' and Org units' own folders, attachment links). This migration scans every
     `raw_traces*.jsonl` at any depth by content, so one that finishes late moves converted lines;
   - **writers** of the converted shape: none (no earlier migration writes a `user` trace);
   - the rest touch no trace.

   `released-migration-order.json` is not edited by hand: the release script records it (guideline §4, the order test).
7. **Cost (§9).** IMP-05 on a synthetic data root the size of the founder's (autobyteus-500's measure: 7,514 trace files,
   8.6 GB, largest 42 MB), with 440 files to convert: first conversion 21.6 s, a retry with every file current 15.3 s
   (warm cache; cold not measured). Passes: every file one full read and a byte pre-check; a candidate file one parse;
   a converted file one copy (write, `fsync`, rename), one rewrite (write, `fsync`, rename), one re-read and one delete.
   After a terminal record the runner skips it; startup and new work never audit traces.
8. **References.** None cross a package boundary: trace lines keep their ids; archive manifests count records and ids,
   which do not change.
9. **Evidence.** Migration specs (7): every place and shape, a retry, leftovers of an interrupted attempt, an
   unparseable file, an injected write error (restored, retried) and a torn re-read, the registry placement and
   classification. MS-E2E-004: a stored run on a built node converts at startup, the next startup changes nothing.
   Unverified: cold-cache cost; real user data (never used).
10. **Lessons.** Read `delegated-run-own-attachment-links` (raw-trace scan, per-file copy, byte pre-check), the 461
    follow-up pattern and the guideline's mistakes (CR-461-048 order, CR-461-074 late predecessors: answered by
    prerequisites and a location-free scan). Independent review: code review (Large / High).
