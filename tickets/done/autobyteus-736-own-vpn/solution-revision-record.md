# Solution Revision Record — autobyteus-736

## Revision Index

| SR | Date | Kind | Status after |
| --- | --- | --- | --- |
| SR-001 | 2026-12-07 | Requirements + Product design integration + design | Requirements Approved (the founder's delegated approval: the Solution Designer's validation); design Ready; Large / High |
| SR-002 | 2026-12-07 | Design Impact (ARCH-REV-001 AR-001, AR-002) | Requirements unchanged; design Ready |

## Revision Entries

### SR-001 — The "Your VPN" provider (routed kind) and the provider switch

- **Trigger:** Task autobyteus-736, the founder's direction (2026-12-05…07): his own words in the notes, corrected 2026-12-07.
- **Evidence:**
  - real WireGuard (01–06), OpenVPN (07–08) and macOS `utun` (09) proofs;
  - the Product Team's approved design `own-vpn-736` (UI/UX spec, VIS-001…054), validated against C1–C9.
- **IDs:** BEH-001…006, UC-001…006, REQ-001…008, DEC-736-01…03; the design's C-1…C-6 and DS-1…6.
- **Approval:**
  - the founder delegated it: "you are validate okay after you're validate okay then you will implement";
  - the name was agreed by him ("okayyy i agree with your naming").
- **Classification:** Large / High. It changes admission, adds a stored contract field (`peers.json`), and introduces extension contract version 2.
- **Routing:** `/architecture_reviewer`.
- **Remaining gaps:** Windows route reading (unproven; API/E2E on a Windows runner, or an evidence decision); the official macOS WireGuard app (expected to behave like `wireguard-go`, unproven).

### SR-002 — The stored choice in status; the switch never strands a node

- **Trigger:** ARCH-REV-001 (Fail, Design Impact) from `/architecture_reviewer`.
  - **AR-001:** the VPN states `vpnOff` and `vpnChanged`, and `previous`, need the stored choice.
  - **AR-002:** switching from Your VPN to a Tailscale that never joins would strand a remote node.
- **The reviewer's rulings (kept):** contract v2; the accepted-ranges rule; the ownership split.
- **Changed (design-spec):**
  - C-2 `status.chosen`;
  - the new C-2a (each UIS-002 state walked, with examples);
  - C-6 rewritten: a transition hold of the old routed ranges, a bounded 60 s wait for `joined`, rollback to the old provider with its choice, `lastSwitch` in the preview, the tests;
  - the C-4 writer and reader rule (provider-alone rows only for a routed provider);
  - the refresh note.
- **Approval impact:** none. This implements REQ-006 ("keeps a remote node reachable") more strictly.
- **Routing:** back to `/architecture_reviewer` for round 2.

- **Architecture review (2026-12-07):** ARCH-REV-001 Fail (AR-001, AR-002), resolved in SR-002; ARCH-REV-002 Pass (10/10). The package went to `/implementation_engineer`. Known risk: a restart during a switch's wait.
