# API/E2E Test Review Report

## Review Meta

- Review Round: 1
- Trigger: API/E2E pass, API-REV-001
- Requirements Doc Reviewed As Context: `requirements-doc.md` (REQ-004, REQ-005, AC-008 to AC-011, DEC-834-10)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (P-5, P-8)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-007, SR-008)
- Design Spec Reviewed As Context: `design-spec.md` (D-4, mount options, limits)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (ARCH-REV-005, ARCH-REV-006)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-001 to IR-004)
- Original Code Review Report: `code-review-report.md` (CRR-004, Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-005`
- Coverage Investigation: `api-e2e-coverage-investigation.md`
- Execution Coverage Report: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed As Context: `api-e2e-revision-record.md` (API-REV-001)
- Delivery Revision Record Reviewed As Context: N/A
- API/E2E Result: Pass
- Final Validation Confidence: 94.7%
- Prior unresolved test-review findings rechecked: None
- Project testing guideline(s) applied: not needed, no test file changed
- Supported Product Scenario Basis Confirmed: `Yes`, except what TR-001 asks

## Changed Durable Test Scope

- No durable test file changed: `Yes`. `7d07dfc871..664281b8b4` holds ticket files only; the extensions (`28cffb6`) and the file server (`d2b23db`) have the same heads as in CRR-004 and are clean.
- Review result when no durable test file changed: `Not Applicable`

## Proportional Test-Code Checks

N/A: there is no changed test.

## Findings

### TR-001 — Three measured limits that the requirements do not allow or do not name

- Classification and owner: `Requirement Gap`, Solution Designer
- Why it is not a follow-up: it is behavior this ticket adds, and one of the three contradicts a Must requirement. `follow-ups.md` (FU-834-09) would be handled only when the ticket has left the team, after it is delivered. Accepting such a gap is not a decision of the review or of API/E2E.

| Question | What was measured | What the requirements say | Evidence |
| --- | --- | --- | --- |
| Q2, a pulled disk | 1 of 65 saves that were reported done was gone after the shared disk was pulled. It began 0.26 s before the first error | REQ-005: a reported save "is lost only as DEC-834-10 says". DEC-834-10: "Only a power cut of the storage computer can lose that second". **Contradicts both as written** | `evidence/api-e2e/E09-disk.log`, lines 32 and 33 |
| Q1, git on a connected Mac | Right after another computer's commit, `git commit` on the Mac can fail with "cannot lock ref 'HEAD'": 2 of 5 commits in each three-computer round, 1 of 20 in turns, 0 of 20 after a 4 s pause. The next try works; no work was lost. In one round, opening a file another computer had just made failed with "No such file" | REQ-004: ordinary file work works "on several at once, git included". AC-009 holds: no text was lost | `evidence/api-e2e/E19-mac-git-after-another.log`, `E19-AC009-three-computers-mac.log` |
| Q3, letter case on a Mac's disk | `Readme.txt` and a second name that differs only in letter case, made from Linux, are one file; the second text replaces the first and nobody is told | REQ-004: "with the contents that were written". Not named. The same happens to a program on the Mac itself | `evidence/api-e2e/E19-macos.log`, line 121 |

- The user is told none of this. The file server's README has the 3 s delay under Limits, but not its effect on git. No README or `file_shares.md` names the power cut of DEC-834-10 either.
- Required action: decide for each whether it is accepted. If yes, correct REQ-004, REQ-005 and DEC-834-10 and have the limits written where the user reads them. If not, the design changes.

## Observation On The Evidence

In the two rounds with a Mac (E20) the Mac won none of the 200 locks, so those rounds do not show a contested lock on a Mac. `evidence/IMP-26-n4-mac-after-fixes.log` does: two clients on macOS, three rounds, each lock won once. SR-008 did not change exclusive creates. AC-009 stands.

## Follow-ups

- Follow-ups this review added: None. FU-834-09 is this finding.

## Latest Authoritative Result

- Result: `Not Applicable` for test code; TR-001 is open and needs a decision before delivery
- Changed durable test paths reviewed: None
- Unresolved finding IDs: TR-001
- Recommended Recipient: `/solution_designer`
- Notes: the merge with `origin/personal` (`3060fe3960`, checked today) has the same four conflicts and still needs `fileShares` in `PHONE_QUERIES`. That is a product change, so the Implementation Engineer has work before delivery in any case, and README changes from TR-001 fit into the same round.
