# Architecture Review Revision Record: autobyteus-853

The latest `design-review-report.md` remains authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / the Solution Designer's review request | SR-004 | N/A | Fail (Design Impact) | 9.6; 8 (Data Contract, Design Walk) | AR-001, AR-002, L-001 |
| ARCH-REV-002 | 2 / re-review of SR-005 | SR-005 | Fail | Fail (Design Impact) | 9.8; 8 (Design Walk) | AR-001, AR-002, L-001 resolved; AR-003 new |
| ARCH-REV-003 | 3 / re-review of SR-005 at 7df22694b2 | SR-005 | Fail | Fail (Design Impact) | 9.8; 8 (Design Walk) | AR-003 resolved; AR-004 new |
| ARCH-REV-004 | 4 / the single complete request (SR-006, UI revision 3) at 2c4fbd6f4b | SR-005, SR-006 | Fail | Pass | 10; 10 | AR-004 resolved |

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

### ARCH-REV-003: AR-003 resolved; the `prepare.lock` identity rule

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/voice-input-transcription-853/tickets/in-progress/voice-input-transcription-853/design-review-report.md`
- Review round and trigger: round 3, the Solution Designer's re-review request for SR-005 at `7df22694b2`.
- Triggering role, report path, and finding IDs: Solution Designer; ARCH-REV-002 AR-003.
- Relevant solution revision IDs: SR-005.
- Prior authoritative decision: Fail (ARCH-REV-002).
- Current authoritative decision: Fail, Design Impact.
- What changed: AR-003 is resolved by two named tokens (the work token, and the server handle as the current server life). SR-005 also added `prepare.lock` for the killed-node residual from ARCH-REV-002. Its kill rule trusts a recorded process id (AR-004).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-003 | Open (Medium) | Resolved | SR-005, `7df22694b2` | design-spec.md:318-320, 398-418; data-contract.md:249; design walk MP-006 row; test row :803 |

- New or remaining finding IDs: AR-004 (Medium, Design Walk). A stale `prepare.lock` (left by a killed node) holds an id that the OS can reuse: quickly on win32, or after a restart. "Alive" then names another program, and the tree kill (`kill(-pgid)` / `taskkill /T /F`) ends it (MP-007). New, so not recurring.
- Material classification changes: ARCH-REV-002's residual said no supported path reaches a killed node during preparation. Corrected: the design's "A killed node" row makes it supported (MP-007).
- Score change: stays 9.8. Design Walk stays 8 (AR-003 resolved, AR-004 new); all other categories 10.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: `postMessage('*')` for `nodeName`; the Chinese `ready-here` sample; and round 1's residual risks.

### ARCH-REV-004: AR-004 resolved; SR-006 and the final UI checked; Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/voice-input-transcription-853/tickets/in-progress/voice-input-transcription-853/design-review-report.md`
- Review round and trigger: round 4, the single complete request after the UI was finalized (head `2c4fbd6f4b`). An earlier request at `181f3e1c17` was paused on the founder's instruction ("only send out the review request until the UI is completely finalized") and got no verdict.
- Triggering role, report path, and finding IDs: Solution Designer; ARCH-REV-003 AR-004.
- Relevant solution revision IDs: SR-005, SR-006.
- Prior authoritative decision: Fail (ARCH-REV-003).
- Current authoritative decision: Pass.
- What changed:
  - AR-004 is fixed with option (a): `prepare_guard.py` holds an OS file lock over the whole `prepare`, `pip` included, and has a stdin lifeline. A second guard waits for the lock, and nothing is killed by a recorded id.
  - SR-006's rename (`built-in`, `builtIn`) is mechanical.
  - UI revision 3 (the "Transcription provider" dropdown; `e5445b76`, `personal` `e96a787f`) matches C-1, C-4 and C-5.
  - SR-005's `nodeName` is fully withdrawn.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-004 | Open (Medium) | Resolved | SR-005, `98cdac2cca` | design-spec.md:427-441, :804-811, :973; data-contract.md:139-144 (C-2b) |

- New or remaining finding IDs: none.
- Material classification changes: none.
- Score change: 9.8 → 10 (Design Walk 8 → 10).
- Recommended recipient: the Solution Designer. The founder's approval of the design is pending, and implementation waits for it.
- Remaining risks or uncertainty:
  - implementation notes: the `msvcrt.locking` waiting loop, and the bootstrap running only inside the guard;
  - the requirements prose still says "on this computer";
  - round 1's residual risks.
