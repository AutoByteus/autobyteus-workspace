# Solution Revision Record — autobyteus-654

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed | Task autobyteus-654 (to 2026-11-30) | N/A | N/A | Approved; design Ready | all REQ | Items verified; rounds; Large / High |

| SR-002 | Design | ARCH-REV-001 Fail | AR-001..AR-005 | design SR-001 | design SR-002 | I1, K1, H2–H4, L2, L6 | R-1..R-5 |
| SR-003 | Design | ARCH-REV-002 Fail (about 8.5) | AR-006..AR-009, N-1 | design SR-002 | design SR-003 | I1, K1, L2, H2–H4 | R-6..R-10 |
| SR-004 | Requirements | DEC-002 answered (delivery hold) | N/A | Approved SR-001 | Approved SR-004 | REQ-P, DEC-002 | (b) compact kept; (a) and the switch removed |
## Revision Entries

### SR-001 — Verified items, rounds and design

- Requirements are approved within the direction: the Task states each outcome, and the founder's rule merges small follow-ups.
- Dropped with evidence:
  - O (already fixed);
  - J2 and N (no file over 500 non-empty lines);
  - H1 (done in 670).
- Not started: F and G (Task).
- Gated on the founder: P (DEC-002, Round 3).
- Decided:
  - DEC-001 (typographer off);
  - DEC-003 (no split without a crossed limit, except C as asked);
  - DEC-004 (`read_file` refuses whole-file text reads over 2 MiB).
- Classification: Large / High, because of I1 (persisted traces read-back), K1 (core tool behavior) and H2–H4 (stream recovery).
- Next: architecture review.

### SR-002 — Architecture review round 1

- **AR-001 → R-1:** the replay projection owns the rule. It drops a stored trace with sender `system.runtime_handover` and the native input source event; the marker stays. Ingest skips only the hand-over preface's trace row, and the live echo rule stays separate.
- **AR-002 → R-2:** a 2 MiB cap on every read's returned text. A whole-file read over 2 MiB is refused with a hint; a range returns a partial result with a continuation. The binary rule is stated (64 KiB prefix for big files, UTF-8 boundary handled), and line terminators are kept exactly, with parity tests.
- **AR-003 → R-3:** a transitions table.
  - H3: invalid in-band snapshots only, notifying.
  - H4: the owner is `teamStreamAutoRecovery.attempt`, with a wait that isn't counted.
  - H2: one retry, after the recovery's clear.
- **AR-004 → R-4:** the three Offline paths, each with a decision and a spec.
- **AR-005 → R-5:** the full L6 removal list.
- Next: ARCH-REV-002.

### SR-003 — Architecture review round 2

- **AR-006 → R-6:** a generic `recordAsNotice` tag field (absent = true). The server sets false for the hand-over preface, and native ingest skips that trace. The external accumulator is unchanged.
- **AR-007 → R-7:** a line over 2 MiB is refused with its size, and there is no repeating continuation. The regex is fixed.
- **AR-008 → R-8:** cleanup ends tasks only when it applies Offline; a failed send leaves them.
- **AR-009 → R-9:**
  - `waitAndAttemptAgain()` with a fixed 10 s;
  - H2 waits at most 30 s and stops on `exhausted`.
- **N-1 → R-10.**
- Next: ARCH-REV-003 (only AR-006..AR-009).

### SR-004 — The Nodes row layout (DEC-002)

- Trigger: the delivery hold for DEC-002, then the founder, 2026-11-30. He asked whether it was only UI and said "If it's UI, I would definitely choose that that looks better layout", leaving the choice to the Solution Designer.
- Decision: **(b) compact.** The switch and delete sit at the right end, aligned with the "Add node" and "Remote collaboration" rows, and the rows are shorter.
- Next: the implementer keeps `nr-compact` and removes the `nr-columns` layout, `nodeRowLayout.ts` (the localStorage switch) and the probe's NP-P layout comparison. The reviewers re-check, then delivery.
