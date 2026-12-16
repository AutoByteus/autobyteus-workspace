# API/E2E revision record — autobyteus-314

## API-REV-001 — AC-021 native classification

Initial result after CRR-001 IR-001, SR-013 ARCH-REV-002, Large / High. Source d3474a7b99..5bed69f981, handoff 9b404e7b5c. No prior result. Tests 9ed50d9f91. **Fail 74.3%**, broader Required, partial. API-01-live.log F-314-01 Kimi 429 classified only as LLM_PROVIDER_ERROR; no proposal. API-02-owner.log passes ASM-001 on and off. API-06-focused.log catalog and narrow diagnostics pass. See Cases, Acceptance-Criteria Proof and F-314-01 in execution report. Request code_reviewer focused failure-origin review, preliminary Design Impact on AC-021 versus preserved classification. Recheck that decision first before remaining integrated cases. No proportional test-code review yet.

## API-REV-002 — SR-014, CRR-002, F-314-02

Large / High IR-001 unchanged, tests 2c2608a91a and c9fb71d829. Prior API-REV-001 Fail 74.3%. Rechecked F-314-01 first, resolved as Requirement Gap D-25: AC-021 Not Tested (only native blocked); FU-004 retains earlier red. Reused API-02. API-03…06 delta and remaining cases in execution report, Cases and Acceptance-Criteria Proof (current). D-26 clean install, contracts and both typechecks passed; packaging pending before merge. Broader Required partial. **Fail 82.1%**, F-314-02 UL-33 AC-014/017/026, native provider 400 becomes NO_ANSWER without detail (API-03-router-failure.log). Preliminary Local Fix (implementation engineer); request code reviewer focused failure-origin review, not passing-test review. Recheck UL-33 first next round.

## API-REV-003 — SR-015, IR-002 CRR-004

Large / High. Prior API-REV-002 Fail 82.1%. CRR-003 Design Impact F-314-02 → deeecc976c, handoff 01b24e3bd9. Rebuilt and rechecked UL-33 first, resolved; repeated native failure trace API-03-recheck.log. New test commits 1c1928b67b, f62fbeabab, 3b759c0392. **Fail 84.3%**, broader Required partial. F-314-03 missing icons (AC-016/026, API-06-icons.log, API-05-decisions.log, API-05-cards.log); F-314-04 same Team card duplicate reads (AC-026/027, API-05-cards.log sw2). Preliminary Local Fix (implementation engineer) for both; focused failure-origin review requested. Recheck both before remaining cases in execution report. UL-19 post-correction unverified after Mac reboot, D-25/26 unchanged.

## API-REV-004 — IR-003/004, SR-016/017, D-27

Large / High. Prior API-REV-003 Fail 84.3%. CRR-005 Local Fix → IR-003 da9131d8f2 CRR-006. F-314-03/04 rechecked first and resolved (API-05-card-recheck.log). Paused during implementation; invalidated mixed artifacts. Resumed after CRR-007 on 28a6f9bb97 / 4f5cc32e95 with new tests 68e3808e98. Repeated the connected checks on the rebuilt contracts, Studio and mobile. Passed held listener AC-030, restart bases, UL-19, queue windows, peers, demo and D-26 unsigned fresh ARM64 package including Prisma and terminal. F-314-02 still resolved. AC-021 Not Tested per D-25, FU-004. TESTING.md icon gate a4d8cdb826.

**Pass 97.6%** from repository 94.7%; broader Required, completed. See execution report API-REV-004 Cases and Acceptance-Criteria Proof for receipts and limitations. Proportional review requested of the cumulative 14 durable test/fixture changes. No merge or release.
