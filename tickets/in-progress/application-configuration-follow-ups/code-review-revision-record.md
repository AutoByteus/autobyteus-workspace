# Code Review Revision Record — application-configuration-follow-ups (autobyteus-39)

The latest `code-review-report.md` (and, after a passed API/E2E run, `api-e2e-test-review-report.md`) is authoritative for its current result.

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-001, Round A) | N/A | Fail (Local Fix, implementation) | CR-001, CR-002 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 (IR-002 Local Fix) | Fail | Pass | CR-001, CR-002 (resolved) |
| CRR-003 | `api-e2e-test-review-report.md` | Post-API/E2E Test-Code Review, round 1 (API-REV-001) | N/A (first test review) | Pass | None |
| CRR-004 | `code-review-report.md` | Implementation Review, round 3: Round B (IR-003) | Pass (CRR-002, Round A) | Fail (Local Fix, implementation) | CR-003, CR-004 |
| CRR-005 | `code-review-report.md` | Implementation Review, round 4: Round B (IR-004 Local Fix) | Fail | Pass | CR-003, CR-004 (resolved) |
| CRR-006 | `code-review-report.md` | API/E2E Failure-Origin Review, Round B (API-REV-002 Fail) | Pass (CRR-005) | Fail (Local Fix, implementation; Design Impact) | CR-005, CR-006 |
| CRR-007 | `code-review-report.md` | Implementation Review, round 5: Round B IR-005 (SR-006 + CR-005) | Fail (CRR-006) | Pass | CR-005, CR-006 (resolved) |
| CRR-008 | `code-review-report.md` | API/E2E Failure-Origin Review, Round B rerun (API-REV-003 Fail) | Pass (CRR-007) | Fail (Local Fix, implementation) | CR-007 |
| CRR-009 | `code-review-report.md` | Implementation Review, round 6 (IR-006 Local Fix) | Fail (CRR-008) | Pass | CR-007 (resolved) |
| CRR-010 | `api-e2e-test-review-report.md` | Post-API/E2E Test-Code Review, round 2: Round B (API-REV-004) | Pass (CRR-003, Round A) | Fail (Local Fix, API/E2E) | TR-001, TR-002 |
| CRR-011 | `api-e2e-test-review-report.md` | Post-API/E2E Test-Code Review, round 3: Round B (API-REV-005) | Fail (CRR-010) | Pass | TR-001, TR-002 (resolved) |
| CRR-012 | `code-review-report.md` | Implementation Review, round 7: Round B IR-007 (SR-007/SR-008, base merge, FU-014) | Pass (CRR-009) | Pass | None |
| CRR-013 | `api-e2e-test-review-report.md` | Post-API/E2E Test-Code Review, round 4: Round B rerun 4 (API-REV-006) | Pass (CRR-011) | Not Applicable | None (FU-016 recorded) |

## Revision Entries

### CRR-001 — Round A source review: isolation core holds; page token in the desktop log; descriptor type defined twice

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or scenario IDs: Implementation Engineer, `implementation-handoff.md` (IR-001), review HEAD `1abcb8da10` (code `cd18cbb897`, `ec280a20fb`)
- Relevant solution revision IDs: SR-001, SR-002
- Relevant architecture-review revision IDs: ARCH-REV-001
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail (Local Fix, implementation)
- What changed in the review result and why: first review. These hold in code: the single admission decision, the gate-first token hook, CSP on every page response, the opaque-origin handshake, the clean cut, and server-log redaction. The reviewer ran `tests/architecture` (14 files / 73 tests pass, including the generated-GraphQL currency check). There are two Local Fixes:
  - CR-001: the desktop persists `[BriefStudio]` lines with `source=<script URL>`, which now holds the page token. `did-fail-load` logs the iframe's `validatedURL` the same way.
  - CR-002: `ApplicationPageDescriptor` is defined both in the server route and in `ApplicationSurface.vue`, not once in `@autobyteus/application-sdk-contracts`.
- Supported product scenario / material-premise basis changes: none; MP-001 confirmed.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001, CR-002
- Material score or classification changes: baseline. Average 9.33. Below the 9.4 bar: Shared-Structure 9.1, API/E2E Readiness 9.2, Runtime Correctness 9.0. Medium / High confirmed.
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the Electron escalation triggers and AC-001…AC-007 with the maintained apps as built remain with API/E2E.

