# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation Engineer, `implementation-handoff.md` IR-001 (direct), Round 1 | SR-001…003, IR-001 | N/A | Pass (AC-001 Next Round) / 95% |
| API-REV-002 | Code Reviewer, CRR-001 Pass; IR-003 (code `04a9ab356e`), Round 2 | SR-004…006, IR-003, CRR-001 | Pass (Round 1) / 95% | **Fail** / — |
| API-REV-003 | Code Reviewer, CRR-003 Pass (CR-001 resolved); IR-004 (fix `0bc3bd009f`), Round 2 revalidation | IR-004, CRR-002, CRR-003 | Fail / — | **Fail** / — |
| API-REV-004 | Code Reviewer, CRR-005 Pass (CR-002 resolved); IR-005 (fix `182ddfc860`) | IR-005, CRR-004, CRR-005 | Fail / — | **Pass** / 95% |

## Revision Entries

### API-REV-001 — Round 1: case 1 on the current model; case 2 left red for Round 2; FU-707-03

- Trigger: IR-001, `91019ace0d`.
- Cases: API-001…004. API-004 is Reused. Durable coverage changed by me: none.

#### Prior Failure Resolution

None.

- Current: `Pass` for Round 1, 95%. AC-001 waits for Round 2. Recommended owner: `/delivery_engineer`.

### API-REV-002 — Round 2: the runner, the repair, the audit

- Trigger: CRR-001 Pass; IR-003, code `04a9ab356e`.
- Cases: API-R2-01, -02 (Reused), -04 (a released-build upgrade), -05, -06 (Fail), -07 (Next Round, partial).
- Failure: four registry-position tests made untrue by appending `20261203_…` (API-R2-06). Preliminary `Local Fix`,
  implementation.

#### Prior Failure Resolution

- Round 1's AC-001 (case 2): now green by IMP-R2-14 (Reused).

- Current: `Fail`. Recommended next: `/code_reviewer` (failure-origin review).

### API-REV-003 — Round 2 revalidation: API-R2-06 closed; the whole E2E finds one more test made untrue

- Trigger: CRR-003 Pass; IR-004, fix `0bc3bd009f` (four test files only).
- Cases: API-R2-08 (new, Pass), API-R2-06 (Reused IMP-R2-16, Pass), API-R2-04/-05 (Reused), API-R2-07 (the whole E2E,
  complete: 4 failed files), API-R2-09 (new, Fail).
- Failure: the custom-provider E2E's RUNNING-record case asserts the 15-minute window that AR-007 removed (fails alone at
  `0bc3bd009f`, passes alone on the base). Preliminary `Local Fix`, implementation; a design note on the capability
  gate's E2E proof. EC-06 is 696 FU-003 (base red); DCF-E2E-007 is FSEvents (passes alone); RC-13 does not reproduce (its
  file alone: 61 passed).
- **Correction:** API-REV-002's "293 files, 0 failed" for the cut-off E2E was wrong: 296 files, 3 failed (OC-09, EC-06,
  the same custom-provider case). Had I counted right, Round 2's Fail would already have named API-R2-09.

#### Prior Failure Resolution

- API-R2-06 (CR-001, four registry-position tests): resolved by `0bc3bd009f`. API-R2-08 `8 passed`; IMP-R2-16 the
  whole unit suite green.

- Current: `Fail`. Recommended next: `/code_reviewer` (failure-origin review).

### API-REV-004 — Round 2, IR-005: the custom-provider case restated; Pass

- Trigger: CRR-005 Pass; fix `182ddfc860` (one E2E file).
- Cases: API-R2-10 (Pass), API-R2-10b (the restated case fails against the base server, as it should); the rest of
  API-REV-003 stands.

#### Prior Failure Resolution

- API-R2-09 (CR-002): resolved. The file passes 5/5 at `182ddfc860`. The restated case fails on the base's 15-minute
  window (`RUNNING, attempts 1`), so it guards the decided behavior.

- Current: `Pass`, 95%. Recommended next: `/code_reviewer` (test-code review).
