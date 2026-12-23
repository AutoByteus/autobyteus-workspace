# Implementation Revision Record (autobyteus-782)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, ARCH-REV-002 Pass | `N/A` | `Initial Baseline` | `SR-002`, `ARCH-REV-002` | Implemented at `79bd8d7bae` |

## Revision Entries

### IR-001 — One phone permission list and the data folder rule

- Triggering role, report path, and round: Architecture Reviewer, `design-review-report.md`, ARCH-REV-002 (Pass)
- Triggering finding IDs: `N/A`
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implementation complete at `79bd8d7bae`; see `implementation-handoff.md`
- Related solution revision IDs: `SR-002`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review / API/E2E / delivery revision IDs: `N/A`
- Why this baseline is recorded: first implementation handoff
- Approved behavior or requirement IDs affected: REQ-001 to REQ-007, UC-001 to UC-008
- Implementation delta: one phone list for REST, WebSocket and GraphQL; a check on every GraphQL root field; the data
  folder rule for phones in every file path; owner-action lists and 31 `requireOwner` calls removed; the web's record of
  what the phone sends; docs
- Changed files or areas: `autobyteus-server-ts/src/{api,node-files,node-access}`, its tests and docs;
  `autobyteus-web/scripts`, `autobyteus-web/demo/graphql`; `GLOSSARY.md`, `docs/future-tickets`
- Commits: `fee2e780b0` (failing tests on the base), `ad5b04f6dd` (the change), `79bd8d7bae` (refusal log line, docs)
- Local validation and result: IMP-01 to IMP-08 in `implementation-handoff.md`
- Next recipient or routing: Code Reviewer (architectural risk `High`)
- Remaining limitations or risks: AC-007 (Docker node), AC-006 on Linux, the fresh-start build and the node desktop screen
  are not run; phone probe case MSP-114 fails on the base too (FU-782-02)
