# Coverage investigation · autobyteus-132 / Task 98 Round 26
2026-12-20 · Small / Low · d82f742a4e → 4023b9a12c → review 5495b4109e. S = autobyteus-server-ts.

## Independent Group Pick
Recorded before opening the implementation handoff. Root AGENTS.md, TESTING.md (new conversation-order requirement and icon check), S/AGENTS.md and TEST-CATALOG.md. Reviewed requirements, design, diff and E13. Searched across layers including gated tests for the three paths, gateway, ownership, producer and availability types, methods and refusal codes. Ran pnpm test-catalog:files for the groups below. No required runtime input, tool list, display or status change.
- **app-runtime**: keep E13 engine-facing and orchestration cases: gateway, worker invoker, ownership service (canonical vs lookup, unattached producer and Team identity), availability, journal recovery, removed-app reconciliation. Keep Brief Studio agent-tool MCP (shipped handler, two Team bindings, revocation) and imported package (GraphQL, REST, WS, rejection). Test runtime is a helper. Other callers of requireApplicationActive outside this gateway use the unchanged service, not the new input.
- **agent-tools / autobyteus-runtime / mcp-and-tool-lists**: keep E13 MCP routes (applications, lane drain, exact revocation), session service and native tool. Only the two gateway stubs require narrowing; no assertion removed. No change to generic MCP, tool exposure, runtime setup or tool list updates.
- **run-history / teams**: keep E13 application-owned Studio model config and related Studio service and Team model save for the other reader member. No change to model or membership behavior.
- **app-sdks / others**: Brief Studio build; SDK import requires fresh clone (DEC-004); framework, graph, declaration and byte checks, baseline gates, conversation-order and web guards. No SDK, UI or icon edit. Remaining groups do not use the affected input; no routing, storage, schema or client changes.
- Keep existing permanent coverage per DEC-003. The unavailable code is also returned on a closed lane. To distinguish admission from application state, exercise a still-open gateway with real availability and ownership services through quarantine, reentry and recovery in a scratch-only probe.

## Union and execution plan
Approved SR-001, design SR-002, E1–17, ARCH-REV-001, SR-003 (AR-001 list clarified), IR-001, CRR-001. Same eight groups; retain platform lifecycle and tracked-imports from implementation as well. No behavioral supplement, earlier API failure or merge. No legacy or persistence transition. Do not count SD-01 or architecture's trial. Check the prepared bundle that the prototype lacked. Reuse unchanged product outputs per shared policy; validate exact E13 path union.
Root and S manifests, integration prerequisites and suite setup: test-owned Fastify inject for MCP, built worker and package, ephemeral loopback port for hosted GraphQL/REST/WS. env -i, scratch HOME and TMPDIR, offline Corepack, private network namespace with only loopback, one worker. No live model or external account needed. Retain filtered evidence, remove scratch files after teardown.
| ID | Trace | Plan |
|---|---|---|
| API-01 | UC-001–003 REQ-001–004 AC-001–004 | Review IMP-01–11, compare source and prebuilt outputs, clean clone, negative controls and test inventory. |
| API-02 | UC-002/003 REQ-002–004 AC-003 | E13 rows 1, 2 and 13 as specified. Check apps, Team producers, session liveness and revocation, package event projection, refusal. |
| API-03 | UC-002/003 REQ-002/003 AC-002/003 | Node on compiled gateway and both services, isolated binding and worker doubles. Assert inactive gate precedes lookup, activation resumes dispatch, termination ends ownership and tool access. |
| API-04 | UC-001 REQ-001/004 AC-001/003 | Committed ticket graph, web localization guard and audit; reuse web boundary from conversation-order. |
