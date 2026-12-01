# Architecture Review Revision Record — codex-client-cleanup-lock (autobyteus-43)

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete SR-001 | SR-001 | N/A | Fail (Design Impact) | AR-001, AR-002, AR-003, AR-004 |
| ARCH-REV-002 | Round 2 / Architecture Design Complete SR-002 | SR-001, SR-002 | Fail | Fail (Design Impact) | AR-001..AR-004 resolved; AR-005 new |
| ARCH-REV-003 | Round 3 / Architecture Design Complete SR-003 | SR-001, SR-002, SR-003 | Fail | Pass | AR-005 resolved; recommendation N-1 |

## Revision Entries

### ARCH-REV-001 — Initial review of the per-folder Codex generation lifecycle

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock/tickets/in-progress/codex-client-cleanup-lock/design-review-report.md`
- Review round and trigger: round 1; Architecture Design Complete SR-001 from `/solution_designer`, 2026-12-01.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-sr001.md`; N/A.
- Relevant solution revision IDs: `SR-001`
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail` (`Design Impact`)
- What changed in the review result or what baseline was established:
  - Baseline. Behavior basis BEH-001..006 confirmed against the code; Data Contract passes; classification `Medium`/`High` confirmed.
  - Two blocking defects in how a predecessor is proven gone:
    - AR-001: the predecessor choice can skip an unconfirmed generation.
    - AR-004: the exit proof under the Node `codex` wrapper.
  - Two low findings:
    - AR-002: DS-002 and the Guidance contradict each other.
    - AR-003: dead `holdClient` refusal branch and a stale test missing from the removal plan.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (Medium), AR-002 (Low), AR-003 (Low), AR-004 (Medium).
- Material classification changes: None.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty:
  - UNK-001 and RSK-001.
  - Unexpected exit is still detected on the `close` event; acceptable with the `execve` form.

### ARCH-REV-002 — Re-review of SR-002: predecessors, both launch forms, holdClient cleanup

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock/tickets/in-progress/codex-client-cleanup-lock/design-review-report.md`
- Review round and trigger: round 2; Architecture Design Complete SR-002 from `/solution_designer`, 2026-12-01.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-sr002.md`; AR-001..AR-004.
- Relevant solution revision IDs: `SR-001`, `SR-002`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Fail` (`Design Impact`)
- What changed in the review result:
  - All four round-1 findings are verified resolved in the canonical design spec.
  - The new stop/proof mechanism is sound in its approach: process group, stdin EOF, group SIGKILL, and group-empty polled after `exit` (OBS-010/011 measured).
  - It has one gap (AR-005), on two sides:
    - (a) the stop of a client whose leader already exited is unspecified, and the existing guards would make it a no-op;
    - (b) `isGone` is re-derived from a reusable pgid (pid_max 99999 here) and gone generations are not pruned, so a stale group can be signalled.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (Medium) | Resolved | SR-002 | Terminology "Predecessors"; Bounded Local spine (all not-gone retiring generations of the key, oldest first); generation `gone` = `retired && (client === null \|\| client.isGone)`, so a never-spawned retired generation is gone at once; manager test for the reviewer's sequence in the File Mapping |
| AR-002 | Open (Low) | Resolved | SR-002 | DS-002 and Guidance now state one rule: the wait closes every not-gone retired predecessor, whatever its holders; the assertion is gone |
| AR-003 | Open (Low) | Resolved | SR-002 | Removal plan rows for the strategy try/catch and null, the interface `\| null`, the service try/catch (keeps `?? null` for runtimes without `holdClient`), and the test rewrite; File Mapping rows |
| AR-004 | Open (Medium) | Resolved (one gap in the new mechanism tracked as AR-005) | SR-002, OBS-010/011 | Detached spawn on POSIX; stop = stdin EOF + group SIGTERM; forced = group SIGKILL / `taskkill /T /F`; gone = exit + group empty (polled), or exit + stdio close (Windows); release scope reads `isGone`; AC-006 (c) forwarding parent |

- New or remaining finding IDs: AR-005 (Medium, blocking).
- Material classification changes: None.
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty: RSK-002 (Windows logic-only tests), RSK-003 (detached session), UNK-001, RSK-001.

### ARCH-REV-003 — Re-review of SR-003: remembered group, latched gone, pruning

- Canonical design review report: `/home/autobyteus/workspace/.codex/worktrees/codex-client-cleanup-lock/tickets/in-progress/codex-client-cleanup-lock/design-review-report.md`
- Review round and trigger: round 3; Architecture Design Complete SR-003 from `/solution_designer`, 2026-12-01 (`handoff-sr003.md`).
- Triggering role, report path, and finding IDs: Solution Designer; AR-005.
- Relevant solution revision IDs: `SR-001`, `SR-002`, `SR-003`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed in the review result:
  - SR-003 changes only the design spec: DS-003, Ownership Map, Terminology, Bounded Local spine, File Mapping and Risks. Requirements and investigation are unchanged.
  - AR-005 is verified resolved.
  - The Windows rule (`taskkill` only while the leader has not exited) is sound: an exited pid may be reused, and stdin EOF reaches the orphan (OBS-011).
  - New non-blocking recommendation N-1: start the close in `onClose` for a not-gone, unexpectedly exited generation, so the group-empty observation (and the latch) does not wait for the folder's next start.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-005 (a) stop after the leader exited | Open (Medium) | Resolved | SR-003 | Ownership Map: pid/pgid recorded at spawn and kept after exit. DS-003 and Bounded Local: signals go to the remembered group whether or not the leader runs; guards `:98-99`, `:110` removed. Tests: client (d), manager (i) |
| AR-005 (b) non-monotonic `isGone` | Open (Medium) | Resolved | SR-003 | Terminology "Latched": no read or signal after proof. Ownership Map: `retiring` pruned at closeEntry resolve, `onClose`, predecessor scan, and pre-spawn retirement; shutdown iterates the rest. Tests: manager (ii), (iii) |

- New or remaining finding IDs: none blocking; recommendation N-1.
- Material classification changes: None.
- Recommended recipient: implementation engineer.
- Remaining risks or uncertainty: RSK-002 (Windows logic-only tests), RSK-003, RSK-004 window before the first observation (N-1), UNK-001, RSK-001.
