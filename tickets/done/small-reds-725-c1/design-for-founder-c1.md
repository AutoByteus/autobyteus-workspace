# C1 in plain words — when a delegated agent or Team is shut down for being idle (reviewed: architecture review Pass, 2026-12-04)

**Today.** When an agent delegates work, the copy that does it is shut down after it has been idle for a while (the grace period, 10 minutes by default), and a later message wakes it with its conversation. While the copy runs a long background job it is not shut down; one grace period after the job ends it is.

**The problem.** The countdown is started by "the copy went quiet" signals. Two weaknesses:
1. When the countdown ends and the copy is still busy, nothing happens; the copy then waits for the next "went quiet" signal. If that signal is missed (for example on a busy machine), the copy is never shut down and keeps its memory and process until its task is closed or the server restarts. A test of a delegated Team on another node (RC-12) passes on a quiet machine but failed in every run on a busy one (loads 12-80): the Team stayed up past 5 minutes after its work ended. A missed signal is the CANDIDATE cause; it is not proven (the failure was not caught with logging).
2. Today almost any event while the copy is idle restarts the countdown (a small status update, a notice), which makes the timing depend on chatter rather than on when the copy really went quiet.

**The change.** Three rules, the same for a delegated agent and a delegated Team:
1. The countdown starts when the copy becomes quiet (its turn ends), not again on every small event while it is already quiet.
2. When a background job ends, the countdown starts again: the copy is shut down one grace period after the job ends (unchanged from today).
3. When the countdown ends and the copy is still busy, a new countdown starts, again and again until the copy is quiet, so a missed signal no longer leaves a finished copy waiting. (If the copy has just started working again, the countdown starts when it next goes quiet, as today.) (This is the robust fix for the candidate cause above, not a proven fix of RC-12.)

**What you will notice.**
- A copy that finished its work is shut down about one grace period later, reliably, also on a busy machine.
- A copy whose idle time had small events in it may be shut down a little EARLIER than today (the countdown is no longer restarted by them). It is never shut down while it works: a running turn, a message waiting to be handled, a tool call waiting for your approval or a running background job still keeps it up, exactly as today.
- A copy with a background job that never ends stays up, as today (approved: no time limit while a job runs).
- Nothing changes for agents and Teams you start yourself; only delegated copies idle out.

**Could a copy never shut down, or shut down while working?** Never shut down: only while it really has work (a job running forever, as today). Shut down while working: no; the shutdown still checks for work first, exactly as today. Rule 3 only adds another check later.

**Release.** It goes into a beta first to soak and not into the stable unless you say so.