### CRR-002 — Targeted delta review of IR-002: both Local Fixes verified; Pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`. The code delta `ec280a20fb..8bc8a19c1f` stays within the two findings' files: the desktop diagnostics, sdk-contracts, the descriptor route and the surface, plus their specs. It touches no spine, rule, route or handshake. The descriptor shape is unchanged.
- Triggering role, report path, and finding or scenario IDs: Implementation Engineer, `implementation-handoff.md` (IR-002), CR-001, CR-002; code `8bc8a19c1f`, HEAD `7e01e2f749`
- Relevant solution revision IDs: SR-001, SR-002
- Relevant architecture-review revision IDs: ARCH-REV-001
- Relevant implementation revision IDs: IR-001, IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-001)
- Current authoritative result: Pass
- What changed in the review result and why: both findings were verified in the code and specs. Scores: Shared-Structure 9.1 → 9.5, API/E2E Readiness 9.2 → 9.5, Runtime Correctness 9.0 → 9.5, API clarity 9.4 → 9.5. Every category is now ≥ 9.4. Round-1 evidence for all other checks carries forward, since their code did not change.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open | Resolved | IR-002, `8bc8a19c1f` | `rendererConsoleDiagnostics.ts` redacts the whole persisted line (message and `source=`). The new `attachRendererLoadFailureDiagnostics` redacts `validatedURL` and `startUrl`, and `electronApplication.ts` now calls it instead of its inline `did-fail-load` log. Spec cases cover an application-page `sourceId` with the token in source and message, the load-failure log, and unchanged text (IMP-14: 6/6). The NA-8 row names the desktop log |
| CR-002 | Open | Resolved | IR-002, `8bc8a19c1f` | `ApplicationPageDescriptor` is defined once in `autobyteus-application-sdk-contracts/src/application-page.ts` and exported from the index. The route `satisfies` it and the surface imports it. `grep` finds no other definition; typechecks pass at baseline (IMP-13) |

- New or remaining finding IDs: None
- Material score or classification changes: decision Fail → Pass; average 9.33 → 9.50; Medium / High unchanged.
- Recommended recipient: `/api_e2e_engineer` (primary); `/implementation_engineer` (informational)
- Remaining risks or uncertainty: the Electron escalation triggers and AC-001…AC-007 with the maintained apps as built, the AC-006 devkit run, and the whole `test:integration` suite are API/E2E's.

