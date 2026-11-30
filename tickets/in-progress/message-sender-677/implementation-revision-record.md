# Implementation Revision Record — message-sender-677 (autobyteus-677)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | `/architecture_reviewer`, `design-review-report.md`, ARCH-REV-002 (Pass) | N/A (notes N-2 … N-6 applied) | `Initial Baseline` | SR-001, SR-002, SR-003; ARCH-REV-001, ARCH-REV-002 | Implementation complete; next `/code_reviewer` |
| IR-002 | `/code_reviewer`, `code-review-report.md` "Round 2 Failure-Origin Finding", CRR-002 (API/E2E F-1) | CR-001 | `Local Fix` | CRR-001, CRR-002; API/E2E round 1 | Fixed; next `/code_reviewer` (targeted delta review) |

## Revision Entries

### IR-001 — Who wrote each message: notices, peer owners and a one-time migration

- Triggering role, report path, and round: `/architecture_reviewer`, `design-review-report.md`, round 2 (ARCH-REV-002, Pass).
- Triggering finding IDs: N/A. The non-blocking notes N-2 … N-6 are applied (see the handoff).
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: S-1 … S-7, W-1 and W-2 implemented. Specs, the built-server E2E (4/4), the rendered probe (4/4) and the full suites pass.
- Related solution revision IDs: SR-001, SR-002, SR-003.
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002.
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline is recorded: the initial implementation handoff.
- Approved behavior or requirement IDs affected: REQ-001 … REQ-005; AC-001 … AC-005.
- Implementation delta: as `implementation-handoff.md` "Reviewed Behavior Implementation Trace".
  - Commits: `31475fac2b`, `9b1991be88`, `2364d6ca8f`, `15cf083fe1`, `03f263d9d4`, `67f9349d08`, and the IR-001 tail (ticket files and evidence).
  - Choices for review, in the handoff's Deviations:
    - `postAsNotice` takes the target run's publisher;
    - Team and Org notices carry `sender_id`;
    - peer runs keep their rows (`peerRun`);
    - the released-order file is left to the release;
    - the Org direct-agent path follows S-4.
- Changed files or areas: server (agent-execution input and services, collaboration events and deliveries, memory recording, replay, app-data migration); `autobyteus-ts` (peer owner metadata, the raw trace model, native ingestion); contracts (agent-presentation, team-stream, collaboration-stream dist); web (rows, stream adapters, read-back, browse, notice label, demo); docs.
- Local validation and result: IMP-01 … IMP-07 (the handoff's Checks Run).
- Next recipient or routing: `/code_reviewer` (Large / High).
- Remaining limitations or risks:
  - the live Team/Org notice frame is proven by unit specs only;
  - cold-cache migration cost was not measured;
  - FU-001: earlier trace pages show no notices.

### IR-002 — CR-001: no `peerOwnerNode: null` for this node's person

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` "Round 2 Failure-Origin Finding" (CRR-002), from API/E2E round 1 F-1.
- Triggering finding IDs: CR-001.
- Classification: `Local Fix`.
- Prior authoritative result: IR-001. Native ingestion passed `peerOwnerNode: null` in `ingestUserMessage`'s options for a message from this node's own person, where its siblings are absent. The golden event-sequence snapshots of `autobyteus-ts` (integration) failed 12/12. Stored traces were not affected: `peer_owner_node` is written only when set.
- Current authoritative result: `peerOwnerNode: readPeerOwnerNode(original.metadata) ?? undefined`, absent like `messageId` and `dedupeKey`. The golden snapshots pass unchanged.
- Related solution revision IDs: N/A.
- Related architecture-review revision IDs: N/A.
- Related code-review revision IDs: CRR-001, CRR-002.
- Related API/E2E revision IDs: API/E2E round 1 on IR-001 (`ddfbcdad91`).
- Related delivery revision IDs: N/A.
- Why this implementation revision is recorded: a Local Fix.
- Approved behavior or requirement IDs affected: S-5 (unchanged intent: absent for this node's person).
- Implementation delta:
  - `autobyteus-ts/src/agent/input-processor/memory-ingest-input-processor.ts` (one line and its comment);
  - `autobyteus-ts/tests/unit/agent/input-processor/memory-ingest-input-processor.test.ts`: the two exact expectations that IR-001 had changed to include `peerOwnerNode: null` are restored to their base form. They now fail on a stray `null`.
- Changed files or areas: as above.
- Local validation and result (IMP-08):
  - before the fix, the golden test failed 12/12 (`"peerOwnerNode": null`);
  - after it, all of `pnpm -C autobyteus-ts test` (unit and integration) passes: 403 files, 2511 tests;
  - `tsc` exit 0.
  - The IR-001 gap (IMP-03 ran only `tests/unit` of `autobyteus-ts`) is closed by running the whole suite.
- Next recipient or routing: `/code_reviewer`, a targeted delta review.
- Remaining limitations or risks: none new.
