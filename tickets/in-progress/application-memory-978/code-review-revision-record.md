# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1; IR-002 | N/A | Fail, Design Impact | CR-001, CR-002 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2; IR-003 | Fail (CRR-001) | Pass | CR-001, CR-002 |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review, round 3; API-REV-001 | Pass (CRR-002) | Fail, Design Impact | CR-003, CR-004 |
| CRR-004 | `code-review-report.md` | Implementation Review, round 4; IR-004 | Fail (CRR-003) | Pass | CR-003, CR-004 |
| CRR-005 | `api-e2e-test-review-report.md` | API/E2E Test-Code Review, round 1; API-REV-002 | Pass (CRR-004) | Pass | None |

## Revision Entries

### CRR-001 — `The move leaves absolute paths into the old run folder behind`

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md`, `implementation-revision-record.md` (IR-002)
- Relevant solution revision IDs: SR-005, SR-006, SR-007
- Relevant architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: N/A
- Current authoritative result: Fail (`Design Impact`)
- What changed in the review result and why: first result. The structure follows the design. The migration only renames, while a run's files hold absolute paths into its own folder; a documented rule requires such strings to be rewritten.
- Supported product scenario / material-premise basis changes: none in the requirements. The design's premise "a rename changes no file; attachments are relative to the run folder" is contradicted (MP-CR-001 in the report).

#### Prior Finding Resolution

None

- New or remaining finding IDs: CR-001 (High, Design Impact), CR-002 (Medium, Local Fix)
- Material score or classification changes: first scores: category 1 is 7, category 10 is 8, the others 10
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: the media loss in requests was reproduced; the other stored absolute paths named in CR-001 were established by reading the code

### CRR-002 — `The move carries the paths stored inside the files`

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review` (`git diff 9e58c88572 2a1320d736`)
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md` (IR-003); CR-001, CR-002
- Relevant solution revision IDs: SR-008
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: `N/A`
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: Fail (CRR-001)
- Current authoritative result: Pass
- What changed in the review result and why: both findings are fixed in the code, and the design, data contract and documents now say what the code does.
- Supported product scenario / material-premise basis changes: MP-CR-001 is answered by D-9. UC-009 now says that a corrected file is uploaded once more.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open, High | Resolved | SR-008, ARCH-REV-003, IR-003 | `stored-run-paths.ts` corrects the fields of `data-contract.md` 9.1 and finds moved folders on disk, so a stopped attempt is finished. F-13 to F-18 pass on the committed tree (run by the reviewer, 32 of 32 with the migration and sync tests). On v1.5.21 data the resumed runs send the picture; with step 7 off they do not (IMP-19) |
| CR-002 | Open, Medium | Resolved | SR-008, IR-003 | `getStandaloneLocation({ agentRunId })`; no `storedMemoryDir` in source, tests or documents; the callers keep their check that the record exists; `agent_memory.md` corrected |

- New or remaining finding IDs: None
- Material score or classification changes: category 1 from 7 to 10, category 10 from 8 to 10
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: received and changed files not shown on released data; nothing run on Windows

### CRR-003 — `Claude Code keeps the instructions a conversation began with`

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: API/E2E Failure-Origin Review, round 3
- Review scope: `N/A` (failure-origin)
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`; API-07, API-13 (API-08 with API-07)
- Relevant solution revision IDs: SR-008
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: Pass (CRR-002)
- Current authoritative result: Fail (`Design Impact`)
- What changed in the review result and why: the real Claude Code program shows the model the instructions of the conversation's first request, so a conversation begun before the update still names the platform's folders. Two document sentences were missed.
- Supported product scenario / material-premise basis changes: MP-CR-002, a design premise about resuming on Claude Code, is false.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Resolved | Resolved | API-REV-001 | API-03, API-04 on released data |
| CR-002 | Resolved | Resolved | - | Not touched |

- New or remaining finding IDs: CR-003 (High, Design Impact), CR-004 (Low, Local Fix); follow-up FU-008
- Material score or classification changes: not scored in this round
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: the effect of `snapshot: false` on the prompt cache and on signed thinking is not measured; a real model writing to the old folder was not observed

### CRR-004 — `The limit is accepted and the documents say what each runtime does`

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 4
- Review scope: `Targeted Delta Review`, `54dbb1589f..dd5a9c8e0a`
- Triggering role, report path, and finding or case IDs: Implementation Engineer, `implementation-handoff.md`; CR-003, CR-004
- Relevant solution revision IDs: SR-009
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: Fail (CRR-003)
- Current authoritative result: Pass
- What changed in the review result and why: DEC-005 accepts that a conversation begun before the update can keep the platform's folders, and the documents say it per runtime. No product source changed since CRR-002.
- Supported product scenario / material-premise basis changes: MP-CR-002 is answered; REQ-003 and AC-003 say what holds for a conversation begun before the update.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001, CR-002 | Resolved | Resolved | - | No source changed |
| CR-003 | Open, High | Resolved | SR-009 (DEC-005), ARCH-REV-004, IR-004 | The limit is in the requirements, the design's Risks and release note text, and three documents, which name each runtime; two more link to the table. The table agrees with API-07 and API-08. IMP-24 shows that a moved Claude run resumes its own session with the application's folders, and fails without the migration |
| CR-004 | Open, Low | Resolved | IR-004 | `agent_tools.md` and `collaboration_model.md` name the scope; a search of all tracked documents and source texts found no third place |

- New or remaining finding IDs: None. FU-008 stays a follow-up
- Material score or classification changes: category 1 and category 10 have no open finding; both 10
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: what a runtime shows the model can change with its version

### CRR-005 — `The upgrade suites prove what they claim`

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: Successful API/E2E Test-Code Review, round 1
- Review scope: the five test files of `935bf81a3f`
- Triggering role, report path, and finding or case IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md`; API-03 to API-06, API-10
- Relevant solution revision IDs: SR-009
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-001, API-REV-002
- Relevant delivery revision IDs: `N/A`
- Prior authoritative result: Pass (CRR-004, source review); no earlier test review
- Current authoritative result: Pass
- What changed in the review result and why: first review of the durable tests, which waited for a passing API/E2E round.
- Supported product scenario / material-premise basis changes: None

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 to CR-004 | Resolved | Resolved | API-REV-002 | API-07, API-13, API-15, API-16 |

- New or remaining finding IDs: None. One note without required action: three unused names in the files suite
- Material score or classification changes: None
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: the two upgrade suites run only when a built released app is given
