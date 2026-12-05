# Code Review Revision Record — lead-radar-application

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1; IR-002 handoff | N/A | Fail (Local Fix, implementation) | CR-001, CR-002, CR-003 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 (Targeted Delta Review); IR-003 handoff | Fail | Pass | CR-001, CR-002, CR-003 (resolved) |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review, round 3; API-REV-001 Fail | Pass | Fail (F1 Local Fix; F2, F3 prerequisites) | CR-004 (new) |
| CRR-004 | `code-review-report.md` | Implementation Review, round 4 (Targeted Delta Review); IR-004 handoff | Fail | Pass | CR-004 (resolved) |
| CRR-005 | `code-review-report.md` | Implementation Review, round 5 (Targeted Delta Review); IR-005 resume handoff | Pass | Pass | None |
| CRR-006 | `code-review-report.md` | Implementation Review, round 6 (Full Re-Audit); IR-006 handoff (SR-007/008/009) | Pass | Pass | None (C-12..C-16 rejected) |
| CRR-007 | `api-e2e-test-review-report.md` | Successful API/E2E test-code review (API-REV-003 Pass) | N/A (first test review) | Pass | None |
| CRR-008 | `code-review-report.md` | Implementation Review, round 8 (Targeted Delta Review); IR-007 page-only Local Fix (API-40) | Pass | Pass | None |
| CRR-009 | `api-e2e-test-review-report.md` | Test-code review, round 2: API-41 re-shoot (no durable test changed) | Pass (CRR-007) | Not Applicable; search-box Local Fix noted (implementation, in progress at `b573e86`) | None in tests |
| CRR-010 | `code-review-report.md` | Implementation Review, round 10 (Targeted Delta Review); IR-007 search-box delta (API-41) | Pass | Pass | None |
| CRR-011 | `api-e2e-test-review-report.md` | Test-code review, round 3: API-42 narrow-width re-shoot (no durable test changed) | Not Applicable (CRR-009) | Not Applicable; ready for delivery | None |

## Revision Entries

### CRR-001 — First source review of the Lead Radar application (SR-006 / IR-002)

