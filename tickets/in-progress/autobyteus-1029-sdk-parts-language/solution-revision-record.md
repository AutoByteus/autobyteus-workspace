# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed | Initial baseline and design | N/A | N/A | Approved; design Ready | All | Architecture Design Complete |
| SR-002 | Design | Architecture review, ARCH-REV-001 | AR-001, AR-002, AR-003 | Approved; design Ready | Approved; design Ready | AC-001, AC-004 | Architecture Design Complete |

## Revision Entries

### SR-001 — The SDK's ready-made parts in English and Chinese

- Phase and classification: `Initial Baseline`, requirements and design
- Trigger: Project Task autobyteus-1029
- Prior status: `N/A`. Current: requirements `Approved`, design `Ready`
- Scenario basis: all supported; one scenario rejected (requirements)
- Supplemental artifacts: none
- Product design evidence: `N/A — not applicable`
- Intended behavior changed: `Yes`, new
- Approval: Solution Designer within the direction, 2026-12-29; the user informed in the conversation. No `Needs user` decision
- Classification: `Medium`, `High` (new public SDK members; the chat's model keeps facts in place of words)
- Applied handoff rule: Architecture Design Complete with High risk → `/architecture_reviewer`
- Remaining gaps: none. Not run: a prototype
- Next action: architecture review

### SR-002 — The SDK's own error sentences and the reading position

- Phase and classification: `Design Impact`; two criteria say more exactly what they already meant
- Trigger: architecture review round 1, `design-review-report.md`, ARCH-REV-001
- Reality check: all three accepted. AR-001: a phone or computer loses its node, one ordinary event. AR-002: a user scrolls up, then switches the language in Settings; AC-004 names it. AR-003: structure
- AR-001: the SDK's failures are marked where they are made and worded by the chat; `describeError` gets the sentence in the shown language. Checked against the server: a code alone is no sign, the node sends `INPUT_REJECTED` with its own reasons, so connection errors are marked too
- AR-002: `drawTexts` holds the first visible entry
- AR-003: the edge is listed; `Outcome` lives in `conversation-actions.ts` with its own list
- Suggestions taken: the date rule by the browser tag's own language, `lang=""` on messages, two sentences for the guide, `"stop"`
- Intended behavior changed: `No`. Approval: unchanged, Solution Designer within the direction
- Classification: unchanged, `Medium`, `High`
- Applied handoff rule: Architecture Design Complete with High risk → `/architecture_reviewer`
- Remaining gaps: none
- Next action: architecture review, round 2