### CRR-003 — Proportional test-code review after API/E2E: Pass

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: Post-API/E2E Test-Code Review, round 1
- Review scope: `N/A` (test review of `application-page-isolation.e2e.test.ts`, `application-page-isolation-probe.mjs`, the `autobyteus-web/package.json` script and the `TESTING.md` rules, added in `5246d7c53a`)
- Triggering role, report path, and finding or scenario IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md` (API-REV-001), cases API-10a…h, API-10m1/m2, API-11
- Relevant solution revision IDs: SR-001, SR-002
- Relevant architecture-review revision IDs: ARCH-REV-001
- Relevant implementation revision IDs: IR-001, IR-002
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A for test review (source review CRR-002 Pass remains authoritative for product code `8bc8a19c1f`)
- Current authoritative result: Pass
- What changed in the review result and why: all nine proportional checks pass. The tests reproduce the request shape that the real desktop run confirmed, assert status, code, CORS grant and unchanged state, and are mutation-proven. Four non-blocking notes: loose removal assertions, a 1.5 s frame window, a plan narrowing not recorded as a deviation, and an Xvnc recipe placed in TESTING.md.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: None
- Material score or classification changes: None (Medium / High unchanged).
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: FU-001…FU-003 for the Solution Designer. Only Linux arm64 Electron was run. AC-006 as literally worded depends on FU-002.

### CRR-004 — Round B source review: behavior correct; two dead exports and a twice-derived project state

- Canonical review report updated: `code-review-report.md` (now holds Round B's result; Round A's report stays in git at `578523e59c`)
- Review entry point and round: Implementation Review, round 3 (first round of Round B)
- Review scope: `Full Review` of `git diff 9cd1281f13..c675225437` (Round B is new code)
- Triggering role, report path, and finding or scenario IDs: Implementation Engineer, `implementation-handoff.md` (IR-003); code `c675225437`, HEAD `bb95a792ca`
- Relevant solution revision IDs: SR-004, SR-005
- Relevant architecture-review revision IDs: ARCH-REV-002, ARCH-REV-003
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: N/A (Round B)
- Relevant delivery revision IDs: N/A (Round B)
- Prior authoritative result: Pass (CRR-002, Round A source)
- Current authoritative result: Fail (Local Fix, implementation)
- What changed in the review result and why: Round B's behavior holds in code and tests:
  - the gone-versus-invalid rule and both clean-up positions, with both rollback shapes tested against a real vault;
  - the host's unchanged order, asserted step by step;
  - the secret read before the data dir opens, never in argv or output;
  - the fixed busy line and the stdout contract.

  The reviewer ran `tests/architecture`: 14 files / 73 tests pass. Two Local Fixes:
  - CR-003: two exports added to the private server package that nothing uses.
  - CR-004: `start` and each `dev` rebuild derive the project state, and the target resolver derives it again. The user's config module is evaluated twice per action.
- Supported product scenario / material-premise basis changes: none; MP-B01 and MP-B02 confirmed.

#### Prior Finding Resolution

None for Round B (CR-001 and CR-002 were resolved in CRR-002).

- New or remaining finding IDs: CR-003, CR-004
- Material score or classification changes: Round B baseline, average 9.44. Below the 9.4 bar: Shared-Structure 9.2, Cleanup Completeness 9.2. Medium / High confirmed.
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: busy collisions under host write load, the real-terminal hidden prompt and the rendered header remain for API/E2E.

### CRR-005 — Targeted delta review of IR-004: both Local Fixes verified; Pass

- Canonical review report updated: `code-review-report.md`
- Review entry point and round: Implementation Review, round 4 (second round of Round B)
- Review scope: `Targeted Delta Review` of `git diff 55d78eb765..c68b3b2a75`. It is confined to the two findings' files: the server `src/index.ts`, plus the devkit resolver, `start`, `dev` session, `config` and their test.
- Triggering role, report path, and finding or scenario IDs: Implementation Engineer, `implementation-handoff.md` (IR-004), CR-003, CR-004; code `c68b3b2a75`, HEAD `3d37407b2e`
- Relevant solution revision IDs: SR-004, SR-005
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-003, IR-004
- Relevant API/E2E revision IDs: N/A (Round B)
- Relevant delivery revision IDs: N/A (Round B)
- Prior authoritative result: Fail (CRR-004)
- Current authoritative result: Pass
- What changed in the review result and why: both findings were verified in the code and the tests. Scores: Shared-Structure 9.2 → 9.5, Cleanup 9.2 → 9.5, API clarity 9.4 → 9.5. Every category is now ≥ 9.4. One non-blocking note on comment wording: the packer still reads the config itself, as on base.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-003 | Open | Resolved | IR-004, `c68b3b2a75` | `src/index.ts` no longer exports `StandaloneDataDirBusyError` or `ApplicationConfigurationVaultError`; `git grep` over the devkit finds neither; typechecks at baseline (IMP-21) |
| CR-004 | Open | Resolved | IR-004, `c68b3b2a75` | `resolveStandaloneApplicationTarget` is synchronous, takes `state` and reads nothing. Each action resolves the state once: `start.ts` l.20, `config.ts` l.177, dev session l.44. The devkit test asserts one config evaluation per `config` run and per `start` (IMP-22: 28/28) |

- New or remaining finding IDs: None
- Material score or classification changes: decision Fail → Pass; average 9.44 → 9.50; Medium / High unchanged.
- Recommended recipient: `/api_e2e_engineer` (primary); `/implementation_engineer` (informational)
- Remaining risks or uncertainty: busy collisions under host write load, the real-terminal hidden prompt, the rendered header in both locales, and the Studio reload journeys for AC-010…AC-012 remain for API/E2E.

### CRR-006 — Failure-origin review of API-REV-002: hidden-prompt control keys (implementation; my review gap) and busy under load (design trigger)

- Canonical review report updated: `code-review-report.md`, new section "API/E2E Failure-Origin Review (CRR-006)" at the top
- Review entry point and round: API/E2E Failure-Origin Review, Round B
- Review scope: `N/A` (failure-origin round)
- Triggering role, report path, and finding or scenario IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md` (API-REV-002), API-B10 tests 5-8 (F-1), API-B11 (F-2); evidence commit `231faa4c7b`, product code `c68b3b2a75`
- Relevant solution revision IDs: SR-004, SR-005
- Relevant architecture-review revision IDs: ARCH-REV-003
- Relevant implementation revision IDs: IR-003, IR-004
- Relevant API/E2E revision IDs: API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-005, source)
- Current authoritative result: Fail
- What changed in the review result and why:
  - F-1 → CR-005, `Local Fix` (implementation). `readHiddenLine` appends ESC sequences and C0 characters to the secret, and the command reports `Set`. This is also my earlier review gap: CRR-004's candidate C-B7 named this observation and rejected it as a suggestion, and it is now reclassified `Promote`. Runtime Correctness drops 9.5 → 9.0.
  - F-2 → CR-006, `Design Impact` (Solution Designer). The design's own escalation trigger fired: 5.5% busy answers under agent write load, reads included, and 0 on an idle host. The cause is `platform.sqlite` opened with no busy timeout and no WAL. The implementation matches the design, and the rate was not detectable in source review.
