# Handoff — autobyteus-840 part 2 (840-F3: black desktop after each start)

- Original request: API/E2E's FU-792-11 finding F3 on the founder's PC (Computers > Your AutoByteus black ~135 s after every start in mirrored mode; he disliked the wait). The founder 2026-12-14: "if you already found and you're able to find the solution fix it in the current ticket why not" (DEC-4).
- Goal: the desktop appears within seconds of each start (REQ-4…6, AC-4…6).
- Cause: X programs start before Xvnc's socket exists, fall back to TCP 127.0.0.1:6099, and WSL's mirrored mode never refuses a closed loopback port (P-5…P-7; microsoft/WSL#10855). The general loopback wait is Microsoft's bug and stays out of scope (DEC-5, FU-840-02).
- Documents: requirements-doc.md (part 2), investigation-notes.md (P-5…P-7), design-spec.md (Part 2), solution-revision-record.md (SR-002), follow-ups.md, evidence/FU-792-11-F3-*.
- Classification: Small / Low; direct implementation route. Self-checks and executable validation still apply.
- Workspace: the same worktree and branch as part 1 (`codex/autobyteus-840-windows-follow-ups`); part 1 is being released as v1.5.17-beta.3 by the delivery engineer, so start from the branch's current head and keep part 2 in its own commits.
- Constraints: one heavy run at a time on the founder's PC; the WSL archive build is heavy, run it once.
- Reach: new installs only (the image is imported once; FU-792-01); the PC check needs a fresh import.
- Next: implementation, then API/E2E (AC-4 on the PC with the new archive, AC-5, AC-6), delivery, then the next beta with part 3 (840-F1) if ready.
- Route: sent to `/implementation_engineer` on 2026-12-14 (rule: Architecture Design Complete, Small/Medium, Low risk).
