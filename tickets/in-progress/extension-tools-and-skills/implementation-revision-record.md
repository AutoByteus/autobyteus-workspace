# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, round 2 (`Pass`) | AR-005, AR-006 (Low) | `Initial Baseline` | SR-001 to SR-003, ARCH-REV-001, ARCH-REV-002 | Implemented, ready for code review |

## Revision Entries

### IR-001 — Extensions bring their own tools and skills (contract 8)

- Triggering role, report path, and round: Architecture Reviewer, `design-review-report.md`, round 2.
- Triggering finding IDs: N/A (baseline). AR-005 and AR-006 are included.
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented and checked at implementation scope; see `implementation-handoff.md`.
- Related solution revision IDs: SR-001, SR-002, SR-003
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Related code-review, API/E2E, delivery revision IDs: `N/A`
- Why this baseline is recorded: first implementation of the reviewed design.
- Approved behavior or requirement IDs affected: UC-001 to UC-008, REQ-001 to REQ-010.
- Implementation delta: extension contract 8 (declared agent tools and packaged skills); agent kits and a tool gateway
  in the node; `extensionIds` on agent definitions and in personal settings; extension tools on both tool routes and
  extension skills on every runtime, with live updates; the web pages; Desktop Control 2.0.0 and the operator; desktop
  code removed from AutoByteus.
- Changed files or areas: `autobyteus-server-ts`, `autobyteus-web`, `docs/`, `GLOSSARY.md`, `TEST-CATALOG.md`;
  `autobyteus-extensions` (`899aae1`); `autobyteus-agents` (`da1411d`).
- Local validation and result: IMP-01 to IMP-17 in `implementation-handoff.md`. IMP-04 failed in one file (test fakes
  without `extensionIds`), fixed in `731a49dfc2` and `fc793d3edb` and rerun. The other failures named there are the
  environment's or the base's.
- Next recipient or routing: code review (`Large`, `High`).
- Remaining limitations or risks: AC-002 with the real Claude and Codex and AC-012 are not tried; type and range
  refusals are worded by AutoByteus; `server/index.mjs` of Desktop Control is above 500 lines (FU-001); the base moved,
  with one document conflict.
