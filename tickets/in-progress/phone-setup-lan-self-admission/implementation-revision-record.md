# Implementation Revision Record

Create `implementation-revision-record.md` before the initial implementation handoff. Add `IR-001` as the concise initial baseline, then append one entry for each later implementation round; do not create round-specific copies.

The current code and `implementation-handoff.md` remain authoritative. Record only the initial baseline or later implementation delta and rationale needed to locate and review the current result.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | `/architecture_reviewer`, `design-review-report.md`, round 1 | None (Pass; R-1/R-2 wording suggestions applied) | `Initial Baseline` | `SR-001`, `ARCH-REV-001` | Implemented per the design's Change / Refactor Sequence; ready for Code Reviewer (`architectural_risk=High`) |

## Revision Entries

### IR-001 — Admit this computer by any of its own addresses (not only loopback)

- Triggering role, report path, and round: `/architecture_reviewer`, `tickets/in-progress/phone-setup-lan-self-admission/design-review-report.md`, round 1 (`Pass`, no findings)
- Triggering finding IDs: None. Applied the report's non-blocking wording suggestions R-1 (NA-3 "Why" column: no new party trusted) and R-2 (do not repeat "rules are disjoint in effect" in a code comment).
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: `NetworkAdmission.matches` admits a connection as "this computer" when its client address is loopback **or** equals the connection's own (normalized) local address, besides loopback; `localAddress` is normalized once and reused by the Tailscale rule. All other rules unchanged.
- Related solution revision IDs: `SR-001`
- Related architecture-review revision IDs: `ARCH-REV-001`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline is recorded: the design's Change / Refactor Sequence step 1 asked for the failing unit cases to be added first, confirmed to fail on the base, then the rule implemented.
- Approved behavior or requirement IDs affected: REQ-001 (BEH-001), REQ-002 (BEH-002, BEH-003), REQ-003.
- Implementation delta:
  - `autobyteus-server-ts/src/node-access/services/network-admission.ts` `matches()`: hoisted the single `normalizeClientAddress(connection.localAddress)?.normalized` above the "this computer" check; the "this computer" condition is now `(client.family === "ipv4" ? client.normalized.startsWith("127.") : client.normalized === "::1") || client.normalized === local` (the design spec's example named this `isLoopback(client)` as shorthand; the implementation kept the existing inline loopback check rather than extracting a new function, since no second caller or problem needs one); removed the duplicate local-address normalization inside the Tailscale branch, which now reuses the same `local`. Updated the rule's inline comment with the security rationale from R-1 (no new party trusted; NAS-14; a remote device cannot complete a TCP connection with this computer's own address as its source). No comment repeats "rules are disjoint in effect" (R-2).
  - `autobyteus-server-ts/tests/unit/node-access/network-admission.test.ts`: added `NAS-62` case (self-connection over a Wi-Fi/LAN address, IPv4 and IPv4-mapped-IPv6 forms, admitted while the network is not allowed; a different device on the same not-allowed subnet still refused); extended the existing fail-closed test with the same self-connection case (the rule needs no facts snapshot).
  - `autobyteus-server-ts/docs/design/node_access_model.md`: NA-3 statement widened to include "the client address equals the connection's own local address"; NA-3 "Why" column restated per R-1 (no new party trusted, NAS-14, the TCP-reply argument); added scenario row `NAS-62`.
  - `docs/design-cases.md`: added Case 40 (this computer defined by one of its addresses).
- Changed files or areas: the four files listed above; no frontend, API, or persisted-data change (none in scope).
- Local validation and result: see `implementation-handoff.md` Checks Run (IMP-01–IMP-05).
- Next recipient or routing: `/code_reviewer` (classification carries `architectural_risk=High`, independent source review required by the team's handoff rules).
- Remaining limitations or risks: RSK-001 (self-connection source = destination measured on macOS only; carried from the design, unchanged); the AC-003 desktop-panel check and the remote-node variant (FU-001) are left to API/E2E and to the follow-up respectively, as scoped by the design.
