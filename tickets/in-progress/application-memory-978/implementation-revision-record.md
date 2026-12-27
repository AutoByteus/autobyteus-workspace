# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, `design-review-report.md`, ARCH-REV-002 Pass | AR-008, AR-009 (both Low, fixed in passing) | `Initial Baseline` | `SR-005`, `ARCH-REV-002` | Implemented and self-checked; not yet handed off when IR-002 began |
| IR-002 | Solution Designer, `solution-revision-record.md`, SR-007 | N/A | `Design Impact` | `SR-006`, `SR-007` | autobyteus-204 merged in and its steps applied; ready for code review |

## Revision Entries

### IR-001 — Each application keeps its agents' memory in its own folder

- Triggering role, report path, and round: architecture reviewer; `design-review-report.md`; ARCH-REV-002.
- Triggering finding IDs: AR-008, AR-009 (fixed with the implementation).
- Classification: `Initial Baseline`.
- Prior authoritative result: `N/A`.
- Current authoritative result: the design implemented in full; `implementation-handoff.md`.
- Related solution revision IDs: `SR-005`.
- Related architecture-review revision IDs: `ARCH-REV-002`.
- Related code-review revision IDs: `N/A`.
- Related API/E2E revision IDs: `N/A`.
- Related delivery revision IDs: `N/A`.
- Why this baseline or implementation revision is recorded: initial implementation handoff.
- Approved behavior or requirement IDs affected: REQ-001 to REQ-008; AC-001 to AC-013.
- Implementation delta: see `implementation-handoff.md`, Current Implementation Summary.
- Changed files or areas: `autobyteus-server-ts` (`agent-memory`, run placement, five runtime backends, memory search,
  episodic catalog, Memory Sync, phone and context-file containment, app data migrations, compositions), two web
  messages, documents and tests.
- Local validation and result: `implementation-handoff.md`, Checks Run.
- Next recipient or routing: code review (Large, High).
- Remaining limitations or risks: `implementation-handoff.md`, Known Risks.

### IR-002 — Take autobyteus-204: the released migrations are retired

- Triggering role, report path, and round: Solution Designer; `design-spec.md`, "Together with autobyteus-204"; `solution-revision-record.md`, SR-007.
- Triggering finding IDs: N/A.
- Classification: `Design Impact` (the base retired migrations this design depended on).
- Prior authoritative result: IR-001.
- Current authoritative result: the same design on top of autobyteus-204; `implementation-handoff.md`.
- Related solution revision IDs: `SR-006`, `SR-007`.
- Related architecture-review revision IDs: `ARCH-REV-002`.
- Related code-review revision IDs: `N/A`.
- Related API/E2E revision IDs: `N/A`.
- Related delivery revision IDs: `N/A`.
- Why this baseline or implementation revision is recorded: the registry refuses a prerequisite that is not registered, so both changes could not be merged as they were.
- Approved behavior or requirement IDs affected: AC-008 (D-8 ended), AC-011, AC-012 (two prerequisites).
- Implementation delta: merge commit `d938e4bb8f` (personal at `23ac2b2fac`). Prerequisites are `20261130_message_sender_marks` and `20261204_application_short_folders`; the predecessors file lists the registered migrations only; D-8 is removed (both history index migrations stay deleted, with `run-folder-in-application-home.ts`, the list of second runs and their tests); `AppDataCapability` has three values.
- Changed files or areas: `app-data-migrations` (registry, types, `application-memory-folders`, `frozen/application-folders`), the migration guideline's sentence about memory homes, and the resolved tests.
- Local validation and result: `implementation-handoff.md`, Checks Run and "Base merged this round".
- Next recipient or routing: code review (Large, High).
- Remaining limitations or risks: `implementation-handoff.md`, Known Risks.
