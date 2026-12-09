# Implementation Revision Record: Computers for applications (autobyteus-752)

The current code and `implementation-handoff.md` are the authority. This record helps a reviewer find each round's
delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `handoff-implementation.md`, initial implementation | N/A | `Initial Baseline` | SR-003, ARCH-REV-002 | Implemented; CRR-001 Fail (CR-001 only) |
| IR-002 | Code Reviewer, `code-review-report.md`, CRR-001 | CR-001 | `Local Fix` | SR-003, ARCH-REV-002, CRR-001 | Fixed; back to code review |

## Revision Entries

### IR-001 — Computers for applications, first implementation

- Triggering role, report path, and round: Solution Designer,
  `tickets/in-progress/computers-for-applications-752/handoff-implementation.md`, initial implementation.
- Triggering finding IDs: N/A.
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: implemented on `codex/computers-for-applications-752`: `c92cc8895d` (server side),
  `aca4dc3851` (SDK, demo, docs), `3457dcf130` (a fix found in the rendered check: the screen's close listener is
  registered before noVNC's own, so a removed computer ends as `removed`, not `connection-failed`; demo layout fixes).
  Implementation-scoped checks pass.
- Related solution revision IDs: SR-003.
- Related architecture-review revision IDs: ARCH-REV-002 (Pass, 9.9; AR-001 lifecycle rule, AR-002 SDK errors, AR-005
  refusal code listed).
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline is recorded: the first implementation of the reviewed design.
- Approved behavior or requirement IDs affected: BEH-001–BEH-006; REQ-001–REQ-014; AC-001–AC-011 (the E2E ones are left to
  API/E2E).
- Implementation delta: the whole Change Sequence of the design spec, steps 1–7:
  - `ComputerManager`: lifecycle announcements, the AR-001 compare-and-set rule (`updateStarting`, `claimRemoval`,
    `removeClaimed`), `remove(id, reason)`, `listComputers`, `onLifecycle`, `start()`; refusal
    `COMPUTER_REMOVED_WHILE_STARTING`.
  - `src/application-computers/`: service interface, Studio service (`ownerOf`), standalone service, event relay.
  - Contracts, engine capability, worker handler maps, ingress, run control, catalog transition, runtime and
    composition wiring.
  - Page REST and WebSocket routes, shared close codes, permissions (NAS-70, NAS-71), standalone refusal route.
  - Frontend SDK: URL derivation, `computers.list()`, `computer-screen` entry; backend SDK re-exports the computer types
    and `ApplicationComputersError`.
  - Demo `applications/computer-desk/`; docs and glossary.
- Changed files or areas: see `implementation-handoff.md`, Key Files Or Areas.
- Local validation and result: see `implementation-handoff.md`, Checks Run (IMP-01 to IMP-11).
- Next recipient or routing: Code Reviewer (Large / High).
- Remaining limitations or risks: see `implementation-handoff.md`, Known Risks (the crash gap between `ready` and the
  journal append, a pairing peer left until the next start sweep, FU-752-03, a starting computer whose removal fails
  stays `removing` until the next start sweep).

### IR-002 — CR-001: unused type imports removed

- Triggering role, report path, and round: Code Reviewer,
  `tickets/in-progress/computers-for-applications-752/code-review-report.md`, CRR-001 (revision record committed in
  `e6c968badf`).
- Triggering finding IDs: CR-001 (low; dead code in touched files, Principle 7).
- Classification: `Local Fix`.
- Prior authoritative result: IR-001, CRR-001 `Fail` with CR-001 as the only finding.
- Current authoritative result: the three unused type imports are removed; nothing else changed.
- Related solution revision IDs: SR-003.
- Related architecture-review revision IDs: ARCH-REV-002.
- Related code-review revision IDs: CRR-001.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this implementation revision is recorded: the reviewer's Local Fix.
- Approved behavior or requirement IDs affected: none (no behavior change).
- Implementation delta: removed `ApplicationWorkerContextCapabilityInput` and `ApplicationWorkerNotificationParams` from
  the type import in `application-engine/worker/application-backend-host.ts`, and `ApplicationExecutionProducer` from
  the type import in `application-orchestration/domain/models.ts`. Each name appeared only on its import line.
- Changed files or areas: `autobyteus-server-ts/src/application-engine/worker/application-backend-host.ts`,
  `autobyteus-server-ts/src/application-orchestration/domain/models.ts`.
- Local validation and result: IMP-12, server typecheck at the baseline (`production errors: 0; test-file errors: 924 in
  291 files (baseline 924 in 291 files)`, `[typecheck] PASS`). `tsc -p tsconfig.build.json --noEmit --noUnusedLocals
  --noUnusedParameters` reports nothing for the two files. Type-only imports; no runtime check is affected, so IMP-01
  to IMP-11 stand.
- Next recipient or routing: Code Reviewer (Large / High), targeted review of the two files.
- Remaining limitations or risks: unchanged from IR-001. The reviewer's C-03 (a crash during a removal of a ready
  computer loses its `COMPUTER_REMOVED`; the backend reconciles with `list()`) is a residual risk to record, not a
  mechanism to add; the skill and docs lines are for delivery.

