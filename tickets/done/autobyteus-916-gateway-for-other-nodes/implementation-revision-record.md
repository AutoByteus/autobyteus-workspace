# Implementation Revision Record: autobyteus-916

The current code and `implementation-handoff.md` are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, ARCH-REV-002 Pass | `N/A` | `Initial Baseline` | SR-005, SR-006, ARCH-REV-002 | Implemented; Medium / High confirmed; to code review |
| IR-002 | Code Reviewer, `code-review-report.md`, CRR-001 Fail; then ARCH-REV-003 Pass | CR-001, CR-002 | `Design Impact` (CR-001), `Local Fix` (CR-002) | SR-007, ARCH-REV-003, CRR-001 | Both fixed; Medium / High confirmed; to code review |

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

### IR-002 — The address list asks admission; closing does not wait

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md`, CRR-001 (Fail). The design was
  corrected (SR-007) and passed architecture review (`design-review-report.md`, ARCH-REV-003), which asked for both
  findings in one round
- Triggering finding IDs: CR-001, CR-002
- Classification: `Design Impact` (CR-001), `Local Fix` (CR-002)
- Prior authoritative result: CRR-001 Fail on the IR-001 implementation
- Current authoritative result: implemented at `ed661ff131`, docs at `413846f82b`; implementation checks pass except
  the reds that are on the base (`NAS-86`; `test:native-input-history` stands from round 1)
- Related solution revision IDs: SR-007
- Related architecture-review revision IDs: ARCH-REV-003
- Related code-review revision IDs: CRR-001
- Related API/E2E / delivery revision IDs: `N/A`
- Why recorded: rework after code review
- Approved behavior or requirement IDs affected: UC-001, UC-003; REQ-001, REQ-003; AC-004
- Implementation delta:
  - CR-001: `NetworkAdmission.acceptsNetworkOf(localAddress)` and `ipNetworksOverlap`; `mcpGatewayAddresses` receives
    the question from the composition root and no longer reads `localNetwork.allowed`
  - CR-002: `pinned-fetch.ts` closes with `destroy()`
- Changed files: `autobyteus-server-ts/src/node-access/{domain/ip-network,services/network-admission}.ts`,
  `src/mcp-gateway/mcp-gateway-addresses.ts`, `src/compositions/node-access-composition.ts`,
  `autobyteus-ts/src/tools/mcp/server/pinned-fetch.ts`; tests `network-admission.test.ts`,
  `mcp-gateway-addresses.test.ts`, `http-managed-mcp-server.test.ts`; `docs/modules/mcp_gateway.md`. No web change
- Commits: `ed661ff131`, `413846f82b`
- Local validation and result: IMP-12 (red before the fix), IMP-13..IMP-19 and IMP-10 again, in the handoff
- Next recipient or routing: code review (Large or High route)
- Remaining limitations or risks: AC-002 and AC-003 not run; CR-002 proven at the client's `close()`, not through a
  running node; a local network listed only in part shows its address, by design (SR-007)
