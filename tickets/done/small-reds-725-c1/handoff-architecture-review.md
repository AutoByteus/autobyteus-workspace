# Architecture Design Complete — small-reds-725 C1 (autobyteus-725 item C1 = 709)

- From: Solution Designer, 2026-12-04 · To: `/architecture_reviewer` (task_size `Medium`, architectural_risk `High`)
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/small-reds-725-c1` · Branch: `codex/small-reds-725-c1` · Base: Round C's tree `c3407672f4` (on `origin/personal` @ `76049d5fe1`) · Target: `origin/personal` (after Round C merges)
- Ticket folder: `tickets/in-progress/small-reds-725-c1/` — `requirements-doc.md` (Round C's, approved within the direction), `investigation-notes.md`, `design-spec.md` (Ready for review), `solution-revision-record.md`, `design-for-founder-c1.md` (plain words, for the founder after your review)

## The request

Decide ONE owner for "a quiet signal arms a delegated copy's idle timer" (today two product paths re-arm after a task ends, one redundant: 701 IMP-11) for both the agent and the Team owner, and make a missed quiet signal unable to keep a finished copy up for good (RC-12's candidate cause: a fire that finds the copy not quiet does nothing; not proven). The design: one policy in the schedule's module (arm on a change into quiet per agent/member; cancel on running; arm on a task's end; a not-quiet fire arms once more; a failed shutdown does not), the owners mapping their events and returning a three-outcome fire answer (the Team's ambiguous boolean removed).

## What I ask the review to judge

- The policy's owner placement (the schedule's module) versus keeping it in each owner (Principle 13).
- The three-outcome fire answer and its use in the gate (no re-arm inside the gate).
- Rule 1's per-member transition state for a Team, and its effect on Teams whose members alternate.
- Rule 3's bound (one more grace period; a never-ending task fires once per grace period) and the 546 Round C lesson (no re-arm after a failed shutdown).
- The "earlier than today" effect of rule 1 against the approved requirements (idle-shutdown-background-tasks REQ-002/REQ-003).

## Gates after a Pass

Your Pass comes to me; I bring the plain-words design to the PM for the founder (DEC-C5). No product build before his word; then direct implementation; the change soaks in a beta, not the stable.

## Route

- 2026-12-04: `Architecture Design Complete` → `/architecture_reviewer`.