- Supported product scenario / material-premise basis changes: SCN-006 now explicitly covers correcting a typo at the hidden prompt. The design premise "short transactions make collisions unlikely" is contradicted by measurement (B-11).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-003 | Resolved | Resolved | CRR-005 | unchanged code |
| CR-004 | Resolved | Resolved | CRR-005 | unchanged code |

- New or remaining finding IDs: CR-005 (Local Fix, implementation), CR-006 (Design Impact, Solution Designer)
- Material score or classification changes: Runtime Correctness 9.5 → 9.0 (CR-005); Medium / High unchanged.
- Recommended recipient:
  - `/implementation_engineer` for CR-005;
  - `/solution_designer` for CR-006. The Solution Designer may fold CR-005 into the same implementation round so API/E2E reruns once.
- Remaining risks or uncertainty: the bound and the stores for a busy wait (and whether WAL is in scope) are the Solution Designer's decision. FU-008 and FU-009 are API/E2E's follow-ups, not reviewed in this entry point.

### CRR-007 — Round 5: IR-005 (SR-006 bounded wait and DEC-009 wording, CR-005 line editor, AR-B02, N-B4): Pass

- Canonical review report updated: `code-review-report.md`, new top section "Implementation Review Round 5 (CRR-007)"
- Review entry point and round: Implementation Review, round 5
- Review scope: `Full Re-Audit` of `git diff 8dee7f3fd2..171048d178`. It spreads beyond the prior findings into shared storage (15 opens in 7 files), the panel→shell interface and the devkit prompt. Untouched Round B code carries its round 3-4 evidence.
- Triggering role, report path, and finding or scenario IDs: Implementation Engineer, `implementation-handoff.md` (IR-005), CR-005, CR-006; code `171048d178`, docs `5273ade0da`
- Relevant solution revision IDs: SR-006
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: API-REV-002 (the failure that triggered SR-006)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-006)
- Current authoritative result: Pass
- What changed in the review result and why:
  - CR-005: `HiddenLineEditor` keeps only printable characters, drops whole escape sequences even when split across chunks, and gives Ctrl-U and Ctrl-D their conventional meanings. UTF-8 decoding is stateful. The terminal tests 1-8 pass.
  - CR-006: implemented as SR-006 designs it. One owner, `openApplicationDatabase`, gives all 15 sites a 5 s wait; a guard with named exclusions and a real-timing wait test back it.
  - DEC-009: the panel decides the kind once and the shell renders its texts. I checked the flow across the setup and immersive phases: the Configure panel mounts lazily, so no stray `loading` reaches the starting canvas.
  - AR-B02: Node ≥ 22.16 is documented.
  - Five candidates rejected with reasons (C-B10…C-B14). Runtime Correctness back to 9.5. Nothing rerun, per `reusing-test-results.md`: IMP-23…IMP-27 ran on this code.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-005 | Open | Resolved | IR-005, `171048d178` | `hidden-line-editor.ts` rules; `tests/hidden-line-editor.test.mjs`; IMP-25 devkit 41/41 including terminal tests 5-8 |
