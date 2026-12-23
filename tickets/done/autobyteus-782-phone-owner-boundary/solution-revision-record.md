# Solution Revision Record (autobyteus-782)

| Revision | Phase | Trigger | Finding IDs | Prior | Current | Affected | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed | Ryan's go, 2026-12-23 | N/A | N/A | Requirements Approved; design Ready | REQ-001 to REQ-007 | To architecture review |
| SR-002 | Mixed | ARCH-REV-001, Fail | AR-001, AR-002, AR-003 | SR-001 | Requirements Approved; design Ready | UC-001, UC-004; AC-001, AC-005, AC-006, AC-008 | To architecture review again |
| SR-003 | Mixed | CRR-001, Fail | CR-001 | SR-002 | Requirements Approved; design Ready | UC-009, REQ-008, AC-005, AC-011, AC-012, DEC-006, DEC-007 | To architecture review, then the next implementation round |
| SR-004 | Design | ARCH-REV-003, Fail | AR-004 | SR-003 | Requirements Approved; design Ready | AC-011 | To architecture review, then the next implementation round |
| SR-005 | Evidence | API/E2E evidence request, WSL | N/A | SR-004 | Unchanged | REQ-008, UC-009; DEC-008 | Evidence Decision to API/E2E |
| SR-006 | Requirements | CRR-003, `Requirement Gap` | CR-003 (API-13) | SR-005 | Requirements Approved; design unchanged | QR-001, AC-006 (AC-007 through it), DEC-009 | To architecture review; then API-13 adjusted and run again |

## SR-001: one list for phones, and a closed data folder

- Classification: `Initial Baseline`, requirements and design together.
- Trigger: the Task; then Ryan's question whether permissions by kind of client would be the better design, and his answer to the proposal: "Let's go." The first reading of an earlier "yeah" as a go was wrong and was taken back before anything was written; this approval came after the proposal.
- Replaces: the design in `phone-credential-secrets.md` (28 more checks, ARCH-REV-005 Pass, nothing built) and its open AR-008.
- Intended behavior changed: `Yes`, against the product today; approved by Ryan (direction) and the Solution Designer (details, DEC-002 to DEC-005).
- Classification: `Medium`, risk `High` (security boundary of every node).
- Handoff: architecture review, by the rule for High risk.
- Open: DEC-006, the release, asked when it is ready.

## SR-002: the three findings of ARCH-REV-001

- **AR-001:** `application` joins the phone's queries, `GetApplicationById` the `phoneApplications` group. The design now says what the equality test does and does not find; AC-005 opens an application for the first time. Cause: the web's written reason was taken as proof for one of two operations with the same outdated reason.
- **AR-002:** the wrapper stays; AC-001 says that a refused operation does not run and that a mixed request may answer empty. A second check before execution would serve no caller. Cause: the trial used fields that may be null, the real schema mostly does not.
- **AR-003:** `folderChildren` keeps its existing error form; UC-004 and AC-006 say so.
- Suggestions taken: AC-008 takes each folder from the code that owns it; base refreshed to `dd3f17beb8` (autobyteus-923; no file of this design's mapping changed).
- Intended behavior changed: `No`: the promise (nothing unlisted runs, no closed file is given) is the same; the criteria are exact now. Approved by the Solution Designer within Ryan's direction.
- Classification unchanged: `Medium`, risk `High`.

## SR-003: AutoByteus's own secrets outside the data folder (CR-001)

- Finding: on Linux and Windows desktop nodes a phone could read the node's owner credential in `/proc`, and on Docker or WSL nodes a copy of the vault during some updates. Accepted as part of this ticket: it defeats the result Ryan approved, and the rule this ticket adds judges these paths.
- Decision (DEC-007): both places are closed in the same rule. The other way to hand over the credential is FU-782-03 for autobyteus-441, because it protects against agents, which can read the vault anyway.
- Cause: the requirements asked "which files in the data folder are secret", not "where does AutoByteus keep a secret". E-10 now answers the second question for the whole product.
- Intended behavior changed: `Yes`, two more places are refused. Within Ryan's direction, approved by the Solution Designer, Ryan informed. No phone screen opens them.
- AC-005 counts refusals on the phone's side now (CRR-001's note). DEC-006: Ryan is asked about the release before the merge.
- CR-002 goes into the same implementation round. Structure unchanged; classification stays `Medium`, risk `High`.
- `origin/personal` is at `d8efb41f67`; not merged here, to leave the implementation's branch as reviewed. The implementation engineer merges it at the start of the round (no file in common, per the code review).

## SR-004: the file that is judged is the file that opens (AR-004)

- Step 1 of the file rule took "no real path" as "nothing to read". A link in `/proc/<pid>/fd` opens a deleted file although it has no real path. The rule now follows the given path as opening does and closes it when the real path is missing or another file. Callers unchanged. AC-011 has the case.
- No file with a credential was found that this would give away, but the promise is about any file there, and the fix is one comparison.
- Intended behavior changed: `No` (REQ-008). No renewed approval. Classification unchanged: `Medium`, risk `High`.

## SR-005: evidence decision for WSL (DEC-008)

- The read of `/proc` on a running WSL node is not run: the Windows test PC is off. Accepted instead: the Linux container tests and Microsoft's WSL kernel source, which uses the same file system type for `/proc`.
- Requirements and design unchanged. Untested scope, to be named by API/E2E and delivery: the refusal on a running WSL node.

## SR-006: what "never logs the path" means (CR-003)

- QR-001 and AC-006 said "never logs the path" without the exception autobyteus-436 made for the same route: the node's existing request log. DEC-009 adds it.
- No source change and no design change (the design says nothing about the request log). The test case API-13 follows the new text: no content in the log, and no line with the path except the request log's.
- Approved by the Solution Designer: a detail within Ryan's direction; no product behavior changes. Classification unchanged: `Medium`, risk `High`.
