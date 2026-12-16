# Handoff: architecture review round 4 (autobyteus-314, SR-016)

- **Result:** `Architecture Design Complete` (revised). Size and risk are unchanged: Large / High.
- **Trigger:** the founder approved closing the CRR-001 residual (D-27): "Yeah, if you can make it more robust, why not? … If it's improvement, why not?".
- **The residual:** a card showing "choosing" stayed that way until a reload when no newer state reached it. That happens when the listener failed before it made a state, when an event was lost (an inactive run or a dropped connection), or when the server restarted while the router was choosing.

## The change

- **New wire field `ask_ms_left`.** It is the time left in the router's window when the state is sent (`askUntil − now`, at least 0), and null when the state is `ready`.
  - It is a duration, so the device's clock does not matter.
  - It goes on the event, on the GraphQL read (`askMsLeft`, replacing `askUntil`) and on the contracts schema.
- **Re-read on the card.** While the card holds `asking`, it starts one timer for `ask_ms_left` + 3 s.
  - If the card still holds `asking` when the timer fires, it reads `switchProposal` once.
  - Past the window, the server answers `ready`: the router's answer if the router made one, else the history pick, or the no-state rule.
  - A newer state cancels the timer, and the read never repeats. This is not polling.
- **UI:** unchanged. The card shows no time, as in the approved Product spec.
- **Requirements:** D-27 and AC-030 added, approved by the founder.

## Changes in `design-spec.md`

- Contract F: the fields table, the event payload and the invariants, with the new "Settling re-read" rule.
- File mapping: the GraphQL type, the contracts package and the web handler.
- A walk row.
- Risks: the CRR-001 residual is closed.
- The basis.

## Status of the other work

- Implementation of SR-015 and the CRR-005 Local Fixes (F-314-03 and F-314-04) is in progress with the implementation engineer.
- This delta adds to the same files: the web handler, the GraphQL type and the contracts schema.

## Expected

- **Review:** review the SR-016 delta.
- **On Pass:** route it to the implementation engineer under your rules, to go with the current round.
- 2026-12-16: ARCH-REV-004 Pass (10/10). Routed to `/implementation_engineer`.
