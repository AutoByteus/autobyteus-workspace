# Solution Revision Record: autobyteus-1050

## Revision Index

| Revision | Phase | Trigger | Finding IDs | Prior status | Current status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial baseline from the Task and the probes | N/A | N/A | Approved | UC-001..009, REQ-001..010, AC-001..010, DEC-001..007 | Requirements approved within the direction |
| SR-002 | Design | Requirements approved | N/A | N/A | Ready | same | Design complete, `Medium` / `High` |
| SR-003 | Evidence | The user's message of 2026-12-31 about testing | N/A | Ready | Ready | AC-002, AC-003, AC-010, DEC-007 | Test places changed; behavior and design unchanged |
| SR-004 | Design | ARCH-REV-001, round 1: Fail, Design Impact | AR-001..004; own finding P-15 | Ready | Ready | REQ-002, 004, 009; AC-004, 006 | All four accepted and corrected; one more gap closed |
| SR-005 | Design | ARCH-REV-002, round 2: Fail, Design Impact | AR-004, AR-005; own finding in P-16 | Ready | Ready | REQ-004; AC-006 | Both corrected; one more gap closed |
| SR-006 | Evidence | The user's question of 2026-12-31: does an evaluation inside an evaluation ever happen? | AR-004 | Ready | Ready | AC-006 | It does happen (P-17); requirements and design unchanged from SR-005 |
| SR-007 | Evidence, question to the user | Implementation, IR-003: Design Impact | IMP-54 | Ready | Ready; DEC-008 waits for the user | REQ-002, REQ-006; AC-004 | Login shells on macOS 12 and 13 don't find our commands; recommended as a known limit, no code |
| SR-008 | Design | Code review, CRR-003: Fail, Design Impact | CR-003 | Ready; DEC-008 waits for the user | Ready | REQ-002, REQ-006; AC-004 | Solved for every macOS version; the question to the user is withdrawn |

## Revision Entries

### SR-001: requirements baseline

- Classification: Initial Baseline. Trigger: Task autobyteus-1050 (read again 2026-12-31) and findings P-1 to P-13.
- Intended behavior changed: `Yes` (new behavior, see UC statuses).
- Approval: Solution Designer within the direction, the user informed on 2026-12-31 (message "The requirements are settled"). No `Needs user` decision. One question left for the user, not blocking: FU-002.
- Supplements: `probes/` (evidence).

### SR-002: design

- Classification: Refinement. `design-spec.md` created; investigation notes completed (P-6, P-8 checked for the design); requirements unchanged.
- Contract: two fields in the start's answer.
- Size and risk: `Medium` / `High`.
- Approval impact: none. Remaining gaps: R-1, R-2, proven during implementation and validation.
- Handoff: `solution-handoff.md`.

### SR-003: where each system is tested

- Classification: Refinement (evidence only). Trigger: the user, 2026-12-31: test on the different systems where possible, a virtual machine also works.
- Changed: verification of AC-002, AC-003, AC-010; DEC-007. Linux moves from a runner to an Ubuntu virtual machine on the Mac with the real app and real agents. His Windows PC only if he releases it.
- Intended behavior changed: `No`. Approval, design, size and risk unchanged.

### SR-004: corrections after the architecture review

