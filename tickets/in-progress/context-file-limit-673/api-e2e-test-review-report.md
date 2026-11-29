# API/E2E Test Review Report

## Review Meta

- Review Round: 2 (round 1, CRR-004, reviewed API/E2E's cases). Round 2 reviews IR-003, a test-only Local Fix delivery asked for in DR-001 (commit `d106c8e634`, on delivery's `76e153d58e`).
- Trigger: API/E2E round 2 (API-REV-002, commit `eae7623e82`) Pass on IR-002 (SR-004 and CR-001). The durable test changes are:
  - `d45e70e1f9` (round 1: BS-12, BS-13, CF-015, CF-016, MSP-123);
  - IR-002's edits to them (`7ceff600c2`);
  - `eae7623e82` (CF-015 and MSP-123 aligned to SR-004).
- Requirements / Design / Implementation records: read as context (SR-004; IR-001, IR-002)
- Original Code Review Report: `code-review-report.md` (CRR-003 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-005` (round 1: CRR-004)
- Coverage Investigation / Execution Coverage Report / API/E2E Revision Record: read (API-REV-001 Fail, API-REV-002 Pass)
- API/E2E Result: Pass, 96%
- Prior unresolved test-review findings: none
- Project testing guideline(s) applied: TESTING.md: owned temp stacks, synthesized files, the real full disk only on a gated macOS volume, rule 11 (removed behavior's tests removed, not loosened). No conflicts.
- Supported Product Scenario Basis Confirmed: `Yes`

## Changed Durable Test Scope

| Durable Test Path | Change | Requirement | Responsibility | Notes |
| --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/context-files/context-file-size-limits-built-server.e2e.test.ts` | BS-12, BS-13 added; BS-12's set-limit half removed in IR-002 | REQ-001, REQ-005 (Project Task route) | BS-12: a 40 MiB Project Task upload stored whole. BS-13: on BS-11's full volume, the exact 507 `{error}` envelope, no file left, then a small file accepted and the node healthy | Gated (`RUN_DISK_FULL_CONTEXT_FILE_E2E`, macOS `hdiutil`). BS-13 depends on BS-11's volume, which is documented |
| `autobyteus-web/tests/e2e/composer-context-file-removal-probe.mjs` | CF-015, CF-016 added; CF-015 aligned to SR-004 | REQ-001…003, REQ-005 | CF-015: 600 MiB and 3 GiB from the composer with no line and no `size-limits` request; the route is 404; the old keys at 1 are removable rows that change nothing, deleted in `finally`. CF-016: a real full disk under the composer (en and zh-CN) and the Task editor (507, the line, nothing left) | CF-016 runs only when named, on macOS |
| `autobyteus-web/tests/e2e/mobile-task-context-tool-cases.mjs` + `mobile-shell-probe.mjs` | MSP-123 added; its set-limit half replaced | REQ-001, REQ-002 (SR-004) | The real `create_task` copies 600 MiB whole; with the old keys at 1 MiB it copies 11 MiB and 3 MiB; no answer names a limit; the keys are removed | — |

## Proportional Test-Code Checks

| Check | Result | Notes |
| --- | --- | --- |
| Names make intent clear | Pass | Each header names its ACs and gates |
| Assertions prove requirements | Pass | The exact 507 bodies, no file left, whole sizes, 404 and zero limit requests, the old keys' `isDeletable`, and RSS recorded as evidence |
| Fixtures reuse | Pass | Sparse files; the shared stack helpers (restored verbatim in IR-002) |
| Isolation and determinism | Pass | Owned stacks and volumes; the old keys deleted in `finally` |
| No stale tests | Pass | The set-limit cases are removed (rule 11); the stale `size-limits` reads are replaced by absence assertions |
| Coverage agrees with the evidence | Pass | API-006…008 |
| Real triggers | Pass | Real routes, the rendered composer and Task editor, the real `create_task` tool, a real full filesystem |

## Findings

None.

## Follow-ups

None added. The held note (a tool's local copy on a full disk reads "could not be copied") stays with the Solution Designer.

## Round 2 (CRR-005): IR-003, CTX-E2E-002

- **Change:** `autobyteus-server-ts/tests/e2e/projects/project-task-boundaries.e2e.test.ts`, CTX-E2E-002. It still listed `["over 25 MiB", huge, "TASK_CONTEXT_INVALID"]` among the tool's invalid cases, which SR-004 removed. That row is gone (rule 11), and the other invalid cases are untouched.
- **The case now proves REQ-001 on the tool path:** the native tool attaches the old 25 MiB and one byte over it in one call, and the Task saves 26214400 and 26214401 bytes, `text/plain`. The fixture is renamed `oldLimit`. A stale "over-limit" comment in the writer spec is corrected.
- **The search for the same pin (IMP-005):** server unit, integration, e2e and gated tests, `src`, `autobyteus-ts` tests, and the web specs and probes. The patterns covered `25 MiB`, `too_large`, `TOO_LARGE`, `MAX_MB`, `size-limits`, `maxBytes`, and the old texts. The remaining hits are intended (the new-behavior checks, the avatar route's own 25 MiB, unrelated limits).
- **Evidence:** both e2e folders (`context-files`, `projects`) pass, 58 tests with the gated ones skipped; delivery's run had 1 failure.
- **Re-run by me:** the boundaries e2e and the writer spec, 2 files and 26 tests passed.
- **Review gap I own:** CRR-003's removal sweep searched symbol and route names, not behavior pins like a "25 MiB" refusal in an e2e case list. Its tool path (S-5) was reviewed in code, not by running the projects e2e folder.
- **Result:** Pass.

## Latest Authoritative Result

- Result: `Pass` (round 2, CRR-005)
- Round 1 result: `Pass` (CRR-004)
- Changed durable test paths reviewed: the built-server e2e (BS-12, BS-13), the composer probe (CF-015, CF-016), and `mobile-task-context-tool-cases.mjs` (MSP-123) with its registration
- Unresolved finding IDs: None
- Recommended Recipient: `/delivery_engineer`
