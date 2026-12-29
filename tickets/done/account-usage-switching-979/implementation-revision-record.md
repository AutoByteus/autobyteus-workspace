# Implementation Revision Record: account-usage-switching-979

The current code and `implementation-handoff.md` are the authority. This file records each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | architecture_reviewer, `design-review-report.md`, round 2 (Pass); solution_designer (SR-006) during the round | N/A | `Initial Baseline` | SR-005, SR-006, ARCH-REV-002 | Implemented; to code review |
| IR-002 | code_reviewer, `code-review-report.md`, round 1 (Fail) | CR-001, CR-002 | `Local Fix` as SR-007 designs CR-001 | SR-007 to SR-009, ARCH-REV-003, CRR-001 | Fixed; back to code review |

## Revision Entries

### IR-001 — Accounts and their limits for an agent, and a tool that switches

- Triggering role, report path, and round: architecture_reviewer, `design-review-report.md`, round 2; during the round
  solution_designer added FU-002 (SR-006)
- Triggering finding IDs: N/A (AR-006, Low, is a wording rule and is followed)
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implementation complete; implementation-scoped checks in `implementation-handoff.md`
- Related solution revision IDs: `SR-005`, `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: first implementation handoff
- Approved behavior or requirement IDs affected: REQ-001 to REQ-007; AC-001 to AC-008; QR-001, QR-002; SR-006 (test code)
- Implementation delta: limits are read into the account they belong to; the list tool answers by account for an agent with
  the switch tool; new tool `switch_agent_runtime_account` over the page's switch; the asking agent is stopped last; and,
  by SR-006, the outdated `application-account-switch.e2e.test.ts` is fixed in its own commit `ba051d7d96`
- Changed files or areas: `autobyteus-server-ts/src/{available-agent-runtimes,agent-tools,restart-resume,runtime-management/agent-runtimes,agent-work-journal,compositions}`,
  the AutoByteus tool resolver, their tests, module documents, `GLOSSARY.md`
- Local validation and result: typecheck, unit suite, built-server end-to-end cases and repository gates; see Checks Run
- Next recipient or routing: code review (Medium / High)
- Remaining limitations or risks: no live runtime and no real account was run; see the handoff's Known Risks and the coverage
  still required

### IR-002 — The asking agent's failed turn on every runtime, and the words of a busy refusal

- Triggering role, report path, and round: code_reviewer, `code-review-report.md`, round 1; the design answer is SR-007,
  passed by ARCH-REV-003
- Triggering finding IDs: CR-001 (High, Design Impact, designed in SR-007), CR-002 (Low, Local Fix)
- Classification: `Local Fix` against the revised design
- Prior authoritative result: IR-001, code review Fail
- Current authoritative result: both findings addressed in code; implementation-scoped checks in `implementation-handoff.md`
- Related solution revision IDs: `SR-007`; `SR-008` (the user: take it out) and `SR-009` (the user: it may stay if
  reasonable) arrived during the round, before anything was taken out
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: rework after the first code review
- Approved behavior or requirement IDs affected: REQ-005, AC-005 (failed turn), AC-006 (refusal words); DEC-006
- Implementation delta: `LimitStoppedRuns.find` takes `askedBy` and counts that run with any open failure;
  `RuntimeAccountRestart` passes it only in the search after the asking agent's own stop (`10eb0f1242`). The busy refusal
  names another account change (`7f33774440`)
- Changed files or areas: `autobyteus-server-ts/src/restart-resume/{limit-stopped-runs,runtime-account-restart,account-change-notice}.ts`,
  `src/agent-tools/agent-runtimes/switch-agent-runtime-account-contract.ts`, their unit tests,
  `docs/modules/{restart_resume,agent_runtimes,agent_tools}.md`, `GLOSSARY.md`
- Local validation and result: build, typecheck, the changed unit folders, the account-switch end-to-end files and the
  repository and secret gates (IMP-09, IMP-10)
- Next recipient or routing: code review (Medium / High)
- Remaining limitations or risks: the failed-turn case on Claude, Grok and Antigravity has no built-server run (DEC-006: no
  further work on it); the design still asks for one on Claude
