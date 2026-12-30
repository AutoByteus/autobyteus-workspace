# Implementation Revision Record · autobyteus-161 (Round 37) · dead-exports-sweep-6

## IR-001 · baseline · 2026-12-30

- Trigger: `/architecture_reviewer`, ARCH-REV-001 Pass. Related: SR-001, SR-002. CRR, API-REV, DR: N/A.
- Finding IDs: AR-001 and AR-002 (Low, wording only).
- Prior result: N/A. Current result: implemented, ready for code review.
- Why recorded: initial implementation.
- Behavior / requirements: UC-001 to UC-005, REQ-001 to REQ-004; no behaviour change.
- Code delta:
  - `b5aeda62b1`: `evidence/SD-01-trial.diff` unchanged (34 source files, 39 test files, one module doc).
  - `66f697117b`: added beyond SD-01: unused returns and parameters removed from six of the edited test files.
  - `fe833be520`: AR-001 and AR-002 corrections in `design-spec.md` and `follow-ups.md`, and FU-007.
- Local validation and result: IMP-01 to IMP-24 in the handoff, all pass apart from the one failure that predates the change; SD-04's base run and SD-05 reused.
- Remaining limitations: live-provider, released-build upgrade and external-MCP suites not run; Windows and macOS not run; two edited suites checked by typecheck only.

## IR-002 · Local Fix · 2026-12-30

- Trigger: `/code_reviewer`, CRR-001 Fail (`code-review-report.md`). Related: SR-002, ARCH-REV-001, CRR-001. API-REV, DR: N/A.
- Finding IDs: CR-001, CR-002 (both Medium).
- Prior result: IR-001, ready for code review. Current result: both findings fixed, ready for recheck.
- Why recorded: two pieces of dead code stayed in touched files.
- Behavior / requirements: REQ-001, AC-001 (flag count 1579, not 1582); UC-001, UC-002; no behaviour change.
- Code delta, `4ab3ead70d`:
  - CR-001: `application-package-command-service.ts`, the `return` lines of all four `applyBeforeStage` callbacks.
  - CR-002: `api/graphql/types/application-packages.ts`, three `export` words.
  - Beyond the findings, same class as CR-001: the `void` method's fake in `update-check-request-budget.test.ts` returns nothing.
  - Documents: FU-001's number 1582 → 1579; FU-009 added (three such fakes in tests this ticket does not touch).
- Cause of the miss: no scan of IR-001 looked for returned values nobody reads; the export hits of CR-002 were written off as a class without checking that E8 rules on them. My scan now has `return` leads; on the tree before the fix it reports the four lines of CR-001.
- Local validation and result: IMP-25 to IMP-29, all pass. IMP-01 to IMP-24 unchanged and not rerun.
- Remaining limitations: those of IR-001. The `return` leads do not follow a value through more than one function.
