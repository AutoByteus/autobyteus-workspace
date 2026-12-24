# Solution Revision Record
| ID | Phase | Trigger | Prior | Current | Affected | Result |
| --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial baseline, autobyteus-60 | N/A | Ready for Approval | UC-001 to UC-007, REQ-001 to REQ-012 | Feasibility proven in a test desktop; approval asked |
| SR-002 | Requirements approval; design | User's answer; contract prototype | SR-001 | Approved; design ready | REQ-003, 011, 012 clarified; DEC-001 to 004 decided | Architecture design complete, Large, High |
| SR-003 | Design revision | ARCH-REV-001 (Fail, Design Impact), AR-001 to AR-008 | SR-002 | Ready | Data contract, readiness, card states; UC-002, AC-004, REQ-011 wording; DEC-008 | Back to architecture review |
| SR-004 | Requirements | The user: "write to release like a beta and also the extension in your release in the requirement as well" | SR-003 | Approved | REQ-013, AC-011 added | Delivery scope only; design and implementation unchanged |

## SR-001: feasibility and first requirements
- Classification: Initial Baseline. Evidence: investigation-notes E-01 to E-11.
- Intended behavior: new. Approval: pending with the user, with DEC-001 to DEC-004.
- Design, review and routing: N/A. Next: the user's answers and the check on his desktop; then a picture of the card; then design.

## SR-002: approval and design
- Classification: approval, evidence and technical design. The user approved the proposal and handed design choices to us (2026-12-24).
- Clarified within the approved direction: pictures reach the agent's model provider and stay in its conversation (REQ-011,
  REQ-012, now on the card); one screen, any display scale (REQ-003). No requirement was dropped or narrowed.
- Evidence: E-12 to E-17. The prototype changed the design twice: position mapping (E-13) and the helper's end (E-14).
- Design: `design-spec.md`; review required (new trust boundary, three repositories). Next: architecture review.

## SR-003: outcomes the contract did not carry
- Classification: Design Impact, within the approved scope; no approved behavior changed. All eight findings accepted.
- AR-001 `inUse` apart from the name, and a name source for every live run. AR-002 `incomplete` with `turnOn`. AR-003 card states
  3 to 9. AR-004 `failed`, the table of ends, time limits. AR-005 `stop` and `start` delete all pictures. AR-006 `Lookup` first,
  1 s limit, DEC-008. AR-007 readiness rule, packages, `status(ctx)`. AR-008 import added.
- New from our own runs: `screenGone` (E-21), and a logout is not a stop (E-22, the reviewer's open point MP-5).
- Cause: the first walk followed the prompt's one switch we knew, and named success and refusals but no failures. The walk
  now goes through every control the desktop shows and every way a program can end.

**Release decision (2026-12-24, no new solution revision):** the user asked for the extension's public release: DEC-009. Behavior and design are unchanged.

## SR-004: the releases are a requirement
- Classification: requirement added at the user's request, 2026-12-24. It turns DEC-009 into REQ-013 and AC-011. The design already
  has the release order (Change / Refactor Sequence, step 3), so no design, review or implementation work changes.
