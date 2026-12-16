# Solution Revision Record — autobyteus-870

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed | Task autobyteus-870 (867 FU-001) | N/A | N/A | Requirements Approved; design complete | REQ-001..004, AC-001..007 | Small/Low → implementation |
| SR-002 | Evidence | implementation engineer's question, 2026-12-16 | N/A | design complete | design complete (Change Scope clarified) | AC-004, AC-005 | package tests derive the version; test-only request listener |
| SR-003 | Requirements + Design | the founder, 2026-12-16 | FU-001 | Approved SR-001 | Approved SR-003 (the founder) | REQ-005, AC-008 | TESTING.md rule; no hard-coded package version in tests |
| SR-004 | Design | implementation engineer, IMP-07 | N/A | design complete | design complete | AC-001 | remove the extra select padding-right |

## Revision Entries

### SR-001 — Auto label correction, version 2.0.1

- Classification: Initial Baseline.
- Trigger: Task autobyteus-870; the founder's approval in the 867 conversation, 2026-12-16 ("I like your recommendation let's go"; wording "Auto (detects the language)").
- Approval: Solution Designer within the direction; DEC-004 (publication) needs the founder's word at release.
- Intended behavior changed: the Auto option's text only.
- Design: `design-spec.md`, Small / Low; route per handoff rules: implementation engineer.
- Next action: implementation.

### SR-002 — Package tests that hard-code the version

- Classification: Evidence-only clarification (Design: Change Scope).
- Trigger: implementation engineer (run implementation_engineer_f69586f817424e25a1f72a61418c4719): `tests/pack-and-catalog.test.mjs:24,33,35` hard-code 2.0.0; the suite's `calls` log misses manifest/archive requests. Confirmed by reading the file at 3eddab2.
- Change: Change Scope adds those three test expectations, taking the version from the packed description; AC-005's no-download test uses a test-only request listener on the existing loopback server.
- Intended behavior changed: No. Approval impact: none. Classification unchanged (Small / Low).

### SR-003 — No hard-coded package version in tests (the founder)

- Classification: Requirement change by the user.
- Trigger: the founder asked why the test hard-codes the version ("It's so strange"). Evidence: written as 1.0.0 in 516 (4d00904), renumbered to 2.0.0 in 853 (13a43e8), never made version-free. Asked whether to add a TESTING.md rule in 870, he answered: "Yeah, the test should be updated right in the requirement. Thanks" (2026-12-16).
- Change: REQ-005, AC-008; Change Scope adds the TESTING.md rule (own commit, exact wording in the design spec); SR-002's test change now traces to REQ-005.
- Approval: the founder, as quoted. Classification unchanged (Small / Low).
- Follow-up: FU-001 (the Tailscale tests write out their pinned program version).

### SR-004 — The select's extra right padding

- Classification: Design Impact (evidence: IMP-07-en.png, IMP-07-reference.png, IMP-07-fit.log).
- Trigger: the English Auto text loses ~1 px of its ")" in Chromium at 240 px. The implementation engineer proposed `padding-right:12px` on the language select only.
- Decision: remove `select{padding-right:32px}` (`index.html:26`) for both selects instead of overriding one: the native select reserves its arrow outside the padding, so the 32 px is empty space left from 516 with no recorded reason; one rule keeps both selects alike. Verify Chromium and WebKit, both selects, both locales.
- Intended behavior changed: No (AC-001 is the requirement). Classification unchanged (Small / Low).
