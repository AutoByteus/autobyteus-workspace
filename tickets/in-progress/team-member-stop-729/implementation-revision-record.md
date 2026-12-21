# Implementation Revision Record — autobyteus-729

## Revision Index

| Revision ID | Triggering role / report / round | Finding IDs | Classification | Related revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer; initial implementation after ARCH-REV-005 Pass and user's resume | N/A | Initial Baseline | SR-017, ARCH-REV-005 | Ready for independent source review |
| IR-002 | Code Reviewer / CRR-001 / round 1 | CR-001…CR-012 | Local Fix | SR-017, ARCH-REV-005, CRR-001 | Ready for independent re-review |

## Revision Entries

### IR-001 — Member stops, explicit Settings locks and delegated agent controls

- Trigger: [design](design-spec.md) and [review](design-review-report.md), initial implementation. Triggering findings and prior authoritative result: N/A. Classification: Initial Baseline.
- Current result: [implementation-handoff.md](implementation-handoff.md) and source through 1e40559254 on 37759a4616. SR-017, ARCH-REV-005; CRR, API-REV and DR: N/A.
- Why: record one complete baseline after the design revisions and rebase, including earlier steps 1–3. UC-001…014 / REQ-001…016 and UC-015…018 / REQ-017…022; AC-034's external manager definition is not in this checkout.
- Delta: status contracts and Team root; GraphQL stop and selection changes; live member fencing and stopped writer; explicit Settings/agent permissions in Team and standalone lanes; delegated ownership/status/choices, native/MCP bindings and journal. Shared Team draft, copy-by-copy confirmation, scope locks, reset, desktop/phone Settings, demo, locales and docs.
- Checks: see IMP-01…50 and [evidence](evidence/implementation/sr017/IMP-results.md). Repaired identical-save, live Idle and invalid-target regressions; scoped unit/integration, static and render checks passed. Typecheck gates pass against existing test debt; server debt reduced.
- Next: **Code Review**, Large / High confirmed. Inspect concurrent activation, shutdown and write failures, exact delegation and copy confirmation. Integrated API, browser/phone, live tools and manager checks remain downstream. No delivery action.

### IR-002 — Report interrupted work even on stop failure and correct Settings behavior

- Trigger: /code_reviewer [CRR-001](code-review-report.md), round 1 [record](code-review-revision-record.md), CR-001…CR-012. Local Fix. Prior: IR-001 source 1e40559254, evidence 7a759d4a1f, review Fail. Current: [implementation-handoff.md](implementation-handoff.md) and source through 33757900d1, ready for independent re-review. SR-017 / ARCH-REV-005 / CRR-001. API-REV and DR: N/A.
- Why and scope: no intended behavior or design change. UC-002…010, 012, 014, 017. CR-001: Team and standalone shutdown report accepted fences, not refused attempts. A failed finish or end record keeps interruption evidence. Member stops account for the interrupt before releasing. Added failure/throw, partial-fence and both-adapter tests. CR-010…012: corrected the required registration list, removed unused symbols and corrected comments.
- CR-002…009: desktop and phone share a comparison for own unsaved changes; per-subject pending stops; shared modal keyboard handling; remote Teams retain their plain badge; last-turn failures affect display only; Team notice names the Team. Reduced motion respected. Store owns confirmation and draft planning for views.
- Evidence: [IR-002](evidence/implementation/ir002/IMP-results.md) and Checks Run. Remaining risk: full architecture has the base failure FU-729-15, already sent by Solution Designer. Connected UI, real providers, integration with the latest target, AC-034 and the executable work in IR-001 remain downstream.
- Route: Large / High confirmed; Code Reviewer for CRR-001 fixes. No merge or release.
