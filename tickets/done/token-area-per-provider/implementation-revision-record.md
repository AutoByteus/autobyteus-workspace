# Implementation Revision Record

The current code and `implementation-handoff.md` are the authority.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | architecture reviewer, `design-review-report.md`, ARCH-REV-003 (pass) | N/A | `Initial Baseline` | SR-022, ARCH-REV-003 | Implemented; checks pass |
| IR-002 | code reviewer, `code-review-report.md`, CRR-001 (fail) | CR-687-001, CR-687-002 | `Local Fix` | IR-001, SR-022 | Both fixed; checks pass |
| IR-003 | architecture reviewer, `design-review-report.md`, ARCH-REV-004 (pass) on SR-023 | API-F-001, API-F-002 | `Design Impact` | IR-001, SR-023, API-REV-001, CRR-003 | Implemented; checks pass |

## Revision Entries

### IR-001: Usage per runtime model with who paid

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, ARCH-REV-003 on SR-022.
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented as designed, code at `0cff88fece`; `task_size=Large`, `architectural_risk=High`, both unchanged.
- Related code-review, API/E2E and delivery revision IDs: `N/A`
- Why this baseline is recorded: initial implementation handoff.
- Approved behavior IDs affected: UC-001 to UC-009; AC-001 to AC-012, AC-014 to AC-016, AC-027 to AC-029. AC-013 is the founder's check.
- Implementation delta and changed areas: handoff, What Changed and the behavior trace.
- Local validation and result: handoff, Local Implementation Checks Run. One failure that the base has too (FU-005).
- Next recipient or routing: code review (Large, High).
- Remaining limitations or risks: handoff, Known Risks; live suites with paid models not run.

### IR-002: Sort by cost and complete test plan

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, round 1, CRR-001 on IR-001.
- Triggering finding IDs: CR-687-001, CR-687-002
- Classification: `Local Fix`
- Prior authoritative result: IR-001, code at `0cff88fece`, review failed in category 1.
- Current authoritative result: both fixed, code at `5932b76a2f`; `task_size=Large`, `architectural_risk=High`, both unchanged.
- Why: Run details sorted "Est. cost" by the billed amount only. Runs with subscription or unknown billing, so everybody's runs from before the update, kept their order in both directions. The reference's line was copied without a test of such runs.
- Approved behavior IDs affected: UC-005 (UI spec E-8, UXJ-4). No approved behavior changed.
- Implementation delta: `compareMoney` in `components/usage/usageFormatting.ts` compares billed, then subscription, then unknown, each only with its own kind; a missing one is below every amount, $0 included. It takes the order of the kinds from the same list as `moneyFigures`. `TokenUsageTaskStatisticsTable.vue` uses it for Est. cost; the other columns sort as before.
- Tests: four cases in `TokenUsageTaskStatisticsTable.spec.ts`, each in both directions: only billed, only subscription, only unknown, and a mix with $0 and no money. Three failed before the fix.
- Test Impact Plan: all changed tests matched to their groups. Besides the two groups of the finding, `stream-contracts` was missing, and three groups did not have their catalog IDs.
- Local validation and result: handoff, Local Implementation Checks Run, rows IR-002.
- Next recipient or routing: code review, targeted at these two findings.
- Remaining limitations or risks: as in IR-001. The changed sort was not looked at in a running app.

### IR-003: The count of tokens without a price

- Triggering role, report path, and round: architecture reviewer, `design-review-report.md`, ARCH-REV-004 on SR-023. Found by API/E2E round 1 (API-REV-001); origin decided in CRR-003.
- Triggering finding IDs: API-F-001, API-F-002
- Classification: `Design Impact`
- Prior authoritative result: IR-002, code at `5932b76a2f`: code review passed (CRR-002), API/E2E failed.
- Current authoritative result: implemented as designed, code at `7b70bd37af`, tests at `200e79806a`; `task_size=Large`, `architectural_risk=High`, both unchanged.
- Why: the count was worked out from a row's summed tokens and its merged price state. Once calls with and without a price were in one row, it said 0 or a wrong number.
- Approved behavior IDs affected: AC-002 (UC-001, UC-002, UC-005), DEC-030.
- Implementation delta: handoff, "This round: tokens without a price". The old rule in `usage-figures.ts` and its copy in the page's `groupFigures` are gone.
- Found on the way: 10 Org migration tests had been red since step 1, because their fixture lacked this ticket's tables; earlier runs had left their folder out. Fixed. An e2e test expected the wrong 0; it now expects 240.
- Local validation and result: handoff, Local Implementation Checks Run, rows IR-003.
- Next recipient or routing: code review (Large, High), then API/E2E with API-15, API-16 and API-20.
- Remaining limitations or risks: the SQL step was changed in place, so test installs of earlier builds of this branch must be made again. The run card in the Token tab was not looked at in a running app this round.
