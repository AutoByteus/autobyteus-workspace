# Solution Revision Record — autobyteus-22

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed | Initial baseline: Task autobyteus-22 (items A–E) + PTM merge-plan conditions | N/A | N/A | Requirements Approved for A, B, C, D.1, D.2, E; Ready for Approval for D.3 (DEC-005). Design Ready for A–E except D.3 (Blocked on DEC-005) | BEH-A1..E1, REQ-A1..E2, AC-A1..E2 | A, B, C, D.1, D.2, E handed off; D.3 awaits the user's DEC-005 answer |
| SR-002 | Mixed | ARCH-REV-001 Fail (AR-001..AR-007, Design Impact) | AR-001..AR-007 | Design Ready (A–E), D.3 Blocked | Requirements Approved (refined within direction) for A–E; Design Ready for A–E; D.3 Blocked (DEC-005) | BEH-A1, BEH-B4, REQ-B4, AC-A1, AC-B5, DEC-008 | Revised design back to architecture review |
| SR-003 | Mixed | Implementation engineer's Design Impact (Antigravity availability check) | E-B12 | Design Ready (A–E), D.3 Blocked | Requirements Approved (refined within direction); Design Ready for A–E; D.3 Blocked | BEH-B4, REQ-B4, AC-B5, DEC-009 | Delta to architecture review |
| SR-004 | Mixed | Code review failure-origin CRR-002 of API-07b (CR-001, Design Impact) | CR-001, E-B13, E-B14 | Design Ready (A–E), D.3 Blocked | Requirements Approved (refined within direction); Design Ready for A–E; D.3 Blocked | REQ-B1, AC-B6, DEC-010, DEC-011 | Delta to architecture review |

## Revision Entries

### SR-001 — Small follow-ups batch: baseline requirements and design

