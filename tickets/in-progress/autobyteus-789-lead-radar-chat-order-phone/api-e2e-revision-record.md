# API/E2E Revision Record — autobyteus-789

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer / `code-review-report.md` CRR-002 / API/E2E round 1 | CRR-002, SR-005 | N/A | Fail / 76% |
| API-REV-002 | Code Reviewer / `code-review-report.md` CRR-004 / API/E2E round 2 | IR-003, CRR-003..004, SR-008..011 | Fail / 76% | Fail / 87% |

## Revision Entries

### API-REV-001 — Round 1: stale suites made current; four product findings

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` (CRR-002, round 2 pass), API/E2E round 1
- Triggering finding or case IDs: the reviewer's risks (live chat AC-003/AC-007/AC-011, restore tool exposure, Known Risk 1, phone routes and rows, stale Lead Radar suites, server E2E, SDK checks)
- Related revision IDs: CRR-002; solution SR-005
- Why this baseline was recorded: first API/E2E result for the ticket
- Coverage decisions or durable test paths changed:
  - stale, rewritten: the three gated server fixtures (contract 7); Lead Radar `lead-radar.e2e.test.ts`, `lead-radar.ui.e2e.test.ts` (also Studio drift since autobyteus-80, FU-006), `search-deletion.e2e.test.ts`, `live/live-full-run.ts` and support; phone MSP-781-3;
  - new: AB `application-agent-conversation.e2e.test.ts` (CONV-01..07); Lead Radar API-789-01..10, UI-789-01, `upgrade-from-1.1.0.e2e.test.ts`; live chat steps (`LIVE_RUN_CHAT`).
- Cases added, changed, removed, or rechecked: API-01, 04, 05, 06, 07, 08, 09, 10, 11a run; API-02, 03, 11, 12, 13, 14, 15, 16, 17 `Next Round`. None removed.
- Commands, environment, fixture, or broader-validation delta: every node under `env -i`; the browser harness serves Studio through the Nuxt dev proxy with the owner credential; a base node built at `a8d348cd22` and the published 1.1.0 asset for API-09; 1.2.0 packed with `COPYFILE_DISABLE=1` for API-09 (FU-005).

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation (Durable Coverage To Update, Not Tested, Ambiguities); execution coverage report (all); `follow-ups.md` (FU-005, FU-006)
- Prior result and confidence: N/A
- Current result and confidence: Fail, 76%
- New or remaining failure IDs: F-1 (first turn ends before the watch, API-17/API-80-02), F-2 (conversation paging expires, CONV-06), F-3 (restored 1.1.0 run keeps its instructions, API-09), F-4 (no ERROR on the app stream for a native failed turn, CONV-03)
- Recommended owner: F-1, F-2 implementation engineer (`Local Fix`); F-3 Solution Designer (`Design Impact`); F-4 `Unclear`. The failure-origin review decides.
- Remaining risks, blocked evidence, or untested scope: the Next Round cases; AC-002 real Tavily open, waiting for DEC-009 (DEC-015); AC-011 on Codex waits for F-3's decision

### API-REV-002 — Prior failures resolved; live native follow-ups silent

- Trigger: Code Reviewer, `code-review-report.md` CRR-004 (IR-003), recheck F-1..4, Codex upgrade and failures, settlement risk and deferred gates.
- Related: CRR-003 through CRR-004; SR-008 through SR-011, DEC-015, 017, 018 and 019. No production edits in validation.
- Coverage delta: AB 99b2ee8482, 2f53131bcc, 3be7e2db06, 8449f8823e and 927801d105: native, Codex and Claude turn tests, paired Configure cases, Devkit pack contract and two baseline fixes. LR f8313b9 and 9ba0f15: upgrade prompt and live script, phone, repeated failures through settle and age instructions. See the report’s durable paths. No removals.
- Cases: reused API-01/04/11a, reran API-05..10; added API-05c/10u/10s/10i/10n/11p/11c/14e/18; executed API-02/03/12/13/14/16/17. API-11 partial; API-15 preflight only.
- Execution delta: real failed Codex turns and signed-out restore, native and Claude idle checks, real Codex thread resume, paired production phone and native wrappers, isolated clean SDK/release checks. Live native with dated fixture and captured model boundaries exposed F-6; isolated replays changed only the two first-turn stop instructions. DEC-019 changed the age judgment, not product behavior.

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| F-1 API-17 / API-80-02 | CR-004 Local Fix | First turn watched before input; failures end searches, deletion works | API-06, API-08 |
| F-2 CONV-06 | CR-003 Local Fix | Correct cursor, all pages read without a repeat or gap | API-05 |
| F-3 1.1.0 restore | CR-005 Design Impact | Same conversation, current instructions and rank tool after real upgrade | API-09, API-10u |
| F-4 CONV-03 | CR-006 Design Impact | One ERROR ends failed turn, no extra completion; failure retained through settle in sampled turns | API-05, API-05c, API-07, API-10-fail |

- Updated: canonical investigation (scenario coverage, decisions and plans), execution report (cases, proof, scoring and classification), progress, evidence; FU-007 and FU-008. Solution Designer provided DEC-018/019 and SR-010/011.
- Prior: Fail, 76%. Current: Fail, 87%. F-5 (post age) superseded by DEC-019; not an app failure.
- Active finding: F-6, native silent action requests after a completed search. Recommend Lead Radar implementation, Local Fix, subject to focused failure-origin review.
- Remaining: real Tavily proof before release (DEC-009/015/016); Known Risk 1 outside supported scenarios (DEC-018); 66 default API-11 IDs and fresh unsigned desktop API-15 on corrected revision at safe load. No finished whole-phone or desktop-build result claimed.
- Administrative supplement to API-REV-002 after the result: [SR-012 base notice](handoff-base-update-810.md) for the next implementation and overlap checks. No change to the tested builds, evidence at `992cd115a4`, classification or score.
