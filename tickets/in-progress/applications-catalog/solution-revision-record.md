# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline (Task autobyteus-46) | N/A | N/A | Ready for Approval | BEH-001..006; REQ-001..015; AC-001..014 | Waiting for Ryan on DEC-001 |
| SR-002 | Requirements | Ryan's decisions in the conversation, 2026-12-02 | DEC-001, DEC-014..DEC-020 | Ready for Approval | Approved | BEH-001, BEH-007; REQ-001..016; AC-001..015; SCN-005, SCN-008 | Approved by Ryan |
| SR-003 | Design | Architecture design after approval | N/A | N/A | Design Ready | all | Large / High; contract validated by prototype |

## Revision Entries

### SR-001 — Requirements baseline for the Applications catalog

- Phase and classification: Requirements, `Initial Baseline`
- Triggering input: Task autobyteus-46 from `/project_task_manager` (Ryan's direction via the autobyteus-36 designer, 2026-12-02)
- Triggering finding IDs: N/A
- Prior authoritative requirements/design status: N/A
- Current authoritative requirements/design status: requirements `Ready for Approval`; design not started
- IDs affected: BEH-001..006, UC-001..006, REQ-001..015, AC-001..014, SCN-001..007, DEC-001..014
- Scenario-basis changes: N/A (baseline)
- Why recorded: first coherent baseline, presented to Ryan for DEC-001
- Canonical sections changed: all (new)
- Supplemental artifacts: Task context proposal (input only)
- Product design evidence: N/A
- Intended behavior changed: N/A (baseline)
- Approval impact: pending; DEC-001 needs Ryan (security/owner-action choice of catalog repository and key)
- Behavior-defining supplement versions: none
- Affected design/review basis: N/A
- Post-design classification: N/A
- Applied handoff-rule outcome: N/A
- Downstream impact: N/A
- Remaining gaps: DEC-001; DEC-014 at delivery
- Next action: ask Ryan; on approval, architecture design

### SR-002 — Approved requirements: listing, folder and file installs; GitHub link removed

- Phase and classification: Requirements, `Refinement`
- Trigger: Ryan in the Solution Designer's conversation, 2026-12-02: asked whether the package import is still needed; "there is actually no install from GitHub"; how to use another person's app; marketplace vision (future, autobyteus.com not involved now); "I like your suggestion 1 2 3"; confirmed the three install ways; "as long as the bigger direction is correct you can continue".
- Prior status: Ready for Approval (SR-001). Current: Approved.
- IDs affected: DEC-001 (A, own repository and key), DEC-014 (empty listing release, yes), DEC-015 (GitHub link install removed, no compatibility), DEC-016 (install from a file), DEC-017 (GitHub URL now), DEC-018 (publisher-prefixed IDs; open format), DEC-019 (all install actions owner-only; FU-001 absorbed), DEC-020 (file install identity); BEH-001 changed, BEH-007 new; REQ-001, 002, 003, 007, 008, 010, 011, 015 changed, REQ-016 new; AC-005, 008, 009, 014 changed, AC-015 new; UC-004, 006 changed, UC-007, 008 new; SCN-008 new.
- Intended behavior changed: Yes (from SR-001).
- Approval: Ryan (user), conversation of 2026-12-02; the exact baseline is `requirements-doc.md` at SR-002.
- Next action: architecture design.

### SR-003 — Architecture design

- Phase and classification: Design, `Initial Baseline` of the design
- Trigger: approved SR-002.
- Current status: requirements Approved (unchanged); design Ready.
- Design: `design-spec.md` (data contract C-1..C-4 validated by `probes/listing-contract-prototype.mjs`; `src/distribution/` extracted from Extensions; listing subsystem; archive installer; owner gate; GitHub removal; catalog repository and founder setup script as S6 with owner action OA-001).
- Requirements impact: none. Two design details differ from words used with Ryan, without changing intended behavior: no listing-level format version (per-entry `requires` with the unknown-key rule does the job); the release tag is `listing`.
- Project documents: `DESIGN.md` rule 9 third exception (application listing contract frozen across versions); `GLOSSARY.md` Applications terms (application catalog, application listing, listing entry, listing ID, application package file, install kinds).
- Classification: `task_size` Large, `architectural_risk` High (design-spec "Task Size And Architectural Risk").
- Follow-ups: FU-002, FU-003 (FU-001 absorbed).
- Next action: handoff per rules (Architecture Design Complete).
