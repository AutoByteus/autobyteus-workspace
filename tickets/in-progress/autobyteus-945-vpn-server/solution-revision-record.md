# Solution Revision Record — autobyteus-945

| Revision ID | Phase | Trigger | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | The user's direction of 2026-12-24 | N/A | Draft | all | First coherent baseline |

## SR-001 — a VPN server as its own network provider
- Changed from the Task's text: the Task asked for a WireGuard server set up by hand for the user. In conversation he asked for the extension to run the server itself.
- Approval: the direction is the user's ("Let's build it"). The requirements are not yet approved as a whole.
- Evidence: `probes/hub-probe`, `evidence/01-hub-probe.txt`.
- Next: DEC-007, the open proofs, then the data contract and the design.

- 2026-12-24, after SR-001: DEC-005 (name) and DEC-007 (Product Team) decided; `product-design-request.md` added. No change to intended behavior.
- 2026-12-24: DEC-005 changed by the user to "AutoByteus WireGuard VPN"; trademark permission is needed before publishing.
- 2026-12-24: one scan on the phone (DEC-008, REQ-013, AC-010), the user's direction. REQ-007 evidence corrected: plain WireGuard takes 132 s for an idle device. The user ended the experiments; the reconnect fix is proven in implementation and API/E2E (AC-005).
