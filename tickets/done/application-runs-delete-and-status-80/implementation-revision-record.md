# Implementation Revision Record — autobyteus-80

The current code and `implementation-handoff.md` remain authoritative. This record locates each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, round 8 (ARCH-REV-008 Pass for SR-010) | N/A (build items AR-014, AR-016, AR-017 implemented) | `Initial Baseline` | SR-001…SR-010; ARCH-REV-001…ARCH-REV-008; CRR, API-REV, DR: N/A | Steps 1–7 implemented and checked; ready for code review |
| IR-002 | Code Reviewer, `code-review-report.md`, CRR-001 (Fail, Local Fix) | CR-001, CR-002, CR-003 | `Local Fix` | CRR-001; SR, ARCH-REV unchanged; API-REV, DR: N/A | All three fixed in `e7ebf6a440`; ready for the Targeted Delta Review |
| IR-003 | Code Reviewer, `code-review-report.md`, CRR-003 (Fail, CR-004 Design Impact), answered by SR-011; Architecture Reviewer, ARCH-REV-009 (Pass, AR-018 Low) | CR-004, AR-018 | `Design Impact` (built from the revised design) | CRR-003; SR-011; ARCH-REV-009; API-REV, DR: N/A | Built in `6760481505`; no new two-way module pair against base; ready for code review |
| IR-004 | Code Reviewer, `code-review-report.md`, CRR-004 (Fail, Local Fix) | CR-005 | `Local Fix` | CRR-004; SR, ARCH-REV unchanged; API-REV, DR: N/A | Fixed in `db89ac26d3`; ready for the Targeted Delta Review |

## Revision Entries

### IR-001 — One run machinery for apps; studio observes app runs; an application deletes its runs; Lead Radar Delete

- Triggering role, report path, and round: Architecture Reviewer, `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/design-review-report.md`, round 8 (`ARCH-REV-008`, Pass, review commit `b693afd1de`; design commit `ddf99a3f54`).
- Triggering finding IDs: N/A.
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: implemented. Platform `a32722eb86`, `876021724b`, `d8cabc0fef`, `29015e6148`; Lead Radar `932b5ca`.
- Related solution revision IDs: `SR-001`…`SR-010` (current `SR-010`).
- Related architecture-review revision IDs: `ARCH-REV-001`…`ARCH-REV-008`. ARCH-REV-005…007 were Fails answered by SR-008…SR-010. While they were open I held the supervisor input type, as the reviewer asked, and built it after ARCH-REV-008.
- Related code-review, API/E2E and delivery revision IDs: N/A.
- Why this baseline is recorded: first implementation handoff.
- Approved behavior or requirement IDs affected: UC-001…UC-024; REQ-001…REQ-011; AC-001…AC-018.
- Implementation delta:
  - **Step 1 (`a32722eb86`):** `AgentRunManager` chooses the run's execution profile from its record and stamps `executionProfileKind`; an attachable Application profile, with no fallback to General; the resource manager releases each run with its own profile.
  - **Steps 2–4 (`876021724b`):**
    - one `AgentRunService` / `TeamRunService`, with the owner's and the routed Stop;
    - `ProcessRunSupervisor` and `ApplicationRunAccess`; the profile builder replaces the kernel builder;
    - one publisher;
    - required app-run visibility in both history services; the run rows moved to `run-history`;
    - both hosts create, bind and release one late application host;
    - `RunningAgents.isOutsideCollaboration`, asked by every collaboration path.
  - **Steps 5–6 (`d8cabc0fef`):**
    - studio sessions and the run-status feed follow app runs read-only;
    - `agentExecution.delete(bindingId)` end to end (host order, stores, history application entries, feed revision, protocol, worker, SDK type);
    - user refusal message; web store revision;
    - docs and glossary.
  - **ARCH-REV-008, also in `d8cabc0fef`:**
    - the supervisor's `applicationHost` input typed from `runtime-management/domain` and `run-history`;
    - `composeCollaboration`'s `applicationHost: { runVisibility }`;
    - `LiveApplicationRunOwnershipReader` and its input types moved to `runtime-management/domain/application-owned-run.ts`;
    - `run-history` takes `ApplicationExecutionContext` from the contracts package;
    - boundary tests over a syntax-tree import reader.
  - **Tests and fixtures (`d8cabc0fef`, `29015e6148`):** UC-019 tests and a shared application-run fixture.
  - **Step 7 (Lead Radar `932b5ca`):** `SearchDeletionService`, the repository delete, the `deleteSearch` command, and the Delete button. The detail header layout was fixed after the rendered check.
