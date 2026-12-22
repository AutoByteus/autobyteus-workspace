# Implementation Revision Record: autobyteus-916

The current code and `implementation-handoff.md` are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, ARCH-REV-002 Pass | `N/A` | `Initial Baseline` | SR-005, SR-006, ARCH-REV-002 | Implemented; Medium / High confirmed; to code review |

## Revision Entries

### IR-001 — `https` gateway addresses for other nodes, checked by certificate fingerprint

- Triggering role, report path, and round: Architecture Reviewer, `design-review-report.md`, ARCH-REV-002
- Triggering finding IDs: `N/A`
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented at `a6bf3377fe`; implementation checks pass except two reds that are on the
  base (`NAS-86`, `test:native-input-history`)
- Related solution revision IDs: SR-005 (design implemented); SR-006 (beta release after the merge, no code change)
- Related architecture-review revision IDs: ARCH-REV-002
- Related code-review / API/E2E / delivery revision IDs: `N/A`
- Why this baseline is recorded: first implementation handoff of the SR-005 design. An SR-003 round (web only) was
  paused before this; its commit `f83a55219e` is superseded and its module is removed
- Approved behavior or requirement IDs affected: UC-001..004; REQ-001..006 (REQ-007 is delivery's)
- Implementation delta: one owner for the certificate fingerprint and for the node's https addresses; the MCP client
  checks the certificate an address names; `GET /rest/mcp-gateway/addresses`; the panel lists the addresses; docs
- Changed files or areas: see the handoff, "Key Files Or Areas"
- Commits: `187ce4467f` (test before the move), `c2d520a38d`, `9c689ee49e`, `a3811a7757`, `9deb882c29`, `9a2e57202e`,
  `e2bca2000e`, `a6bf3377fe`
- Local validation and result: IMP-01..IMP-11 in the handoff
- Next recipient or routing: code review (Large or High route)
- Remaining limitations or risks: AC-002 (second machine) and AC-003 (tool call from a Docker node) not run; the Phone
  Setup step and the other points under the handoff's "Known Risks"
