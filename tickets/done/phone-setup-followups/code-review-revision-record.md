# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1; `/implementation_engineer` IR-004 | N/A | Fail (Local Fix, implementation) | CR-001, CR-002, CR-003 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 (Targeted Delta); `/implementation_engineer` IR-005 | Fail (CRR-001) | Pass | CR-001, CR-002, CR-003 (resolved) |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review, round 3; `/api_e2e_engineer` API-REV-001 (API-01) | Pass (CRR-002) | Fail: Local Fix, implementation (runtime-only origin) | API-01 |
| CRR-004 | `code-review-report.md` | Implementation Review, round 4 (Targeted Delta); `/implementation_engineer` IR-006 | Fail (CRR-003) | Pass | API-01 origin (resolved) |
| CRR-005 | `api-e2e-test-review-report.md` | Proportional test-code review after API-REV-002 Pass | Pass (CRR-004) | Pass | None |

## Revision Entries

### CRR-001 — Initial implementation review: code sound, tests, docs and handoff incomplete

- Canonical review report updated: `tickets/in-progress/phone-setup-followups/code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, `implementation-handoff.md` (IR-004); SCN-001 … SCN-007
- Relevant solution revision IDs: SR-003, SR-004, SR-005, SR-006
- Relevant architecture-review revision IDs: ARCH-REV-002 … ARCH-REV-005
- Relevant implementation revision IDs: IR-001 … IR-004
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail, `Local Fix` owned by implementation
- What changed in the review result and why: this is the first review. The production code matches D-1 … D-6, and N-1 … N-4 are verified. Three findings are open:
  - CR-001: the design-mapped store and component tests are missing, and one store test passes through the unreadable fallback.
  - CR-002: D-6 is not described in `autobyteus-web/docs/remote_access.md`.
  - CR-003: the handoff's scope lines contradict each other.
- Supported product scenario / material-premise basis changes: none. MP-001, MP-003 and MP-004 are confirmed; MP-002 no longer applies.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001, CR-002, CR-003
- Material score or classification changes: API/E2E Readiness 8.6; Cleanup Completeness 8.9
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: C-06 (a transient status text during the re-check rounds; for the rendered check), the stale design-spec row l.393 (for the Solution Designer), and the untracked `dist/` folders, which must not be staged

### CRR-002 — Targeted delta review of the CRR-001 Local Fix: Pass

- Canonical review report updated: `tickets/in-progress/phone-setup-followups/code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review`. The changes stay within CR-001 … CR-003's files (two specs, one doc, the handoff). No production source changed: every production file's mtime predates the CRR-001 report, and the diff stats are unchanged.
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, `implementation-handoff.md` "CRR-001 Local Fix resolution" (IR-005); CR-001 … CR-003
- Relevant solution revision IDs: SR-006
- Relevant architecture-review revision IDs: ARCH-REV-005
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-001), Local Fix
- Current authoritative result: Pass
- What changed in the review result and why: all three findings were verified as resolved (table below). API/E2E Readiness rose from 8.6 to 9.3, Runtime Correctness from 9.3 to 9.4, and Cleanup Completeness from 8.9 to 9.3.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 | Open | Resolved | IR-005; IMP-13, IMP-14, IMP-15 | `phoneAccessStore.spec.ts`: the Serve route is answered through `requestEmbeddedNode`. The read with no mapping gives 8443 and asserts it is confirmed, so the old wrong-reason pass is fixed. AC-007 (8450, ready), AC-015 (8444), AC-009 (unreadable → 443 with the caution), remote 443 and AC-011 are covered. D-6: round-2 confirmation, first-write failure (one `PUT` only), take-back failure (appended error, still allowed) and a real `TimeoutError` (AC-019), with fake timers. `PhonesPanel.spec.ts` covers the refusal status, the Allow block, the enabled button and the caution line |
| CR-002 | Open | Resolved | IR-005 | `autobyteus-web/docs/remote_access.md` has a new bullet after l.85 and an extended step 3 (l.123): the refusal leads to Allow; a timeout, an unreachable address or another node's ID never does; then the re-check and the take-back |
| CR-003 | Open | Resolved | IR-005 | The handoff's l.51, l.104 and l.129 are corrected, and the Rendered-Result Check now names `PhonesPanel.spec.ts`. Checks Run has IMP-13 … IMP-15 |

- New or remaining finding IDs: none
- Material score or classification changes: Fail becomes Pass; average 9.37
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`
- Remaining risks or uncertainty: C-06 (transient status text during the re-check rounds); the embedded window's successful Serve read is exercised only through its error path in unit tests (cover it with AC-007's live read-only check); the stale design-spec row l.393 (for the Solution Designer); the untracked SDK `dist/` folders must not be staged

### CRR-003 — Failure-origin review of API-01: the Serve read is `unreadable` in a GUI-launched node