- Changed files or areas: see `implementation-handoff.md`, Key Files Or Areas.
- Local validation and result: IMP-01…IMP-10 in the handoff's Checks Run, all Pass. The failures listed there are environment-only: `pnpm` missing, running as root, a VPN, an ETag flake, and the Brief Studio package not built, which IMP-06b reruns with the package built.
- Next recipient or routing: Code Review (Large / High), by `get_handoff_rules`.
- Remaining limitations or risks:
  - Real-node e2e (Lead Radar delete per search status, the built studio view, restart, standalone host) is left to API/E2E.
  - The web parser drops a feed entry without `agentActivityRevision` from an older node.
  - Lead Radar `^0.1.3` and its version bump wait for the SDK publish (DEC-004).
  - Two planned dependency rows were built differently, with reasons (handoff, Deviations): studio views read `ApplicationRunVisibility.ownerOfRun`, and the memory recorder stays with the resource manager.

### IR-002 — CRR-001 Local Fix: dead published-artifact getters, an orphaned comment, stale docs

- Triggering role, report path, and round: Code Reviewer, `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/code-review-report.md` and `code-review-revision-record.md`, CRR-001 (review commit `01d11fc36f`).
- Triggering finding IDs: CR-001 (Low, Code Quality), CR-002 (Medium, Cleanup), CR-003 (Low, Cleanup).
- Classification: `Local Fix`.
- Prior authoritative result: IR-001, CRR-001 Fail (overall 9.6; Cleanup 8).
- Current authoritative result: fixed in platform commit `e7ebf6a440`; nothing else changed.
- Related solution revision IDs: `SR-010` (unchanged).
- Related architecture-review revision IDs: `ARCH-REV-008` (unchanged).
- Related code-review revision IDs: `CRR-001`.
- Related API/E2E and delivery revision IDs: N/A.
- Why this implementation revision is recorded: the code review's Local Fix.
- Approved behavior or requirement IDs affected: none. These are cleanup and documentation changes, and no runtime path changed. Production already passed all four projection-service options (`application-run-access.ts:60`).
- Implementation delta:
  - **CR-002:**
    - removed `getPublishedArtifactProjectionService()` and its two cache variables (FU-007, moved into this ticket);
    - removed `getPublishedArtifactProjectionStore()` and `getPublishedArtifactSnapshotStore()` with their caches;
    - `PublishedArtifactProjectionService` takes `activeRunReader`, `metadataService`, `projectionStore` and `snapshotStore` as required options, with type imports only (no `AgentRunManager.getInstance()`, no getter defaults);
    - `published-artifact-publication-service.test.ts` passes its own `AgentRunMetadataService(memoryDir)`; `published-artifact-projection-service.test.ts:70` already passed all four.
  - **CR-001:** removed the orphaned `NO_APPLICATION_RUNS` comment above `DeleteStoredRunResult`.
  - **CR-003:**
    - `application_orchestration.md` now describes the scope over `ApplicationRunAccess`: the profile is built and attached before binding recovery and detached on close; shutdown stops app teams, then app agents, closes the authority and detaches; user runs keep running;
    - `ProcessRunSupervisor` (and no "separate") in `application_engine.md`, `standalone_agent_run_root.md`, `DESIGN.md`, `host-session-renewal-wiring.test.ts` and `standalone-run-roots-fixture.ts`;
    - `docs/design-cases.md` keeps the old names as a history record.
- Changed files or areas: the 11 files in `e7ebf6a440`.
- Local validation and result: IMP-11 on `e7ebf6a440`, Pass. The removed getters have no references (`git grep` exit 1); the stale names are gone outside the history record; the typecheck gate passes at the 871 baseline; 251 test files pass (2,504 tests), including both changed tests and the Brief Studio imported package.
- Next recipient or routing: Code Reviewer (Targeted Delta Review), by `get_handoff_rules`.
- Remaining limitations or risks: as IR-001.

### IR-003 — SR-011: the run's application context belongs to the run machinery (CR-004, AR-018)

- Triggering role, report path, and round:
  - Code Reviewer, `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/code-review-report.md`, CRR-003 (review commit `a2500f05d9`; it supersedes the CRR-002 Pass);
  - the Solution Designer's SR-011 (`handoff-sr-011.md`; file mapping completed in `987c4b57d4`);
  - Architecture Reviewer, ARCH-REV-009 Pass (review commit `7e7ebd0f28`).
