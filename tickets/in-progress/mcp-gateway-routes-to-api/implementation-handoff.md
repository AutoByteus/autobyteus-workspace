# Implementation handoff · autobyteus-139 · Task 98 Round 29

## IR-002 · Ready for independent Code Review

- Branch `codex/mcp-gateway-routes-to-api`, base `fc9a8c2d01`. [Requirements](requirements-doc.md) approved, [investigation](investigation-notes.md) E1–16, [solution revisions](solution-revision-record.md) SR-001–004, [design](design-spec.md), [solution handoff](solution-handoff.md), [review](design-review-report.md) and [review history](architecture-review-revision-record.md) ARCH-REV-001–003. [SD-02](evidence/SD-02-revised-measure.log) is the runtime reference; [SD-03](evidence/SD-03-access-decision-export.log) covers the local alias.
- [Implementation history](implementation-revision-record.md): rework from IR-001 / DI-001, resolved by SR-004 (`2ebfca107a`) and ARCH-REV-003 Pass (`94b7ba4f7d`). CRR, API-REV, DR: N/A. Test Impact Plan `abf4ca8d26` precedes the single code commit `2e85f5cc27`.
- **Small / Low confirmed** per design's classification. Seven files (+23/−24); no runtime policy, data, build input, registration order or protocol change. No new design impact. DEC-006 requires Code Review; direct bypass N/A. No base merge.

## Behavior and scope

| Path | Implementation and result |
| --- | --- |
| UC-001 · REQ-001, REQ-003 | The HTTP entry point and six route-only helpers moved together under `src/api/mcp/`. Studio and both test importers use the new path. `docs/modules/mcp_gateway.md:32` now names that path and the actual composition. No old modules, aliases or reverse imports. IMP-03, IMP-06. |
| UC-002 · REQ-002 | `src/compositions/build-studio-server.ts:394` still registers `/mcp/gateway` with its access gate. Host → Origin (preflight response) → network → gateway credential → method/protocol/content checks and dispatch unchanged, as are refusal logging, GET stream response and CORS. `src/mcp-gateway/mcp-gateway-access.ts` owns the same header reader, also used by both API files, and private bearer extractor. IMP-04–08. E2E below. |

Reviewed the refactor against the Scope Guardrail, node access model NA-12/13 and design principles 11, 16, 17. HTTP exposure in the protocol module caused the cycle; moving the adapter fixes it without a second path. The old helper import in the gate and the unused exports of the extractor and `McpGatewayAccessDecision` are gone. The local type remains in the emitted signature. Other exports have consumers; no new common type or wrapper. Largest changed source: 444 nonempty lines, no growth there. No in-scope dead code or deviations. [FU-001 and FU-002](follow-ups.md) remain for untouched siblings and separate agent-tools helpers. Persistence **Not Affected** (design Data Contract); no migration. Rendered frontend N/A: no UI change.

### Cycle review disposition · both entries

Ticket check against merge base `fc9a8c2d01` of `origin/personal` (`7d95038b99` at check) and `2e85f5cc27`: depth 1 loses only api ↔ mcp-gateway. At d2 (242 → 243) and d3 (275 → 276), the new folder api/mcp joins existing groups. Its security imports (3) stay inside api. Its gateway imports (4, including helpers:2) follow api → mcp-gateway, already used by the token REST route. Studio's single compositions → api/mcp import follows its other API registrations. These are the moved HTTP layer's dependencies, not new reciprocal pairs. Server module edges 666 → 665. Both review entries accepted on this basis.

## Test Impact Plan · IR-002 · before code

Basis: [SR-004](solution-revision-record.md) at 2ebfca107a and [ARCH-REV-003](design-review-report.md) at 94b7ba4f7d, against fc9a8c2d01. No source changes between IMP-01 and intake: its local-only finding stands. The trial diffs aren't the implementation commit. S = `autobyteus-server-ts`.

