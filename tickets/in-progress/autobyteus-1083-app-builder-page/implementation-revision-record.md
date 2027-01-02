# Implementation revision record — autobyteus-1083

## Revision Index

| Revision | Trigger | Findings | Classification | Related | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture review round 2 | N/A (initial) | Initial Baseline | SR-003, SR-005, ARCH-REV-002 | Ready for independent source review |
| IR-002 | Code review round 1, CRR-001 | CR-001–006 | Local Fix | IR-001, SR-003, SR-005, ARCH-REV-002 | Re-review put on hold for SR-006 |
| IR-003 | Architecture review round 4, SR-006–009 | DR-006 (resolved), CR-001–006 included | Revised approved behavior and local fixes | IR-002, ARCH-REV-004, CRR-001 | Ready for combined source re-review |
| IR-004 | Code review round 2, CRR-002 | CR-007 | Local Fix | IR-003, SR-006–009, ARCH-REV-004 | Ready for independent source re-review |
| IR-005 | Failure-origin review CRR-004, API-REV-001 | CR-008, CR-009 | Local Fix | IR-004, CRR-003, SR-010, ARCH-REV-004 | Ready for independent source re-review |

## Revision Entries

### IR-001 — App Builder page and direct app entry

- Trigger: architecture_reviewer, design-review-report.md (ARCH-REV-002); initial implementation, not rework. Prior result and triggering findings: N/A. Current authoritative source **88eba14167** against 6db0e7a26c; implementation-handoff.md is the current map. CRR, API-REV and delivery revisions: N/A.
- Why: implement approved SR-003, design SR-005 (UC-001–015, AC-001–020). Page-specific histories without migration; shared frame, project-matched installed list, new/continuing composer, delegated activity and deletion; direct entry from page, card or conversation, settings and live refresh.
- Areas: server builder-pages, run provisioning/history, GraphQL and application feed; web stores, builder, layout, conversation, Applications, phone and localization; types, tests, catalog and project docs. Applied architecture notes DR-003 (highest numbered open part with root) and DR-005 (reuse existing feeds, trees and opening boundary).
- Checks: IMP-01–05, 96 server and 607 web tests, generated schema comparison and both type gates, zero new reciprocal pairs, component preview and offline agent package contract passed. Evidence and limits in implementation-handoff.md.
- Result: Large / High confirmed. Code Reviewer next, not direct API/E2E. Pending isolated real apps including DS-001b and DS-006, integrated UI, server restart, install notification latency and other independent executable checks. No merge or release.

### IR-002 — Direct builder switches, menu following and independently loadable GraphQL inputs

- Trigger: code_reviewer, code-review-report.md round 1 and code-review-revision-record.md CRR-001, findings CR-001 through CR-006. Local Fix. Prior IR-001 88eba14167 failed source review. Rework source **343db5aa21** on b1e1878230, no base merge.
- Unchanged basis: SR-003 and SR-005, ARCH-REV-002. API-REV and delivery revisions N/A. No data transition or contract shape change.
- UC-001/003/009, AC-018: the incoming builder now takes over the panel and selects its tab on mount after the old one releases it. UC-015, AC-019: follow the path and builder run, not the full URL. Added NuxtPage and menu tests. Updated AppLeftPanel.navigation's one-list assumption.
- UC-005/009: registration and field metadata move to the GraphQL builder-page module, imported by both start types and history. Added projectFolder descriptions, regenerated web types, updated platform test double. UC-004/008, AC-017: English/Chinese Open terminology and guard assertions, Settings selectors, docs and comments.
- IMP-06–09 in implementation-handoff.md: focused failures reproduced then passed. The wider unit pass also found the missing squares-plus icon; regenerated the offline bundle. Last result by path: 6,362 server passes, 5,116 Nuxt, 558 Electron, 11 skips, one failure reproduced on base (FU-004). Generated schema, baseline type checks and module checks passed. Existing external limitations in the handoff remain, notably real DS-001b/006, mixed-file startup, actual desktop window, phone and demo. autobyteus-agents main is ready; nothing to merge there.
- Result: Large / High confirmed. Return to Code Reviewer for independent source review, not direct API/E2E.

