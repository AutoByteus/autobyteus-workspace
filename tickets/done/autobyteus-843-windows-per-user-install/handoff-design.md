# Handoff — autobyteus-843 round 1 (Windows per-user install, then one beta)

- Request: Task autobyteus-843 "Start here" (FU-840-05): the founder, 2026-12-15: "always install for individual user", keep the folder choice (people use D:/E: Program Files), existing all-users copies switch by hand (DEC-3), then one beta in this Task (DEC-4).
- Documents: requirements-doc.md, investigation-notes.md, design-spec.md, solution-revision-record.md, evidence/P-2-folder-acl.txt.
- Classification: Small / High (installer deployment behaviour) → architecture review.
- Constraints: no release or tag without the founder's word (DEC-4 is his order for one beta after merge; waivers only in his own words; no stable); nothing installed or changed on his Windows PC without his word; installer tests on the isolated Windows runners; no keys or passwords.
- Route: sent to `/architecture_reviewer` on 2026-12-15 (rule: Architecture Design Complete with architectural_risk=High).
- 2026-12-15 SR-002: ARCH-REV-001 AR-001 resolved in design-spec.md (inner run, uninstaller, tests); back to `/architecture_reviewer`.
- 2026-12-15 ARCH-REV-002 Pass on SR-002 (10/10); the reviewer routes to `/implementation_engineer`.
- 2026-12-15 SR-003: UC-5 Tailscale recognition added by the founder's word (DEC-5); delta to `/architecture_reviewer`; `/implementation_engineer` told the installer part is unchanged.
- 2026-12-15 SR-004: ARCH-REV-003 AR-002/AR-003 resolved in design-spec.md; back to `/architecture_reviewer`.
- 2026-12-15 ARCH-REV-004 Pass on SR-004 (10/10); the reviewer routes change 6 to `/implementation_engineer`.
- 2026-12-15 PM: FU-843-04 is autobyteus-827 (keep out of 843); v1.5.18-beta.1 is autobyteus-844's release; 843's beta is the next number after the tags (probably v1.5.18-beta.2), and the "what rides along" line includes 844.
- 2026-12-15 SR-005: CRR-002 CR-2 resolved in design (change 6 narrowed, DEC-6); to `/architecture_reviewer` (High route), installer part continues in API/E2E.
- 2026-12-15 ARCH-REV-005 Pass on SR-005 (9.95); AR-004 (Basis line) fixed; founder already told DEC-6 in plain words; the reviewer routes to `/implementation_engineer`.

## Round 2 (SR-006, 2026-12-15)
- Trigger: on v1.5.18-beta.2 the Tailscale way is still grey on the founder's PC (P-9). Founder: fix it here, test enough this time, then a new beta (DEC-7); testing on his PC allowed without asking (DEC-8).
- Worktree as before, branch fast-forwarded to origin/personal f16a53a1cc; ticket folder moved back from tickets/done.
- Classification: Small / High (package basis); change 7 is one desktop rule. Route: `/architecture_reviewer`.
- Delivery: beta.2's receipt and round 2 close together; beta.3 after round 2 merges, with the before-tag line.
- 2026-12-15 ARCH-REV-006 Pass on SR-006 (9.95); AR-005 text fixed; the reviewer routes change 7 to `/implementation_engineer`.
