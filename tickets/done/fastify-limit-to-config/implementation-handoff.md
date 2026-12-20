# Implementation handoff · autobyteus-140 · Task 98 Round 30

## IR-001 · Ready for independent Code Review

- Branch `codex/fastify-limit-to-config`, base `b05034e857`. [Solution handoff](solution-handoff.md), [history](solution-revision-record.md) SR-001–002, [architecture history](architecture-review-revision-record.md) ARCH-REV-001 Pass 10/10. See [implementation record](implementation-revision-record.md); initial, no triggering findings; CRR, API-REV and DR N/A.
- [Design classification](design-spec.md): **Small / Low confirmed**. One unchanged constant moved, 15 specifiers and one type export changed (+16/−16). No route, interface behavior, dependency input, contract or policy change. DEC-006 requires Code Review; direct bypass N/A. No design gaps or base merge.
- Test plan committed first (`1daa97a0fd`), single implementation commit `3cf3fab978`. Scope Guardrail respected; no deviations.

## Implementation and removal checks

| Scope | Code and outcome |
| --- | --- |
| UC-001 / REQ-001, REQ-003 | `src/config/fastify-runtime-config.ts` owns the shared Fastify router setting. Removed `src/api/fastify-runtime-config.ts` without an alias. Config gains no import, and all four consumers' modules already depend on config. The credential proxy no longer depends on api. The opposite direction stays; agent-tools still uses api/security by design. |
| UC-002 / REQ-002 | Studio and standalone builders (`src/compositions/build-studio-server.ts:372`, `build-standalone-application-server.ts:22`) and both loopback servers (`src/agent-tools/mcp/agent-tools-mcp-local-server.ts:34`, `src/credential-proxy/credential-proxy-local-server.ts:31`) pass the same 4096 to `routerOptions.maxParamLength`. All 11 E5 tests import from config; only those path strings changed. No config barrel or per-route body limit edits. |
| REQ-003 / DEC-005 | Only the constructor in credential-proxy-local-server uses `CredentialProxyLocalServerRoutes`; no outside import, re-export or runtime reference (type erased). Kept it local in source and emitted declaration. Other touched exports have production consumers. [FU-001](follow-ups.md) is the separate sweep of 73 flags in untouched siblings, not confirmed removals. |

Self-review: the misplaced configuration value caused the backward dependency. Moving the value to its existing owner fixes it without wrappers, fallbacks or duplicate definitions (principles 10, 11, 16, 17). No in-scope dead code or new shared structures. Largest source 444 nonempty lines, no growth; no size/delta trigger. Persisted data **Not Affected** (design Data Contract), no migration. Rendered frontend N/A: no UI change.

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

## Checks run

On `3cf3fab978` unless noted, Linux arm64, Node 22.23.5, pnpm 10.28.2, TS 5.9.3. Package commands under `env -i`, scratch HOME and TMPDIR, offline caches and private network namespace (loopback only). One heavy run at a time. `vit` = `pnpm -C autobyteus-server-ts exec vitest run <paths> --no-watch --maxWorkers=1 --reporter=verbose`; exact file lists in evidence.

| ID | Command / scope | Result and evidence |
| --- | --- | --- |
| IMP-01 | f82577beb1 · corepack pnpm install --frozen-lockfile --ignore-scripts; pnpm -C S exec prisma generate; pnpm -C S prepare:shared | [Pass](evidence/IMP-01-setup.excerpt.log). Expected bin warnings before devkit build; relinked in IMP-06. |
| IMP-02 | AC-001 · pnpm check:module-cycles --ticket | [Pass](evidence/IMP-02-cycles.log). Target origin/personal and merge base b05034e857; HEAD 3cf3fab978. Depth 1: 78 → 77, only api ↔ credential-proxy gone. Depths 2 and 3 unchanged (221/255); 0 new pairs, “review: no finding”. |
| IMP-03 | AC-002/003 · pnpm -C S test:integration:prepare; inspect emitted declarations and imports | [Pass](evidence/IMP-03-build.log): server tsc with declarations, assets and worker build, smoke, SDKs, devkit and Brief Studio. Local alias remains in constructor; no stale JS route-config path. |
| IMP-04 | AC-002 · git show + transpileModule ESNext, ES2022, comments removed; strict equality and unified diffs | [Pass](evidence/IMP-04-emit.log). Constant identical in TS and JS. Four JS import path changes only, type export erased. Exact source and test replacement checks passed. |
| IMP-05 | AC-001, REQ-003 · git diff and log --follow, grep and export inspection | [Pass](evidence/IMP-05-scope.log): R100, old file absent, no reverse import or old specifier, only two local type references at base. |
| IMP-06 | AC-003 · pnpm install --frozen-lockfile --offline then pnpm -C applications/brief-studio build | [Pass](evidence/IMP-06-brief.log): linked CLI after IMP-03 built devkit and dependencies, generated importable package. |
| IMP-07 | AC-003 · vit 22 specified files | [132/132 pass](evidence/IMP-07-ac003.excerpt.log), including all 8 application-backend cases blocked in SD-01 without the package. |
| IMP-08 | UC-002 · vit studio-agent-tools-listener.integration | [1/1 pass](evidence/IMP-08-listeners.excerpt.log): main bind, separate loopback listener and close. |
| IMP-09 | vit tests/architecture · source move | [Fail](evidence/IMP-09-architecture.excerpt.log): 85 passed and only NAS-80 failed. The voice-input contract names NAS-80; no test in the scanned roots names it. |
| IMP-09b–d | Base b05034e857 · vit tests/architecture/others/node-access-boundaries.test.ts -t 'names every scenario' | [Same failure on base](evidence/IMP-09d-base.excerpt.log). First two archive setups lacked shared setup modules; restored test-support and core source from the same commit, then the case and assertion matched exactly. Owned by autobyteus-827 B per DEC-006; no gate relaxed. |
| IMP-10 | AC-003 · pnpm -C autobyteus-server-ts typecheck | [Pass](evidence/IMP-10-typecheck.excerpt.log): 0 production errors; 845 test errors in 274 files, at baseline. |
| IMP-11 | pnpm -C autobyteus-web typecheck | [Pass](evidence/IMP-11-typecheck.excerpt.log): 0 production errors; 85 test errors in 35 files, at baseline. Cross-package checks clean. Nuxt duplicate store import warnings, no web changes. |
| IMP-12a–d | pnpm check:test-catalog, python3 scripts/check_licensing.py, python3 scripts/check_repository_artifact_hygiene.py, bash scripts/check_secrets.sh b05034e857..HEAD | [Pass](evidence/IMP-12-cheap-gates.log): 3664 files in 65 groups, licensing and hygiene clear, 5 commits scanned. |

## Next steps and limits

- **Code Review** under DEC-006. Verify import-only behavior, R100, local constructor alias and unchanged test assertions. No deferred issue in touched files.
- API/E2E owns independent coverage and remaining ticket-wide guards (including web boundary/localization). Reuse unchanged evidence. The server worker and Brief Studio package were built from this worktree. No external API or launch change; no live provider, full-unit, release or desktop run by implementation. The seven unrelated migration-order failures tracked by 827 C were not exercised.
- Relative module imports only, no additional compiled tests or build inputs; no Rule 12 fresh-start proof required (DEC-004). No user data or nodes. No release, publish, version, tag or deployment. Keep generated dist out of git.
