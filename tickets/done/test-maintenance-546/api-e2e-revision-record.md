# API/E2E Revision Record

The latest coverage investigation and execution coverage report remain authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation engineer, `implementation-handoff.md`, Round A (IR-002) | SR-001..SR-003, IR-001, IR-002 | N/A | Pass / 95.0% |
| API-REV-002 | Implementation engineer, `implementation-handoff.md` "IR-003: WEB-CHAT-A" (Local Fix for delivery DR-001), Round A on the merged state | SR-003, IR-003, DR-001 | Pass / 95.0% | Pass / 95.4% |

## Revision Entries

### API-REV-001 — Round A: server suites and fixture users rerun, diff review, guard and icon checks

- Triggering role, report path, and round: implementation engineer, `tickets/in-progress/test-maintenance-546/implementation-handoff.md` (IR-002), Round A.
- Triggering finding or case IDs: N/A (baseline).
- Related revision IDs: SR-001..SR-003, IR-001, IR-002.
- Why recorded: first API/E2E result.
- Coverage decisions or durable test paths changed: none by API/E2E.
- Cases: API-01 (20 server E2E files incl. six fixture users not run upstream), API-01b (A4 trio, three per-migration units, request-origin from the shell), API-02 (case-ID spec), API-03 (iOS icon checks), API-04 (diff review); reused IMP-A5, IMP-A12..A15, IMP-TC and the SD verification.
- Commands, environment, fixture, or broader-validation delta: `env -i` with the suites' gates; one run from the agent shell.

#### Prior Failure Resolution

None.

- Canonical artifacts updated: coverage investigation, execution report, test progress log.
- Prior result and confidence: N/A
- Current result and confidence: Pass, 95.0%
- New or remaining failure IDs: None for Round A (L-010 → Round C, N-001..N-009 → Round B, SR-003)
- Recommended owner: delivery engineer
- Remaining risks: probes reused, not rerun; uid-0 skips and RR-11 not exercised.

### API-REV-002 — Round A: A15 (WEB-002) re-validated on the merged state after IR-003

- Triggering role, report path, and round: implementation engineer, `implementation-handoff.md` section "IR-003: WEB-CHAT-A"; the Local Fix delivery asked for in DR-001 (`release-deployment-report.md` "Escalation / Reroute").
- Triggering finding or case IDs: delivery's WEB-CHAT-A failure (2 of 4 runs on `2da617c87d`).
- Related revision IDs: SR-003, IR-003, DR-001.
- Why recorded: the probe fix must pass on the integrated state before delivery resumes.
- Coverage decisions or durable test paths changed: none by API/E2E (the IR-003 change to `github-skill-sources-probe.mjs` is under validation).
- Cases:
  - API-05: the probe ran 6 of 6 on `9c0a6257df` at load 40–68. Every case passed and every run cleaned up.
  - API-06: the IR-003 diff and the product code it waits on. No assertion changed; the condition reads real store fields; the re-check is pending before the click returns. The fresh-run-auto-approval "safe" claim was checked.
- Commands, environment, fixture, or broader-validation delta: `env -i PATH HOME LANG TMPDIR PLAYWRIGHT_CHROME_EXECUTABLE_PATH`; a fresh output directory per run, removed after copying `result.json`.

#### Prior Failure Resolution

- DR-001's WEB-CHAT-A race is resolved by IR-003 (API-05 6/6).

- Canonical artifacts updated: execution report, test progress log, coverage investigation (round 2 note), `follow-ups.md` (FU-005).
- Prior result and confidence: Pass, 95.0%
- Current result and confidence: Pass, 95.4%
- New or remaining failure IDs: None for Round A (L-010 → Round C, N-001..N-009 → Round B)
- Recommended owner: delivery engineer (resumes DR-001)
- Remaining risks: FU-005 (product: runtime rows reorder in the open menu); uid-0 skips and RR-11 not exercised.
