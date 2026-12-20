# Implementation handoff · autobyteus-140 · Task 98 Round 30

## Test Impact Plan · before code

Basis: [approved requirements](requirements-doc.md) SR-001, [design](design-spec.md) SR-002, [investigation E1–14](investigation-notes.md), [ARCH-REV-001](design-review-report.md) at f82577beb1. S = autobyteus-server-ts; base b05034e857. [SD-01](evidence/SD-01-measure.log) is a trial; validate this commit with the required builds, not the unbuilt app.

Read TEST-CATALOG.md and enumerated with `pnpm test-catalog:files node-access agent-tools app-config app-pages app-runtime server-lifecycle migrations projects remote-collaboration others build-release`. Searched across tests, including gated suites and fixtures, for fastify-runtime-config, SERVER_ROUTE_PARAM_MAX_LENGTH, maxParamLength, CredentialProxyLocalServerRoutes, and the four builder/listener module names. No other old-path consumer. No route, threshold, behavior or input changes; keep every assertion and test in its current group. No new or obsolete cases.

| Scope | Choice and coverage |
| --- | --- |
| UC-001 / AC-001 | Check git rename and old paths, direction, one definition and exports; cycle check on the committed tree. |
| UC-002 / AC-002 | Compare base and candidate JS (moved module byte-identical; only four specifiers elsewhere), exact test/source edits, declaration emit including local constructor type. This tests that all four real constructors still pass 4096 without adding a route just for testing. |
| AC-003 / app-config, app-pages, app-runtime | Update **only** the 11 E5 imports. Run the 8 REST unit files (configuration, execution resources, backend prefix, settings, owner actions, computers, phone, pages), mount transport, REST/WS and Brief Studio import integrations. Keep standalone server integration and host delegation/lifecycle units. Build Brief Studio and server first for real package and worker loading. |
| AC-003 / node-access | Keep credential-proxy-host, credential-proxy-git-smart-http, provider-relay and provider-relay-peer integrations: local listener, loopback upstreams, pass handling and refusals. |
| AC-003 / server-lifecycle, migrations | Keep studio-application-profile-order, studio-file-watch-exit, studio-preclose-order, server-runtime-app-data-migration-gate: Studio entry point and mock, startup and close order. |
| agent-tools / app-runtime | Also keep studio-agent-tools-listener.integration: exercise real Studio and separate MCP listener startup and close. |
| others (always), build-release | Rerun tests/architecture since a source file moves (including composition and import checks), both TS gates, catalog, licensing, artifact and secret checks. API/E2E owns remaining once-per-ticket guards. No new build input (DEC-004). |
| Cross-feature rule 9 and other search hits | Considered projects and remote-collaboration startup; no ordering, migration or builder signature change. Project and Codex fixtures access the unchanged studio module; Grok spies on requireBaseUrl, not the router. No runtime offer or launch change. Claude and context-file references are comments. No new gate, permission, shared harness, runtime or tool-exposure behavior. No unrelated full suites, live CLI/provider, UI, device, stored-data or packaging work. |

Clean, isolated loopback and scratch data only, one heavy job at a time. No production node, real data or release.
