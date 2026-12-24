# Solution Revision Record — autobyteus-945

| Revision ID | Phase | Trigger | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | The user's direction of 2026-12-24 | N/A | Draft | all | First coherent baseline |
| SR-002 | Requirements | Review of the Product Team's design | Draft | Draft | UC-001, 003, 007, 008, 011; REQ-005, 013, 014, 015; AC-011, 012; DEC-009 | Port can be changed; cloud start by command; new codes without removing devices |
| SR-003 | Requirements | The final design and its open choice | Draft | Draft | UC-005, REQ-013, AC-010, DEC-010 | Design approved; the phone connects with one tap |
| SR-004 | Requirements approval and architecture | The merged design; the measurements | Draft | Requirements Approved; design Ready | all | Contract, design spec; Large, High |

## SR-001 — a VPN server as its own network provider
- Changed from the Task's text: the Task asked for a WireGuard server set up by hand for the user. In conversation he asked for the extension to run the server itself.
- Approval: the direction is the user's ("Let's build it"). The requirements are not yet approved as a whole.
- Evidence: `probes/hub-probe`, `evidence/01-hub-probe.txt`.
- Next: DEC-007, the open proofs, then the data contract and the design.

- 2026-12-24, after SR-001: DEC-005 (name) and DEC-007 (Product Team) decided; `product-design-request.md` added. No change to intended behavior.
- 2026-12-24: DEC-005 changed by the user to "AutoByteus WireGuard VPN"; trademark permission is needed before publishing.
- 2026-12-24: one scan on the phone (DEC-008, REQ-013, AC-010), the user's direction. REQ-007 evidence corrected: plain WireGuard takes 132 s for an idle device. The reconnect fix was left unmeasured. (Corrected 2026-12-24: this entry said "the user ended the experiments". He did not; how much to test is the Solution Designer's decision.)

## SR-002 — from the design review
- Cause: the design showed a fixed port, no way to start on a server without a window, and an address change that made the owner remove every device.
- Result: `product-design-review.md`. The main path of the design is approved; the final pictures are pending.
- Next: the final design, then the data contract and the architecture.

## SR-003 — final design approved
- Design commit `772bdf6d`: the seven points are built. Checked from the specification and the pictures, not by operating it.
- The phone app connects with one tap instead of by itself (DEC-010).
- Next: the merge, then the data contract and the architecture.
- 2026-12-24: `data-contract.md` drafted ahead of the approval; not validated and not approved.
- 2026-12-24: contract probe added and run (`evidence/03-contract-probe.txt`). It changed the contract: a one-time ip for codes, and `ack`. Reconnect after a crash is being measured.

## SR-004 — requirements approved, design ready
- Approval: by the Solution Designer within the user's direction ("Let's build it"; "Your solution designer, you decide, okay?"). No open decision changes scope. The user is informed in the conversation.
- Evidence changed: REQ-002, 007, 009, 011, 013, 015 (`evidence/03` to `05`, code reading). No change to intended behavior.
- Contract: version 6 on top of autobyteus-834; an added phone gets an ordinary pairing link; new fields `homeNetwork`, `lastSent`, `refused`, `server.devices`, `last-known.json`; the cloud command's messages.
- Design: `design-spec.md`. Classified Large, High. Next: architecture review.
- Order: the program, the launcher and the phone apps can start now; the node, the package and the web app wait for autobyteus-834.