- Canonical review report updated: `tickets/in-progress/lead-radar-application/code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, `implementation-handoff.md` (IR-002); application repository head `221d909`, AutoByteus branch head `a3d896f775`
- Relevant solution revision IDs: SR-004, SR-006
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail. Local Fix, owned by implementation.
- What changed in the review result and why: initial result. The spines, owners and failure rules match SR-006, and the single-owner rules hold. The secret gate that AC-003/QR-001 rely on misses both of the owner's real key formats; this was reproduced with synthetic values. Two small dead-code items sit in new files.
- Supported product scenario / material-premise basis changes: none. The C-REQ-003 contract basis was added for the gate.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001 (Medium), CR-002 (Low), CR-003 (Low)
- Material score or classification changes: N/A (initial). Below the 9.4 bar: API/E2E Readiness 9.0, Runtime Correctness 9.2, Cleanup 9.3.
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: the live checks listed in the handoff's "Not run", for API/E2E.

### CRR-002 — Targeted delta review of the CRR-001 Local Fix (IR-003)

- Canonical review report updated: `tickets/in-progress/lead-radar-application/code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`. The delta is `221d909..7f07190`: the gate script, the settings service, the search repository and two tests. These are only the prior findings' files; no spine, shared interface or data shape changed.
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, `implementation-handoff.md` / `implementation-revision-record.md` IR-003; CR-001..CR-003
- Relevant solution revision IDs: SR-004, SR-006
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-001)
- Current authoritative result: Pass
- What changed in the review result and why: all three findings were fixed as asked. I verified CR-001 independently: the gate now fails on the owner's real `.env` and on my round-1 reproduction, and passes on the clean tree. A new gate test runs in CI. Categories 7, 8 and 10 were rescored to 9.5.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open (Medium) | Resolved | IR-003, IMP-11, IMP-12 | `scripts/check_secrets.sh` at `7f07190`. My runs: owner `.env` → exit 1 (three patterns, file name only); synthetic legacy Tavily key + `v1.` token in a temp clone → exit 1; clean tree → exit 0. `tests/secret-gate.test.ts` (7 cases) |
| CR-002 | Open (Low) | Resolved | IR-003 | `search-settings-service.ts`: map typed over `ApplicationConfigurationSecretState`, direct index, throws on a missing state; new test |
| CR-003 | Open (Low) | Resolved | IR-003 | `search-repository.ts`: three writers return `void`; the doc names `fail` as the only reporter |

- New or remaining finding IDs: None
- Material score or classification changes: API/E2E Readiness 9.0 → 9.5, Runtime Correctness 9.2 → 9.5, Cleanup 9.3 → 9.5; average 9.38 → 9.53. No open classification.
- Recommended recipient: `/api_e2e_engineer`, then an informational note to `/implementation_engineer`
- Remaining risks or uncertainty: the live checks in the handoff's "Not run" (Codex full run, Tavily end to end with `resolveSecret` in a real tool handler, Claude, restart and stop, a long run, the GitHub Actions workflow, the Studio setup page, Nebius on the native runtime).

### CRR-003 — Failure origin of API/E2E round 1 (API-REV-001)

- Canonical review report updated: `code-review-report.md`, section "Round 3", and Latest Authoritative Result
- Review entry point and round: API/E2E Failure-Origin Review, round 3
- Review scope: `N/A` (failure-origin round)
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`; API-31, API-32, API-27, API-24
- Relevant solution revision IDs: SR-004, SR-006 (DEC-017, DEC-018 noted)
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-002)
- Current authoritative result: Fail. F1 is a `Local Fix` for implementation (CR-004). F2 and F3 are `Requirement Gap`s for the Solution Designer, each a prerequisite: a pre-existing platform defect blocking an in-scope criterion.
- What changed in the review result and why:
  - F1: confirmed in code. The application's only SQLite opener has no busy timeout, and the node opens `app.sqlite` on every backend call. I missed this in round 1, a review gap, so category 8 is corrected to 9.0.
  - F2: application tools are never in `defaultToolRegistry`, so native `search_tools` cannot find them. The design's own escalation trigger names this case.
  - F3: setup-required quarantine (autobyteus-296) blocks the setup routes themselves.
- Supported product scenario / material-premise basis changes: none. All three scenarios are Supported Normal.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Resolved | Resolved (still holds; API-30 planted values) | API-REV-001 | `API-30-secret-gate-planted-key.log` |
| CR-002 | Resolved | Resolved | — | — |
| CR-003 | Resolved | Resolved | — | — |

- New or remaining finding IDs: CR-004 (Medium; F1)
- Material score or classification changes: category 8, 9.5 → 9.0
- Recommended recipient: `/implementation_engineer` (F1); `/solution_designer` (F2, F3, the `DESIGN.md` busy-timeout rule, the AC-014 wording drift, and the question of the pushed ticket branch)
- Remaining risks or uncertainty:
  - live Codex run after the quota reset (API-25);
  - AC-008 a with a real agent, until F2 is decided;
  - FU-007 added (not urgent).

### CRR-004 — Targeted delta review of the CR-004 Local Fix (IR-004)

- Canonical review report updated: `code-review-report.md`, section "Round 4", and Latest Authoritative Result
- Review entry point and round: Implementation Review, round 4
- Review scope: `Targeted Delta Review`. The delta `73875c9..73d78aa` is `app-database.ts` plus a new test; `f49c9bc` adds the `DESIGN.md` rule. No spine, interface or data shape changed.
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, `implementation-revision-record.md` IR-004; CR-004
- Relevant solution revision IDs: SR-006 (DEC-019 noted)
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-004
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-003)
- Current authoritative result: Pass
- What changed in the review result and why:
  - CR-004 was fixed as asked, with the optional `BEGIN IMMEDIATE`.
  - I verified the new cross-process test independently: 3 runs passed, and removing the timeout makes both cases fail.
  - Category 8 returns to 9.5.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-004 | Open (Medium) | Resolved | IR-004, IMP-13 | `app-database.ts` at `73d78aa`; `git grep DatabaseSync src` shows a single opener; `tests/busy-database.test.ts` 2/2 ×3; reviewer mutation (timeout removed) 2/2 fail with `database is locked` |

