# Architecture Review Revision Record: autobyteus-853

The latest `design-review-report.md` remains authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / the Solution Designer's review request | SR-004 | N/A | Fail (Design Impact) | 9.6; 8 (Data Contract, Design Walk) | AR-001, AR-002, L-001 |
| ARCH-REV-002 | 2 / re-review of SR-005 | SR-005 | Fail | Fail (Design Impact) | 9.8; 8 (Design Walk) | AR-001, AR-002, L-001 resolved; AR-003 new |

## Revision Entries

### ARCH-REV-001: Baseline; Provider's in-flight work and the server-stopped status row

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/voice-input-transcription-853/tickets/in-progress/voice-input-transcription-853/design-review-report.md`
- Review round and trigger: round 1, the Solution Designer's request for SR-004 (design-spec.md at `857d755d81`).
- Triggering role, report path, and finding IDs: Solution Designer; N/A.
- Relevant solution revision IDs: SR-004 (SR-005 announced, not yet reviewed).
- Prior authoritative decision: N/A.
- Current authoritative decision: Fail, Design Impact.
- What changed: baseline established. The runtime split is acyclic, the protocol is add-only, the C-7 carry-over is safe to interrupt (verified against 1.0.0's `readInstallation` and the node's `runUpdate`), and the web edges close no cycle.

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - AR-001 (Medium, Design Walk): the bring-up and the readiness check have no end on stop and no staleness rule (MP-001 to MP-004);
  - AR-002 (Medium, Data Contract): C-4 has no row for the server ending after `listening`;
  - L-001 (Low, Owner-To-File Mapping): two source ranges given for `speech_backends.py`.
- Material classification changes: none.
- Score change: baseline 9.6. Data Contract 8, Owner-To-File Mapping 9.5, Design Walk 8, all others 10.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: the URL rule checks names only at save time; mode 0600 has no effect on win32; the 4 s poll's cost; old nodes; SR-005 still to check.

### ARCH-REV-002: SR-005 re-review; the in-flight rule against C-5's same-choice rule

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/voice-input-transcription-853/tickets/in-progress/voice-input-transcription-853/design-review-report.md`
- Review round and trigger: round 2, the Solution Designer's re-review request for SR-005 (`9a7d48004d` findings, `83149eed88` UI revision 2; head `754f07fc44` updates only the links). UI spec revision 2, finalized at `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/voice-input-providers-853/ui-ux-spec.md` (design `4a890602`, `personal` `d4cbe723`, which only moves the file, verified).
- Triggering role, report path, and finding IDs: Solution Designer; ARCH-REV-001 AR-001, AR-002, L-001.
- Relevant solution revision IDs: SR-005.
- Prior authoritative decision: Fail (ARCH-REV-001).
- Current authoritative decision: Fail, Design Impact.
- What changed: the three findings were resolved and verified. UI revision 2 was checked against C-4, C-5 and the page bridge's code (`extensionPageBridge.ts:78`, `ExtensionPageFrame.vue:24-54`) and is consistent. The new in-flight rule conflicts with C-5's same-choice step (AR-003).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (Medium) | Resolved | SR-005, `9a7d48004d` | design-spec.md:316-327, 396-415; design walk rows MP-001 to MP-004 |
| AR-002 | Open (Medium) | Resolved | SR-005 | data-contract.md C-4 `server-stopped` row and recovery note; design-spec.md:320; ui-ux-spec.md rev. 2 TR-015 |
| L-001 | Open (Low) | Resolved | SR-005 | design-spec.md:516, :774; `v0.3.2:runtime/voice_input_worker.py:20-29, 92-106` |

- New or remaining finding IDs: AR-003 (Medium, Design Walk). The token advances "at every `setProvider`" and aborts the start in flight, against C-5's "changes nothing while the server is starting or listening". "Life token" (:320) and "work token" (:398) name one counter with two meanings, so a listening server's end report can be dropped (MP-006, Contract).
- Material classification changes: none.
- Score change: 9.6 → 9.8. Data Contract 8 → 10 (AR-002); Owner-To-File Mapping 9.5 → 10 (L-001); Design Walk stays 8 (AR-001 resolved, AR-003 new).
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty:
  - a detached `prepare` survives a killed node;
  - `nodeName` is sent by `postMessage('*')`, as the locale is;
  - the Chinese `ready-here` sample says "this computer";
  - plus round 1's residual risks.
