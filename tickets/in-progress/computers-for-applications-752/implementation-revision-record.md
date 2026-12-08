# Implementation Revision Record: Computers for applications (autobyteus-752)

The current code and `implementation-handoff.md` are the authority. This record helps a reviewer find each round's
delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `handoff-implementation.md`, initial implementation | N/A | `Initial Baseline` | SR-003, ARCH-REV-002 | Implemented; ready for code review |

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
