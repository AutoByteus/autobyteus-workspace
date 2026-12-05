# Implementation Revision Record — autobyteus-732

The current code and `implementation-handoff.md` remain authoritative. This record locates each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `design-spec.md` (SR-003…SR-008), after ARCH-REV-006 Pass; round 1 | N/A | `Initial Baseline` | SR-002, SR-003…SR-008, ARCH-REV-003…ARCH-REV-006; CRR/API-REV/DR N/A | Ready for code review |

## Revision Entries

### IR-001 — Entered applications stay open beside the navigation; Stop is the only exit; short app folders

- Triggering role, report path, and round: Solution Designer, `tickets/in-progress/application-full-mode-exit-732/design-spec.md`
  with `architecture-review-revision-record.md` ARCH-REV-006 (Pass); implementation round 1.
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: implementation complete for BEH-001…BEH-009, BEH-011, BEH-012; Large / High confirmed;
  routed to code review.
- Related solution revision IDs: SR-002 (requirements), SR-003…SR-008 (design; SR-006, SR-007 and SR-008 came from this
  implementation's Design Impacts and are built)
- Related architecture-review revision IDs: ARCH-REV-003, ARCH-REV-004, ARCH-REV-005, ARCH-REV-006
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: initial implementation handoff.
- Approved behavior or requirement IDs affected: REQ-001…REQ-013; AC-001…AC-011 (AC-008 left to API/E2E).
- Implementation delta: base `0ce9abfd1c` → `1db16093f6` plus the ticket-folder commits, in commits `ae8af85f3c` (record A,
  short-folder migration), `27a2013972` (Stop and its holding), `f44b06e85c` and `4cf84baa46` (activity, running feed,
  single-run stop), `c7f30ccb42` (run lookup lifetime), `4915b271a8` (run owners, visibility, setting), `11198ea321`
  (web), `7ba57b7c4d` (docs, 768 header), `b6319e7281` (audit fix), `2d31c6e49b` (whole web suite findings), `fdf22583b6` (framework boundary count), `1db16093f6` (spec typing).
- Changed files or areas: server application storage, app-data migrations, application engine, orchestration, run
  history, GraphQL, REST, WebSocket, settings; web application components (`fullMode/`), stores, composables, run
  history and workspace components, settings card, texts; GLOSSARY and module docs. See the handoff's Key Files.
- Local validation and result: IMP-01…IMP-20 in the handoff's Checks Run.
- Next recipient or routing: `/code_reviewer` (Large/High rule from `get_handoff_rules`).
- Remaining limitations or risks: AC-008 / ASM-001 not measured in Electron; default folder path unknown while a custom
  folder is saved; pre-upgrade ended app runs listed until `recoverAfterListen` finishes (accepted residual); stale web
  e2e probes for API/E2E.