### IR-003 — Base refresh onto autobyteus-80; run deletion removes its computers (SR-004); record-write check (SR-005)

- Triggering role, report path, and round: Delivery Engineer, base-refresh Local Fix
  (`evidence/delivery/DEL-09-base-refresh-2026-12-09.txt`); then the Solution Designer's Release 2
  (`handoff-implementation.md`, SR-004 and SR-005, ARCH-REV-004 Pass 10/10).
- Triggering finding IDs: the base refresh; IMP-13 (the collision, sent as a Design Impact and decided as DEC-010);
  AR-006.
- Classification: `Local Fix` (merge) and an implementation of the revised design (SR-004, SR-005).
- Prior authoritative result: IR-002, CRR-002 `Pass`.
- Current authoritative result: the merge is in (`45a8905c9a`), and run deletion removes the binding's computers before
  its lookup rows go. A `create` whose run ended writes nothing, and the list reads through the serialized tail
  (`ef8bee5dbf`). All checks pass (IMP-13 to IMP-27).
- Related solution revision IDs: SR-004, SR-005.
- Related architecture-review revision IDs: ARCH-REV-004.
- Related code-review revision IDs: CRR-002.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: DEL-09.
- Why this implementation revision is recorded: delivery's base refresh onto `origin/personal` `098398976e`, and the
  design revision it led to.
- Approved behavior or requirement IDs affected: AC-012, DS-011, BEH-004, BEH-005.
- Implementation delta:
  - **Merge (`45a8905c9a`).**
    - `build-studio-server.ts` and `studio-application-services.ts` (412 and 63 effective lines): 80's changes are
      carried into the split application assembly:
      - the `applicationRunAccess` and `applicationRunRemoval` inputs;
      - `releaseApplicationHost = applicationRuns.bind(...)`;
      - `createProcessRunSupervisor`.

      752's `computers` input and `computers.manager.start()` after the bind (DS-009) are kept.
    - `application-framework-boundaries.test.ts`: 752's two-file assembly checks are re-applied on 80's version.
    - The 23 files that merged cleanly but both sides edited were read for meaning and needed no change.
  - **SR-004.**
    - `ApplicationComputerService.removeBindingComputers`. Studio: `removeOwned` filtered to the binding, reason
      `run_deleted`; it shares the loop with `removeAll`. Standalone: `[]`.
    - `ComputerRemovalReason` gains `run_deleted`; the relay does not report it.
    - `deleteRunBinding` calls `removeBindingComputers` after the run removal and before `deleteBindingLookups`, and
      rejects on any failure. Its doc comment and the service's ownership comment state the order.
    - The new `computers` dependency is wired in `create-application-orchestration-services.ts`.
  - **SR-005.**
    - `ComputerManager.create`'s serialized record write refuses `COMPUTER_RUN_ENDED` when
      `deps.isRunActive(caller.runId)` is false. `listComputers` runs in `serialized`.
    - `computer-composition.ts` injects `AgentRunManager.getInstance().hasActiveRun`.
    - Team member runs are covered: members activate and terminate through the same manager, and an existing test
      proves a member is released when its team stops (handoff, behavior trace).
  - **Principle 7.** The host service's unused private `ingressService` getter and `requireBinding` are removed. Its
    unread dependency is FU-752-08.
  - **Tests.**
    - New `tests/integration/application-computers/run-binding-deletion-computers.integration.test.ts`: the probe
      promoted, 7 cases.
    - Manager unit tests: 3 cases.
    - Studio service and standalone tests: `removeBindingComputers`.
    - The relay test covers `run_deleted`.
    - Four test harnesses were given the new inputs.
  - **Docs.** `computers.md`, `application_orchestration.md`, `GLOSSARY.md`, and one sentence in
    `docs/custom-application-development.md` (the delete section only; "Versions" untouched).
