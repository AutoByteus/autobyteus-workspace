# API/E2E Revision Record: autobyteus-59

The coverage investigation and execution coverage report are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | implementation engineer, `implementation-handoff.md`, round 1 | SR-001, IR-001 | N/A | `Fail`, 81% |
| API-REV-002 | implementation engineer, `implementation-handoff.md`, round 2 | SR-002, IR-002, CRR-001 | `Fail`, 81% | `Pass`, 96% |

## Revision Entries

### API-REV-001 — the box still has a scrollbar under zoom and screen scaling

- Triggering role, report path, and round: `/implementation_engineer`, `implementation-handoff.md`, round 1 (direct route)
- Triggering finding or case IDs: none
- Related revision IDs: SR-001 (with the history rewrite of 2026-12-24), IR-001
- Why recorded: first validation result
- Durable test paths changed: the message-box probe (MB-06), the voice-input probe (VI-16)
- Cases: API-01 to API-06, DESK-01 to DESK-03, PHONE-01, PHONE-02
- Environment: released AutoByteus 1.5.21-beta.2 desktop app; Chrome with a forced device scale factor

#### Prior Failure Resolution

None.

- Canonical artifacts updated: coverage investigation, execution coverage report, test progress log, `follow-ups.md` (FU-003)
- Prior result and confidence: `N/A`
- Current result and confidence: `Fail`, 81%
- New or remaining failure IDs: API-04, DESK-02 (and the WebKit 1 px in API-03, same cause); AC-001 not proven
- Recommended owner: Solution Designer (`Design Impact`), after failure-origin review
- Remaining risks, blocked evidence, or untested scope: phone web app and the narrower-panel case (next round); no physical scaled screen, macOS or Windows

### API-REV-002 — sized by rows, the box fits its text at every zoom and scale

- Triggering role, report path, and round: `/implementation_engineer`, `implementation-handoff.md` (IR-002), round 2 (direct route)
- Triggering finding or case IDs: CR-001 (API-04, DESK-02, API-03)
- Related revision IDs: SR-002, IR-002, CRR-001
- Why recorded: second validation result
- Durable test paths changed: the message-box probe (MB-06 types a long wrapping text too, `67dde9e8cc`); `TESTING.md` Rule 16 (`c9b982e88d`)
- Cases: API-01 to API-07 (API-07 new), DESK-01 to DESK-03, PHONE-01, PHONE-02
- Environment: released AutoByteus 1.5.21-beta.2 desktop app and its phone web app; Chrome at real scales; Firefox; WebKit
- Rerun delta: every round-1 case that reaches `grow()` run again on `fe159a9ddb`'s source; API-02 reused (IMP-04, IMP-05); PHONE-01 and PHONE-02 run for the first time

#### Prior Failure Resolution

| Case | Round 1 | Round 2 | Proof |
| --- | --- | --- | --- |
| API-04 | 18 of 30 MB-06 runs with a scrollbar | 54 of 54 pass | `API-04-R2-probe.txt`; SR-001 still fails 26 |
| DESK-02 | scrollbar at 76, 83, 91, 110 and 158 % | none at ten zoom levels, also with a draft while zooming | `DESK-02-R2-desktop-zoom.txt`; SR-001 control fails at the same levels |
| API-03 | 1 px scroll in WebKit at 0.75 | 0 of 6552 WebKit states | `API-03-R2-firefox-webkit.txt` |

- Canonical artifacts updated: coverage investigation, execution coverage report, test progress log, `follow-ups.md` (FU-005, FU-006), `TESTING.md`
- Prior result and confidence: `Fail`, 81%
- Current result and confidence: `Pass`, 96%
- New or remaining failure IDs: none
- Recommended owner: Delivery
- Remaining risks, blocked evidence, or untested scope: no physical scaled screen, macOS, Windows or real phone; FU-005 and FU-006 (both the same on base); a width change with a draft stays outside the ticket (FU-004)
- Cleanup: isolated instance `iso-43329-ddfd` stopped, data root removed, `isolated-app list` empty; Xvnc `:64` stopped; AppImage, browsers, libraries, phone profiles, fixtures, source copies, SDK `dist/` folders and temp folders deleted; scripts and logs kept in `scratch-59-api-e2e`