- New or remaining finding IDs: None
- Material score or classification changes: category 8, 9.0 → 9.5
- Recommended recipient: `/api_e2e_engineer`, then an informational note to `/implementation_engineer`
- Remaining risks or uncertainty:
  - F2 and F3 (prerequisites P-1 and P-2) with the Solution Designer;
  - the API/E2E items not yet proven, listed in API-REV-001.

### CRR-005 — Targeted delta review of the resume round (IR-005)

- Canonical review report updated: `code-review-report.md`, section "Round 5", and Latest Authoritative Result
- Review entry point and round: Implementation Review, round 5
- Review scope: `Targeted Delta Review`
  - application `f49c9bc..d84d105`: the AC-014 display string and its gated UI assertion;
  - AutoByteus base merge `1e70dac1ff`, equal to `origin/personal` `1fd5d41883` outside `tickets/`.
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, `implementation-revision-record.md` IR-005; AC-014
- Relevant solution revision IDs: SR-004, SR-006 (resume after P-1, no new SR; DEC-018 revised)
- Relevant architecture-review revision IDs: ARCH-REV-004
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: API-REV-001 (its rerun is superseded by this round)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-004)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The page now shows AC-014's approved text. No other copy of the old string remains.
  - I checked the merge against the four places the two sides meet: there are no hand-resolved files, IMP-15 passes on the merge, and the application's real-node suites rerun at API/E2E on a node built with P-1.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None open. CR-001..CR-004 remain resolved.

- New or remaining finding IDs: None
- Material score or classification changes: None
- Recommended recipient: `/api_e2e_engineer`, then an informational note to `/implementation_engineer`
- Remaining risks or uncertainty:
  - API-24 until P-2 (`autobyteus-55`);
  - the gated UI case (API-35) and the native-runtime search are not yet run on the merged node.

### CRR-006 — Full re-audit of IR-006 (Tavily required, hack-day behavior, `read_web_page`)

- Canonical review report updated: `code-review-report.md`, section "Round 6", and Latest Authoritative Result
- Review entry point and round: Implementation Review, round 6
- Review scope: `Full Re-Audit`. The spines, data shapes, the migration and the tool interfaces changed (application `54c3ee1..bd9f1b7`).
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, `implementation-revision-record.md` IR-006; SR-007 REQ-002..REQ-015, AC-002..AC-017
- Relevant solution revision IDs: SR-007, SR-008, SR-009
- Relevant architecture-review revision IDs: ARCH-REV-005, ARCH-REV-006
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API/E2E round 2 at `54c3ee1` (its runtime-mode results are obsolete, per SR-008)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-005)
- Current authoritative result: Pass
- What changed in the review result and why:
  - I traced every changed path against the design's tool, Tavily and failure tables. The single owners hold, the manifest equals the parsed SR-009 declarations, and the Removal Plan grep is clean.
  - Five candidates were rejected:
    - C-12: a nit, two unreachable fallbacks;
    - C-13: an approved rule;
    - C-14: design-doc drift (`website` column);
    - C-15: assigned to API/E2E;
    - C-16: enforced by the backend.
  - Scores were re-derived: average 9.52.
- Supported product scenario / material-premise basis changes: the basis moved to SR-007 (Tavily required, no runtime search). No unsupported scenario.

#### Prior Finding Resolution

None open. CR-001..CR-004 remain resolved; the re-audit found no regression in their areas (gate patterns, settings map, writer returns, busy timeout).

