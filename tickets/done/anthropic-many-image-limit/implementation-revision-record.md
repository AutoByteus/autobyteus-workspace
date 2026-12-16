# Implementation Revision Record — autobyteus-127

## Revision Index

| Revision ID | Trigger / report | Finding IDs | Classification | Related revisions | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, design-review-report.md, round 2 Pass | N/A | Initial Baseline | SR-004, ARCH-REV-002; CRR/API-REV/DR N/A | Ready for Code Review |
| IR-002 | Code Reviewer, code-review-report.md, round 1 | CR-001 | Local Fix | SR-004, ARCH-REV-002, CRR-001; API-REV/DR N/A | Ready for Targeted Delta Review |
| IR-003 | Code Reviewer, code-review-report.md, failure-origin round 3 | CR-002 / API-F01 | Local Fix | SR-004/005, ARCH-REV-002, CRR-003, API-REV-001, DR N/A | Ready for Targeted Delta Review |

## IR-001 — Claude outbound image preparation

- Prior: N/A. Current: initial implementation ready for independent review, Medium / High unchanged. No triggering rework; design wording AR-004 already fixed by Solution Designer.
- Basis: SR-004 and ARCH-REV-002, REQ-001..011, UC-001..013. Authoritative evidence map: `implementation-handoff.md`.
- Baseline: failing sanitizer reproduction then Claude limits, model facts to both outbound paths, leaf image-fit worker and bounded LRU, data URI rendering. Last code commit f5819f7748 removes the test-only canonicalMessages field (DESIGN.md rule 11). Source in `autobyteus-ts/src/{llm,agent}`, manifest + lock, corresponding tests, docs and glossary. No persisted or provider protocol shape change, automatic compaction or release.
- Local proof: red on original outbound path; green sanitizer, mock SDK replay/summary, deterministic reductions, refusal, worker recovery, bounded cache and neighbouring flows. Production server deploy on Linux arm64: cold 12 MP JPEG around 1.45s, cached history below 50ms added, no native add-on in the new dependency closure (IMP-09). Follow the handoff for gate results, including corrected fixture and install issues.
- Next: Code Review. Real provider, live restored Continue, kept-thinking binding, server runtime switch, platform/fresh-start proof and independent validation remain downstream. Limits/risks R-001..006 and FU-001..003 unchanged.

## IR-002 — Remove unused omission details

- Trigger: Code Reviewer, `code-review-report.md` and `code-review-revision-record.md`, CRR-001 round 1 (c1f45ab961), CR-001. Prior: Fail — Local Fix. Current: implementation rechecked, ready for Code Reviewer’s Targeted Delta Review. SR-004 / ARCH-REV-002; API-REV and DR N/A. Medium / High unchanged.
- 0e43ee51ba: `autobyteus-ts/src/llm/utils/image-fit/{image-fit-worker,image-fitter}.ts` return only `{ ok: false }` for refusal; no production reader for `reason`. `llm/utils/media-input-sanitizer.ts` emits strings instead of diagnostic objects, and `agent/llm-request-assembler.ts` logs them. DESIGN.md rule 11, Principles 3 and 17. See `implementation-handoff.md` for Solution Designer sync of the fit-result and prepare rows.
- Preserved REQ-006/008/011 (UC-008/011/013): same omissions and warning text. Fitter, sanitizer and assembler tests now exercise these results without test-only fields, including exact log text and count.
- Checks: IMP-20..25, 39 tests passed in 5 suites, scoped types/unused clean, core build, importer typechecks, catalog, licensing, hygiene and ticket module cycles passed. No live or broader validation here; remaining API/E2E scope and R-001..006 unchanged.

## IR-003 — Keep the Node worker URL out of Vite's inline worker transform

- Trigger: Code Reviewer, `code-review-report.md` and `code-review-revision-record.md`, CRR-003 (e5cc76c864) after API-REV-001 (`api-e2e-execution-coverage-report.md`), API-03/03V, API-F01. Prior: CRR-002 Pass (CR-001 resolved), then CRR-003 Fail — Local Fix CR-002. Current: implementation rechecked, ready for Code Reviewer’s Targeted Delta Review. SR-004/005 / ARCH-REV-002 / DR N/A. Medium / High unchanged.
- e2c3b93e87: `autobyteus-ts/src/llm/utils/image-fit/image-fitter.ts` resolves the same .ts/.js sibling URL in a local variable before constructing the worker. Prevents Vite rejecting the module at collection. No test, server or build changes (AC-009/010, REQ-007..009).
- IMP-26 reproduced rejection on source and dist. IMP-27..37: rebuilt core/server, Vite transform clean on both, 85 passed in the unchanged conversation-order harness, 27 core tests passed, deployed worker probe passed on Node 22/24 with no native binary in the image dependencies, scoped types, importer and project gates passed. See `implementation-handoff.md` for evidence.
- API/E2E still owns the TESTING.md selection rule for this stage gap, API-03 reassessment and pending API-05..10. No live or broader validation here. FU-004/005 remain unrelated base failures. R-001..006 unchanged.