| CR-006 | Open (Design Impact) | Resolved by SR-006 / ARCH-REV-004; implemented as designed | IR-005, `171048d178` | `open-application-database.ts`; all 15 F-31 sites; `application-database-opens.test.ts`; `open-application-database.test.ts` (IMP-24, IMP-27). Load proof: API/E2E B-11 rerun |

- New or remaining finding IDs: None
- Material score or classification changes: decision Fail → Pass; average 9.53; Runtime Correctness 9.0 → 9.5; Medium / High unchanged.
- Recommended recipient: `/api_e2e_engineer` (primary); `/implementation_engineer` (informational)
- Remaining risks or uncertainty:
  - The B-11 rerun under load decides SR-006's escalation trigger.
  - A host can block for up to 5 s on a stuck lock (accepted).
  - Node < 22.16 ignores the wait (documented).
  - The design text says 16 sites where there are 15 (non-blocking).

### CRR-008 — Failure-origin review of API-REV-003: a bare Escape at the hidden prompt changes the secret (implementation; my review gap)

- Canonical review report updated: `code-review-report.md`, new top section "API/E2E Failure-Origin Review of API-REV-003 (CRR-008)"
- Review entry point and round: API/E2E Failure-Origin Review, Round B rerun
- Review scope: `N/A` (failure-origin round)
- Triggering role, report path, and finding or scenario IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md` (API-REV-003), API-B10 terminal cases 22-26 (F-3); package `4d90554c67`, code `171048d178`
- Relevant solution revision IDs: SR-006 (the Solution Designer's ruling that F-3 belongs to this ticket, FU-012 "taken into this ticket"; no requirements change)
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-007)
- Current authoritative result: Fail
- What changed in the review result and why: F-3 becomes CR-007, a `Local Fix` for the implementation. `HiddenLineEditor` keeps a pending ESC across the end of a write, so a bare Escape swallows the next character, starts a CSI/SS3 sequence, or eats the next Enter, and the command still reports `Set`. This is my review gap a second time: CRR-007's C-B10 named the behavior and I rejected it. It is now promoted. Runtime Correctness drops 9.5 → 9.0. The test is valid and consistent with the split-sequence case 21.
- Supported product scenario / material-premise basis changes: none; the intended behavior comes from the Solution Designer's ruling.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-005 | Resolved | Resolved | CRR-007; API-REV-003 | 23 key cases pass with exact saved values (`B-rerun-10-terminal-tests.log`) |
| CR-006 | Resolved | Resolved | CRR-007; API-REV-003 | B-11 load: 0 of 163 busy, 0 host busy lines; host-side holds confirmed |

- New or remaining finding IDs: CR-007 (Local Fix, implementation)
- Material score or classification changes: Runtime Correctness 9.5 → 9.0; Medium / High unchanged.
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: none beyond CR-007. The test-code review of API-REV-003's durable test changes waits for a passing rerun.

### CRR-009 — Targeted delta review of IR-006: CR-007 verified; Pass

- Canonical review report updated: `code-review-report.md`, new top section "Implementation Review Round 6 (CRR-009)"
- Review entry point and round: Implementation Review, round 6
- Review scope: `Targeted Delta Review` of `git diff 5186cf903c..421cc837a6`. It covers two files in CR-007's area (the line editor and its unit test), and no other code changed since CRR-007.
- Triggering role, report path, and finding or scenario IDs: Implementation Engineer, `implementation-handoff.md` (IR-006), CR-007; code `421cc837a6`, docs `75dc09874c`
- Relevant solution revision IDs: SR-006
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-008)
- Current authoritative result: Pass
- What changed in the review result and why: `feed` drops a pending bare ESC at the end of each write, and CSI/SS3 still carry across writes. A unit case covers each rule; the devkit runs 68/68 with terminal cases 22-26 green. The slow-link limit (an ESC split from its `[`) is rejected as unsupported (C-B15). Runtime Correctness goes 9.0 → 9.5.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-007 | Open | Resolved | IR-006, `421cc837a6` | `hidden-line-editor.ts` `feed` end-of-write reset; `tests/hidden-line-editor.test.mjs` 10/10; IMP-28 devkit 68/68 (terminal cases 22-26 green) |

- New or remaining finding IDs: None
- Material score or classification changes: decision Fail → Pass; average 9.53; Medium / High unchanged.
- Recommended recipient: `/api_e2e_engineer` (primary); `/implementation_engineer` (informational)
- Remaining risks or uncertainty: none beyond the recorded slow-link limit.

### CRR-010 — Round B test-code review: stale loose key cases and a two-run timing assertion

- Canonical review report updated: `api-e2e-test-review-report.md` (now Round B's; Round A's result is CRR-003, in git at `cbb8fa6c97`)
- Review entry point and round: Post-API/E2E Test-Code Review, round 2 (the first for Round B)
- Review scope: `N/A` (proportional test review). It covers:
  - `application-config-terminal.test.mjs`;
  - `application-config-lock-wait.test.mjs`;
  - the devkit and web `package.json` scripts;
  - `application-setup-header-probe.mjs`;
  - API-31 in `application-configuration.e2e.test.ts`.
- Triggering role, report path, and finding or scenario IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md` (API-REV-004 Pass, 93%), evidence `cbb8fa6c97`, code `421cc837a6`
- Relevant solution revision IDs: SR-004…SR-006
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-003…IR-006
- Relevant API/E2E revision IDs: API-REV-002, API-REV-003, API-REV-004
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-003, Round A test review)
- Current authoritative result: Fail
- What changed in the review result and why:
  - TR-001: four terminal cases from before the decision still accept a refusal for keys that the approved behavior ignores. They are stale, and the exact-value cases duplicate them.
  - TR-002: lock-wait case 2 proves the 5 s wait by subtracting a separate unlocked run. This host's run-to-run spread (about 5 s, B-11 idle) is larger than the 1.5 s margin, so the case is not deterministic. Case 1's own marker (`Secret vault:`) gives an in-run measure.
  - Everything else passes: the exact-value pty cases, the probe with texts from the requirements, API-31, the negative controls and the isolation.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None (Round A's CRR-003 had no findings).

- New or remaining finding IDs: TR-001, TR-002 (Local Fix, API/E2E)
- Material score or classification changes: None (Medium / High).
- Recommended recipient: `/api_e2e_engineer`
- Remaining risks or uncertainty: none for product code (CRR-009 Pass stands).

### CRR-011 — Round B test-code review, second pass: TR-001 and TR-002 verified; Pass

- Canonical review report updated: `api-e2e-test-review-report.md`
- Review entry point and round: Post-API/E2E Test-Code Review, round 3 (Round B, second pass)
- Review scope: `N/A` (proportional test review). It covers the two corrected files, `application-config-terminal.test.mjs` and `application-config-lock-wait.test.mjs`, plus the one-line comment change in API-31.
- Triggering role, report path, and finding or scenario IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md` (API-REV-005 Pass, 93%), commit `4e01528789`, TR-001, TR-002
- Relevant solution revision IDs: SR-006
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-006 (code `421cc837a6`)
- Relevant API/E2E revision IDs: API-REV-004, API-REV-005
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-010)
- Current authoritative result: Pass
- What changed in the review result and why:
  - TR-001: the four loose cases are removed (24 cases, all pass).
  - TR-002: the wait is measured inside the locked run, from the data-dir-open marker to exit (5209 ms measured). The negative control shows the assertion fails with the wait removed (30 ms).
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| TR-001 | Open | Resolved | API-REV-005, `4e01528789` | `B-rerun3-10-terminal-tests.log` 24/24; the keys are covered by the exact-value cases |
| TR-002 | Open | Resolved | API-REV-005, `4e01528789` | `B-rerun3-10-lock-wait-tests.log` 2/2 (5209 ms); `B-rerun3-10-lock-wait-negative-control.log` 0/2 (30 ms) |

- New or remaining finding IDs: None
- Material score or classification changes: None (Medium / High).
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: the terminal was a Linux container pty only. FU-009, FU-010 and FU-011 are pre-existing and fail on base.

### CRR-012 — Round 7: IR-007 (`config` through the devkit engine boundary, SR-007/SR-008; base merge; FU-014): Pass

- Canonical review report updated: `code-review-report.md`, new top section "Implementation Review Round 7 (CRR-012)"
- Review entry point and round: Implementation Review, round 7
- Review scope: `Full Re-Audit`. It covers:
  - `git diff f3dc779d18..f9d039de28` (24 files);
  - the hand-resolved hunks of the merge `f3dc779d18`;
  - the FU-014 addition `822638dd26`.
- Triggering role, report path, and finding or scenario IDs: Implementation Engineer, `implementation-handoff.md` (IR-007, IMP-29…IMP-33); delivery DR-002 (Blocked, Design Impact) → SR-007/SR-008 → ARCH-REV-006 Pass
- Relevant solution revision IDs: SR-007, SR-008 (and the FU-014 decision `58246e1729`)
- Relevant architecture-review revision IDs: ARCH-REV-005, ARCH-REV-006
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: N/A for this round (API-REV-005 was the last)
- Relevant delivery revision IDs: DR-002
- Prior authoritative result: Pass (CRR-009 source; CRR-011 tests)
- Current authoritative result: Pass
- What changed in the review result and why: `config` now reaches configuration through the engine controller and runner, as `validate`/`start`/`dev` do.
  - The new frozen export takes and returns its own minimal shapes, with open words, and translates to and from the internal SDK types.
  - Errors are value-free.
  - The capability is known before any secret prompt.
  - The secret travels only in the IPC `run` message.
  - The announcement and engine output go to stderr.
  - N-B6 keeps the base order for the other operations.
  - The merge resolutions follow SR-007's merge items, and the AC-010 `update` case was added.
  - FU-014 declares the probe's devDependency.
  - Six candidates were rejected (C-B16…C-B21). Two are suggestions: the shared parser for the kind, and comment wrapping.
  - Nothing was rerun: the merge rerun plan covers all four groups, and IMP-29…IMP-33 ran on this code.
- Supported product scenario / material-premise basis changes: none (MP-B04 resolved; MP-B05 accepted by ARCH-REV-006).

#### Prior Finding Resolution

None open before this round (CR-001…CR-007 resolved in earlier rounds).

- New or remaining finding IDs: None
- Material score or classification changes: average 9.49; Shared-Structure 9.4 and Readability 9.4 are the lowest; Medium / High unchanged.
- Recommended recipient: `/api_e2e_engineer` (primary); `/implementation_engineer` (informational)
- Remaining risks or uncertainty:
  - Agreement of the two declared shape copies is proven only by `test:engine-config` against a built server folder; a released installation is API/E2E's.
  - MP-B05 order is accepted.
  - The host and the command must share `APP_ENV`.

### CRR-013 — Round B rerun 4 test-code review: Not Applicable; FU-016 recorded

- Canonical review report updated: `api-e2e-test-review-report.md`, new top section "Round B Rerun 4 (CRR-013)"
- Review entry point and round: Post-API/E2E Test-Code Review, round 4
- Review scope: `N/A`. API/E2E changed no durable test file in API-REV-006 (`git diff --name-only 6a7f979178..24a9a2e967`: `tickets/` only).
- Triggering role, report path, and finding or scenario IDs: API/E2E Engineer, `api-e2e-execution-coverage-report.md` (API-REV-006 Pass, 94%), `24a9a2e967`; API/E2E's test note on `application-config-engine.test.mjs`
- Relevant solution revision IDs: SR-007, SR-008
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-006
- Relevant delivery revision IDs: DR-002
- Prior authoritative result: Pass (CRR-011)
- Current authoritative result: Not Applicable
- What changed in the review result and why: no durable test changed in this round. API/E2E's note, confirmed: the implementation's `application-config-engine.test.mjs` leaves its temp folders. It is this ticket's test and a miss of CRR-012, but it changes no result, and FU-015 records the same flaw in the base's two engine test files. It is recorded as FU-016 (non-urgent, tied to FU-015) instead of reopening the ticket for a cleanup-only loop.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: None (FU-016 is a follow-up)
- Material score or classification changes: None (Medium / High).
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - The macOS and Windows layouts and the merged Electron window are not exercised.
  - The packaged proof covers Linux aarch64 only.