- Changed files or areas: as above. All changed sources are under 500 effective lines (`computer-manager.ts` 499).
- Local validation and result:
  - The merge (`45a8905c9a`), IMP-13 to IMP-22, following delivery's four-group plan: all pass, and IMP-13 confirmed
    the collision.
  - SR-004/SR-005 (`ef8bee5dbf`), IMP-23 to IMP-27: all pass. The regression cases fail without the fixes (IMP-27).
- Next recipient or routing: Code Reviewer (Large / High).
- Remaining limitations or risks: FU-752-07 (a failed termination in 80's `endBinding`); run activity is read only at
  the record write (design "Risks").

### IR-004 — CRR-004: the host service's unread dependency and the relay comment

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md`, CRR-004 (committed `037e615ed3`).
- Triggering finding IDs: CR-002 (Medium, dead code in a touched file, Principle 17), CR-003 (Low, a stale comment).
- Classification: `Local Fix`.
- Prior authoritative result: IR-003, CRR-004 `Fail` (9.8; Cleanup Completeness 8).
- Current authoritative result: both findings fixed; nothing else changed.
- Related solution revision IDs: SR-004, SR-005.
- Related architecture-review revision IDs: ARCH-REV-004.
- Related code-review revision IDs: CRR-004.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: DEL-09.
- Why this implementation revision is recorded: the reviewer's Local Fix.
- Approved behavior or requirement IDs affected: none (no behavior change).
- Implementation delta:
  - CR-002: removed the `ingressService` dependency from `ApplicationOrchestrationHostService` together with its
    now-unused type import, and its argument in `create-application-orchestration-services.ts`. The ingress service
    itself is still built there for its other users. The property is also dropped from two typed test sites
    (`brief-studio-imported-package`, `application-context-capabilities`) and one `as never` site
    (`application-owned-studio-run-model-config`). FU-752-08 is marked resolved in this ticket.
  - CR-003: the relay's comment now lists `run_deleted` among the internal reasons.
- Changed files or areas: `application-orchestration-host-service.ts`, `create-application-orchestration-services.ts`,
  `application-computer-event-relay.ts`, the three test files, `follow-ups.md`.
- Local validation and result: IMP-28 (server typecheck at baseline; nothing unused) and IMP-29 (41 files, 258 tests,
  covering every test that builds the host service). All pass.
- Next recipient or routing: Code Reviewer (Large / High), Targeted Delta Review.
- Remaining limitations or risks: unchanged from IR-003.

### IR-005 — DEC-009: the demo's licence is AGPL-3.0-only

- Triggering role, report path, and round: Solution Designer, `handoff-implementation.md` ("Release 2, addition"),
  the founder's DEC-009.
- Triggering finding IDs: DEC-009.
- Classification: an addition to the approved design (licence metadata only).
- Prior authoritative result: IR-004, CRR-005 `Pass`.
- Current authoritative result: `applications/computer-desk` is AGPL-3.0-only; the licensing check passes.
- Related solution revision IDs: SR-005 (DEC-009).
- Related architecture-review revision IDs: N/A.
- Related code-review revision IDs: CRR-005.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this implementation revision is recorded: the founder's licence decision for the demo.
- Approved behavior or requirement IDs affected: none (no code change).
- Implementation delta: `applications/computer-desk/package.json` `"license": "AGPL-3.0-only"`;
  `applications/computer-desk/LICENSE` (Apache-2.0) deleted. No other Apache-2.0 claim was in the demo (README and
  sources checked with the check script's pattern). `LICENSING.md`, `scripts/check_licensing.py` and the two older
  samples are unchanged.
- Changed files or areas: the two demo files.
- Local validation and result: IMP-30 (demo typecheck, pack, package validation) and IMP-31
  (`Licensing is consistent.`). Both pass.
- Next recipient or routing: by the handoff rules (Large / High → Code Reviewer).
- Remaining limitations or risks: none added.

### IR-006 — SR-006: the `ApplicationComputerRemoval` port; the `isRunActive` premise test

- Triggering role, report path, and round: Solution Designer, the SR-006 release (ARCH-REV-005 Pass, 9.9).
- Triggering finding IDs: the SR-006 walk's module cycle (Principle 11), ARCH-REV-005 AR-008 (the premise).
- Classification: implementation of the revised design.
- Prior authoritative result: IR-005, CRR-006 `Pass`.
- Current authoritative result:
  - The removal port is built, and `application-orchestration` imports nothing from `application-computers` (the
    architecture guard checks this).
  - The premise test is added; the team-member test is kept.
- Related solution revision IDs: SR-006.
- Related architecture-review revision IDs: ARCH-REV-005.
- Related code-review revision IDs: CRR-006.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this implementation revision is recorded: SR-006.
- Approved behavior or requirement IDs affected: none (no behavior change); DS-006, DS-007, DS-011 now go through the port.
- Implementation delta:
  - New `application-orchestration/domain/application-computer-removal.ts`. It holds `ApplicationComputerRemoval`
    (`removeAll`, `removeBindingComputers`), and `ApplicationComputersRemovalReason` and
    `ApplicationComputerRemovalFailure` moved there.
  - `ApplicationComputerService` extends the port; both services import the moved types from it.
  - Run control, catalog transition and the host service take `Pick<ApplicationComputerRemoval, …>` and import only
    the port. No re-exports are left in `application-computers`.
  - New `tests/architecture/application-computers-dependency-rules.test.ts` checks the design's three forbidden edges
    with the TypeScript parser, type-only imports included:
    - `application-orchestration` → `application-computers`;
    - `computers` → `application-*` and `agent-execution`;
    - the page computer routes → `computers`.

    I checked that the guard fails on the old run-control import.
  - `agent-run-manager.test.ts` adds one case:
    - during `backend.terminate` the run is still active;
    - after an accepted `terminateAgentRun` resolves, `hasActiveRun` is false;
    - a backend that stays active makes the call reject, and the run stays active.

    The team-member test (`team-agent-tools-mcp-lifecycle.integration.test.ts:244-252`) is kept and rerun.
  - Docs: `computers.md` and `application_orchestration.md` name the port.
- Changed files or areas: as above.
- Local validation and result: IMP-32 (typecheck at baseline, nothing unused), IMP-33 and IMP-34 (96 files, 600 tests
  pass once the new file is tracked).
- Next recipient or routing: Code Reviewer (Large / High).
- Remaining limitations or risks: the module cycles through a third module are recorded only (the designer's
  FU-752-08). The termination path that is not accepted remains FU-752-07.