- Classification: Design Impact. Trigger: `design-review-report.md`, ARCH-REV-001 (round 1, SR-003).
- Reality check: AR-001 is about structure. AR-002 (settings kept in one folder and linked), AR-003 (a runtime's program named by its setting) and AR-004 (the agent-package-creator is tested, as on 2026-12-30) each have a user with a reason and no coincidence. All accepted.
- AR-001: the four files lie directly in `src/evaluation-instances/`; Dependency Rules completed.
- AR-002: the folders rule follows names and keeps the links; settings that are links are opened again, two levels at most.
- AR-003: files and programs named by a setting are opened again. Changed against the reviewer's general form: never a file in AutoByteus data, because on this Mac a setting names the app's own database.
- AR-004: inside `/private/tmp` the own temporary folder is made in the node's own one; the patterns that close other instances no longer depend on a place.
- Own finding while testing the corrections (P-15): on the Mac a program in the same process group was visible and could be ended. The profile denies the group as well.
- Verification of AC-004 and AC-006 is more exact; intended behavior changed: `No`. Approval, size and risk unchanged.
- Evidence: P-14, P-15, and two whole instances with real agents on the final profile (`probes/macos/results/final-profile/`).

### SR-005: an instance inside an instance on the Mac

- Classification: Design Impact. Trigger: `design-review-report.md`, ARCH-REV-002 (round 2, SR-004). AR-001 to AR-003 are resolved.
- AR-004 accepted: my trial for SR-004 ran a shell in the inner instance, not a server. "Closed" now includes the folders the two name patterns match, for what is opened again and for the folders above, the instance's own two included. The reviewer's patch is in `probes/sandbox-folders.mjs`.
- AR-005 accepted: R-1 names point 5; "Opened again" says folder or file.
- Own finding: the first instance could not end a stuck inner one, because it is in another sandbox. The profile allows signals to children.
- Verification of AC-006 is more exact; intended behavior changed: `No`. Approval, size and risk unchanged.
- Evidence: P-16; all trials repeated on the final rule and profile. The two-agent run of SR-004 was not repeated: the change since then only adds permissions.

**Review result for SR-005:** Pass, ARCH-REV-003 (round 3, 2026-12-31), `design-review-report.md`. One Low finding, AR-006 (a missing row in the Dependency Rules), is handled in implementation. No new solution round.

### SR-006: an evaluation inside an evaluation is a real case, and stays

- Classification: evidence only. No renewed approval and no new review: `design-spec.md` and `requirements-doc.md` keep the content that passed ARCH-REV-003.
- Trigger: the user doubted that an evaluation is ever started from inside another one and asked to look into the agent-package-creator's earlier work.
- Found (P-17): two evaluations where it happened, both when the agent-package-creator itself was tested after a change to it. No case was found in the evaluation of another agent.
- The user, 2026-12-31: "if we are able to solve such cases, then that's perfect", and he would also accept it if we could not. It is solved in SR-005 and proven on the Mac with a real server (P-16), so it stays.
- For a short time on 2026-12-31 the working copy of the design had this case taken out and named itself `SR-006`. That text was never handed off and is withdrawn.
- Added to AC-006's verification after the user asked whether our technology could make an inner evaluation hang: one live run with a real agent in the inner instance. Until now only its server was run (P-16). Behavior and design unchanged.

### SR-007: login shells on macOS 12 and 13

- Classification: Requirement Gap. Trigger: `/implementation_engineer`, IR-003, `implementation-revision-record.md`.
- My gap: P-4 was tried on macOS 26 only, though the app runs from macOS 12.
- Evidence: P-18. The separation holds there; the convenience of the commands does not, in login shells only.
- Proposed: DEC-008, a known limit. No code and no change of the design; the module document already says it. If the user answers otherwise, the design changes and is reviewed again.
- Approval: asked in the designer's conversation, 2026-12-31. Until his answer REQ-002, REQ-006 and AC-004 stay as approved, and the ticket is not finalized. Implementation and code review go on.

### SR-008: login shells find our commands on every macOS version

- Classification: Design Impact. Trigger: `code-review-report.md`, CRR-003, CR-003, with a lead by the code reviewer. It replaces SR-007, whose question the user had not answered.
- Changed in `design-spec.md`: the Mac profile refuses `path_helper`; `PATH` also gets the folders that only the system's lists name; `PATH_HELPER_ROOT` and `paths/` go. Also brought up to what is built: point 5 of the folders rule (C-2) and `macos-commands/mktemp`.
- Not changed: what is closed, open, seen or signalled. REQ-002, REQ-006 and AC-004 hold as approved.
- Verification: the sandbox tests also run once on the oldest macOS runner (DEC-007).
- Approval impact: none. Size and risk unchanged: `Medium` / `High`; the changed part goes to architecture review.
- Evidence: P-19.

**Review result for SR-008:** Pass, ARCH-REV-004 (2026-12-31), `design-review-report.md`. AR-006 (Low) is closed by a row in the Dependency Rules, as built. No new solution round.