Read TEST-CATALOG.md; enumerated with `pnpm test-catalog:files mcp-and-tool-lists remote-access node-access server-lifecycle migrations projects remote-collaboration app-runtime agent-tools others`. Searched across tests and fixtures (including gated ones) for /mcp/gateway, MCP_GATEWAY_TOKEN_REQUIRED, McpGatewayAccess*, registerMcpGatewayRoutes, the route/helper/access module paths, build-studio-server, readSingleHeader, extractBearerToken and the local alias. No additional import users of the two moved files. No route, test location, exposure list, permission or bootstrap changes.

| Scope / criteria | Coverage decision |
| --- | --- |
| UC-001 / AC-001 | Keep ticket cycle check after committing, compare both reviewed edge groups with SD-02. Check no reverse import, old path or alias, git rename history, exports and changed-file scope. |
| UC-002 / AC-002 | Compare four emitted ESM diffs against SD-02 and verify header bodies and SR-004 type erasure. Check actual declaration emit for the local alias. Both TS gates, catalog, licensing, artifact and secret checks. Rule 12 not triggered (only relative imports). |
| mcp-and-tool-lists, remote-access / AC-003 | Update **only** the static import in mcp-gateway-routes.integration (stdio, SDK negotiation, token/network refusals) and dynamic import in remote-access-host-gate (Host check precedes gateway). Keep paths and assertions. Keep token E2E (NAS-25, wrong/absent/owner vs real gateway credential, no secret logging) and redirect/transport E2E on built server (real call through /mcp/gateway). No new behavior: no cases added, replaced or removed. |
| server-lifecycle and migrations / AC-003 | Keep E9's studio-application-profile-order, studio-file-watch-exit, studio-preclose-order and server-runtime-app-data-migration-gate: Studio composition loads/mocks unchanged. Keep studio-server-http-contract.integration for OPTIONS, CORS, origin and POST. |
| node-access, app-runtime, agent-tools | Keep node-route-permissions for tool endpoint classification and studio-agent-tools-listener.integration for separate listener, token refusal and ping. Token storage, REST, agent-tools, catalog and protocol logic unchanged. |
| others (always), build-release | Rerun tests/architecture (source moved; includes composition, credential and import guards). Track known NAS-80 missing test separately (827 B). Keep unchanged helper/guard coverage; API/E2E owns remaining once-per-ticket checks. |
| Catalog cross-feature rule 9 | Also considered projects, remote-collaboration, app-runtime: composition import path only, same buildStudioServer export, order and dependency arguments. Project and Codex fixtures access the unchanged build-studio-server output. No change to project mutation, remote startup, apps or migration execution. |
| Remaining hits and groups | Keep existing tests unchanged. Additional remote-access origin E2E overlaps Host + Studio CORS; API/E2E can check combined path. Vault/auth, process cleanup and live GitHub MCP use the same gateway; no change to proxy, sessions, remote services or secrets. Web panel shows the same URL. Claude/context hits are comments. No new caller inputs or shared harness changes: no whole-server, live provider, browser, runtime, CLI, UI, device, persistence, release or unrelated feature suites for this move. |

One heavy job at a time; clean environment and private loopback for all server runs. E2E validation and sign-off belong to API/E2E.

## Checks run

Linux arm64, Node 22.23.5, pnpm 10.28.2. Commands on `2e85f5cc27` unless noted. Package commands under `env -i`, scratch HOME/TMPDIR, offline Corepack, private network namespace with loopback only. `vit` = `pnpm -C autobyteus-server-ts exec vitest run <paths> --no-watch --maxWorkers=1 --reporter=verbose`; paths and observed results in logs. No user node, user data or live provider.

