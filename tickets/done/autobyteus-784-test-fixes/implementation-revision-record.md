# Implementation Revision Record (autobyteus-784, parts B, C and D)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | `/architecture_reviewer`, `design-review-report.md`, round 2 (Pass) | AR-007, AR-008 (Low) | `Initial Baseline` | SR-003, ARCH-REV-002 | Ready for code review |

## Revision Entries

### IR-001 — Stop keeps its viewers, the model menu's list scrolls, the named probes pass

- Triggering role, report path, and round: `/architecture_reviewer`, `design-review-report.md`, round 2
- Triggering finding IDs: AR-007, AR-008 (fixed in passing)
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implementation complete; `implementation-handoff.md`
- Related solution revision IDs: SR-003
- Related architecture-review revision IDs: ARCH-REV-002
- Related code-review, API/E2E, delivery revision IDs: `N/A`
- Why this baseline is recorded: first implementation handoff
- Approved behavior or requirement IDs affected: UC-001 to UC-005, REQ-001 to REQ-008
- Implementation delta:
  - B: a run whose own stop is under way is not retired by a read.
  - C: the model menu's runtime list scrolls and the side menu sits beside the menu; two probe fixtures; the single probes of the design.
  - D: the phone accounts teardown closes the phones before the relay.
  - Beyond the design's table, each in "Changed Assertions" as IR-001: the phone's list includes Applications (primary navigation B-005); composer mention and primary navigation fail on a console error; the helper's naming of unknown requests in the probes that had their own handling.
  - The navigation probe answers the three questions of `/chat`, which its `redock` opens.
  - Two waits the clean checkout showed were needed: system instruction waits for the narrow layout before it measures; the extensions probe repeats the provider choice and "Download" until the node has the choice (FU-002).
- Changed files or areas: `autobyteus-server-ts/src/agent-execution/` (with one comment in `agent-collaboration`), `autobyteus-web/components/chat/ChatModelMenu.vue`, `autobyteus-web/tests/e2e/`, two docs
- Local validation and result: see "Checks Run" in the handoff
- Next recipient or routing: `/code_reviewer`
- Remaining limitations or risks: see "Known Risks" in the handoff
