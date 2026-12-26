# API/E2E Revision Record: autobyteus-961

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md`, round 1 | SR-006 to SR-009, ARCH-REV-003, IR-001, CRR-001 | N/A | `Pass`, 96% (Linux x86_64 untested, DEC-010) |
| API-REV-002 | Code Reviewer, round 2 (merged state); closed on the Solution Designer's instruction | CRR-003, IR-002, DR-001, DEC-010 | `Pass`, 96% (API-REV-001) | `Pass`, 94% (journeys not repeated after the merge; Linux x86_64 untested, DEC-010) |

## Revision Entries

### API-REV-001 — Baseline: released app to this build, on a Mac

- Triggering role, report path, and round: Code Reviewer's Pass, `code-review-report.md`, round 1
- Triggering finding or case IDs: none
- Related revision IDs: SR-006, SR-007, SR-008, SR-009; ARCH-REV-003; IR-001; CRR-001
- Why this baseline was recorded: first completed validation result
- Coverage decisions or durable test paths changed: none added, changed or removed
- Cases added, changed, removed, or rechecked: REU-01..09, EXT-01, DC-01, ENG-01, ENG-02, UPG-01..05, APP-01..03,
  LIVE-01..03, DESK-01 `Pass`; ENG-03 `Not Tested` (superseded by UPG-03/04); LNX-01 `Not Tested` (DEC-010)
- Commands, environment, fixture, or broader-validation delta: baseline. The extensions branch was validated with
  `origin/main` `86347b6` merged in (`1d26e8f76f`, by API/E2E, at the Solution Designer's request, no conflict)

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, test progress log
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: `Pass`, 96%
- New or remaining failure IDs: none
- Recommended owner: N/A
- Remaining risks, blocked evidence, or untested scope: on Linux x86_64, the engine update with a kept computer and an
  agent's five tools (accepted, DEC-010). No live Claude turn (the test vault's Anthropic key is used up until
  2027-01-01). AC-013 (release notes) is Delivery's. `personal` moved after the validated commits

### API-REV-002 — The merged state: real engine, released data, real Claude

- Triggering role, report path, and round: Code Reviewer's Pass on the merge (CRR-003), round 2. During the run the
  Solution Designer asked to finish the upgrade case and close, because the beta became urgent
- Triggering finding or case IDs: none
- Related revision IDs: IR-002, CRR-003, DR-001, DEC-010
- Why this entry was recorded: second completed validation result, on server `673be21656`, E `27a54b9`
- Coverage decisions or durable test paths changed: none added, changed or removed
- Cases added, changed, removed, or rechecked: added REU-10, REU-11, CLA-01, TEAM-01; rerun `Pass`: ENG-01, UPG-01,
  UPG-03, UPG-04; stand from round 1: DC-01, ENG-02, UPG-02, UPG-05, LIVE-03; not run on the merged state: APP-01,
  APP-02, APP-03, LIVE-01, LIVE-02, TEAM-01, DESK-01
- Commands, environment, fixture, or broader-validation delta: merged desktop build `1.5.21-beta.15`; engine update on
  new data made by released `v1.5.20`; CLA-01 probe with the real `claude` and a scripted model
- Result delta since API-REV-001: AC-008's `Show settings` list on engine 1.0.0 is now seen. The update in UPG-04 was
  confirmed while the kept computer was starting, and it completed cleanly. Confidence 96% to 94%: the in-app journeys
  were not repeated after the merge
- Prior failures and their resolution: none
- Remaining gaps: the journeys above on the merged build; Linux x86_64 (DEC-010)
