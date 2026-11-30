# Architecture Review Revision Record — autobyteus-654

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (Large, High) | SR-001 | N/A | Fail (score 7.5) | AR-001 … AR-005 |
| ARCH-REV-002 | Round 2 / SR-002 (`0700a2ec90`) | SR-002 | Fail | Fail (score 8.5) | AR-001 … AR-005 resolved; AR-006 … AR-009 new |
| ARCH-REV-003 | Round 3 / SR-003 (`ef3805b278`) | SR-003 | Fail | Pass (score 9) | AR-006 … AR-009 resolved; N-2, N-3 non-blocking |

## Revision Entries

### ARCH-REV-001 — Initial review at the 9 bar: I1 predicate, K1 limits, H2–H4 transitions

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/small-followups-654/tickets/in-progress/small-followups-654/design-review-report.md`
- Review round and trigger: round 1; Solution Designer handoff 2026-11-30 (base `0fdf69b620`), at the user's 9/10 bar.
- Triggering role, report path, and finding IDs: Solution Designer; N/A.
- Relevant solution revision IDs: SR-001.
- Prior authoritative decision: N/A.
- Current authoritative decision: `Fail`, about 7.5.
- What baseline was established:
  - The drops O, J2 and N are verified.
  - The stored marker and the native preface share trace type and sender and differ only by `source_event`.
  - `read_file` has no `stat` today, and its binary rule is whole-file.
  - An invalid message on a ready Team stream is only logged today.
  - `agentRuntimeStatusState` has three Offline entry forms.
  - L6 also has a `typecheck-baseline.json` entry.

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - AR-001 (Design Impact, High): I1's read-back rule would hide the marker;
  - AR-002 (Design Impact, Medium): K1's output limit, binary rule, and byte-exact streaming;
  - AR-003 (Design Impact, Medium): H2–H4 transitions;
  - AR-004 (Design Impact, Low): L2's entry forms;
  - AR-005 (Design Impact, Low): L6's removal completeness.
- Material classification changes: None (`Large`/`High`).
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: the DEC-004 threshold; J1 on file systems reporting `ino` 0; M at large sizes; P waiting on the founder.

### ARCH-REV-002 — Round 2: SR-002 resolves AR-001 … AR-005; four narrow gaps remain

- Canonical design review report: same path (now round 2).
- Review round and trigger: round 2; SR-002, commit `0700a2ec90`, 2026-11-30.
- Triggering role, report path, and finding IDs: Solution Designer; N/A; AR-001 … AR-005.
- Relevant solution revision IDs: SR-002.
- Prior authoritative decision: `Fail` (7.5).
- Current authoritative decision: `Fail`, about 8.5.
- What baseline was established:
  - The preface tag (`platform-input-preface-metadata.ts:8`) is generic by contract. `autobyteus-ts` has no reference to `system.runtime_handover`.
  - `LiveStreamReconnectScheduler` has no call that retries without counting. Its first step is 1 s.
  - `teamStreamRecoveryStore.clear` happens only at the commit or the close.
  - `applyOfflineOrTerminalCleanup` is also called with Error after failed sends (`agentTeamRunStore.ts:348`, `localUserSubmission.ts:240`).

#### Prior Finding Resolution

| Finding | Status |
| --- | --- |
| AR-001 | Resolved (read side); ingest → AR-006 |
| AR-002 | Resolved; new edge → AR-007 |
| AR-003 | Resolved for H3; H2/H4 → AR-009 |
| AR-004 | Resolved for the live and snapshot paths; cleanup → AR-008 |
| AR-005 | Resolved |

- New or remaining finding IDs:
  - AR-006 (Design Impact, Medium): a generic "don't record" field on the preface tag, set by the server;
  - AR-007 (Design Impact, Medium): a selected line longer than 2 MiB; the broken regex;
  - AR-008 (Design Impact, Low): end tasks on cleanup only when it applies Offline, or give the reason per caller;
  - AR-009 (Design Impact, Low): H4's scheduler method and delay; H2's wait while the recovery is `exhausted`;
  - N-1 (non-blocking): H3's parse-failure classification.
- Material classification changes: None.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: as in ARCH-REV-001, plus K1's accepted difference for binary bytes after 64 KiB.

### ARCH-REV-003 — Round 3: SR-003 resolves AR-006 … AR-009; Pass at 9

- Canonical design review report: same path (now round 3).
- Review round and trigger: round 3; SR-003, commit `ef3805b278`, 2026-11-30.
- Triggering role, report path, and finding IDs: Solution Designer; N/A; AR-006 … AR-009, N-1.
- Relevant solution revision IDs: SR-003.
- Prior authoritative decision: `Fail` (8.5).
- Current authoritative decision: `Pass`, about 9.
- What baseline was established:
  - The external accumulator already leaves `system.runtime_handover` out (`runtime-memory-event-accumulator.ts:32-40`).
  - The list sweep disconnects a run's stream before its cleanup (`runHistoryLoadActions.ts:311-313`).
  - REQ-L2 covers a live status going Offline only (`requirements-doc.md:80`).

#### Prior Finding Resolution

| Finding | Status |
| --- | --- |
| AR-006 | Resolved (R-6) |
| AR-007 | Resolved (R-7) |
| AR-008 | Resolved (R-8; N-2 corrects its stated reason) |
| AR-009 | Resolved (R-9) |
| N-1 | Taken in (R-10) |

- New or remaining finding IDs: none blocking.
  - N-2 (non-blocking): R-8's reason for the sweep's Error case is inaccurate; keep "Offline only".
  - N-3 (non-blocking): `waitAndAttemptAgain()` handles a hidden page and the no-op states the way `connectionLost()` does; add a scheduler spec.
- Material classification changes: None.
- Recommended recipient: Implementation Engineer; then the Solution Designer, for information.
- Remaining risks or uncertainty: DEC-004's threshold; K1's binary difference after 64 KiB; J1 with `ino` 0; M at large sizes; P waits for the founder.
