# Architecture Review Revision Record: autobyteus-876

The latest `design-review-report.md` remains authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / the Solution Designer's review request | SR-003 | N/A | Fail (Design Impact) | 9.5; 7 (Data Contract And Persisted Data, Design Walk) | AR-001, AR-002 |
| ARCH-REV-002 | 2 / re-review of SR-004 (e8700ab2cb) | SR-004 | Fail | Pass | 10; 10 | AR-001, AR-002 resolved |

## Revision Entries

### ARCH-REV-001: Baseline; the runtime transition for 2.0.x nodes, and the page's handling of a failure after start

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/android-dictation-no-speech-876/tickets/in-progress/android-dictation-no-speech-876/design-review-report.md`
- Review round and trigger: round 1, the Solution Designer's request for SR-003 (commit `4988ad581d`).
- Triggering role, report path, and finding IDs: Solution Designer; N/A.
- Relevant solution revision IDs: SR-003.
- Prior authoritative decision: N/A.
- Current authoritative decision: Fail, Design Impact.
- What changed: baseline established.
  - Verified the server-side rule against R `b017a89`: one owner (`Backend`), the removals, and the outcome values.
  - Found two High gaps at the edges, in X's runtime delivery and in W's page capture.

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - AR-001 (High, Data Contract And Persisted Data): Voice Input 2.0.x's `install` returns early and `start` trusts the recorded 0.4.0, so nodes already on 2.0.x keep the RMS gate. The founder's Mac is one of them (MP-001).
  - AR-002 (High, Design Walk): `shellVoiceCapture` handles `recordingFailed` only before start, so a silent take hangs the store. The finish path would also map it to the wrong text (MP-002).
- Material classification changes: none.
- Score change: baseline 9.5 (104/11). Data Contract 7, Design Walk 7, all others 10.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty:
  - faster-whisper is validated on a Linux runner; make sure one is available;
  - the signals are per 30 s window;
  - a device that sends zeros while working.

### ARCH-REV-002: AR-001 and AR-002 resolved; Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/android-dictation-no-speech-876/tickets/in-progress/android-dictation-no-speech-876/design-review-report.md`
- Review round and trigger: round 2, the Solution Designer's re-review request for SR-004 (commit `e8700ab2cb`).
- Triggering role, report path, and finding IDs: Solution Designer; ARCH-REV-001 AR-001, AR-002.
- Relevant solution revision IDs: SR-004.
- Prior authoritative decision: Fail (ARCH-REV-001).
- Current authoritative decision: Pass.
- What changed:
  - AR-001: DS-005 refreshes the runtime at Update through `overlay` + `publish` when the record's version differs. The persisted-data decision is written.
  - AR-002: the silent take ends as the existing `recordingEnded INTERRUPTED`, which the page handles in both states and older pages accept. REQ-003's text was revised in SR-004.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High) | Resolved | SR-004 | DS-005; the Persisted Data decision; X `index.mjs:78, 123-135, 409, 483-490`; W `extension-manager.ts:467-482` |
| AR-002 | Open (High) | Resolved (a different route than suggested; it holds) | SR-004 | `shellVoiceCapture.ts:59-65`; `voiceInputStore.ts:204-205, 222-293`; `shellBridge.ts:158-161`; `VoiceRecordingCoordinator.kt:77` |

- New or remaining finding IDs: none.
- Material classification changes: none.
- Score change: 9.5 → 10 (Data Contract And Persisted Data 7 → 10; Design Walk 7 → 10).
- Recommended recipient: `/implementation_engineer`, then an informational note to `/solution_designer`.
- Remaining risks or uncertainty:
  - faster-whisper and 45 s takes are checked on the Linux runner;
  - an Update killed during the local unpack can leave mixed modules, and retrying the Update recovers;
  - the design cases wait for the founder.
