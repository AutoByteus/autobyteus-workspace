# Code Review Report — autobyteus-1016

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Design Spec Reviewed As Context: `design-spec.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Relevant Solution Revision IDs: SR-013, SR-014 (evidence decisions)
- Relevant Architecture Review Revision IDs: ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Relevant Implementation Revision IDs: IR-002
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-003
- Current Review Round: 3
- Review Scope: `N/A` (failure-origin round)
- Trigger: API-REV-001, Fail, finding API-F-001
- Prior Review Round Reviewed: round 2 (CRR-002, Pass)
- Latest Authoritative Round: 3
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`
- Failing Case: API-16, `MSP-1016-10` in `autobyteus-web/tests/e2e/user-action-requests/mobile-request-cases.mjs`
- Exact Command: `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-1016-10 --output-dir=<fresh>`
- Failure Evidence Paths: `evidence/API-16-retirement.txt`, `evidence/API-16-observer.txt`, `evidence/API-16-10-archive-before.png`, `evidence/API-16-10-archive-after.png`, `evidence/API-16-10-archive-phone.png`

The full source review with its checks and scorecard is CRR-002, this file at commit `38103f05db`. This round changes only what is named below.

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `API/E2E Failure-Origin Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: unchanged

## Review Scope

- Reviewed: the failing case and its evidence; UC-010, REQ-011 and AC-009; the design's archive decisions; the archive path on the server; the feed; the selection of the open card on the web.
- Explicit exclusions: the rest of the test changes (reviewed after a pass) and the pending real-model cases (DEC-019).
- I ran no test. Two recorded runs show the same result, and the code explains it.

## Reality Check

**Who does this whole sequence, and why?** The user. He reads a question on his phone and leaves the chat open. At his computer he decides that he no longer needs this agent, stops it and archives it.

- Coincidences: none. Archive needs a stopped agent, so stopping first is the normal way.
- Requirement: AC-009 names this case, with two open devices, archive, and "the marks and the form go on both without a reload".
- Timing: the test holds and delays nothing. It starts to measure after the row and the form are gone on the desktop.

Result: go on. The test is valid and stays as it is.

## Cause

| Step | Archive | Delete, for comparison |
| --- | --- | --- |
| The run's history | `setArchiveState` writes `archivedAt` and tells nobody (`agent-run-history-catalog-service.ts`) | `runDeleted` reaches `requests.runDeleted` (`build-studio-server.ts:244`) |
| The open request | Stays | Removed; the feed hears `onChange` |
| The feed | Computes only after a change of the requests or of the delegation tree. `markedRunsOf` looks at closed Tasks, removed members and removed units, never at `archivedAt` | Sends the list without the request |
| The card on the phone | `openRequestId` finds the request by its agent in the feed, so the card stays open with a working Send | Closes |

On the desktop the card goes only because the chat closes there: `/chat` leaves a run that was archived. The phone stays in the chat.

The fresh owner connections in `API-16-observer.txt` returned the same request `ua_07e9c0db7c` after the archive and again 20 s later. So the server still lists it. It is not a late or stale view.

## Candidate Findings

| ID | Observation | Requirement Or Contract | Who, And Why | Consequence | Evidence | Disposition | Finding |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-11 | After an archive the feed still lists the request, so an open chat on another device keeps the form | UC-010, AC-009 | See Reality Check | He sees a form for a run that he put away, and can still send it | Cause, above | Promote | CR-005 |

## Findings

### CR-005 — High — Archiving a run leaves its request open in another device's chat

- Case: API-F-001, `MSP-1016-10`
- Requirement: UC-010, AC-009 ("the marks **and the form** go on both without a reload")
- Lowers: category 1, `Runtime Correctness And Behavioral Fidelity`, from 10 to 7
- Kind: this ticket
- Origin: the design. It decides that archive keeps the request and only the run's row goes:
  - `design-spec.md:152`: archive, a closed Task and a removed member "take it out of D or its row out of the list".
  - `design-spec.md:786`: "Archived: the row goes, and strip and way back look only at listed runs". The walk does not look at a chat that is open on a second device.
  - `design-spec.md:94` says of UC-010 "the feed leaves it out, or the run's delete removes it". For archive neither happens.
- The code follows this design. The head comment of `UserActionRequestsFeed` says the same: "Whether a top-level run is listed at all is the run list's to say." So this is not an implementation defect.
- Why it needs the Solution Designer: the feed has no source for "archived", and archiving raises no change that it could hear. Either it gets a new dependency on the run history, or archive ends the request as delete does. Both change the lifecycle of C and the planned dependencies.

What the revised design needs to settle (facts from the code, no decision):

1. **All kinds of runs.** The feed reads no archive state for Agent, Team or Org runs, so by the code the failure is the same for all three. Only the Agent run was tested. An Org's unit has no history row of its own; its Org's row answers for it (`standingOf` in the Agent catalog, `RootHistory`).
2. **Runs below the archived one.** `DelegatedWorkGuard` refuses an archive only while a delegated run is running, initializing or idle. A stopped one that waits for the user does not block it, and its request stays listed too. `requests.runDeleted` removes only the requests of the run itself, not of the runs below it.
3. **Stop is not archive.** A stopped agent keeps its request. `RootHistory.stateOf` answers "terminated" before "archived", so it can't be used as it is.
4. **The row of an older run.** `runHistoryRetiredRuns.ts` takes an older run off another window's list because the run still waits and the read lacks it. When the request goes on archive, this reason goes with it, and the row may stay there. `MSP-1016-10` has six newer runs and would show it.
5. **Keep or end the request.** The design keeps the record, but `unarchiveRun` and `unarchiveTeamRun` have no API, so today nothing brings an archived run back.

## Prior Review

This is also a gap in my own source review. CRR-001 and CRR-002 marked UC-010 `Confirmed` and named only the closed Task, the removed member and the delete. The words "and the form" in AC-009, the feed's head comment and `openRequestId` were enough to see it without running anything. The UC-010 row of CRR-002 no longer holds; the other results of CRR-002 stand.

## Follow-ups

- Follow-ups this review added: None

## Classification

- `Design Impact`, owned by the Solution Designer. The requirement is clear, so it is no `Requirement Gap`.

## Recommended Recipient

- `/solution_designer`

## Residual Risks

- What happens when he sends the form of an archived run was not tested. I found no check for an archived run on the send path.
- After the fix, source review and API/E2E run again, with `MSP-1016-10` unchanged.
- The real-model cases (AC-012 and the model parts of AC-001, 002, 003 and 010) still wait for DEC-019.
- Carried from CRR-002: `docs/design-cases.md` conflicts with `origin/personal` over Case 98, and `AgentConversationFeed.vue` is at 500 non-empty lines.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: API/E2E Failure-Origin Review, round 3 (CRR-003)
- Failure Origin: the design; also missed in source review
- Finding: CR-005, High
- Classification: `Design Impact`
- Recommended Recipient: `/solution_designer`
- Notes: the CRR-002 `Pass` is no longer valid. Category 1 stands at 7 until CR-005 is resolved.