- Phase and classification: Mixed, `Initial Baseline`
- Trigger: Task autobyteus-22 from `/project_task_manager` (merged smaller follow-ups) and the PTM's later comment with the Mac node's merge-plan conditions (CON-001..CON-004).
- Triggering finding IDs: N/A
- Prior status: N/A
- Current status: requirements `Approved` for A, B, C, D.1, D.2, E; `Ready for Approval` for D.3. Design `Ready` except D.3 `Blocked` (DEC-005).
- IDs affected: all of BEH/REQ/AC/SCN A–E; DEC-001..DEC-007.
- Scenario basis: SCN-A1, B1, C1, D1, D2, E1 supported normal scenarios; SCN-D3 pending DEC-005.
- Why recorded: first coherent baseline after investigation and reproductions (SD-B1..B4, SD-C1, SD-E1..E4).
- Canonical sections: all of `requirements-doc.md`, `investigation-notes.md`, `design-spec.md` (new).
- Supplemental artifacts: `evidence/` (probes and logs listed in the investigation notes); `follow-ups.md` (FU-001, FU-002).
- Product design evidence: none (no Product Design requested).
- Intended behavior changed: N/A (baseline).
- Approval: A, B, C, D.1, D.2, E approved by the Solution Designer within the Task's direction, user informed in the Solution Designer's conversation on 2026-12-03. D.3: DEC-005 `Needs user`, asked in the same message; not approved.
- Behavior-defining supplements: none.
- Design/review basis: N/A (first design).
- Classification: task_size Medium, architectural_risk High (security boundaries in A and D.3; four runtime backends' turn handling in B).
- Handoff: A, B, C, D.1, D.2, E handed off per the handoff rules (the Task says to keep the other items moving while one waits for a user decision); D.3 is excluded from this round and follows as SR-002. Handoff file: `handoff-SR-001.md` in this folder.
- Downstream impact: none yet.
- Remaining gaps: DEC-005.
- Next action: record the user's DEC-005 answer as SR-002, finish the D.3 design and route it as a separate round (its own commit). Merge hold stands (PTM confirms before any merge into origin/personal).

### SR-002 — Architecture review round 1 corrections

- Phase and classification: Mixed. `Design Impact` (AR-001, AR-002, AR-003, AR-007) plus `Refinement` of requirements within the direction (no scope change).
- Trigger: ARCH-REV-001 (`design-review-report.md`), Fail at 8.7/10.
- Triggering finding IDs: AR-001..AR-007.
- Prior status: requirements Approved for A, B, C, D.1, D.2, E; design Ready, except D.3 Blocked.
- Current status: requirements Approved for A, B, C, D.1, D.2, E, with the SR-002 refinements; design Ready, except D.3 Blocked (DEC-005).
- IDs affected:
  - BEH-A1 (save-time checks)
  - AC-A1 (alternate outcome)
  - BEH-B4 (current behaviour corrected by SD-B5)
  - REQ-B4, AC-B5 (start failures carry the runtime text in the message)
  - DEC-008 (new)
- Scenario-basis changes: none.
- Why recorded: four blocking design findings and three low ones. One new reproduction (SD-B5) changed the Antigravity facts: with the server argv there is no prompt, no URL and no 60 s wait; agy refuses at once.
- Canonical sections changed:
  - `design-spec.md`: approval basis, current state, data contract (start-failure path walked), spines S-A, S-B1..S-B4 (S-B1 rewritten in call order with one driver and the three producers), ownership, interfaces, file mapping, guidance (C wait under the fake clock)
  - `requirements-doc.md`: the rows above, plus DEC-008
  - `investigation-notes.md`: E-A3, E-B8..E-B11
- Supplemental artifacts: `evidence/SD-B5-agy-server-argv-probe.sh` and `SD-B5-agy-server-argv-not-signed-in.log`; `follow-ups.md` FU-003.
- Intended behavior changed: refined, not changed in direction.
  - Relay settings are checked when saved, the outcome AC-A1 already asked for.
  - For Grok and Antigravity, the runtime's text moves from "details" to the end of the message. The text still reaches the user.
- Approval: Solution Designer within the direction, user informed 2026-12-03 in the Solution Designer's conversation.
- Design/review basis invalidated: ARCH-REV-001's Fail findings; the review repeats on SR-002.
- Classification: unchanged, task_size Medium and architectural_risk High.
- Handoff: `handoff-SR-002.md` to `/architecture_reviewer`.
- Remaining gaps: DEC-005 (D.3).
- Next action: architecture review of SR-002. D.3 follows after the user's DEC-005 answer.
- Review outcome (2026-12-03): ARCH-REV-002 Pass, 10/10. AR-001..AR-007 resolved, no new findings; D.3 not reviewed. The reviewer handed the package to `/implementation_engineer`. Report: `design-review-report.md`.

### SR-003 — Antigravity's real signed-out path (availability check)

- Phase and classification: Mixed. `Design Impact` plus a `Refinement` of requirements within the direction.
- Trigger: the implementation engineer's report (2026-12-03) during step 3. The factory's `assertAvailable` (`agy models`) fails a signed-out run before agy starts, so S-B4's start-refusal mapping is not the path users meet. Confirmed at base `4a8c53c0f4` (E-B12).
- Prior status: design Ready (SR-002, ARCH-REV-002 Pass).
- Current status: design Ready for A, B, C, D.1, D.2 and E; D.3 Blocked.
- IDs affected: BEH-B4 (current behaviour), REQ-B4 and AC-B5 (an exception for Antigravity's availability check), DEC-009 (new).
- Intended behavior changed: refined. REQ-B1 now holds on the real path. On that path the runtime's own text is not added, which keeps the capability's rule that provider output is never shown to users.
- Approval: Solution Designer within the direction, user informed 2026-12-03.
- Design changed: S-B4 now has a step 0 (availability check → `RuntimeNotSignedInStartError("antigravity", null)` in the factory's `assertAvailable`); BEH-B4 row; file mapping (the factory test's expected text); Data Contract examples.
- Classification: unchanged (Medium/High).
- Handoff: `handoff-SR-003.md` to `/architecture_reviewer` (delta review). The implementation engineer was told the decision and holds the Antigravity part of step 3 until the review passes.
- Lesson: SD-B5 started agy by hand and bypassed the factory's check. Trace a failure from the factory's entry point, not from the process.
- Review outcome (2026-12-03): ARCH-REV-003 Pass, 10/10, no findings. The reviewer handed the package to `/implementation_engineer`. Report: `design-review-report.md`.

### SR-004 — Launch-check refusals and glossary runtime names

- Phase and classification: Mixed. `Design Impact` (CR-001) plus a `Refinement` within the direction; DEC-011 corrects an earlier design error.
- Trigger: API/E2E round 1 failed API-07b. The code reviewer's failure-origin review CRR-002 placed the cause in the design: a delegation to a signed-out Antigravity agent is refused at admission, before any run exists, through `LaunchUsabilityCheck`, which the design never traced (E-B13).
- Also found while revising: the shared texts used short runtime names, against GLOSSARY.md's "no short forms" rule (E-B14).
- Prior status: design Ready (SR-003, ARCH-REV-003 Pass).
- Current status: design Ready for A, B, C, D.1, D.2 and E; D.3 Blocked.
- IDs affected: REQ-B1 (launch-check refusals; glossary names), AC-B6 (delegated forms on a peer and on the same node), DEC-010, DEC-011 (new).
- Intended behavior changed: refined. The same failure now has the same meaning on one more surface. The Model Routing form "<Runtime> is signed out." gets the shared detail too. Visible names become the glossary names ("Codex App Server isn't signed in …").
- Approval: Solution Designer within the direction, user informed 2026-12-03.
- Design changed:
  - Data Contract §3 (launch-check refusal and `RuntimeAvailability.signedOut`)
  - S-B5 (new)
  - ownership, interfaces and the file mapping
  - the names in every example
  - the Change Scope (Settings and the application launch check left alone)
- Classification: unchanged (Medium/High).
- Rerun owed after implementation: API-07b on a peer and, if possible, on the same node; then API-11 and API-12. Other API/E2E results stay valid (CRR-002).
- Handoff: `handoff-SR-004.md` to `/architecture_reviewer`.
- Lesson: trace every caller of a failing capability (here `getRuntimeAvailability`), not only the run's own start path.
- Review outcome (2026-12-03): ARCH-REV-004 Pass, 9.8/10. Low findings AR-008 (Model Router request frame added to the Data Contract §3 walk; kept as it is) and AR-009 (dependency rule corrected) are fixed in `design-spec.md`. The reviewer handed the package to `/implementation_engineer`.
- PTM, 2026-12-03: autobyteus-688 Part B (667 files) landed on origin/personal (03d32aac3d, record 76049d5fe1). Recorded as CON-006: before the merge plan, refresh onto the then-current origin/personal head and re-run the checks the refresh affects. The merge hold stands. This is for delivery; implementation continues on the current base meanwhile.
- API/E2E round 2, 2026-12-03: evidence decision DEC-012 (AC-B6 same-node form: other evidence, low risk). Scenario decision DEC-013 (API-07c, an inherited launch on a signed-out runtime, is out of scope: FU-006). Design §3 clarified (evidence-only: on the same node the detail appears in the fallback note). Intended behavior is unchanged, so no renewed approval.
- PTM, 2026-12-04: FU-004, FU-007 and FU-008 are recorded in autobyteus-23. CON-007 added: the shared two-server E2E file must stay unchanged on this branch (verified unchanged); the RC-34 instrumentation stays evidence only.
