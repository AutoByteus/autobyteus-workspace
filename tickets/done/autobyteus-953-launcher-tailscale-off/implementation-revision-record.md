# Implementation Revision Record: autobyteus-953

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `solution-handoff.md`, first round | N/A | `Initial Baseline` | `SR-001`, `SR-002` | Built; ready for API/E2E |

## Revision Entries

### IR-001 — The launchers use the Tailscale address only while the computer has it

- Triggering role, report path, and round: Solution Designer, `solution-handoff.md`, first round
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented as designed; ready for direct API/E2E
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review, code-review, API/E2E and delivery revision IDs: `N/A`
- Why this baseline is recorded: first implementation of the approved design
- Approved behavior or requirement IDs affected: REQ-001 to REQ-005
- Implementation delta: the address check, the missing-address classification and the final error in both launchers; tests, Windows smoke, two docs; launcher revision 3
- Changed files or areas: `scripts/public/docker/`, `scripts/tests/`, `.github/workflows/docker-launcher-windows.yml`, `autobyteus-server-ts/docker/README.md`, `autobyteus-server-ts/docs/design/node_access_model.md`. Commits `602d777838`, `8fcd46d98a`, `46545a9370`, `e54f30207f`, `410131b1cd`
- Local validation and result: IMP-01 to IMP-08 in `implementation-handoff.md`; all pass except the expected red run on the base (IMP-01), one stale test fixed and rerun (IMP-02) and the older Windows PowerShell 5.1 defect (IMP-05, FU-003)
- Next recipient or routing: API/E2E (`Small` / `Low`)
- Remaining limitations or risks: AC-008 proved for PowerShell 7 only (FU-003); extra error line in bash (FU-002); Linux and Windows refusal texts not measured (R-1)