| ID | Command / scope | Result and evidence |
| --- | --- | --- |
| IMP-01 | Type and module reference search, 9714fcdab6 | [Two local references only](evidence/IMP-01-access-export.log); DI-001 resolved. |
| IMP-02 | 94b7ba4f7d: frozen ignore-scripts install, Prisma generate, prepare:shared | [Setup](evidence/IMP-02-setup.excerpt.log) passed. Empty offline home initially blocked Prisma engine download; seeded only the matching cached engine tools. Devkit bin warnings before build; IMP-04 built the prerequisites. |
| IMP-03 | AC-001 · pnpm check:module-cycles --ticket | [Pass](evidence/IMP-03-cycles.log): 79 → 78, 221, 255; 0 new pairs, 2 review entries above. |
| IMP-04 | AC-002/003 · pnpm -C S test:integration:prepare, inspect build output | [Pass](evidence/IMP-04-build.log): server tsc with declarations, assets, smoke and prerequisites. Local alias in validateRequest, new files emitted, old paths absent. |
| IMP-05 | AC-002 · transpileModule ESNext, ES2022, removeComments; compare all four unified diffs to SD-02 | [Pass](evidence/IMP-05-emitted-js.log): four matches. Only import edits and relocation of the same two functions. Toggling the type export has no effect on JS. |
| IMP-06 | AC-001 · git diff, log --follow, grep and source inspection | [Pass](evidence/IMP-06-scope.log): R093 and R081; both reverse import searches empty. Old stem found only in a doc pointing to the unchanged integration test path. |
| IMP-07 | AC-003 · vit E9 six files | [35/35 passed](evidence/IMP-07-focused.excerpt.log), including NAS-25, negotiation, Host priority and Studio lifecycle. |
| IMP-08 | Additional vit Studio contract, listener and route permissions | [18/18 passed](evidence/IMP-08-focused.excerpt.log), including preflight and CORS. |
| IMP-09 | vit tests/architecture · source path checks | [Fail](evidence/IMP-09-architecture.excerpt.log): 85 passed, 1 failed. Only NAS-80. [Base comparison](evidence/IMP-09b-base.log): same assertion on f98d4dc4cd; all scenario scan inputs identical from there to fc9a8c2d01. The voice-input contract has NAS-80 and no test names it. This change only edits two import paths in those inputs. Predates this round; already tracked by Mac PM autobyteus-827 B. |
| IMP-10 | AC-003 · pnpm -C autobyteus-server-ts typecheck | [Pass](evidence/IMP-10-typecheck.excerpt.log): 0 production errors; tests at baseline, 848 in 275 files. |
| IMP-11 | pnpm -C autobyteus-web typecheck | [Pass](evidence/IMP-11-typecheck.excerpt.log): 0 production errors, 0 cross-package errors; tests at baseline, 85 in 35 files. Nuxt duplicate store import warnings, no web changes. |
| IMP-12a–d | pnpm check:test-catalog; python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py; bash scripts/check_secrets.sh fc9a8c2d01..HEAD | [Pass](evidence/IMP-12-cheap-gates.log): 3660 files in 65 groups, licensing and hygiene clear, 10 commits without secrets. |

## Next checks and limits

- **Code Review first** (DEC-006). Check the two import-only test updates and the preserved JS. Reuse unchanged results above.
- **API/E2E:** validate the two AC-003 E2Es on this branch. `tests/e2e/mcp/mcp-gateway-token.e2e.test.ts` (NAS-25) and `tests/e2e/tool-management/mcp-http-redirect-and-transport.e2e.test.ts` (requires server dist). Under `env -i`, scratch HOME, TMPDIR and PATH with pnpm, use `pnpm -C autobyteus-server-ts exec vitest run <paths> --no-watch --maxWorkers=1`. Build from IMP-04 available locally; rerun prepare if source changes. The reviewer's prototype passes are not branch sign-off. E2Es and remaining cross-layer guards (including web boundary/localization) not run by implementation.
- No fresh-start or packaging proof (DEC-004), contract build or full unit run: imports stay inside S, no build input, infrastructure, schema or behavior changes. Seven unrelated migration-order failures tracked by 827 C not exercised. No release, publish, version, tag or deployment. Keep generated dist out of git.
