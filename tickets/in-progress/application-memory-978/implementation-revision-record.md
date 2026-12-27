# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, `design-review-report.md`, ARCH-REV-002 Pass | AR-008, AR-009 (both Low, fixed in passing) | `Initial Baseline` | `SR-005`, `ARCH-REV-002` | Implemented and self-checked; not yet handed off when IR-002 began |
| IR-002 | Solution Designer, `solution-revision-record.md`, SR-007 | N/A | `Design Impact` | `SR-006`, `SR-007` | autobyteus-204 merged in and its steps applied; ready for code review |
| IR-003 | Code reviewer, `code-review-report.md`, CRR-001 Fail; through `SR-008` and ARCH-REV-003 Pass | CR-001 (High), CR-002 (Medium); AR-009, AR-010, AR-011 (Low) | `Design Impact` (CR-001), `Local Fix` (CR-002) | `SR-008`, `ARCH-REV-003`, `CRR-001` | The migration corrects the stored paths; the unused argument is removed; ready for code review |
| IR-004 | API/E2E round 1 (`API-REV-001`), `code-review-report.md` CRR-003; through `SR-009` and ARCH-REV-004 Pass | CR-003 (Design Impact), CR-004 (Local Fix); AR-012 (Low) | `Design Impact` (CR-003), `Local Fix` (CR-004) | `SR-009`, `ARCH-REV-004`, `CRR-003`, `API-REV-001` | Documents say what a continued conversation is told and what search covers; one test added; no product code changed; ready for code review |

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

### IR-003 — The migration corrects the paths a moved run stores about itself

- Triggering role, report path, and round: code reviewer; `code-review-report.md`; CRR-001. CR-001 went to the Solution Designer (SR-008), and architecture review round 3 passed it (`design-review-report.md`, ARCH-REV-003).
- Triggering finding IDs: CR-001, CR-002; AR-009, AR-010, AR-011.
- Classification: `Design Impact` for CR-001 (files were moved unchanged, so the paths stored in them named folders that no longer exist), `Local Fix` for CR-002.
- Prior authoritative result: IR-002 (`9e58c88572`); failed code review.
- Current authoritative result: the design as of SR-008, code and tests at `2a1320d736`; `implementation-handoff.md`.
- Related solution revision IDs: `SR-008`.
- Related architecture-review revision IDs: `ARCH-REV-003`.
- Related code-review revision IDs: `CRR-001`.
- Related API/E2E revision IDs: `N/A`.
- Related delivery revision IDs: `N/A`.
- Why this baseline or implementation revision is recorded: a resumed or opened moved run lost the pictures and files its conversation names.
- Approved behavior or requirement IDs affected: REQ-007, AC-008, AC-011, UC-007, UC-009.
- Implementation delta:
  - Migration step 7 (D-9), new `stored-run-paths.ts`: in every run folder of every application's memory, the path fields of the design's table "Stored paths" that name a moved folder by its old place are rewritten. Words are not. The moved folders are found on disk, so a stopped attempt is finished by the next. The folder helpers the two files share are in `memory-folders.ts`.
  - `getStandaloneLocation` takes only the run id; its four callers pass only that (CR-002).
  - AR-009, AR-010, AR-011: design spec, requirements and release note text; the sync test expects exactly the corrected files.
- Changed files or areas: `app-data-migrations/migrations/application-memory-folders/`, `agent-memory/services/agent-memory-location-service.ts`, the four callers, `docs/modules/agent_memory.md`, `docs/design/data_migration_guideline.md`, tests (new stored-path tests, the migration, sync and real-start suites, the context-file fixture's LM Studio stand-in).
- Local validation and result: `implementation-handoff.md`, Checks Run, IMP-17 to IMP-23.
- Next recipient or routing: code review (Large, High).
- Remaining limitations or risks: `implementation-handoff.md`, Known Risks.

### IR-004 — What a continued conversation is told, and what a moved Claude run is given

- Triggering role, report path, and round: API/E2E round 1 failed (`API-REV-001`); failure-origin review `code-review-report.md`, CRR-003. CR-003 went to the Solution Designer (SR-009, DEC-005: accepted as a limit), and architecture review round 4 passed it (`design-review-report.md`, ARCH-REV-004).
- Triggering finding IDs: CR-003, CR-004; AR-012.
- Classification: `Design Impact` for CR-003 (the approved basis took for granted that a resumed Claude conversation is told the current folders), `Local Fix` for CR-004 (two documents still said search and the global folder cover every agent).
- Prior authoritative result: IR-003 (`2a1320d736`, documents `ebdd555c2f`); code review CRR-002 Pass, then API/E2E Fail.
- Current authoritative result: the design as of SR-009; `implementation-handoff.md`.
- Related solution revision IDs: `SR-009`.
- Related architecture-review revision IDs: `ARCH-REV-004`.
- Related code-review revision IDs: `CRR-002`, `CRR-003`.
- Related API/E2E revision IDs: `API-REV-001`.
- Related delivery revision IDs: `N/A`.
- Why this baseline or implementation revision is recorded: the documents promised more than a continued conversation gets, and no test showed what a moved run is given.
- Approved behavior or requirement IDs affected: REQ-003, AC-003, DEC-005; REQ-008.
- Implementation delta:
  - CR-003, AR-012: `agent_memory.md`, `prompt_engineering.md` (a table per runtime) and `docs/custom-application-development.md` say what a continued conversation is told on Claude Code, Antigravity, Grok Build, DeepSeek Harness, Codex and AutoByteus's own runtime. The same claim in passing in `application_orchestration.md` and `agent_team_execution.md` is qualified (not in the design's file mapping).
  - CR-004: `agent_tools.md` and `design/collaboration_model.md` say search and the global folder follow the run's memory home.
  - New `claude-moved-application-run-resume.integration.test.ts`: a moved Claude run that resumes is given the application's folders, in DEC-002's text, at the SDK's `query`.
- Changed files or areas: the seven documents above, one new test, ticket documents and evidence. No product source.
- Local validation and result: `implementation-handoff.md`, Checks Run, IMP-24 and IMP-25.
- Next recipient or routing: code review (Large, High).
- Remaining limitations or risks: `implementation-handoff.md`, Known Risks.
