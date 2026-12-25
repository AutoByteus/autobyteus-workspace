# Solution Revision Record
| ID | Phase | Trigger | Prior | Current | Affected | Result |
| --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial baseline, autobyteus-60 | N/A | Ready for Approval | UC-001 to UC-007, REQ-001 to REQ-012 | Feasibility proven in a test desktop; approval asked |
| SR-002 | Requirements approval; design | User's answer; contract prototype | SR-001 | Approved; design ready | REQ-003, 011, 012 clarified; DEC-001 to 004 decided | Architecture design complete, Large, High |
| SR-003 | Design revision | ARCH-REV-001 (Fail, Design Impact), AR-001 to AR-008 | SR-002 | Ready | Data contract, readiness, card states; UC-002, AC-004, REQ-011 wording; DEC-008 | Back to architecture review |
| SR-004 | Requirements | The user: "write to release like a beta and also the extension in your release in the requirement as well" | SR-003 | Approved | REQ-013, AC-011 added | Delivery scope only; design and implementation unchanged |
| SR-005 | Design revision | CRR-004, CR-004 (API-V02 failed AC-002) | SR-004 | Ready | One fixed app id; DEC-010, DEC-011 new, DEC-008 narrowed; REQ-002, REQ-010, AC-002, AC-008, UC-006 wording | Back to architecture review |
| SR-006 | Design revision | DR-001 (delivery: contract version 5 is taken) | SR-005 | Ready | Contract version 6; DEC-012 new; Chinese status line | Back to architecture review |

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

## SR-005: the permission has a name of its own
- Classification: Design Impact, within the approved scope. REQ-002 already promised a remembered permission; the design did not keep it.
- Cause in the design: the desktop stores the permission under an app id that comes from how the node was started. I had that as an
  open point and a risk "to check with the user" instead of testing it, though scope names can be tested without his desktop.
- Change: the extension names itself (`com.autobyteus.DesktopControl`) before every session and stops when the desktop does not accept
  that. This needs one file outside its folder, deleted on Remove (DEC-010). Portals without that call are "not supported" (DEC-011).
- The app restarting in a scope of its own after an update (CG-12) needs no design of its own: the id no longer depends on the scope.
- Evidence: E-25 to E-28, `evidence/app-id/`. Card and its texts: unchanged. Core: unchanged. Approval: Solution Designer, under
  the user's delegation of design choices; user informed 2026-12-24.

## SR-006: the contract version moved
- Classification: Design Impact, within the approved scope. Two tickets took the same next number; the other one was merged and released first.
- Change: version 6 for the role, for `stop(ctx, { removing })` and for the packer's "all of `server/`", so that version 5 keeps the
  meaning it was released with. If autobyteus-945 is merged before us we take 7, without a new design round. Checked at both merges.
- Added in passing: Desktop Control's own status line in Chinese. FU-006 left it out because the contract had no field for it; version 5 brought one.
- Evidence: E-29, E-30. Behavior, card page, session program and tools: unchanged. Approval: Solution Designer, under the user's delegation.

**Contract version 7 (2026-12-25, no new solution revision):** autobyteus-945 reached `origin/personal` first, so the rule of DEC-012 applies: 6 → 7.
Nothing else in the design changes, so no new review; implementation merges, renumbers and reruns what the merge touches.

**Release before the user's check (2026-12-25, no new solution revision):** decided by the user, DEC-013. Only the time and place of AC-002, AC-007 and
AC-010's last evidence change; behavior and design do not.
