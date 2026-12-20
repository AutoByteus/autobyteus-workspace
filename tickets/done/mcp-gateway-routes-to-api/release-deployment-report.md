# Delivery · autobyteus-139 · Task 98 Round 29

Small / Low direct with standing reviews per DEC-006. RELEASE.md on origin/personal f0f2cec371, last revised a8485b2853. No deviations.

## Base refresh and rerun plan

Verified product 2e85f5cc27, review 4440917655, handoff a55513a1f8 (no later non-ticket delta before integration). Fetched 74 incoming commits since fc9a8c2d01. Merged origin/personal f0f2cec371 into the ticket with git merge --no-edit origin/personal at b8fdb85b6e. Verified both parents before checks. evidence/DR-001-sets.log lists own 44 paths including records, incoming 265, both empty. No conflicts or behavior decisions. Final delta vs target: same seven non-ticket files. Commands, gate results and test excerpts in evidence/DR-001-integration.log.

1. Strict pnpm check:module-cycles on b8fdb85b6e vs target/base origin/personal f0f2cec371, licensing, artifact hygiene, catalog (3664 files) and secret scan passed. Both typechecks passed with zero production errors. Server test diagnostics match the incoming smaller baseline 845/274 (was 848/275; incoming ACP tests only), web 85/35, cross-package zero. Nuxt duplicate import warnings nonblocking. No contract or web GraphQL changes.
2. No overlapping path or conflict case.
3. Incoming agent-tools/mcp host constructs shared session/dispatcher state during Studio startup. Ran pnpm -C autobyteus-server-ts test:integration:prepare on the merge. Verified declarations, registration, old files absent and four emitted JS hashes equal API-01. Reran the three IMP-07 real Studio composition files and IMP-08 HTTP contract and listener integration: 9/9 including main gateway vs loopback Agent Tools listener and shutdown. Reran API-02 on source and built Studio 6/6, API-03 selected Host/Origin checks 2/2 and API-04 exact scratch probe 1/1. All 18 passed, one worker, private loopback. Nine unselected cases in API-03 and four filtered repeats in API-04 not counted.
4. No incoming test directly exercises the moved endpoint, helpers, or registration change. Incoming runtime tests share general server boot but exercise other endpoints or the separate Agent Tools host. Verified the combined registration and lifecycle in step 3 rather than rerunning unrelated launches.
5. Vitest config adds only a guard conditional on RUN_GROK_VERSIONS_E2E=1, absent here. Incoming helpers and fixtures for Grok/session stubs not used by retained tests. Web package version only, no dependency, setup, schema or migration change. No ticket change to runtime offers or agent launching. No live CLI validation or new clean clone required (DEC-004).
6. No shared lists extended. Retain the other 31 IMP-07 cases (isolated routes, Host gate and mocked Studio startup), 13 IMP-08 route permission checks, path review IMP-09/09b and API-05 web checks. No change to those exercised paths from the incoming commits. NAS-80 still absent from server tests; no new architecture suite run claimed.

## Verification from evidence — Pass in scope

Checked Cases and Acceptance-Criteria Proof in api-e2e-execution-coverage-report.md against the diff, implementation handoff, evidence/ and refreshed results:

- AC-001: API-01 and IMP-06 show R093 routes and R081 HTTP helpers, both old paths absent. Rechecked no reverse api or api/mcp reference in mcp-gateway. Module guide updated. API-05 and integrated strict graph remove api ↔ mcp-gateway at depth 1 only, 79→78; depths 2/3 remain 221/255. No new pairs.
- AC-002: IMP-05 matches all four ESNext diffs against SD-02. Routes change imports only. HTTP helpers now read the header through access. The two function bodies moved unchanged; extractBearerToken and McpGatewayAccessDecision are private. Studio changes one specifier. IMP-04 and integrated build emit cleanly. API-04 and integrated probe: OPTIONS 204, GET SSE 200, incompatible Accept 406, DELETE/PUT 405 with Allow, invalid version 400, unsupported media 415, malformed JSON 400, then tools/list 200.
- AC-003: IMP-10/11 at original baseline; IMP-07 all six E9 files 35/35, IMP-08 18/18 related. API-02 six cases including refused owner/missing/wrong tokens, SDK listing and built transport. Both original and integrated redirect evidence show tools/call on /mcp-new, zero other-origin contact, no dummy or canary in output. API-03 selected Host/Origin refusals passed. API-05 web guards and localization audit passed; Node module-type warning only.
- IMP-09 architecture remains red outside scope: 85 passed, one missing NAS-80 scenario name. IMP-09b compares identical assertion at f98d4dc4cd and unchanged scan inputs through fc9a8c2d01. CRR-001 confirms existing ownership (827 B).
- API-REV-001 98.33% (100/100/100/95/100/N-A/95) sufficient. Linux arm64 with real SDK, HTTP, stdio and local MCP fixtures, scratch identity and DB, some injected requests. No external provider or browser claim. Header matrix supplemental only. No broader validation needed, accepted unverified risk or user step. Relay FU-001 untouched sibling dead code and FU-002 duplicated HTTP helpers including differing repeated-header handling.

## Strict graph warning dispositions

Depth 2 grows 242→243 and depth 3 grows 275→276. At each depth only api/mcp joins. The three api/security imports are now internal to api, four gateway references follow the existing api → mcp-gateway direction and one compositions import registers the same route. Both warnings accepted as the relocated HTTP layer per AC-001; no reverse edge or other finding.

## Release decision

DEC-006: finalize only. Incoming beta.4 is already on the base, not released by this ticket. No ticket branch publication under project workflow. No tag, version, release notes, packaging, publication, deployment, rollout or data migration. Frozen files and rules untouched.

## Repository finalization

Archived under tickets/done/mcp-gateway-routes-to-api on codex/mcp-gateway-routes-to-api as 0993fb9b11. Ticket secret scan passed. After re-fetching the unchanged target, merged --no-ff on finalize/mcp-gateway-routes-to-api as 8c856326b79858813fedcb3a6cffacafd7092fce. Confirmed second parent 0993fb9b11, first parent f0f2cec371 and tree identical to ticket before gates. Only records changed since b8fdb85b6e. Repeated strict pnpm check:module-cycles on 8c856326b7 against origin/personal (target/base f0f2cec371). Graph output from inputs through review identical; both dispositions above apply. Licensing, hygiene, catalog and Secret Gate passed again.

Fetched unchanged target before push to personal and verified remote SHA. User's personal checkout fast-forwarded from fc9a8c2d01 to 8c856326b7. A transient symlink status entry matched HEAD and was clean on scoped checks. Final records SHA and cleanup result in terminal receipt. Rollback if needed: git revert -m 1 8c856326b7 restores previous gateway paths and exports while retaining the refreshed base; no external rollback.
