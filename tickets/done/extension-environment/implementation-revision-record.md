# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | architecture reviewer, `design-review-report.md`, round 2 (Pass) | AR-006 (Low, documents) | `Initial Baseline` | `SR-003`, `ARCH-REV-002` | Implemented; ready for code review |

## Revision Entries

### IR-001 — An extension is offered only on a desktop it works on

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, round 2
- Triggering finding IDs: AR-006
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented; `implementation-handoff.md`
- Related solution revision IDs: `SR-003`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: initial implementation
- Approved behavior or requirement IDs affected: REQ-001 to REQ-008; UC-001 to UC-012
- Implementation delta: the optional `requires.desktop` field, its reader and rule, one reader of the node's desktop, the GraphQL fields, the card's sentence, the archive check, the extensions repository's form check and Desktop Control 2.0.1
- Changed files or areas: AutoByteus `d1ac2769b7`, `576623eb15`; extensions `c22e863`
- Local validation and result: IMP-01 to IMP-13 in the handoff
- Next recipient or routing: code reviewer (`Medium` / `High`)
- Remaining limitations or risks: no real Windows archive, packaged app, KDE or X11 session; three checks red on the base are already filed (autobyteus-823 FU-001, autobyteus-69 FU-004, autobyteus-910 FU-910-10)
