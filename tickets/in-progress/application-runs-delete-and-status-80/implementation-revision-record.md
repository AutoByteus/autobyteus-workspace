# Implementation Revision Record — autobyteus-80

The current code and `implementation-handoff.md` remain authoritative. This record locates each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, round 8 (ARCH-REV-008 Pass for SR-010) | N/A (build items AR-014, AR-016, AR-017 implemented) | `Initial Baseline` | SR-001…SR-010; ARCH-REV-001…ARCH-REV-008; CRR, API-REV, DR: N/A | Steps 1–7 implemented and checked; ready for code review |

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
