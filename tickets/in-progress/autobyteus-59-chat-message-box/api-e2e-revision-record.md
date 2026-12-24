# API/E2E Revision Record: autobyteus-59

The coverage investigation and execution coverage report are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | implementation engineer, `implementation-handoff.md`, round 1 | SR-001, IR-001 | N/A | `Fail`, 81% |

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