- New or remaining finding IDs: None
- Material score or classification changes: full rescore. Cleanup 9.5 → 9.4 (C-12 nit); the other categories are 9.5–9.6.
- Recommended recipient: `/api_e2e_engineer`, then an informational note to `/implementation_engineer`
- Remaining risks or uncertainty:
  - the rendered page and live Tavily or model runs are unproven until API/E2E;
  - the e2e scripts are still on SR-006;
  - API-24 until P-2.

### CRR-007 — Proportional review of API/E2E's durable tests (API-REV-003)

- Canonical review report updated: `api-e2e-test-review-report.md` (new)
- Review entry point and round: Successful API/E2E Test-Code Review, round 1
- Review scope: `N/A` (test-code review). The durable tests in their current state at `f401f16`, covering the API/E2E commits `73875c9`, `54c3ee1`, `66b3b37` and `f401f16`.
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md` (API-REV-003); API-10..API-22, API-31..API-39
- Relevant solution revision IDs: SR-007, SR-008, SR-009 (DEC-021)
- Relevant architecture-review revision IDs: ARCH-REV-005, ARCH-REV-006
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-003
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A for test review (the source review is at CRR-006, Pass)
- Current authoritative result: Pass
- What changed in the review result and why:
  - All nine proportional checks pass. The suites enter through the real node, vault, command routes, native `call_tool` and Studio. The assertions are the design's texts and parameters. Timing is held by gates. No stale or disabled tests remain.
  - Two clarity notes, not findings: the stand-in's header comment, and the closing-slash assumption.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None (first test-code review).

- New or remaining finding IDs: None
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - DEC-021: a real Tavily run is a release gate;
  - P-2 (`autobyteus-55`);
  - DEC-016 and DEC-019 (Ryan's);
  - AC-015 b after `autobyteus-46`.

### CRR-008 — Targeted delta review of IR-007 (header clear of Studio's configure button)

- Canonical review report updated: `code-review-report.md`, section "Round 8", and Latest Authoritative Result
- Review entry point and round: Implementation Review, round 8
- Review scope: `Targeted Delta Review` (application `49ace5c..4346d7c`: `styles.css` and the new `tests/topbar-style.test.ts`)
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, `implementation-revision-record.md` IR-007; API-40 (beta.10 addendum)
- Relevant solution revision IDs: SR-009 (unchanged)
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: the API-40 addendum to API-REV-003
- Relevant delivery revision IDs: delivery's `README.md` and `RELEASE.md` commits `2775fb2` and `49ace5c` (docs only; not reviewed here)
- Prior authoritative result: Pass (CRR-006 source; CRR-007 tests)
- Current authoritative result: Pass
- What changed in the review result and why:
  - The header's right padding and the narrow-width wrap of the pill fix the overlap. The stand-in measurements at 1440 px and 390 px show no overlap.
  - The new test guards the two rules against removal by checking the CSS text, which is acceptable. The rendered proof is API/E2E's re-shoot.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: None
- Material score or classification changes: None
- Recommended recipient: `/api_e2e_engineer`, then an informational note to `/implementation_engineer`
- Remaining risks or uncertainty:
  - the real Studio window is not yet re-shot;
  - the release gates are unchanged (DEC-021, P-2, DEC-016, DEC-019).

### CRR-009 — The API-41 re-shoot after IR-007 (no durable test changed)

- Canonical review report updated: `api-e2e-test-review-report.md`, section "Round 2"
- Review entry point and round: Successful API/E2E Test-Code Review, round 2
- Review scope: `N/A`. API/E2E made no commit in the addendum.
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md` (Addendum 2, ENV-11); API-41
- Relevant solution revision IDs: SR-009
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-007; IR-008 pending (`b573e86`)
- Relevant API/E2E revision IDs: API-REV-003 Addendum 2
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-007)
- Current authoritative result: `Not Applicable`
- What changed in the review result and why:
  - The header fix is proven in the real Studio window.
  - The search-box collapse at 560 px and narrower is this ticket's defect, in a supported scenario: Studio's Configure panel narrows the canvas to as little as 480 px. It is a Local Fix for implementation, already committed at `b573e86`, so I made no separate routing.
