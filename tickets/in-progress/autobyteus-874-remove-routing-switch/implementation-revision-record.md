# Implementation revision record — autobyteus-874 round 2
## Revision index
| Revision | Trigger | Classification | Related | Result |
|---|---|---|---|---|
| IR-001 | Solution Designer, solution-handoff.md; FU-001 and baseline FU-003 | Initial baseline, Small / Low | SR-007 to SR-010; ARCH-REV, CRR, API-REV, DR N/A | Direct API/E2E |
| IR-002 | Solution Designer, founder-approved part 2 (solution-handoff.md, design-spec.md Part 2) | Scope addition, Small / Low | SR-011, SR-012; API-REV-001 checkpoint, ARCH-REV, CRR, DR and findings N/A | Direct API/E2E, resume both parts |

## IR-001 — preserve the Model Router run across repeated edits
- Prior result N/A. Approved single-run behavior only. P-2 reproduced 6 failures, including the founder's native Claude → Codex medium → Codex xhigh. The on/off switch stays; no UI changes.
- 8a7df47ce4, SR-008: separate autobyteus-80 baseline correction, FU-003 (the two existing owner Stop callers missing in the application framework boundary test). Confirmed rejection of an unexpected file in the same folder.
- 7f8b41480b, UC-1…8, REQ-1…5, AC-1…7: structured refusal codes, current run metadata and pending re-edit, one logged replacement path, retry on transient switch or release failure. Updated contract and module docs, real commit/selection tests and affected fixtures. SR-009 confirmed scope, no behavior delta.
- Current result: implementation complete, lightweight self-review passed. IMP-01…16 in implementation-handoff.md and evidence/: 279 distinct server cases after the two changed suites were rerun, 8 Team cases, 85 conversation-order cases, build, both type gates, guards and cycle review. No unresolved implementation finding. Isolated Settings/Talk and built-server checks, updated fixtures and independent coverage remain with API/E2E. No merge or release performed by Implementation.
- SR-010 handoff amendment (2026-12-18): REQ-6 / AC-8 / D-5 require a post-merge release by Delivery, planned as the next beta under RELEASE.md. Earlier no-release limit superseded. No product, classification or check delta.

## IR-002 — turn on Model Routing before choosing its model
- 2026-12-18. Prior IR-001 complete; API-REV-001 paused mid-validation for the founder's additional scope, no new defect. SR-011 + SR-012 (REQ-7…9, UC-9…13, AC-9…13 including 9a). Retain the single-run work, API checkpoint and SR-010 release requirement.
- 49c13cb66d changes the default reason in model-routing-settings, the server description, and ModelRoutingManager, Setup and Decisions, including the time-limit gate. Updated en/zh-CN, four documents and both unit suites. No new fields, migration or change to effective routing.
- All eight combinations including invalid values preserve effective behavior (IMP-17/18). Implementation-level checks and rendered evidence in implementation-handoff.md IR-002. Isolated upgrade, restart and full-app checks remain downstream. Small / Low: direct API/E2E with both parts in scope. Delivery owns the one beta after integration.
