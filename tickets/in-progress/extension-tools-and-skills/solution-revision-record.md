# Solution Revision Record

## SR-001 (2026-12-25): requirements baseline and design
- Trigger: the user's rejection of platform-owned desktop tools after the release of autobyteus-60, and his direction
  that extensions bring their own tools and skills.
- Prior status: N/A. Current: requirements `Approved`, design `Ready`.
- Approval: the user, 2026-12-25 (requirements doc, Document Status). DEC-004, DEC-005 and DEC-007 are the Solution
  Designer's; he is told of DEC-005 and asked for the go of DEC-007.
- Evidence: a trial with a dummy extension on a built server (E-01).
- Changed during design: the address per extension became the applications' per-run session (his decision); a clash of
  tool names is logged instead of refused at Install (DEC-004).
- Documents: requirements-doc.md, investigation-notes.md, design-spec.md, docs/design-cases.md (Case 70).
- Remaining: U-01, U-02 (acceptance criteria).
- Route: `/architecture_reviewer` (Large, High).
