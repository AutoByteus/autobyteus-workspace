# Code Review Report — small-reds-725 (Round A)

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (REQ-A1 / AC-A1; the Preserved line; DEC-A5)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (as needed)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (A1: find the step that grows with load and make that wait load-safe from its cause; never widen blindly)
- Supplemental Task Artifacts Reviewed As Context: None
- Design Review Report Reviewed As Context: N/A — direct route (Medium / Low)
- Architecture Review Revision Record Reviewed As Context: N/A
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-001)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001 (`056f117a23`)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `N/A` (failure-origin round)
- Trigger: API/E2E Fail, API-REV-001 (83.1%), F-01
- Prior Review Round Reviewed: N/A (direct route, no source review)
- Latest Authoritative Round: 1
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md`, "Failure F-01"
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API-REV-001
- Delivery Revision Record Reviewed: N/A
- Failing Scenario IDs: AC-A1 / REQ-A1, RC-13 in `remote-delegation-two-server.e2e.test.ts`
- Exact Failing Commands / Execution Mode: a review finding by API/E2E from the diff and the product code, not a red run. The two-server file has not run whole at load ≤ 20 yet; that run is the Next Round's.
- Failure Evidence Paths: the RC-13 hunks of `056f117a23` (around lines 3392 and 3445); `src/restart-resume/running-run-restorer.ts:17-26`

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `Low`
- Selected route: `API/E2E Failure-Origin Review`
- Independent source review required by the classification: `Failure-origin exception` (direct route)
- Classification evidence or correction required: none. The correction stays in test code.

## Review Scope

- Reviewed (Read by me):
  - the RC-13 diff (`cea3d26c5b..056f117a23`) and the assertions it feeds (`:3398-3430`, the solo, Team and Org wake after alpha's restart; `:3446-3462`, 247 AC-304 cold);
  - `RunningRunRestorer` (638): it brings back, idle, the runs a person started that were running when the node stopped, after listen and in the background, by restoring their root and making the entry agent ready.
- I ran nothing; the code settles the origin.
- Explicit exclusions:
  - the other Round A items (A1b, A2, A3, A4), which pass and are reused;
  - RC-12 (Round C, DEC-A5);
  - the A3 product banner (autobyteus-727).

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood:
  - REQ-A1: find which step is slow under load and make that wait load-safe from its cause.
  - Preserved: each suite's assertions of current product behavior are kept, and a bound changes only with its cause found.
- RC-13's own statements of what it proves:
  - "each remote run replies; the reply restores its coordinating root on alpha";
  - 247 AC-304 cold: "the Team link alone restores alpha's Team root and wakes the lead".
- Behavior-basis status: `Confirmed`. Both are current product behavior for a root that is not running when the reply arrives (DS-003, restore by `coordinatingRun`). Since 638, a root a person started that was running at the stop comes back by the boot restore instead.

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Behavior / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | RC-13, DS-003 | System | Remote run on beta | Reply to a delegator whose node restarted and whose root is not running | `send_message_to` across nodes | Normal | Reply → alpha → restore by `coordinatingRun` → delegator relaunched | Delegator woken once by the reply | RC-13's comments; DS-003 | Supported Normal Scenario | Use |
| SC-2 | 638 DS-002 | Operational | Node restart | The runs a person started that were running come back idle | alpha's boot, after listen | Normal | `RunningRunRestorer.restore()` → root restored, entry agent ready | Delegator back without any reply | `running-run-restorer.ts:17-26` | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| CAND-01 | Both RC-13 launch counts now come before `alpha.start()`, so the boot-restore relaunch (SC-2) is counted as the wake that the reply (SC-1) or the Team link should cause. | SC-1, SC-2; Preserved; REQ-A1 | alpha restarts while the solo delegator and the Team (and the Org) roots it stopped with were running | The boot restore relaunches them in the background after listen, so the reply finds them running and relaunches nothing. Still "standalone delegator woken: toHaveLength(1)", the Team and Org `delegatorRelaunched`, and the cold case's `some(coldWoken)` / "woken once" all pass on the boot restore's launch. A regression in the reply wake or the Team-link wake would go unseen. The change's own comment admits it ("'by the Team link alone' holds only when the reply comes first"). | Diff; `:3398-3430`, `:3446-3462`; restorer doc | Promote | This ticket (REQ-A1, Preserved) | CR-001, `Local Fix` |
| CAND-02 | Is a decision needed on what RC-13 should prove after 638 (Design Impact)? | — | — | RC-13 already says what it proves (SC-1). Both behaviors are current and supported. Keeping SC-1 meaningful only needs the roots not to be running at the stop, which a test sets up through supported product actions. No requirement or design changes. | RC-13 comments; DESIGN rule 11 | Reject | — | A test-setup choice within the existing scope. Escalate only if the setup turns out impossible (below). |

## Classification

- Failure origin: **`Local Fix`**, owned by the **implementation engineer**.
  - IR-001's change to RC-13 makes the case pass on the boot restore. That loosens the suite's assertions of current product behavior, against the Preserved line, and it accepts the race instead of removing its cause (REQ-A1).
  - The cause the change found is right: since 638 the boot restore races the counts. The response is wrong.
  - It is not an environment, product or API/E2E test problem, and no earlier review existed on this route.
- Required correction (CR-001):
  - **Restore the counts after `alpha.start()`**, so they again mean "launched by the reply / the Team link".
  - **Remove the race at its cause.** Before each `alpha.stop()` in RC-13 (the restart and the cold restart), take the roots the case expects to be woken out of the running state through a supported action. That means the solo delegator, alpha's Team, and the Org root where its delegator assertion depends on it; use their owner's Stop, or let their idle shutdown complete. Then 638 does not bring them back (they were not running), and only the reply or the Team link can relaunch them.
    - The cold case needs this again before its own stop: the earlier reply woke the Team root.
    - Confirm by reading the running-run record, or from the boot log, that alpha restored none of them.
  - Keep every existing assertion as it is.
  - Optional: if 638's boot restore of running roots has no two-server coverage, assert it in a case of its own; don't fold it into RC-13.
  - **Escalate instead** to the Solution Designer as `Design Impact`, with the evidence, if any of the following turns out to hold:
    - a root cannot be taken out of the running state without breaking what RC-13 then asserts, for example the delegation links or back-links;
    - stopping them changes the delegation links;
    - RC-13 must model a restart with running roots.
- Next round (API/E2E): the whole two-server file at a load ≤ 20 after `build` and `test:integration:prepare`. RC-12 stays expected red (Round C).

## Recommended Recipient

- Implementation engineer (`Local Fix`, CR-001). Then API/E2E runs the Next Round, and the test review follows.

## Follow-ups

- Follow-ups this review added: None.

## Residual Risks

- The A3 product banner (autobyteus-727) is filed and out of this round.
- RC-12 is in Round C.

## Latest Authoritative Result

- Review Decision: `Fail` (failure-origin classified)
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: N/A (failure-origin round)
- Failure Origin: `Local Fix` (implementation). RC-13's launch counts were moved before `alpha.start()`, so 638's boot restore of the running roots satisfies the reply-wake and Team-link-wake assertions. The race is accepted, not removed.
- Recommended Recipient: implementation engineer
- Notes: A4, A2, A3 and A1b stand as reused by API/E2E.
