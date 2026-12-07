# Implementation Revision Record — autobyteus-736 (Your VPN, the provider switch)

The current code and `implementation-handoff.md` remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, the approved package after ARCH-REV-002 (pass) | N/A | `Initial Baseline` | SR-001, SR-002, ARCH-REV-001, ARCH-REV-002 | Implemented: core (routed kind, contract v2, switch), web (UIS-001…007), the extension package, docs; to Code Review |
| IR-002 | Code Reviewer, `code-review-report.md`, round 1 (CRR-001) | CR-001 (+ the review's optional temp-name note) | `Local Fix` | CRR-001 | Fixed: the LAN stays refused when routes cannot be read; a unique temp name for `choice.json`; to Code Review |

## Revision Entries

### IR-001 — The routed provider kind, Your VPN, and the provider switch

- Triggering role, report path, and round: Solution Designer; `design-spec.md` (Ready, SR-002) with `design-review-report.md` (ARCH-REV-002 Pass); round 1.
- Triggering finding IDs: N/A
- Classification: Initial Baseline
- Prior authoritative result: N/A
- Current authoritative result: the design implemented in full (Change Sequence 1–7). Local checks pass (see the handoff's Checks Run).
- Related solution revision IDs: SR-001, SR-002
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline is recorded: the first implementation handoff.
- Approved behavior or requirement IDs affected: REQ-001…REQ-008; C-1…C-6 (C-2a); DS-1…DS-6; DEC-736-01, DEC-736-03.
- Implementation delta:
  - Core VPN facts and routes.
  - Contract version 2.
  - The routed branch of the role, admission, responder, scanner, FoundNodes, access code, pairing, connector and peer store.
  - `ProviderSwitch`, its REST routes and the GraphQL additions.
  - The web UI per the UI/UX spec.
  - The `private-network-own-vpn` package and its tests in `autobyteus-extensions`.
  - The docs.
- Changed files or areas: listed in the handoff's Key Files. Commits `9c6631a471` (code) and `9d163b59b6` (test-only: NAS-64…67 test names, the demo operation list, a spec mock type and the VIS-039 case); extensions `5638867`.
- Local validation and result: listed in the handoff's Checks Run.
- Next recipient or routing: Code Reviewer (Large / High).
- Remaining limitations or risks:
  - Windows route reading is unproven on a real Windows VPN.
  - A node restart during a switch's wait loses the hold and the result.
  - The extension page cannot tell "off" from "standby" (an extension that is off answers no action).

### IR-002 — CR-001: the LAN stays refused without readable routes; a unique temp name for the choice

- Triggering role, report path, and round: Code Reviewer, `tickets/in-progress/autobyteus-736-own-vpn/code-review-report.md`, round 1 (CRR-001).
- Triggering finding IDs: CR-001; the review's optional note on `writeChoice`'s temporary name.
- Classification: Local Fix
- Prior authoritative result: IR-001. A VPN's accepted ranges left out only the subnets the routing table lists. `readIpv4Routes` answers `[]` on a failure or timeout, so a VPN whose own network covered the Wi-Fi/LAN subnet then accepted the LAN.
- Current authoritative result: the LAN is left out whether or not the routes can be read.
- Related solution revision IDs: N/A
- Related architecture-review revision IDs: N/A
- Related code-review revision IDs: CRR-001
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this implementation revision is recorded: the design's Security section ("LAN subnets … are never accepted through Your VPN"), DEC-736-03 and NAS-66 did not hold when route reading failed, which is a realistic state on Windows (a cold PowerShell start against a 6 s timeout).
- Approved behavior or requirement IDs affected: DEC-736-03, REQ-002 (admission), NAS-66.
- Implementation delta:
  - `describeVpns` also leaves out every other interface's own network (from its `cidr`, always known; `/0` and `/1` ignored). The routes stay the second source.
  - Your VPN's `writeChoice` writes through a random temporary name (`randomUUID`), so concurrent status reads that record new facts no longer collide on `choice.json.<pid>.tmp`.
- Changed files or areas:
  - AutoByteus commit `49c597235b`: `autobyteus-server-ts/src/remote-access/services/vpn-facts.ts`, `tests/unit/remote-access/vpn-facts.test.ts`.
  - Extensions commit `ad34684`: `private-network-own-vpn/server/index.mjs`, `tests/private-network-own-vpn.test.mjs`.
  - Docs (with the documents commit): `private_network.md` (accepted ranges) and `node_access_model.md` (NA-3, NAS-66) state the corrected rule.
- Local validation and result:
  - Each new test was first run against the unfixed source and failed there; with the fix, it passes:
    - "CR-001 NAS-66 a LAN inside the VPN's own network is never accepted, also when the routes cannot be read";
    - "status reads at the same time after the VPN came back on another interface all answer, and leave one choice file".
  - IMP-13: server typecheck, production 0 errors, the test baseline unchanged.
  - IMP-14: `tests/unit/remote-access`, `tests/unit/node-access`, `tests/unit/private-network` and the node-access architecture test: 286/286. These are every test that reaches `describeVpns` or `readHostVpns`.
  - IMP-15: the extensions suite, 37/37.
- Next recipient or routing: Code Reviewer (Large / High).
- Remaining limitations or risks: unchanged from IR-001 (Windows route reading on a real VPN; a restart during a switch's wait; FU-736-01).

