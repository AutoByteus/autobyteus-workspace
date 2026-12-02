# API/E2E Test Review Report — autobyteus-623

## Review Meta

- Review round: 1. Trigger: API/E2E round 1 (API-REV-001) **Pass**, 95%, on code a28445e787; API/E2E commit f1f229d24d.
- Context:
  - `requirements-doc.md` (SR-004 for the reviewed code; SR-005/SR-006 add REQ-013/014, not yet implemented);
  - `design-spec.md`;
  - `implementation-revision-record.md` (IR-003, IR-004);
  - original code review `code-review-report.md` (CRR-003, CRR-004);
  - `code-review-revision-record.md`;
  - Current Code Review Revision ID: `CRR-005`;
  - coverage investigation and execution report as delivered;
  - TESTING.md (the worktree holds an uncommitted REQ-013 rule; not reviewed here).
- Large / High, unchanged.

## Changed durable test code

| File | Result | Notes |
| --- | --- | --- |
| `autobyteus-web/tests/e2e/electron-launch-profile-probe.mjs` (f1f229d24d) | **Pass** | E2E-PKG-001 asserted the pre-623 rule ("Electron main still receives the caller environment"), which REQ-004 made untrue. That is stale test code, correctly rewritten: `expectedMarkers` keeps only a baseline name (`CODEX_HOME`), and `mainDroppedKeys` (every caller sentinel outside the baseline: provider keys, `AUTOBYTEUS_*` data and settings, `DB_NAME`, `APP_ENV`) is asserted absent from the prepared environment, the running main (`mainProcessSnapshot.droppedPresent`) and each parallel main. I checked that no sentinel is a baseline name (`isolatedBaselineEnv.json`), so the assertion cannot reject a value that is supposed to pass. Red with fb5ee68322's `launchEnvironment.mjs` (10 leaked keys named, `electron-isolation-mutation.log`), green on the change (E2E-PKG-001…005). Together with CR-002's backend assertions, the probe now covers REQ-004 and REQ-010 at the packaged-app level. |

- Ticket-folder probes and scripts (`evidence/api-e2e/…`, the Linux variants, the image check) are execution artifacts, not durable test code. Their results were read: Linux `basic_text` with an empty keyring; red without `XAUTHORITY`; the released-data image check.
- **Suggestion, not a finding:** adding `DATABASE_URL` to `droppedSentinels` would put the INC-2 variable itself into this packaged-level check. AC-005's unit test already covers it.

## Scoping judged

- Reuse of IMP-11…23 is per `reusing-test-results.md`: code unchanged since they ran.
- The `*-live` probes need a real logged-in CLI and HOME, so representatives were taken from the 18 non-live probes whose pre-migration was removed. Accepted.
- Failures that also fail on fb5ee68322 (BTR-01, ARP-11, MRP-01/02/04/05/06) are recorded as **FU-623-04 (urgent)** and sent to the Solution Designer, which is correct under ticket-scope.md. The case-order dependency in `delegated-launch-defaults` is FU-623-05.

## Findings

None.

## Follow-ups

- None added by this review. FU-623-04/05 were added by API/E2E.

## Latest Authoritative Result

- Result: **Pass**.
- Changed durable test paths reviewed: `autobyteus-web/tests/e2e/electron-launch-profile-probe.mjs`.
- Unresolved finding IDs: none.
- Recommended recipient: **not yet delivery.** The package is not complete:
  - SR-005/SR-006 added REQ-013 (launcher tests only against a fake docker that cannot reach the daemon) and REQ-014 (the launcher manages only its own state folder's containers); neither is implemented yet. No IR covers them, and the TESTING.md rule sits uncommitted;
  - REQ-012's Windows half (DEC-010) is pending.
  - Those go through implementation, then code review, then API/E2E. This Pass covers the reviewed code up to a28445e787.
