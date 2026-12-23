# Implementation Revision Record — autobyteus-834

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | `architecture_reviewer`, `design-review-report.md`, ARCH-REV-005 (Pass) | N/A | `Initial Baseline` | `SR-007`, `ARCH-REV-005` | Implemented; ready for code review |

## Revision Entries

### IR-001 — Shared File System, first implementation

- Triggering role, report path, and round: `architecture_reviewer`, `design-review-report.md`, fifth round: pass, asked to implement.
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: design steps 1 to 7 implemented and committed in three repositories (two proofs open, see
  the limitations); `Large` / `High` confirmed.
- Related solution revision IDs: `SR-007`
- Related architecture-review revision IDs: `ARCH-REV-005`
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline is recorded: first handoff of the implementation.
- Approved behavior or requirement IDs affected: UC-001 to UC-009 (UC-010, 011 passing through); REQ-001 to REQ-011.
- Implementation delta:
  - AutoByteus: extension contract 5 and the channel between own nodes with its carrier process; file shares, starts in a
    share, waiting runs after a restart, files by reference, shared skill links; web bridge, card, dialogs, menu; NFS
    Guide removed; module documents.
  - Extensions: the `shared-file-system` package.
  - File server: the setup tool replaced by the share/door program.
  - Found by running the built parts together in two VMs, and fixed: `ws` was not a production dependency (the carrier
    could not start on an installed node); records were renamed into place before they were on the disk (a power cut
    left the extension broken).
- Changed files or areas: see the handoff's "Key Files Or Areas" and the three branches.
- Local validation and result: IMP-01 to IMP-19 in the handoff; all pass, apart from three reds that are on the base.
- Next recipient or routing: by the handoff rules for `Large` / `High`.
- Remaining limitations or risks: N-1 (macOS questions, signed app) open before any release; N-8 shown with a stand-in
  relay only, not the real network program; macOS never run end to end; AC-022 not yet seen on the page with real agents;
  files by reference not run between two real nodes.
