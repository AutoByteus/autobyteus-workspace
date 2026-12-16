# Handoff: architecture review round 5 (autobyteus-314, SR-017)

- **Result:** `Architecture Design Complete` (revised contract detail). Size and risk are unchanged: Large / High. Requirements are unchanged.
- **Trigger:** a question from the implementation engineer on SR-016.
  - After a restart, revisions start again at 0. The new process's no-state `ready` (revision 0) is then not higher than the old process's `asking` (revision 1 or more).
  - Under "keep the highest", AC-030's settling re-read could therefore never settle a card after a restart.
  - The implementation engineer proposed a special case: the settling re-read may replace the asking state it still holds.

## Decision

- **The special case is not taken.** It would make an exception to the one merge rule, and revisions would stay incomparable across restarts.
- **Revision is now `startedAt × 1000 + n`.**
  - `startedAt` is the `SwitchProposals` creation time in ms (the process start).
  - `n` counts the state changes in this process, from 1. A no-state answer uses `n = 0`.
  - The value stays below 2^53. GraphQL `revision` becomes `Float`, because GraphQL `Int` is 32-bit.
- **The web's only merge rule stays "keep the highest".** On a tie, which can only be two no-state answers of one process, `ready` replaces `asking`.
- **The server returns its stored state while it has one,** with no timeout answer of its own. A re-read that still finds `asking` gets `asking`, and the chooser's `ready` event follows. The chooser's deadline is 5 s before `askUntil`.

## Walks

- **Early read:** answered at the base revision, then the listener's events (base + n) win.
- **Late read:** never undoes a newer event.
- **Restart while choosing, then the settling re-read:** the new base is higher than the old base + n, so the `ready` wins and the card settles.

## Changes

- **`design-spec.md`:** contract F (the revision row, the lifecycle, the merge rule and the server answer), a validation row, two walk rows and the GraphQL mapping.
- **`solution-revision-record.md`:** SR-017.

## Expected

- **Review:** review of the SR-017 delta.
- **On Pass:** route it to the implementation engineer for the current round.
- 2026-12-16: ARCH-REV-005 Pass (10/10). Routed to `/implementation_engineer`.
