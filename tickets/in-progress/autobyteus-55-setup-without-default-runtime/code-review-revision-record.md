# Code Review Revision Record

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, round 1 (IR-001, code `9fcfb69aa9`) | N/A | Fail (Local Fix, implementation) | CR-001, CR-002 |
| CRR-002 | `code-review-report.md` | Implementation Review, round 2 (IR-002, code `a252815143`) | Fail (Local Fix) | Fail (Local Fix, implementation) | CR-001, CR-002 (resolved), CR-003 (new) |
| CRR-003 | `code-review-report.md` | API/E2E Failure-Origin Review (API-REV-001 F1..F3, code `8ab9d66025`) | Fail (Local Fix, CRR-002, pre-732 base) | Fail (Design Impact CR-005; Local Fix CR-004, CR-006) | CR-004, CR-005, CR-006 (new) |

## Revision Entries

### CRR-001 — Initial implementation review: raw server text for a stale saved choice; dead and test-only code

- Canonical review report updated: `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/code-review-report.md`
- Review entry point and round: Implementation Review, round 1
- Review scope: `Full Review`
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, `implementation-handoff.md` (IR-001)
- Relevant solution revision IDs: SR-003, SR-004
- Relevant architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Relevant implementation revision IDs: IR-001
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: N/A
- Current authoritative result: Fail — Local Fix (implementation)
- What changed in the review result and why: first result. Server split, contract, credential adapter, web owners, adoption rule, gate and save sequence confirmed. CR-001: a slot whose saved choice no longer works shows the server's issue sentence and internal IDs in the default view (error box, disabled option in the auto-opened "More options", misleading "Now:" line), and an invalid preview's server sentence reaches the bar (REQ-014, REQ-015, AC-020, REQ-018); proven with a scratch spec over the real owner, panel and slot editor. CR-002: dead exports, owner members and a prop default only specs read, and 21 dead localization keys in the touched locale files.
- Supported product scenario / material-premise basis changes: added SCN-007-stale and premise CR-P1 (Supported Explicit Edge, reachable).

#### Prior Finding Resolution

None.

- New or remaining finding IDs: CR-001, CR-002
- Material score or classification changes: Runtime Correctness 8.8, Cleanup Completeness 8.9; Local Fix
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: real sign-in and real-application checks, launch after the switch (AC-003), narrow viewport (API/E2E); web docs (Delivery); REQ-010 texts (Solution Designer / Ryan).

### CRR-002 — Round 2: CR-001 and CR-002 resolved; the team form of a stale choice still shows a permanent loading line

- Canonical review report updated: `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/code-review-report.md`
- Review entry point and round: Implementation Review, round 2
- Review scope: `Targeted Delta Review` (`git diff 9fcfb69aa9..a252815143`, web only, files of CR-001/CR-002 plus a spec, fixtures and a probe step; no spine, contract or server change)
- Triggering role, report path, and finding or scenario IDs: `/implementation_engineer`, `implementation-handoff.md` / `implementation-revision-record.md` (IR-002); CR-001, CR-002; the implementer's open team observation
- Relevant solution revision IDs: SR-003, SR-004
- Relevant architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Relevant implementation revision IDs: IR-001, IR-002
- Relevant API/E2E revision IDs: N/A
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail — Local Fix (CRR-001)
- Current authoritative result: Fail — Local Fix (implementation)
- What changed in the review result and why: CR-001 and CR-002 verified resolved in code, texts, spec and evidence. The implementer's observation was ruled into this ticket as CR-003. A TEAM slot whose saved shared team was deleted (Brief Studio, Socratic) shows "Loading current team members for this resource…" in the auto-opened More options, permanently, under "This choice isn't available right now." (REQ-015 names team slots and stale choices; screenshot IMP-09-en-brief-studio-stale-choice.png).
- Supported product scenario / material-premise basis changes: added premise CR-P2 (team form of SCN-007-stale, Supported Explicit Edge, reachable).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Evidence |
| --- | --- | --- | --- |
| CR-001 | Open (Medium) | Resolved | `3c37eed92a`: plain texts in slot editor, resource select, `describeSlotNow`; raw preview sentence only in `ApplicationSlotTechnicalDetails`; staleChoice spec, mutation 5/5 red (IMP-14); probe step 5 screenshots |
| CR-002 | Open (Low) | Resolved | all listed items removed plus `hasEffectiveResourceSelection`, `isChangedTarget`; `context` required; grep finds no reader; no unused imports |

- New or remaining finding IDs: CR-003 (Low, Local Fix)
- Material score or classification changes: overall 9.3 → 9.5; Runtime Correctness 8.8 → 9.2 (CR-003), Cleanup Completeness 8.9 → 9.5, API/E2E Readiness 9.4 (team case untested); Local Fix
- Recommended recipient: `/implementation_engineer`
- Remaining risks or uncertainty: unchanged from CRR-001 (real sign-in and real-app checks, launch after the switch, narrow viewport for API/E2E; web docs for Delivery); REQ-010 list grows by the four CR-001 texts.

### CRR-003 — Failure-origin review of API-REV-001 F1..F3

- Canonical review report updated: `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/code-review-report.md` (now the failure-origin result; the CRR-001/CRR-002 implementation-review content is in git history, e.g. `2b938c8084`)
- Review entry point and round: API/E2E Failure-Origin Review, round 3
- Review scope: `N/A` (failure-origin round)
- Triggering role, report path, and finding or scenario IDs: `/api_e2e_engineer`, `api-e2e-execution-coverage-report.md` (API-REV-001); API-11 (F1), API-12 (F2), API-16 (F3)
- Relevant solution revision IDs: SR-005..SR-009
- Relevant architecture-review revision IDs: ARCH-REV-002 (origin of the "first reading" note)
- Relevant implementation revision IDs: IR-003
- Relevant API/E2E revision IDs: API-REV-001
- Relevant delivery revision IDs: N/A
- Prior authoritative result: Fail — Local Fix (CRR-002, on the pre-732 base; SR-005 re-based and redesigned the ticket, direct route since)
- Current authoritative result: Fail — Design Impact (CR-005) with implementation Local Fixes (CR-004, CR-006)
- What changed in the review result and why: all three failures are valid against approved behavior and match the code exactly. F1: the sign-in fix has no `DID_NOT_FINISH` state (implementation). F2: the design (l.388) prescribes a read before sign-in, but the unchanged server accepts a sign-in only for a checked runtime; the correction needs a design choice: a web check before sign-in, which starts checks from the application page, or a server self-check (Design Impact). F3: the CHOOSE fix ignores that a stale saved choice disables the fields (implementation). Review gaps: CR-004 and CR-006 were visible to my round 1 (C-11, C-12, CR-P1); CR-005 was only partly detectable.
- Supported product scenario / material-premise basis changes: none new; SCN-004 (declined, fresh node) and SCN-007/AC-028 used as the requirements define them.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Evidence |
| --- | --- | --- | --- |
| CR-003 | Open (Low, CRR-002) | Carried into the SR-005 port (design § Guidance); not re-examined in this round | design-spec § Guidance For Implementation |

- New or remaining finding IDs: CR-004 (Local Fix), CR-005 (Design Impact), CR-006 (Local Fix)
- Material score or classification changes: no scorecard (failure-origin round); Design Impact plus Local Fix
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: a refused sign-in for another reason (busy) stays silent unless the design adds a line; TXT-KEY-PROVIDER wording ("a Anthropic model") for the Solution Designer.
