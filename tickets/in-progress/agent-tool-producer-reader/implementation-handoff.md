# Implementation handoff · autobyteus-132 · Task 98 Round 26

## Test Impact Plan · before editing

S = §autobyteus-server-ts§. Read [requirements](requirements-doc.md), [design](design-spec.md), [investigation E1–E17](investigation-notes.md), [solution history](solution-revision-record.md), [solution handoff](solution-handoff.md), [architecture review](design-review-report.md) and its [record](architecture-review-revision-record.md). The trial [SD-01](evidence/SD-01-measure.log) is context, not proof on the implementation commit. Reviewed the root/S instructions, DESIGN.md, TESTING.md and TEST-CATALOG.md.

- Scope: only the route, gateway and ownership service types and two excess mock properties. No added constructor option, changed tool list, RPC operation, runtime check or protocol. §pnpm test-catalog:files§ for app-runtime, agent-tools, mcp-and-tool-lists, autobyteus-runtime, teams, run-history, app-sdks and others; searched all S tests including gated paths for the changed filenames, types, ownership and availability calls, stale/unavailable failures. No external consumer outside S found for the moved signature.
- **AC-001/002 (UC-001–003):** committed cycle measurement, dependency and exact diff check, TS declaration and ES-module output, virtual old-vs-new reader, signature and negative controls. Check the compiler at platform assignment sites. **AC-004:** new SDK type import triggers Rule 12: no-local clone, frozen install alone, server typecheck and build, web typecheck. No SDK code changes.
- **AC-003 / AR-001:** SR-003 at §0b59fc1ac8§ defines the following 13 files under §S/tests§. Rows 1–7 name source paths; 8 completes the unit folder; 9 completes SD-01; 10–13 cover the remaining review cases. Keep assertions unchanged. Update just the unused §hasLiveRunOwnership§ stub in 1 and 6 (DEC-003). No new durable tests: behavior is already pinned and JS must not change.

| # | File | Boundary | Execution owner |
|---|---|---|---|
| 1 | §integration/agent-tools/mcp/application-agent-tools-mcp-routes.integration.test.ts§ | exact app isolation and session liveness (stub update) | API/E2E |
| 2 | §integration/application-backend/brief-studio-agent-tool-mcp.integration.test.ts§ | real Team producer and packaged tool | API/E2E |
| 3 | §integration/run-history/application-owned-studio-run-model-config.integration.test.ts§ | Studio ownership and failed startup recovery | Implementation |
| 4 | §unit/agent-execution/backends/autobyteus/application-agent-tools/application-agent-tool.test.ts§ | native caller and tool refusal | Implementation |
| 5 | §unit/agent-tools/mcp/agent-tool-mcp-session-service.test.ts§ | MCP session caller | Implementation |
| 6 | §unit/application-agent-tools/application-agent-tool-gateway.test.ts§ | stale route, payload and dispatch ordering (stub update) | Implementation |
| 7 | §unit/application-orchestration/application-run-ownership-service.test.ts§ | both ownership operations, agent and Team | Implementation |
| 8 | §unit/application-agent-tools/application-agent-tool-worker-invoker.test.ts§ | worker invocation failure | Implementation |
| 9 | §architecture/others/application-framework-boundaries.test.ts§ | framework and Studio port boundary | Implementation |
| 10 | §integration/application-platform/application-removed-never-opened-reconciliation.integration.test.ts§ | availability reconciliation | Implementation |
| 11 | §unit/application-orchestration/application-availability-service.test.ts§ | inactive application gate | Implementation |
| 12 | §unit/application-orchestration/application-execution-event-journal-recovery.test.ts§ | journal recovery | Implementation |
| 13 | §integration/application-backend/brief-studio-imported-package.integration.test.ts§ | imported bundle, GraphQL and REST/WS | API/E2E |

- Implementation covers unit, architecture and narrow non-API integrations, plus §tracked-imports§, §studio-run-model-config-service§, §team-run-model-selection-save§ and §application-platform-lifecycle§ for the retained ownership path. Prepare both server worker and Brief Studio. Per role boundaries, the MCP route requests in 1–2 and live GraphQL/REST/WS in 13 are reserved for API/E2E, not waived. Typecheck both changed stubs here. API/E2E owns independent broader coverage and once-per-ticket web guards.
- Unaffected: other users of the availability service or lifecycle have no changed signature or input. Helpers exercising only unchanged methods need no rewrite. No client, exposure list, storage, credential, tool registration, migration, web UI, shared setup or live provider changes. Other catalog groups are outside these flows. Check transitive conversation-order reachability; no full suites or release activity.
