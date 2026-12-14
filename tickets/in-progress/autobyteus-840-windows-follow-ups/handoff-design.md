# Handoff — autobyteus-840 part 1 (FU-792-14)

- Original request: Task autobyteus-840 (the 13 follow-ups of 792 in one Task); the founder 2026-12-14: "we needed to work on this back fix right now after it's fixed though then we can release a new beta they are no user for the beta".
- Goal: "Restart now" on the Windows first start restarts the PC; a refused restart is shown plainly.
- Cause (measured, P-1): `shutdown.exe` exits 203 without `COMPUTERNAME`, which `WslHost`'s reduced environment drops.
- Documents: requirements-doc.md, investigation-notes.md, design-spec.md, solution-revision-record.md, evidence/P-1-*.
- Classification: Small / Low; direct implementation route. Self-checks and executable validation still apply.
- Constraints: nothing installed or changed on the founder's PC without his word; the PC is in the middle of the FU-792-11 run (792's API/E2E), so PC checks are coordinated with it; one heavy run at a time.
- Next: implementation, then API/E2E (AC-1 on the PC, AC-2, AC-3), delivery, then the new beta (DEC-1).
- Route: sent to `/implementation_engineer` on 2026-12-14 (rule: Architecture Design Complete, Small/Medium, Low risk).
