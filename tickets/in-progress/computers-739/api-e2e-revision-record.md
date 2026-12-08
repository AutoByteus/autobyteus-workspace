# API/E2E Revision Record: Computers (autobyteus-739)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/code_reviewer`, `code-review-report.md` CRR-001 Pass; API/E2E round 1 | IR-001, CRR-001, SR-009, DEC-012 | N/A | Pass / 95% |
| API-REV-002 | `/code_reviewer` CRR-004 Pass after the base merge; API/E2E round 2 | IR-002, IR-003, CRR-003, CRR-004 | Pass / 95% | Pass / 95% |

## Revision Entries

### API-REV-001 — Baseline: whole suites green; the real screen route, idle, limit, skill and packaged app proven live

- Triggering role, report path, and round: `/code_reviewer`, `tickets/in-progress/computers-739/code-review-report.md`, round 1.
- Triggering finding or case IDs: none (first validation).
- Related revision IDs: implementation IR-001 (code `e180c02607`); code review CRR-001; solution SR-009; evidence decision DEC-012 (CMP-01's Codex turn).
- Why recorded: the first completed API/E2E result.
- Coverage decisions or durable test paths changed: added `autobyteus-server-ts/tests/e2e/computers/computer-desktop-live.e2e.test.ts` (gated, DSK-01..07).
- Cases:
  - API-R00 reuses IMP-01..IMP-15.
  - New: API-R01, R01b, R03..R09, API-L01..L08, the diagnostic API-E01.
  - API-L09 is accepted risk (DEC-012).
- Commands, environment, fixture, or broader-validation delta:
  - The in-process host mocks the plain image to the local base and the idle time to 2 min (TESTING.md § Computers).
  - The packaged app is the fresh-start build, run as an isolated instance with a short `--data-root`.
  - The whole E2E suite was rerun after the app restart interrupted it.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`; `follow-ups.md` (FU-739-06).
- Prior result and confidence: N/A
- Current result and confidence: **Pass, 95%**.
- New or remaining failure IDs: none.
- Recommended owner: `/code_reviewer`, for proportional test-code review.
- Remaining risks, blocked evidence, or untested scope:
  - The release gate (DEC-008): plain computers on the published base after step 11.
  - Delivery's `pnpm release:test` for the gate-list change.
  - AC-003's Codex inference (DEC-012).

### API-REV-002 — Round 2: after the base merge (stable 1.5.15, 736 Your VPN)

- Triggering role, report path, and round: `/code_reviewer`, `code-review-report.md` CRR-004, round 2.
- Triggering finding or case IDs: none failed. The base merge `3a662cec26` and the NAS-68/69 renumbering `1884520f82`.
- Related revision IDs: IR-002 (the merge), IR-003 (CR-001), CRR-003, CRR-004.
- Why recorded: a rerun after the base merge.
- Coverage decisions or durable test paths changed: `computer-desktop-live.e2e.test.ts` DSK-06 also asserts the computer peer's `provider: null` (the merge's meeting point).
- Cases rerun:
  - API-R01c (server typecheck).
  - API-L01..L07 (the whole DSK suite, run 6).
  - API-L10 (CMP-05/07/08 on a built host).
  - API-L11 (the panel probe).
- Reused from the implementer's and reviewer's merge reruns: IMP-16..IMP-19 and the reviewer's 582 unit tests.
- Still valid with reasons (investigation's Round 2 Rerun Plan): API-R03..R09 and API-L08.
- Commands, environment, fixture, or broader-validation delta:
  - The node image `autobyteus-local/autobyteus-server:739-r2` is the implementation's `:739` with the merged `dist` layered. The dependencies are unchanged.
  - Docker Hub did not answer: a full image build stalled for 2 h and was stopped. TESTING.md's `dist`-only rule applies.
  - The built host's `dist` was rebuilt at HEAD.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: the investigation (round meta, NAS-68/69, Round 2 Rerun Plan), the execution report (Round, environments, Cases, result), the progress log.
- Prior result and confidence: Pass, 95%.
- Current result and confidence: **Pass, 95%**.
- New or remaining failure IDs: none.
- Recommended owner: `/code_reviewer`, for test-code review of the DSK-06 change.
- Remaining risks, blocked evidence, or untested scope: unchanged. The release gate DEC-008; delivery's `release:test`; DEC-012.