### IR-003 — Builder row disclosure, instant folds and Improve

- Trigger: architecture_reviewer, design-review-report.md round 4, ARCH-REV-004 on SR-006/007 (DR-003/005/006 resolved); solution_designer SR-008 and SR-009. Prior IR-002 re-review paused by user, no new review result. CRR-001 CR-001–006 still included. API-REV and delivery DR: N/A.
- Why: revised approval after the user tried the menu, plus updated wording. UC-001/002/005/009/013; REQ-002/018/019; DEC-007/015/016; AC-021–024. The N+1-only selector missed Vue removal order and a same-route selection does not itself close the menu. Both implementation findings clarified with the designer and resolved in SR-009 without changing requirements.
- Delta **13b9418378** on ad24a755b4: BuilderWorkRows, scoped builderRows.css, per-page in-memory disclosure in builderRunListStore, AppBuilderMain and English/Chinese message keys, both component specs and W/docs/agent_builder.md. No change to shared trees or to the server.
- IMP-10–13: 37 passing tests in eight Nuxt files; Chrome with real components and controlled data, including negative controls; 818 frames / 37 actions, no movement on folds or unfolds, genuine completions fade. See implementation-handoff.md for commands, gates and limits.
- Result: Large / High, return IR-002 + IR-003 to Code Reviewer. Still need isolated real-app validation, including DS-001b/006, integrated keyboard and drawer checks.

### IR-004 — Keep a folded conversation in sight on Back

- Trigger: code_reviewer, code-review-report.md round 2 / code-review-revision-record.md CRR-002. Prior result Fail (IR-002 + IR-003); CR-001–006 resolved, CR-007 Medium Local Fix. SR-006–009, ARCH-REV-004, DS-008 clarified in design-spec.md. API-REV and delivery DR: N/A.
- UC-005/009/015, REQ-017, AC-019/024. IR-003 could leave a marked member in the DOM with no layout box, or remove it when only the team folded. The first conversation was not necessarily the open one.
- **7584353503**, W/composables/layout/useOpenNavRowInSight.ts and W/composables/__tests__/web-shell/useOpenNavRowInSight.spec.ts: use the deepest visible marked row, otherwise the open conversation by run ID, then the first row. Selection, disclosure and shared components unchanged.
- IMP-14–16: both failures reproduced, 22 tests passed; the actual menu in isolated Chrome passed 15 checks. Full desktop, live work and durable motion probe still for API/E2E. Result: ready for independent source re-review, Large / High confirmed.

### IR-005 — Show refused apps at their links and refresh the full owner card

- Trigger: code_reviewer, code-review-report.md and code-review-revision-record.md, failure origin CRR-004. Prior IR-004 passed source review CRR-003; API-REV-001 failed at 85.0% (api-e2e-execution-coverage-report.md, API-05F/05M). CR-008 High, CR-009 Medium, both implementation Local Fixes. Approved SR-003/006/008, design SR-005–010, ARCH-REV-002/004. Solution Designer clarified SR-010 without another architecture review; delivery DR: N/A.
- Why: UC-004/008/010/014, REQ-005/008/016, AC-009/014–016. The first message link to a refused app exposed a missing reason, also after a bad reload; the new catalog event left stale actions and listing data in owner windows.
- Delta **91add45702** on 6ae3a48d65: W/components/applications/ApplicationShell, W/stores/applicationStore, W/composables/mobile/useMobileApplicationOpening and W/components/mobile/applications/MobileApplicationHost distinguish refused and absent, keep the latest catalog and retry after repair. W/stores/runningApplicationsStore exposes the node and revision; W/stores/applicationsPageStore refreshes owner data only during the visit. Four specs and W/docs/applications.md. No server, schema, persistence, lifecycle action or package change.
- IMP-17–19: 241 tests across 25 files, controlled Chrome checks (including an actual devtools action proxy issue caught and fixed), type and repository gates; details and evidence in implementation-handoff.md. Result: ready for independent source review, Large / High. No API pass claimed. First recheck API-05F/M; paired phone, DONE → Ready, desktop and production demo still required per DEC-017.
