# API/E2E Revision Record

|Revision|Trigger|Upstream|Prior|Current|
|---|---|---|---|---|
|API-REV-001|Code Reviewer, code-review-report.md round 2|SR-013, ARCH-REV-002, IR-002, CRR-002, SR-014|N/A|Fail, 86.3%|
|API-REV-002|Code Reviewer, code-review-report.md round 4|SR-016/017, ARCH-REV-004, IR-003, CRR-003/004|Fail, 86.3%|Pass, 96.3%|
|API-REV-003|Code Reviewer, api-e2e-test-review-report.md round 1|CRR-005 CR-006, API-REV-002|Pass, 96.3%|Pass, 96.3%|

## API-REV-001 — baseline across real clients

First result. Reviewed Large/High. API-01–22, prior failure resolution: None. See api-e2e-coverage-investigation.md (group pick, reality, case plan) and api-e2e-execution-coverage-report.md (cases, proof, confidence and API-F-001). Test changes b85169a0db, e1a61d4eb5: exact registration and runtime discovery, gated model suite and real MCP fixtures, paired production journeys including D-14, restart, nested delegated status, peer and retirement. No removals. macOS arm64, serialized heavy runs per DEC-020; real desktop package, two built nodes and phone-size browser. Repeated MSP-1016-10 with new socket observations. Only archive left a live form on the paired phone after its row was gone (AC-009). Preliminary Design Impact; Code Reviewer to determine origin before recommended Solution Designer rework. Separately, no live inference for AC-001–003,010,012 (DEC-019 pending). Prior N/A → Fail 86.3%. No release.

## API-REV-002 — resolve API-F-001, delegated archive and final live-model evidence

Trigger: Code Reviewer, code-review-report.md round 4 Pass after CRR-003 CR-005 confirmed Design Impact. SR-016 (DEC-021/022), ARCH-REV-004, IR-003, CRR-004; SR-014 DEC-020 and SR-017 DEC-019 govern execution. No base merge. Prior API-REV-001 Fail 86.3%.

|Prior case / failure|Classification|Resolution|Evidence|
|---|---|---|---|
|API-16 MSP-1016-10 / API-F-001|Design Impact|Resolved: archive ends the request including local subtree; Stop retains it, Delete differs for descendants|API-16 unchanged paired repro, 12,14, API-23, IMP-22–26|
|API-03/10|Not Tested, DEC-019 pending|Authorized CLI sessions; explicit sign-in gate, original prompts and counts|API-10-{codex,claude,gemini}.txt, API-10-final.md|

Changed test paths in execution report, Coverage changes: d00b992fd1 live suite, 2a4be43d00 new archive cases and dispatch, 5a017df985 strengthen visible toast proof. No removals. Reuse earlier controls where unaffected; new real two-node Task round trip, group mutation and notification, phone hand/form and positive-control restart, unchanged 10 first. Reran 1,4,9,11. Fresh package on generated schema; API-20 gates. Commands, fixtures and controls in updated canonical coverage investigation, execution report, progress rows and evidence.

Result: Pass 96.3%. No remaining failure or unverified criterion. See residuals in execution report (sample size, scripted UI agent, D-15, FU-005 and runner-only platforms). Next owner Code Reviewer for cumulative test-code review; no release.

## API-REV-003 — phone case index

CRR-005 test review found CR-006 (Low, Local Fix). At 923de8af4b, added only header comments to the four phone modules in the execution report's Round 3. Mapped all 14 cases to their ACs, identified the separate 996 stack, its order and restoration. No scenarios added, removed or altered. API-20 confirmed unchanged bodies, Node syntax and catalog; reuse API-REV-002 including the prior API-F-001 resolution and the reviewer's shared-stack check. No fixture or environment change. Updated the canonical investigation, execution report, progress and evidence. Prior and current validation Pass 96.3%; no new failure or residual risk. CR-006 ready for Code Reviewer recheck.
