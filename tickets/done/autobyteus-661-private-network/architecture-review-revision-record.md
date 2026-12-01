# Architecture Review Revision Record — autobyteus-661

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1 / Architecture Design Complete (Large / High), 2026-11-27 | SR-001 | N/A | Fail (Design Impact) | AR-001…AR-006 |
| ARCH-REV-002 | Round 2 / ARCH-REV-001 resolution, 2026-11-27 | SR-001 (revised) | Fail | Fail (Design Impact) | AR-001…AR-006 resolved; AR-007 new |
| ARCH-REV-003 | Round 3 / AR-007 consolidation, 2026-11-27 | SR-001 (revised) | Fail | Fail (Design Impact) | AR-007 narrowed to three contract lines |
| ARCH-REV-004 | Round 4 / three contract lines, 2026-11-27 | SR-001 (revised) | Fail | Pass | AR-007 resolved |

## Revision Entries

### ARCH-REV-001 — Initial review of the Stage 2 design

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network/tickets/in-progress/autobyteus-661-private-network/design-review-report.md`
- Review round and trigger: round 1; `handoff-architecture-review.md`.
- Triggering role, report path, and finding IDs: Solution Designer; N/A.
- Relevant solution revision IDs: SR-001.
- Prior authoritative decision: N/A.
- Current authoritative decision: `Fail`, Design Impact.
- Baseline established:
  - The target is 30 commits past the design's base and includes the autobyteus-581 merge (sandbox nodes, the provider relay through a paired node).
  - Direction accepted, kept as rulings unless new evidence appears:
    - contract first;
    - caller identity from the network program over a local socket;
    - node keys for every pairing;
    - the role reached through the Extension Manager;
    - a sealed, narrow migration;
    - PoC 2a before the dependent build Tasks.

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - AR-001: rebase on 581 (sandbox pairing, stored `role`, migration shapes);
  - AR-002: NA-9 replay and receiver rules in §5;
  - AR-003: three peer senders;
  - AR-004: the PAC address range versus the system Tailscale;
  - AR-005: the Windows caller hand-over;
  - AR-006: change inventory, route table, vocabulary.
- Material classification changes: none (Large / High). AR-001 may hold a Requirement Gap (existing sandboxes after the update).
- Recommended recipient: `/solution_designer`.
- Remaining risks: PoC-provisional items; same-user local processes on `caller.sock`.

### ARCH-REV-002 — Round 2: AR-001…AR-006 resolved; AR-007 consolidation open

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network/tickets/in-progress/autobyteus-661-private-network/design-review-report.md`
- Review round and trigger: round 2; Solution Designer handoff; design-spec "Revisions after ARCH-REV-001"; pairing-contract §1 and §5.
- Relevant solution revision IDs: SR-001 (revised).
- Prior authoritative decision: Fail. Current authoritative decision: Fail (AR-007 only).
- What changed: every round-1 finding is resolved in substance at `80420a8bf6`. The fixes sit in an overlay section, and the body, contract §2–§4b and REQ-007 still contradict them.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open | Resolved | design-spec Revisions AR-001; contract §1 | `relation` / `sandbox`; the host-driven sandbox spine; re-pairing by the host; fixtures; no release contains 72cdfd1d70 |
| AR-002 | Open | Resolved | contract §5 | NA-9 fields and refusals; APP 26/26 |
| AR-003 | Open | Resolved | Revisions AR-003 | `PeerRequestSigner` + `PeerConnector` for all three senders |
| AR-004 | Open | Resolved | Revisions AR-004 | PAC only while joined, only the machine-list addresses, DIRECT otherwise |
| AR-005 | Open | Resolved | Revisions AR-005 | Platforms stated; Windows named pipe; Windows runner test |
| AR-006 | Open | Resolved | Revisions AR-006 | Inventory, route table, GLOSSARY, `FoundNodes`, `addedAt` |

- New finding: AR-007 (Medium): fold the revisions into the body (design-spec `:49, :59, :74, :85, :86, :95, :110, :122, :142`); make contract §2–§4b and the walks use the `/rest/remote/...` paths; align REQ-007's 60 s with §5's 300 s.
- Material classification changes: none (Large / High).
- Recommended recipient: `/solution_designer`.
- Rulings: the round-2 substance is accepted. Round 3 checks consistency only.

### ARCH-REV-003 — Round 3: body consolidated; three contract lines remain

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network/tickets/in-progress/autobyteus-661-private-network/design-review-report.md`
- Review round and trigger: round 3; Solution Designer handoff (AR-007).
- Prior authoritative decision: Fail. Current authoritative decision: Fail (AR-007 only).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-007 | Open | Partly resolved; still open | design-spec body, use-case-spines, REQ-007 | The body, paths and REQ-007 are consistent (grep and reading). Still stale in pairing-contract.md: `:29` grant `role` (should be `relation`, `nameForAsker`), `:36-37` examples with `role`, `:78` "role from the grant". |

- New finding IDs: none.
- Recommended recipient: `/solution_designer`.
- Rulings: unchanged. Round 4 checks only these three lines.

### ARCH-REV-004 — Round 4: AR-007 resolved; Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-661-private-network/tickets/in-progress/autobyteus-661-private-network/design-review-report.md`
- Review round and trigger: round 4; Solution Designer message (pairing-contract.md `:29`, `:36-38`, `:78`).
- Prior authoritative decision: Fail. Current authoritative decision: Pass.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-007 | Open (three lines) | Resolved | pairing-contract.md | The grant record has `relation` / `nameForAsker`; the examples have `relation`, `addedAt` and a sandbox example; §3 says "relation from the grant"; no peer-record `role` is left |

- New finding IDs: none.
- Note: v1.5.15-beta.3 (`32edb7532d`) now contains 581. The design already migrates and re-pairs released sandbox rows; only the fact line is out of date.
- Recommended recipient: `/implementation_engineer`, with `/solution_designer` informed. The first routing to the Solution Designer only was corrected the same day: the founder said the complete work, build included, belongs to this ticket.