- Triggering finding IDs: CR-004 (Medium, Design Impact: a new `application-orchestration` ↔ `run-history` two-way dependency) and AR-018 (Low: `flat-team-execution-callbacks.ts` was missing from the inventory).
- Classification: `Design Impact`, resolved upstream by SR-011 and built here.
- Prior authoritative result: IR-002, CRR-002 Pass, superseded by CRR-003 Fail.
- Current authoritative result: built in platform commit `6760481505`.
- Related solution revision IDs: `SR-011`.
- Related architecture-review revision IDs: `ARCH-REV-009`.
- Related code-review revision IDs: `CRR-003`.
- Related API/E2E and delivery revision IDs: N/A.
- Why this implementation revision is recorded: the design revision for CR-004.
- Approved behavior or requirement IDs affected: none. It is a file move plus import paths, with no runtime path change.
- Implementation delta:
  - `git mv` of `application-orchestration/domain/application-execution-producer-projector.ts` to `agent-execution/domain/application-execution-context.ts`, which gains `APPLICATION_EXECUTION_CONTEXT_KEY` with a doc comment. It still imports only `@autobyteus/application-sdk-contracts`.
  - The key is removed from `application-orchestration/domain/models.ts`, with no re-export.
  - Repointed to the new file:
    - `run-history/store/agent-run-metadata-store.ts`;
    - `agent-tools/published-artifacts/publish-artifacts-tool.ts`, both imports; its context type now comes from the contracts package;
    - `application-orchestration/stores/application-execution-event-journal-store.ts`;
    - `application-orchestration/services/application-agent-target-authorization-service.ts`;
    - `agent-execution/backends/autobyteus/autobyteus-agent-run-backend-factory.ts`;
    - `tests/unit/agent-tools/published-artifacts/publish-artifacts-tool.test.ts`.
  - `ApplicationExecutionContext` is read from the contracts package in `agent-execution/domain/agent-run-config.ts`, `runtime/agent-run-execution-profile.ts`, `services/agent-run-provisioning-service.ts` and `agent-team-execution/local/flat-team-execution-callbacks.ts` (AR-018).
  - Boundary tests: the run machinery test now forbids every `application-platform/` and `application-orchestration/` import. The AR-017 test now says `run-history/**` imports nothing from `application-orchestration/**`, and the new file reads only the contracts.
  - The frozen migration copy is untouched; it resolves its own copy of the projector.
- Changed files or areas: the 13 files in `6760481505`.
- Local validation and result: IMP-12, Pass.
  - Module graph against base: the change adds no two-way pair and removes `agent-execution` ↔ `application-orchestration`; two-way pairs are 84 at base, 85 at the previous head and 83 now.
  - The boundary mutations fail as intended.
  - The typecheck gate passes at the 871 baseline.
  - 3,736 tests pass across the affected suites. The 2 failures come from this environment: `pnpm` is missing, and `tracked-imports` times out at 5 s while the check itself passes in 5.4 s.
- Next recipient or routing: Code Reviewer, by `get_handoff_rules`.
- Remaining limitations or risks: as IR-001.

### IR-004 — CRR-004 Local Fix: the event journal's owner deletes its own rows (CR-005)

- Triggering role, report path, and round: Code Reviewer, `/home/autobyteus/workspace/autobyteus-80/tickets/in-progress/application-runs-delete-and-status-80/code-review-report.md`, CRR-004 (reviewed `6760481505`).
- Triggering finding IDs: CR-005 (Medium: `deleteBinding` wrote the event journal's table itself and repeated its table check in `hasJournalTable`).
- Classification: `Local Fix`.
- Prior authoritative result: IR-003, CRR-004 Fail.
- Current authoritative result: fixed in platform commit `db89ac26d3`.
- Related solution revision IDs: N/A (SR-011 unchanged).
- Related architecture-review revision IDs: N/A (ARCH-REV-009 unchanged).
- Related code-review revision IDs: `CRR-004`.
- Related API/E2E and delivery revision IDs: N/A.
- Why this implementation revision is recorded: the reviewer's Local Fix for CR-005.
- Approved behavior or requirement IDs affected: UC-002 / DS-004 (binding, members and journal rows deleted in one transaction). The behavior is unchanged; only the owner of the journal delete moves.
- Implementation delta:
  - `application-execution-event-journal-store.ts`: new exported `deleteLaunchRequestJournalEvents(db, launchRequestId)`. It runs in the caller's open transaction and returns at once when `hasInitializedJournalState(db)` is false.
  - `application-run-binding-store.ts`: `deleteBinding` calls it inside `withExistingTransaction`, after reading the binding's `launch_request_id`, before deleting members and the binding. `hasJournalTable` and the inline journal SQL are removed. The new import is one-way within `application-orchestration/stores`; the journal store does not import the binding store.
  - New `tests/unit/application-orchestration/application-execution-event-journal-store.test.ts` with two tests: no journal yet (nothing created); one launch request's events deleted and another's kept, a rolled-back transaction keeping every row, and a repeated delete as a no-op. The binding-deletion tests are kept unchanged.
  - `docs/modules/application_orchestration.md`: the deletion paragraph names the journal's delete.
- Changed files or areas: the 4 files in `db89ac26d3`.
- Local validation and result: IMP-13, Pass.
  - Only the journal store names the journal table in `src` (frozen migration copies aside).
  - 19 targeted tests pass; with the journal guard removed, 2 fail with `no such table`.
  - The typecheck gate passes at the 871 baseline; `dist` rebuilt.
  - 222 tests in 42 files pass across orchestration, the application backend and the boundary tests.
- Next recipient or routing: Code Reviewer (Targeted Delta Review), by `get_handoff_rules`.
- Remaining limitations or risks: as IR-001.
