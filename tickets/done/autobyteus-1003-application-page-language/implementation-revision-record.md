# Implementation Revision Record

## Revision Index

| Revision ID | Triggering role / report / round | Finding IDs | Classification | Related revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, design-review-report.md, R1 Pass | N/A (AR-001 addressed in passing) | Initial Baseline | SR-001, ARCH-REV-001; CRR, API-REV, DR N/A | Ready for independent source review |

## Revision Entries

### IR-001 — Host language at first render and on change

- Prior: N/A. Current: implementation complete, Medium / High → Code Review. Initial delivery against SR-001 / ARCH-REV-001. No review rework trigger.
- REQ-001 through REQ-006, UC-001 through UC-006. Merged SDK 0.10.0 from origin/personal (cdfa8e2b61), then implemented in 84216a852a. Ticket-only 83abd264ac normalizes blank patch context, leaving the applied prototype identical.
- SDK contracts: separate v4 language event, strict payload and shared envelope construction. Frontend SDK: provider source before ready, browser value if not told, current/onChange in the public context, launch filtering and disposal. Web: ApplicationIframeHost posts before bootstrap and on switches without reloading. AR-001: assert both posts in order, keep the bootstrap failure test on the second post. Tests and five developer/reference documents updated.
- Implementation checks (implementation-handoff.md IMP-01–14): 34 contract tests, 120 SDK tests plus declarations, 58 Nuxt tests, 37 application architecture tests. Clean web and worktree server type gates passed at their test baselines with zero production errors. Guards, cycle checks and catalog passed. Chromium sandbox preview: earlier SDK starts; current build starts in Chinese and switches to English, preserving the draft. Guide example compiled.
- Remaining: independent review, broader executable validation, built-node, desktop and paired-phone journeys, fresh packaging checks. The SDK controls remain in English (FU-001). No release in scope.
