# Solution Revision Record — autobyteus-959

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial coherent baseline | N/A | N/A | Approved | All | Approved by the user, 2026-12-26, DEC-001: yes |
| SR-002 | Design | Architecture investigation and design | N/A | SR-001, no design | Design Ready | AC-003, AC-005, UC-006, REQ-004 (wording); all in design | Medium size, High risk |
| SR-003 | Design | ARCH-REV-001, Fail | AR-001, AR-002, AR-003 | SR-002 | Design Ready | UC-005, 006, 007; REQ-002; AC-007; DEC-005 | Design corrected; back to review |
| SR-004 | Evidence | API/E2E's request, Antigravity | N/A | SR-003 | Decided | AC-001, AC-002; DEC-006 | Real program on a local model |
| SR-005 | Design | CRR-002, Fail, Design Impact (E2E-02) | CR-002 | SR-003, implemented | Design Ready | UC-005, UC-003; REQ-005, AC-006 (wording) | Finder reads the history lists; an Org is opened before its agent |
| SR-006 | Design | ARCH-REV-003, Fail, Design Impact | AR-005, AR-006 | SR-005 | Design Ready | UC-005; REQ-005, AC-006 (wording) | A Stop is kept with the failed turn it ended |

### SR-001 — Working agents continue by themselves after an account switch

- Classification: Initial Baseline. Trigger: Task `autobyteus-959`.
- Requirements status: Approved. Design: N/A.
- Why recorded: basis for the user's approval.
- Intended behavior changed: Yes, it replaces "a stopped agent is not continued by itself" of autobyteus-498 (UC-005, part of REQ-006).
- Approval: the user, 2026-12-26: REQ-001 and REQ-002 ("not so much different from ... automatic upgrade ... due to a [account] switch"), then DEC-001 yes ("that would be really good if we can also do that"). DEC-002 to 004 decided by the Solution Designer within the direction and told to him.
- Supplements, Product design, size/risk, handoff: N/A yet.
- Next action: architecture design.

### SR-002 — Design

- Classification: first design; wording corrections of the requirements. Trigger: SR-001 approved.
- Requirements: intended behavior unchanged, so no renewed approval. AC-003 (which delegator is told), UC-006/REQ-004/AC-005 (the hand-over carries the facts when another message comes first), the two texts shortened as SR-001 allows, data section: nothing stored changes, ASM-001 confirmed.
- Design: `design-spec.md`, Ready. Evidence: E-10 to E-20, prototype E-14.
- Supplements, Product design: none.
- Size/risk: Medium, High (concurrency and lifecycle of running agents, one answer field removed).
- Open: none. Next action: as the handoff rules say.

### SR-003 — Answers to the first architecture review

- Classification: `Design Impact`. Trigger: `design-review-report.md`, ARCH-REV-001 (SR-002).
- AR-001: accepted in part. Accepted: the notice's text was untrue after a new sign-in by the same person, and the invariant was wrong; both corrected, the case walked. Not built: telling the facts when a message comes first in exactly that case. Reality check: the Sign in button shows only when the sign-in has ended; an agent still at work on it is one coincidence, a message in the moments between its stop and its wake the second. DEC-005, decided by the Solution Designer as an edge case within the direction, and told to the user.
- AR-002: accepted. "Delivered" also means a notice row that carried the hand-over (`preface`). Holds for Continue as well.
- AR-003: accepted. The finder gets the stored owner and folder of a run and the account in use as functions; E-9 corrected.
- Suggestions taken: log words, the list of tests that use the removed field. The peer-started run is recorded as known.
- Requirements: approved behavior unchanged. Size/risk unchanged: Medium, High.
- Next action: architecture review, round 2.
- Review result: Pass, ARCH-REV-002 (2026-12-26), sent by the reviewer to the Implementation Engineer. AR-004 (Low, wording) corrected here: REQ-004 and AC-005 name DEC-005, DS-002 names UC-007. No renewed review.

### SR-004 — Evidence decision for Antigravity

- Classification: `Evidence Decision`. Trigger: API/E2E's request of 2026-12-26 (`api-e2e-coverage-investigation.md`), criteria AC-001 and AC-002 on Antigravity.
- Decision: DEC-006, by the Solution Designer. The request's premise (no local model setting) is out of date; the real program runs on a local model (E-24). The fallback is accepted in advance as low, bounded risk.
- Requirements, design, size/risk: unchanged. No renewed approval or review.
- Next action: API/E2E runs it, or uses the fallback and says so.

### SR-005 — Runs that a restart does not load

- Classification: `Design Impact`. Trigger: `code-review-report.md`, CRR-002, CR-002; API/E2E case E2E-02.
- Reality check: passes. Limits last for hours, and restarting or updating before the switch is ordinary.
- Cause: SR-002 took "not loaded" to mean "stopped or archived by the user" and never walked UC-005 with nothing loaded. Added to `docs/design-cases.md` as Case 80.
- Design: the finder's roots come from the history lists, by the same rule that lets a root be woken (`RootHistory`); `openLocalRuns()` goes. Found while proving it: an Org's agent would have worked while its Org's page said stopped, so `RunWaker` opens the Org first (`WakeTarget.org` replaces `historyRoot`). This also covers the Team with an idle coordinator and the peer-started run formerly recorded as left.
- Requirements: behavior as approved. REQ-005 and AC-006 now name the restart; no renewed approval. The user was told.
- Evidence: E-25 to E-28 (prototype on the built server, removed).
- Size/risk: unchanged, Medium, High. For the same implementation round: CR-001 (one sentence in `agent_runtimes.md`).
- Next action: architecture review of SR-005, then implementation.

### SR-006 — A person's Stop inside a Team or Org holds

- Classification: `Design Impact`. Trigger: `design-review-report.md`, ARCH-REV-003.
- Reality check of AR-005: passes. One person, one reason: he does not want that agent to go on, and the switch says that agents at the limit continue.
- AR-005: accepted, and found to be wider. A Stop of a whole Team or Org is forgotten as well, as soon as one of its agents gets a message (E-29, E-30). Both have one answer: `stopped_turn_failure.json` names the failed turn the Stop ended. Owner: `TurnFailureStops`. It is a new stored file, small and keyed by the turn; no migration.
- AR-006: accepted. The passage of `restart_resume.md` is named in step 6; the revision in the investigation notes corrected.
- Requirements: behavior as approved ("not one he stopped", DEC-001); REQ-005 and AC-006 say it for Teams and Orgs. No renewed approval. The user was told.
- Evidence: E-29, E-30 (prototype, removed).
- Size/risk: unchanged, Medium, High.
- Next action: architecture review, round 4.
- Review result: Pass, ARCH-REV-004 (2026-12-26), sent by the reviewer to the Implementation Engineer. AR-008 (Low, wording) corrected here; AR-007 (`process-run-supervisor.ts` at its size limit) is the implementation's.