- Canonical review report updated: `tickets/in-progress/phone-setup-followups/code-review-report.md` (section "API/E2E Failure-Origin Review (Round 3, CRR-003)")
- Review entry point and round: API/E2E Failure-Origin Review, round 3
- Review scope: `N/A` (failure-origin round)
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md`, `evidence/API-01-tailscale-serve-real-read-production-env.log`; API-01 (AC-006, AC-007, AC-008)
- Relevant solution revision IDs: SR-006
- Relevant architecture-review revision IDs: ARCH-REV-005
- Relevant implementation revision IDs: IR-005
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-002)
- Current authoritative result: Fail, `Local Fix` owned by implementation
- What changed in the review result and why: API-01 shows the macOS app-bundle Tailscale binary runs in GUI mode when its environment has no shell ancestry. A GUI-launched node is in that situation, so it prints non-JSON and the read is `unreadable`. I reproduced it read-only, 3/3 per variant. Tailscale's documented `TAILSCALE_BE_CLI=1` fixes it, as does an accidental `SHLVL`. The origin is runtime-only behavior missed by the design's shell-run prototype (P-1). Implementation matches D-3, and source review could not reasonably have detected it. The fix is bounded to `tailscale-serve-status.ts`, with a unit test and doc lines.
- Supported product scenario / material-premise basis changes: none. SCN-003/004 are confirmed valid. A new runtime fact is recorded: the CLI-mode switch is required in a non-shell launch environment.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| CR-001 … CR-003 | Resolved (CRR-002) | Resolved (unchanged) | — | Not affected by API-01 |

- New or remaining finding IDs: API-01 origin (Local Fix)
- Material score or classification changes: row 8's rationale is updated; there is no full re-score in a failure-origin round
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: none new. Lesson for design guidance: validate external-program behavior in the production launch environment

### CRR-004 — Targeted re-review of the CRR-003 Local Fix: Pass

- Canonical review report updated: `tickets/in-progress/phone-setup-followups/code-review-report.md` (section "Round 4")
- Review entry point and round: Implementation Review, round 4
- Review scope: `Targeted Delta Review` (only `tailscale-serve-status.ts`, its unit test and one doc paragraph changed)
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, `implementation-handoff.md` "CRR-003 Local Fix resolution" (IR-006); API-01
- Relevant solution revision IDs: SR-006
- Relevant architecture-review revision IDs: ARCH-REV-005
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail (CRR-003, failure-origin Local Fix)
- Current authoritative result: Pass
- What changed in the review result and why: the fix matches CRR-003's five items. Tailscale's documented `TAILSCALE_BE_CLI=1` is passed to every candidate, with a unit test and a doc line. The real compiled function, under a no-shell environment, returns `read` with all five real mappings (`evidence/CRR-003-tailscale-serve-real-read-with-fix.log`). Row 8 is back to 9.4.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| API-01 origin (CRR-003) | Open (Local Fix) | Resolved; awaiting API/E2E's rerun of API-01 | IR-006; IMP-16, IMP-17 | Diff of `tailscale-serve-status.ts` and its test; the evidence log shows `read` without `SHLVL` |

- New or remaining finding IDs: none
- Material score or classification changes: Fail becomes Pass
- Recommended recipient: `/api_e2e_engineer`; informational notice to `/implementation_engineer`
- Remaining risks or uncertainty: none new

### CRR-005 — Proportional test-code review of API/E2E's durable test (API-02): Pass

- Canonical review report updated: `tickets/in-progress/phone-setup-followups/api-e2e-test-review-report.md` (new)
- Review entry point and round: Successful API/E2E test-code review, round 1
- Review scope: `N/A` (test review)
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md` (API-REV-002 Pass); API-02 (SCN-003, AC-007)
- Relevant solution revision IDs: SR-006
- Relevant architecture-review revision IDs: ARCH-REV-005
- Relevant implementation revision IDs: IR-006
- Relevant API/E2E revision IDs: API-REV-001, API-REV-002
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Pass (CRR-004, implementation review)
- Current authoritative result: Pass (test review)
- What changed in the review result and why: API/E2E's one durable test addition (API-02, the embedded window's successful Serve read) is coherent, reuses the existing helpers, enters through `load()`, and asserts AC-007's outcome. The assertion cannot pass through the unreadable fallback. No findings.
- Supported product scenario / material-premise basis changes: none.

#### Prior Finding Resolution

None (no prior test-review findings).

- New or remaining finding IDs: none
- Material score or classification changes: none
- Recommended recipient: `/delivery_engineer`
- Remaining risks or uncertainty: C-06 (cosmetic, by design); design-doc sync items for the Solution Designer (design-spec l.393; a `TAILSCALE_BE_CLI` note in D-3 and P-1)