- Supported product scenario / material-premise basis changes: the canvas narrowed by the Configure panel is added as a basis for the page's narrow layout (Studio `ApplicationImmersiveControlPanel.vue`).

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: none in tests. The source Local Fix is tracked at IR-008.
- Material score or classification changes: N/A
- Recommended recipient: none now. The IR-008 handoff comes to code review, then API/E2E re-shoots, then this review, then delivery.
- Remaining risks or uncertainty:
  - IR-008 is not yet reviewed or re-shot;
  - the release gates are unchanged (DEC-021, P-2, DEC-016, DEC-019).

### CRR-010 — Targeted delta review of the IR-007 search-box delta (API-41)

- Canonical review report updated: `code-review-report.md`, section "Round 10", and Latest Authoritative Result
- Review entry point and round: Implementation Review, round 10
- Review scope: `Targeted Delta Review` (application `4346d7c..b573e86`: one CSS line and one guard test)
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, `implementation-revision-record.md` IR-007 (API-41 folded in, documents `a10e4af271`); API-41
- Relevant solution revision IDs: SR-009 (unchanged)
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-007
- Relevant API/E2E revision IDs: API-REV-003 Addendum 2 (API-41)
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-008); CRR-009 Not Applicable
- Current authoritative result: Pass
- What changed in the review result and why:
  - `.search input { flex: none; }` in the 560 px rule restores the 52 px height in the column layout. The stand-in measurements at 560 px and 390 px show 52 px for both the input and the button.
  - The search-box Local Fix noted in CRR-009 is resolved in code. It is still unproven in Studio until the re-shoot.
- Supported product scenario / material-premise basis changes: none beyond CRR-009's Configure-panel basis.

#### Prior Finding Resolution

The search-box Local Fix noted in CRR-009 (no CR ID was assigned, because the fix arrived with the observation): resolved at `b573e86`. Evidence: `ir007-search-box-measure.txt`.

- New or remaining finding IDs: None
- Material score or classification changes: None
- Recommended recipient: `/api_e2e_engineer`, then an informational note to `/implementation_engineer`
- Remaining risks or uncertainty:
  - the narrow widths are unproven in Studio's real window;
  - the release gates are unchanged (DEC-021, P-2, DEC-016, DEC-019).

### CRR-011 — The API-42 narrow-width re-shoot (no durable test changed)

- Canonical review report updated: `api-e2e-test-review-report.md`, section "Round 3"
- Review entry point and round: Successful API/E2E Test-Code Review, round 3
- Review scope: `N/A`. API/E2E made no commit; its driver is kept as evidence.
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md` (Addendum 3, ENV-12); API-42
- Relevant solution revision IDs: SR-009
- Relevant architecture-review revision IDs: ARCH-REV-006
- Relevant implementation revision IDs: IR-007 (with the API-41 delta, `b573e86`)
- Relevant API/E2E revision IDs: API-REV-003 Addendum 3
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Not Applicable (CRR-009); source review Pass (CRR-010)
- Current authoritative result: `Not Applicable`. The durable-test Pass of record is CRR-007.
- What changed in the review result and why:
  - The search-box fix is proven in Studio's real window at every width, including the 480 px canvas left by the Configure panel. The control run on the old release fails the measurement.
  - No durable test changed, so there is nothing to review, and the package goes to delivery.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| Search-box Local Fix (CRR-009, no CR ID) | Resolved in code (CRR-010) | Resolved, proven in Studio | IR-007, API-42 | `evidence/api-e2e/API-42-ir007b-new-release-run.log` (56/56), control `API-42-ir007b-control-4346d7c-run.log` |

- New or remaining finding IDs: None
- Material score or classification changes: N/A
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty:
  - release gates DEC-021, P-2, DEC-016 and DEC-019;
  - AC-015 b;
  - the packaged desktop window was not exercised.
