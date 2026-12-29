# API/E2E Revision Record — chat-answer-images-1002

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation Engineer, `implementation-handoff.md`, round 1 | SR-001, SR-002, IR-001 | N/A | `Fail` / 75% |
| API-REV-002 | Implementation Engineer, `implementation-handoff.md`, round 2 | SR-003, IR-002, CRR-001 | `Fail` / 75% | `Fail` / 79% |
| API-REV-003 | Implementation Engineer, `implementation-handoff.md`, round 3 | SR-004, IR-003, CRR-002 | `Fail` / 79% | `Pass` / 93% |

## Revision Entries

### API-REV-001 — Baseline: pictures show; the feed moves the reader in two cases

- Triggering role, report path, and round: Implementation Engineer, `implementation-handoff.md`, round 1
- Triggering finding or case IDs: none
- Related revision IDs: SR-001, SR-002, IR-001
- Why this baseline was recorded: first validation result
- Coverage decisions or durable test paths changed: none; durable coverage for the two failures waits for the fix
- Cases added, changed, removed, or rechecked: API-01 to API-10 (API-02, 04, 05 reused)
- Commands, environment, fixture, or broader-validation delta: phone page in Chromium and WebKit with a base
  comparison; packaged desktop app with a window on a second test node

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: investigation, execution coverage report, progress log, `evidence/API-*`,
  `follow-ups.md` (FU-005)
- Prior result and confidence: `N/A`
- Current result and confidence: `Fail`, 75%
- New or remaining failure IDs: API-06, API-10 (opened section leaves the screen); API-07 (AC-007 on WebKit)
- Recommended owner: Solution Designer (`Design Impact`, preliminary)
- Remaining risks, blocked evidence, or untested scope: no real iPhone or Android phone; second node on loopback only

### API-REV-002 — Round 1's faults fixed; a finger on text being written leaves pictures waiting

- Triggering role, report path, and round: Implementation Engineer, `implementation-handoff.md`, round 2
- Triggering finding or case IDs: CRR-001 CR-1, CR-2 (from API-06, API-07, API-10)
- Related revision IDs: SR-003, IR-002, CRR-001
- Why this entry was recorded: second validation result
- Coverage decisions or durable test paths changed: none; a feed spec for API-16 waits for the fix
- Cases added, changed, removed, or rechecked: API-11 to API-17 added (API-11, 12, 13, 15 reused from the
  implementation; API-14, 16, 17 run); API-01, 06, 07, 08, 09, 10 run again; API-02 to 05 reused
- Commands, environment, fixture, or broader-validation delta: every-frame sampling in API-07; an iOS 26.1 simulator
  with real XCUITest touches for API-16; an older-page journey (API-17)

#### Prior Failure Resolution

| Case ID | Round 1 | Round 2 | Evidence |
| --- | --- | --- | --- |
| API-06 | header moved -1783 / -1769 px | 0 px, both engines | `API-06-r2-phone-thinking.txt` |
| API-07 | WebKit reader moved 660 px (AC-007) | 0 px (WebKit), 0.5 px (Chromium), every frame | `API-07-r2-phone-reader-position.txt` |
| API-10 | desktop header moved -1943 px | 0 px | `API-09-r2-desktop-other-node.txt` |

- Canonical artifacts and sections updated: investigation, execution coverage report, progress log, `evidence/`
- Prior result and confidence: `Fail`, 75%
- Current result and confidence: `Fail`, 79%
- New or remaining failure IDs: API-16 (REQ-003, UC-001)
- Recommended owner: Solution Designer (`Design Impact`, preliminary; may be judged `Local Fix`)
- Remaining risks, blocked evidence, or untested scope: no real iPhone or Android phone; second node on loopback only;
  no real model

### API-REV-003 — A finger on text being written no longer leaves pictures waiting

- Triggering role, report path, and round: Implementation Engineer, `implementation-handoff.md`, round 3
- Triggering finding or case IDs: CRR-002 CR-3 (from API-16)
- Related revision IDs: SR-004, IR-003, CRR-002
- Why this entry was recorded: third validation result
- Coverage decisions or durable test paths changed: none by API/E2E
- Cases added, changed, removed, or rechecked: API-18 and API-20 added (both reused from the implementation); API-16
  run again for AC-014 (also above a reader who swiped up); API-06 and API-13 (drag, held finger) run again; API-01 to
  04 reuse IMP-18, IMP-19, IMP-24; API-05 and API-07 to 12, 14, 15, 17 kept from round 2
- Commands, environment, fixture, or broader-validation delta: API-16's probe now listens at the feed only, holds the
  touched element weakly and adds rounds above a reader; iOS rounds by XCUITest on an own simulator

#### Prior Failure Resolution

| Case ID | Round 2 | Round 3 | Evidence |
| --- | --- | --- | --- |
| API-16 | a picture arriving after a touch on text being written stayed away until another touch (Chromium, iOS) | shown without another touch in every round; 157 to 322 ms (Chromium), 100 to 202 ms (iOS) | `API-16-r3-phone-touch.txt` |

- Canonical artifacts and sections updated: investigation (reuse decisions, group evaluation), execution coverage report,
  progress log, `evidence/`
- Prior result and confidence: `Fail`, 79%
- Current result and confidence: `Pass`, 93%
- New or remaining failure IDs: none
- Recommended owner: Delivery Engineer
- Remaining risks, blocked evidence, or untested scope: no real iPhone or Android phone; a touch iOS takes over not run;
  no real model; second node on loopback only; no spec can guard that the feed holds the touched element

