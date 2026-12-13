# API/E2E Revision Record — autobyteus-789

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer / `code-review-report.md` CRR-002 / API/E2E round 1 | CRR-002, SR-005 | N/A | Fail / 76% |
| API-REV-002 | Code Reviewer / `code-review-report.md` CRR-004 / API/E2E round 2 | IR-003, CRR-003..004, SR-008..011 | Fail / 76% | Fail / 87% |
| API-REV-003 | Code Reviewer / `code-review-report.md` CRR-006 / API/E2E round 3 | IR-004, CRR-005..006, SR-012 | Fail / 87% | Pass / 96% |
| API-REV-004 | Code Reviewer / `code-review-report.md` CRR-008 / API/E2E round 4 | CRR-007, DR-001, SR-013, ARCH-REV-005, IR-005, CRR-008 | Pass / 96% | Pass / 96% |
| API-REV-005 | Delivery Engineer / `release-deployment-report.md` DR-003 / API/E2E round 5 | CRR-009, DR-002, DR-003 | Pass / 96% | Fail / 77% |
| API-REV-006 | Code Reviewer / `code-review-report.md` CRR-011 / API/E2E round 6 | DR-003, CRR-010, IR-006, CRR-011 | Fail / 77% | Pass / 96% |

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

### API-REV-003 — Chat follow-ups act again; verified the 810 integration

- Trigger: Code Reviewer, `code-review-report.md` CRR-006 on IR-004. CRR-005 CR-008 identified unscoped first-search stop instructions; SR-012 merged 810 at c76435dee5. Reviewed Large/High remains unchanged.
- Coverage changes: AB `d2cf0d95c4` extends `autobyteus-server-ts/tests/e2e/applications/standalone-application-configuration.e2e.test.ts` with actual standalone conversation routes. AB `aeb6f88677` fixes the existing MSP-83-5 harness in `autobyteus-web/tests/e2e/mobile-turn-failure-cases.mjs`: racing Playwright actionability checks could remove the second target, so hold both outgoing commands until both clicks land and check each reply. LR `01b4d07` corrects `tests/e2e/lead-radar.ui.e2e.test.ts` to rewrite the first draft **after** re-ranking, checking the same card and all other texts. No removals or product edits.
- Execution delta: IR-004 AB 205b517820 and LR 6d7e094 + test changes. Rechecked API-10n then API-10 on the merged SDK and 1.2.0 tarball, controlled dated posts, no diagnostic replay. Rechecked API-05/06/07/14/14e/16/18 and added API-19 (packed typed examples, both starter generations, real standalone host). Completed 66 outstanding API-11 IDs and clean unsigned API-15. Reused unaffected checks including prior real migrations, devices and broad suites; see Cases. Evidence committed in `4b99c0e345`.
- API-11: initial MSP-27 desktop cold dependency reload resolved after warm-up; initial MSP-83-5 failed click reproduced and corrected in the harness. Final passing IDs verified against all 154 registered less three explicitly live-gated IDs. The one-click control was diagnostic only.

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| F-6 native silent chat actions | Local Fix, CR-008 | After completion, native answered a question and selected rank and rewrite. Changed order in reverse, top 218 → 124 characters in question. Codex also rewrote, 266 → 154 characters. | API-10n, API-10, API-06, API-07 |
| F-5 age choice | Withdrawn (DEC-019) | Both native runs included the 400-day URL, once with its date omitted; Codex excluded it. The app supplies instructions and dates and applies no age filter. | API-10n, API-10, API-10i |

- Updated canonical artifacts: coverage investigation (IR-004 delta and fixture decisions), execution report (Cases, proof, scoring, cleanup and current result), progress log and follow-ups.
- Prior: Fail, 87%. Current: Pass, 96%. No open product failure in scope. Next: Code Reviewer for proportional durable test-code review.
- Residual: real Tavily search and date coverage remain open for founder access before Lead Radar release (DEC-009/015/016). Known Risk 1 accepted outside supported scenarios (DEC-018, FU-007); FU-009 records the separate losing-phone feedback observation. No SDK publication, remote branch verification run, signed packaging or other OS packaging asserted. Delivery carries SR-012 and API-17.

### API-REV-004 — Packed chat entry and history read after DR-001

- Trigger: delivery found four new reciprocal folder pairs after merging `origin/personal` `ef4ec629c4` in `22179edc85`. SR-013 moved the entry and the history port; IR-005 `4718ef655c` reviewed in CRR-008 `c34f1d1e51`. Lead Radar unchanged `01b4d07`. Reviewed, Large/High.
- Execution delta: API-20 first (both modes on clean `ba4cc73c1b`), API-05 rebuilt server, API-19b standalone, API-16 SDK pack → fresh Lead Radar consumer, API-07 UI-789-01 on that release, API-18 gates. Reuse IMP-31..39 and unchanged prior cases, including real model and device runs. Broader proof required and executed on the installed bundle and real node. Evidence `5f2a5b0659`.
- Durable delta since CRR-007: `b62fe26077` only, `autobyteus-server-ts/tests/e2e/applications/application-agent-conversation.e2e.test.ts`. Bounded busy wait on the test-only journal reader. No new or removed test, product change, weakened assertion or Lead Radar edit.

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| DR-001 module gate | Design Impact | Zero new pairs, four retained warnings dispositioned; strict rerun still required at delivery. Verify public entry in the installed package and loaded bundle, and read the same histories through the new port. | API-20, API-16, API-07, API-05, API-19b |
| API-05 CONV-03 this round | Test setup: read-only observer collided with writer after correct HTTP reads | Reproduced SQLite error 5 under exclusive writer; bounded the observer only. First 7/8 including 02 and 06, then 6/6 affected and prerequisites. | API-05, API-18 |

