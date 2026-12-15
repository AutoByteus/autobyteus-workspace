# Coverage investigation · autobyteus-121 · Task 98 Round 22
2026-12-15. Small / Low, reviewed by standing DEC-005. Approved SR-001 and design SR-002, E1–11 and solution handoff/history. ARCH-REV-001, IR-001, CRR-001 and respective reports/revision records: no findings. SD-00/01 feasibility only. Base f291892fae → 0845c925f4 test → 43747887be type → 7e97338e45 review. No merge; git diff --name-only 43747887be HEAD outside this ticket empty. Reuse final implementation results and the explicit before control.

## Independent Group Pick
Process note: the handoff plan was visible before this written pick. To cross-check scope I traced the raw diff, searched source and tests (including gated suites), checked TEST-CATALOG.md and ran pnpm test-catalog:files collaboration orgs teams others. Union below adds a resolver identity check, two built-server journeys and a boundary check not in implementation.

- **collaboration:** keep org-handoff-compilation (new in IR-001; real class, exact rule and owner diagnostic), collaboration-launch-configuration-resolver (placement), org-owned-team-local-agent (real provider, nested endpoints), definition-admission-service and org-local-roundtrip (validation/ownership). Keep collaboration-contract-stories §5.3 O0–O9 for a delegated Team's inherited Org rule and delivery. Standalone and user Team sections have no Org.
- **orgs:** keep membership/org-follows-definition, agent-org-container-lifecycle, org-container-messaging and org-delegated-run-messaging for plans, rule filtering and addresses. Add execution of existing E2E org-follows-definition: saves through GraphQL and checks actual rules as a Team member disappears and returns. Scoped history, publication and provider-specific tests exercise no changed type or behavior.
- **teams:** mounted Teams covered through these cases. No change to flat Team type, compiler logic, standalone Team or runtime.
- **others:** tracked imports, projects-boundaries (scans imports under agent-collaboration), cycle, web guards and cheap gates. No build input, workflow, contract package or GraphQL operation change; IMP-07 already covers clean server typecheck. No other broad or fresh-start trigger. No shared harness or test helper edits.
- All other groups unaffected: only an erased internal type and a direct unit test changed. No UI, shell, tool registration, protocol, data, storage, permissions, runtime, node or provider change. No need for real inference. No test imports either removed export. The only other topology test import is the launch configuration test. No obsolete expectation or further durable gap.

## Cases
S = autobyteus-server-ts. Root AGENTS.md, TESTING.md (selection, isolation, scripted AGY and gates), S/AGENTS.md, S/vitest.config.ts, root/S package scripts and E2E headers; no nearer testing guide. Reuse IMP-04 prepared build. One worker, one job, env -i, scratch HOME/TMPDIR and receipt directories, offline pinned Corepack and private loopback. Harness starts its own nodes and disposable test data; no user nodes, keys, vault or real data. Record summaries and remove scratch fixtures after teardown.

| ID | Trace | Plan |
|---|---|---|
| API-01 | UC-001–003 REQ-001–005 AC-001–004 | Reuse IMP-02/04/05/06/07/08/09a–c/10/11. Confirm source scope, callers, no reverse import, test-first control, emit and baselines. |
| API-02 | UC-002/003 REQ-002 AC-002 | Temporary built Node probe through actual resolver, endpoint catalog and compiler. Strict object and array identity is not directly asserted by the unit fixture. No permanent duplicate needed for an unchanged resolver. |
| API-03 | UC-002/003 REQ-002 AC-002/004 | Scripted gated org-follows-definition, all six ordered cases; inspect rules on save and recovery. |
| API-04 | UC-002/003 REQ-002 AC-002/004 | Scripted gated collaboration-contract-stories, only §5.3. Require all ten direct steps, including O6. |
| API-05 | UC-001 REQ-001/004/005 AC-001/004 | Review-tip ticket graph, projects-boundaries and three web guards. |
