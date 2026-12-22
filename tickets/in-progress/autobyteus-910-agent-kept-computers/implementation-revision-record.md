# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, ARCH-REV-003 Pass | N/A | Initial Baseline | SR-001 to SR-011, ARCH-REV-003 | Implemented; to Code Review |

## Revision Entries

### IR-001 — Agents stop the user's computers and make named ones that stay

- Triggering role, report path, and round: Architecture Reviewer, `design-review-report.md`, ARCH-REV-003 (SR-004)
- Triggering finding IDs: N/A
- Classification: Initial Baseline
- Prior authoritative result: N/A
- Current authoritative result: implementation complete for REQ-001 to REQ-008 and AC-010 to AC-013
- Related solution revision IDs: SR-001 to SR-011. SR-005 to SR-007 added test and web repairs during the round; SR-008 to SR-010 (DS-005) were removed again by SR-011 before any source was written.
- Related architecture-review revision IDs: ARCH-REV-003. ARCH-REV-004 and ARCH-REV-005 cover only DS-005.
- Related code-review, API/E2E, delivery revision IDs: N/A
- Why recorded: initial implementation handoff
- Approved behavior or requirement IDs affected: REQ-001 to REQ-008; AC-001 to AC-013
- Implementation delta: see `implementation-handoff.md`
- Changed files or areas:
  - `7174feaeb7` computers: server, agent tools, journal, web texts, docs, tests
  - `f19eaf4122` single-stop test harness (AC-010, baseline fix)
  - `3e5de9c436` phone settings sheet follows the App font size (AC-013, baseline fix)
  - `c4d37dac6c`, `b1d5a4c0c6` two web tests (AC-013, baseline fixes)
  - `029dfd291b` stream check knows the helper that waits (AC-012, baseline fix)
  - `854a0c760b` NAS-83 to 85 and 87 to 89 named and proven (AC-011, baseline fix)
  - `4547750c0e`, `e57f6d014c` phone case at `/rest/vault`, left without the NAS-86 name (AC-011)
- Local validation and result: `implementation-handoff.md`, Checks Run (IMP-01 to IMP-18)
- Next recipient or routing: Code Reviewer
- Remaining limitations or risks: the real-engine case is not written or run; NAS-86 red (FU-910-06); FU-910-07 and FU-910-08 red on the base
