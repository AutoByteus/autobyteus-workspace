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

## SR-002 (2026-12-25): the four findings of the architecture review
- Trigger: `ARCH-REV-001`, round 1, `Fail`, `Design Impact`: AR-001, AR-002, AR-003, AR-004. Each was checked in the code
  and holds. Reality check: AR-001 and AR-002 are about structure; AR-003 is the growth the contract promises (MP-1);
  AR-004 is a user picking a skill in a chat.
- Prior status: requirements `Approved`, design `Ready` (SR-001). Current: the same.

| Finding | Decision | Where |
| --- | --- | --- |
| AR-001 | The kit names skill folders; `SkillService` reads them. The edge is now `skills` → `extensions`; measured: no new cycle (E-17) | Dependency rules, ownership map, walk |
| AR-002 | One process source of the kits, set by each host: the Studio's kits or `NO_EXTENSION_AGENT_KITS`; asked before it is set or loaded: an error. Every `SkillService` instance asks the same source | "Where the kits come from on each host", DS-004 |
| AR-003 | The extension contract owns the form. Unknown fields of a tool are ignored; a new type or keyword needs a new contract version; a fixed contract-8 fixture guards it | "Who owns the form of a tool in contract 8" |
| AR-004 | Each reader has a decision; the `/` menu gets the skills from a new query answered by `SkillService` | "Pages that show an agent's tools and skills" |

- Also taken from the review's suggestions: a skill's folder has the skill's name; a failing kit reload is contained and
  logged; Desktop Control keeps refusing unknown arguments and long texts.
- Approval: no renewed approval needed. AC-013 and DEC-008 are the Solution Designer's, within UC-002; the user is told,
  also that typed text can be found through memory search (DEC-005).
- Documents: design-spec.md, requirements-doc.md (AC-013, DEC-005 reasoning, DEC-008), investigation-notes.md (E-16 to
  E-21, U-02), evidence/module-graph-sr002.*, docs/design-cases.md (Case 71).
- Classification unchanged: Large, High. Remaining: U-01; DEC-007 (the user's go).
- Route: `/architecture_reviewer`, round 2.

## SR-003 (2026-12-25): the user's go for the release
- Trigger: the user, 2026-12-25: "this ticket needs beta release and also, I mean, needs both release, right? Release for both", after he was asked for it twice.
- Changed: requirements-doc.md DEC-007 and Readiness Check, solution-handoff.md. Intended behavior and design unchanged; no
  review needed. ARCH-REV-002 (`Pass` on SR-002) stands.
- Effect: delivery merges and publishes after validation without asking again: AutoByteus beta, Desktop Control, catalog
  entry, Computer Use Operator (REQ-010).