- Updated canonical artifacts: coverage investigation (IR-005 delta), execution report (Cases, proof, unchanged score, cleanup), progress log and follow-ups. No open in-scope product failure.
- Prior API pass 96%; current pass 96%. Next: Code Reviewer for proportional review of `b62fe26077`. Delivery should use clean inputs for strict (FU-012), correct C-R7-1 and carry API-17 and SR-012. Real Tavily search and date coverage remain open for founder access before Lead Radar release (DEC-009/015/016). DEC-018/FU-007 and DEC-019 unchanged.

### API-REV-005 — Pre-tag ordered browser failures (DR-003)

- Trigger: Delivery Engineer after CRR-009, DR-002 and DR-003. AutoByteus v1.5.16-beta.7 and the four 0.4.0 SDK packages already released; Lead Radar 1.2.0 held. Founder confirmation satisfies real-search prerequisite; no call or key needed. Reviewed Large/High unchanged.
- Delta: fresh clone `21aa4cc` with npm SDKs, then fresh clone at the only durable test change `2bab84a`, Lead Radar `tests/e2e/lead-radar.ui.e2e.test.ts`. Scoped Stop, request and ID verification and cleanup of held models, plus UI-789-02. No expectation removed and no production edit. Both builds had 256 ungated passes and the same app contents as delivery. Script, patches, logs and tar comparison committed in AutoByteus `6ee80edc92`.
- API-07: reproduction on beta.7, no screenshots. Initial unchanged file 6/8 (UI-80-02 navigation and API-36 HTTP 504 Outdated Optimize Dep); browser-list control reproduced DR-003; isolated UI-789-01 identified a transport race. Full ordered file on the amended test commit 8/9: every original case passed including API-36, five chat failures and reload. The deterministic case failed.

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| DR-003 UI-80-01 confirmation | Unclear | Test clicked the older completed Cal.com search. Checked actual request and removed ID. Now requires the right request, running record and exact Stop; preserves the older ID. | API-07 probe and full UI-80-01 |
| DR-003 UI-80-02 strict Stop | Test | The history button called Stopped is not the progress Stop. Same targeting fix. Status transition, reload and read-only checks passed. | API-07 UI-80-02 |
| DR-003 UI-789-01 error 5 | Unclear | **F-7 unresolved**. Fifth send accepted, server history five failures, UI four and still Working when the turn ended before live attach. Independently repros with a single message after a new search. | API-07 isolated UI-789-01 and full UI-789-02 |

- Updated canonical artifacts: coverage investigation (round 5), execution report (ENV-10, Cases, F-7 evidence, AC-005/014, scores, cleanup and current result), progress and this record. No change to previous evidence.
- Prior API pass 96%; now Fail 77%. Preliminary **Local Fix**, frontend SDK, implementation engineer subject to independent failure-origin review. Not a successful-test review. Next round: UI-789-02 red to green and ordered desktop file on the repaired SDK, real consumer verification and review of cumulative test delta before delivery. No change to existing releases in validation.

### API-REV-006 — Failed chat recovers when the socket cannot attach

- Trigger: CRR-010 classified F-7 as CR-010 (Local Fix), CRR-011 passed implementation IR-006. Reviewed Large/High. Compared `90042b090a` to `8fb0e34690`, no new base merge. Lead Radar unchanged at `2bab84a`. Built and packed the SDK at `5520d355c8`, not the defective registry 0.4.0. Verified file dependencies and the actual bundled close handler; no product edits by API/E2E.
- Execution delta: API-07 red UI-789-02 first, ordered desktop file (9/9), isolated five-turn delayed-response replay and paired phone API-11p (1/1). Same beta.7 host and same test asset throughout. Broader validation required and executed. API-18 staged gates passed. IMP-40..43 reusable. Evidence commit `d1e8c140ad`; negative controls `6ee80edc92`.
- Durable delta: none by API/E2E in this round. The only pending test-code review since CRR-009 is the Lead Radar test change `2bab84a` in `tests/e2e/lead-radar.ui.e2e.test.ts`. Added evidence scripts and a temporary diagnostic delta; the latter was reversed in the scratch checkout.

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| DR-003 F-7, API-REV-005, AC-005/014 | Local Fix CR-010 (SDK controller) | Same refused attachment after the fifth message. The controller reads the stored page and displays all 5 errors; Working off. The one-failure case passes independently and in order. All five failures persist after reload. | API-07 UI-789-02, UI-789-01 ordered and diagnostic; API-11p shared-panel smoke |
| UI-80-01/02 | Test targeting, repaired `2bab84a` | Intended running ID confirmed, confirmation and activity checks pass again. | API-07 ordered desktop |

- Updated canonical artifacts: coverage investigation, execution report (ENV-11, Cases, F-7 resolution, proof, scorecard, cleanup and current result) and progress. Prior Fail 77%; current Pass 96%. No open product failure in scope. Next: Code Reviewer for proportional test-code review.
- Risks: Known Risk 6 not observed; FU-014 carries Known Risk 8. The founder's Tavily confirmation stands. Delivery refreshes the base, runs strict module checks, ships a new SDK patch and verifies the actual Lead Radar consumer before tagging. No release action by API/E2E.
