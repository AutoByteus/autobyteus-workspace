# Handoff Summary: autobyteus-49

**Change.** An application's messages to AutoByteus travel on a pipe of their own, so `worker.stdout.log` no longer receives what the application answers. Two faults in the same code are fixed: damaged multi-byte characters in long answers, and an answer lost after output without a line break.

**State.** Delivered: merged into `origin/personal` as `09d92782565e61ae1a0eb0cc8d1c945533e7bf69` after the Project Task Manager's clearance. No release.

- Ticket tip `10c081e679`; the base `8a5a843427` had been merged into the branch as `d973312b31`.
- Verification: AC-001, 002, 005, 006 and 007 proven from the evidence (release-deployment-report.md). API/E2E confidence 95%. No user check needed; no accepted unverified risk.
- The ticket worktree and local branches are removed; the main checkout is up to date.

**Not covered.** macOS, native Windows, and the packaged desktop app itself (its runtime was run). On a server run natively on Windows, messages sent just before the worker exits may be lost (FU-003, reasoned, not observed).

**For users.** Logs written before the update keep the answers they hold (DEC-004).

**Follow-ups:** FU-001 to FU-005 in `follow-ups.md`, none urgent; FU-002 already sent.
