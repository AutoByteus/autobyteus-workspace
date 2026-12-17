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

### ARCH-REV-003: SR-008 reviewed; Fail (AR-005)

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/android-dictation-no-speech-876/tickets/in-progress/android-dictation-no-speech-876/design-review-report.md`
- Review round and trigger: round 3, the Solution Designer's request after CRR-002 (Design Impact: F-876-01, F-876-02). Design at `ef8f42fbf5`.
- Triggering role, report path, and finding IDs: Solution Designer; `code-review-report.md` CRR-002 (F-876-01, F-876-02).
- Relevant solution revision IDs: SR-005 to SR-008 (SR-008 is the design change).
- Prior authoritative decision: Pass (ARCH-REV-002).
- Current authoritative decision: Fail (Design Impact).
- What changed in the design:
  - `SpeechActivity` (Silero VAD v6, adapted from faster-whisper 1.2.1) decides speech presence for both backends. The model hears the span with 1 s margins; the repetition check is the only rule on the model's output.
  - `Backend.warm_up()` bypasses the rule.
  - DS-006: the stamp holds the requirements' sha256, and `bootstrap` refreshes the venv under `.venv.lock`. The launchers delegate to it.
  - X `install` runs `prepare` on a version mismatch.
  - The third-party notice.
- What I checked against the code:
  - R `prepare_guard.py`, both launchers, `build-runtime.sh` and its test, the backends, service, worker and server, and the local import graph;
  - X `overlay`, `prepare`, `stop` and `install`, and the implementation diff;
  - W `extension-manager.ts` and `server-part-host.ts`;
  - faster-whisper 1.2.1's model hash and license;
  - huggingface_hub's handling of existing files.
- Holds: the rule and its owner, the warm-up bypass, DS-006's lock order and hash semantics, and the Update through `prepare` with 853's lock and lifeline. The model is kept, and every failure is recoverable.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Resolved | Still resolved (strengthened: the Update now refreshes the venv too) | SR-008 | DS-005, DS-006; X `index.mjs:117-138, 483-491` |
| AR-002 | Resolved | Still resolved (W unchanged by SR-008) | — | carried |

- New finding IDs:
  - AR-005 (Medium, category 9): the runtime archive ships the adapted Silero code and model without their MIT notice. The notice file stays in the repository, and "or the existing notice file" names nothing on `release/0.4`.
  - L-001 (Low, category 7): `install` has no signal for `prepare(ctx, signal)`.
  - L-002 (Low, category 10): the worker's warm-up row, `write_warm_up_clip` not listed for removal, and where the ONNX session loads.
  - L-003 (Low, category 6): the "server → backends forbidden" rule contradicts `transcription_server.py:18,174`.
- Material premise: MP-003 (the archive is distributed): Reachable through REQ-007 and AC-008.
- Material classification changes: none (Medium / High).
- Score change: 10 → 9.7 (Owner-To-File 10 → 8; Dependency Graph, Interface Boundaries, and Removal And Legacy 10 → 9.5).
- Recommended recipient: `/solution_designer` (Design Impact).
- Remaining risks or uncertainty:
  - Linux faster-whisper on the runner (DEC-003);
  - an Update killed mid-unpack now fails the import until the Update is retried;
  - the constants are tuned on whisper-small and Silero v6.
