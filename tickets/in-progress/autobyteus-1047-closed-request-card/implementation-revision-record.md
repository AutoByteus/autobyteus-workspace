# Implementation revision record — autobyteus-1047

## Revision index

| ID | Trigger | Findings | Classification | Related | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, [design review](design-review-report.md), round 3 | N/A | Initial Baseline | SR-033, ARCH-REV-003 | Ready for source review |
| IR-002 | Code Reviewer, [CRR-001](code-review-revision-record.md), round 1 | CR-001, CR-002 | Local Fix | SR-033, ARCH-REV-003, CRR-001 | Ready for delta review |

## IR-001 — Opt-in user requests and the ordinary closed call

- Prior authoritative implementation: N/A. Current: `36a4cf866b`, [implementation handoff](implementation-handoff.md), evidence `5e4834f8d4`. SR-033 (requirements approved at SR-031); ARCH-REV-003. CRR / API-REV / DR: N/A.
- Why: first implementation of UC-001–011, REQ-001–014. Large / High confirmed. No triggering rework finding.
- Delta: contract parser, schema, tool language, serialized replacement, runtime opt-in, server journal, form/draft and delivery ownership, answers, recommendations, reviews, call details, phone navigation and Activity. Updated unit/component tests, module guides, glossary and catalog.
- Checks: IMP-01–09 in the handoff. Contract, server and web tests, type baselines, rendered previews, boundaries, catalog, distribution, cycle and repository checks passed after the recorded fixture and spacing fixes.
- Next: independent Code Review. API/E2E owns live behavior, remaining executable fixtures, paired/device and accessibility evidence; delivery owns integration and beta.

## IR-002 — Explicit picks and desktop restore

- Trigger: Code Reviewer, [source review](code-review-report.md), round 1, CRR-001 (Fail, Local Fix). Prior: IR-001 `36a4cf866b`. Current: `a8c6d1ba56`, [handoff](implementation-handoff.md). SR-033 / ARCH-REV-003; API-REV and DR: N/A.
- UC-011, REQ-014, AC-014, TR-018/019. Both findings reproduced on `5358fac3aa`. No change to intent or design.
- CR-001: `useUserActionCard.pick` records the required single choice even if the click confirms the existing suggestion. It now reaches the composer's own answers. CR-002: `restore` waits for the restored text, then focuses the field and sets the caret at the end on desktop only.
- `card.spec.ts` checks the direct pick, untouched control case and focus/caret after button activation. IMP-10–12: 40 web tests passed, both browser previews inspected, type and repository gates passed. Phone emulation does not prove a native keyboard.
- Large / High confirmed. Next: delta source review. No new risk or change to the remaining API/E2E scope.
