# Implementation handoff · autobyteus-133 · host-name-rule-owner

## Test Impact Plan · before edits

S = `autobyteus-server-ts`. Read root and S instructions, DESIGN.md, TESTING.md and TEST-CATALOG.md (unchanged since Round 26). At `f14d0c70bc` only records differ from `279813a777`. Used `pnpm test-catalog:files node-access remote-access agent-tools mcp-and-tool-lists app-runtime computers codex-runtime remote-collaboration others`. A grep over all S tests including gated ones for the six paths gives exactly [E9](investigation-notes.md)'s 13 files; also searched for normalized URL/Host comparisons, loopback and pairing decisions, refusals and settings.

- **UC-001 · AC-001,002:** first check whole-file dependencies, exports, runtime and test references and allowed JS deltas. After scope clearance confirm 100% rename, git history, no stale path, correct six imports, docs line and no remote-access → api import. Measure committed cycles including review. Compare ESNext emitted bytes and declaration emit. Keep tracked-imports and node-access-boundaries; record the pre-existing NAS-80 failure separately per [FU-001](follow-ups.md), already reported, not a reason to edit that test.
- **UC-002/003 · AC-003:** update only the parser import of `tests/unit/remote-access/request-host.test.ts` under SR-002. Keep its header/URL, malformed input, suffix and pairing lookup assertions. Keep sibling `node-browser-access` (configured settings), `remote-access-host-gate` (ordering and refusal), `paired-phone-host` and `pairing-auth-service` (open, consumed, expired and paired records), and `tests/unit/agent-tools/mcp/agent-tools-mcp-local-access.test.ts` (loopback checks). Also check peer-client's refusal handling. No new behavior to assert. Revisit edits and controls after DI-001.
- **API/E2E:** keep E9's node desktop and phone routes and gated Codex empty-list case, three MCP integrations (agent-tools routes, application-agent-tools routes and delegation schema) and Brief Studio agent-tool MCP. Use the built server worker plus importable package. Also consider the two indirect refusal cases `request-origin-and-phone-routes` and `peer-host-refused`. No change to clients, routes, permissions, policy or tool exposure, so other features, real providers, broad suites and UI journeys are not part of this implementation. No shared harness, GraphQL schema or stored shape change.
- **Project:** server/web typechecks, catalog, licensing, artifact hygiene, secret gate, conversation-order reachability check. API/E2E owns independent broader coverage. Rule 12 not triggered by the approved move (DEC-004); only built-in and relative imports. No user nodes or real data; one heavy job at a time; no release.

## IR-002 · Test Impact Plan update before edits

SR-004 / ARCH-REV-002 resolve DI-001. SR-005 handles both Low findings in the records without changing the product diff. Retain the plan above, with AC-002 now covering REQ-004: two commits, declaration emit on each, exact source and ESNext output comparison against the preceding stage. Keep all four exports used by tests and both reset hooks (DEC-007); FU-002 addresses the full test-isolation pattern and FU-003 covers untouched files. Expand the unit selection to the remote-access folder for the private types/functions, keep the MCP local-access checks and the E9 handoff. Compare the actual test compiler diagnostics and NAS-80 on base-equivalent source against the final code. No new assertion is needed for an export with no importers.

## Current implementation · IR-002

- Rework after IR-001 / DI-001. [Revision record](implementation-revision-record.md). Worktree `/home/autobyteus/workspace/.codex/worktrees/host-name-rule-owner` on `codex/host-name-rule-owner`; target `origin/personal`, base `279813a777`. [Requirements](requirements-doc.md) approved SR-001 and revised SR-004; [investigation](investigation-notes.md) E1–14, [design](design-spec.md) SR-002/004, [solution history](solution-revision-record.md) SR-001–005, [original handoff](solution-handoff.md), [trial](evidence/SD-01-measure.log). ARCH-REV-001/002 [reviews](design-review-report.md) and [record](architecture-review-revision-record.md); ARCH-REV-002 Pass 9.95 at `bbff325944`. No behavioral supplement. CRR / API-REV / DR: N/A.
- [SR-005](solution-revision-record.md) at `798d94ff33` resolves AR-001 and AR-002 (Low) via DEC-007 and [FU-002/003](follow-ups.md), **no code widening**. Commit 1 `1996a82c1b` moves the rule, updates six specifiers and corrects the feature doc. Commit 2 `2eecbdee03` narrows nine exports only, per DEC-006. No other product change.
- **Small / Low confirmed** (design Task Size And Architectural Risk). No runtime logic, policy, protocol, data or build-input change. Self-review completed; no further design impact. **Code Review** required under the user's standing DEC-005 even though the default for this classification is direct validation.

### Reviewed behavior and scope

Relative to S. Test assertions, registration, call order and failure paths unchanged.

| Use cases | Requirement / proof | Production path and outcome |
| --- | --- | --- |
| UC-001 | REQ-001,003 / AC-001 | `src/api/security/request-host-name.ts` → `src/node-access/domain/request-host-name.ts` by `git mv` (R100). No alias, stale reference or back import from remote-access to api. `docs/features/remote_access.md:14` names its new home. Three reciprocal pairs removed; no new pair. |
| UC-002 | REQ-002,003 / AC-002,003 | `api/security/remote-access-host-gate.ts` still parses the header for refusals and `remote-access-request-host.ts` applies the same allowed-host policy. `node-browser-access.ts` normalizes configured names and URLs. `agent-tools/mcp/agent-tools-mcp-local-access.ts` still checks loopback address, Host and origin. Their imports now use the single node rule. `tests/unit/remote-access/request-host.test.ts:3` changes only the import. |
| UC-003 | REQ-002,003 / AC-002,003 | `remote-access/services/remote-access-pairing-service.ts:180,185` still compares pending-session and paired-device hosts via `hostNameOfUrl`. Its dependency on api is gone. |
| All | REQ-004 / AC-002 | `NodeBrowserAccess`, `ConfiguredOrigins`, `ConfiguredHosts`, `ConfiguredClientNetworks` and `parseConfiguredClientNetworks` in browser access; `RequestHostPolicy` and `RequestHostPolicyInput` in the policy; `AgentToolsMcpLocalAccessDecision` in MCP; `buildMobileUrlFromServerBaseUrl` in pairing. Kept each definition and use, removed only its unconsumed export modifier. |

- **Design health:** dependency-direction refactor needed now, as reviewed. A node comparison rule belonged with admission, not with HTTP callers. No new abstraction, duplicated policy, legacy path or compatibility mechanism. Scope Guardrail met. No new follow-up. Max 195 nonempty source lines; largest importer delta 12 changed lines; no size pressure.
- **Removal:** [IMP-01](evidence/IMP-01-exports.log) shows external consumers, dynamic accesses and unused exports. The rule's two private helpers and three exports are live. All nine unused modifiers removed. Kept exports of live behavior imported by tests. The two test-only reset hooks stay by DEC-007: isolation is a shared 37-hook pattern; the phone route helper alone resets six singletons. FU-002 addresses the pattern. Untouched node-access files' thirteen exports are FU-003, not edits here. No new deviation. **Declaration detail:** six private types remain in the emitted declarations for exported signatures. Contrary to the review's shorthand “7”, `ConfiguredClientNetworks` is omitted alongside the now-private helper; the type stays in source. No consumer requires that declaration.
- **Persisted data: Not Affected** (design Data Contract); no migration, version check or frozen edit. **Rendered frontend: Not Applicable** (server-only refactor).

### Checks run

Implementation-scoped, not API/E2E sign-off. Base-equivalent = `798d94ff33` (records only vs `279813a777`); move = `1996a82c1b`; final = `2eecbdee03`. Linux aarch64, Node 22.23.5, pnpm 10.28.2, TS 5.9.3. Commands ran from the ticket tree with empty environment plus tool path, scratch HOME/TMPDIR, offline Corepack, private loopback. One heavy job at a time; Vitest one worker unless noted. Exact commands or check steps, commit, UTC and environment in the evidence. No base merge.

| ID | Command / steps | Commit | Code / criteria | Result and evidence |
| --- | --- | --- | --- | --- |
| IMP-00,01 | Offline `corepack pnpm install --frozen-lockfile --ignore-scripts`; enumerate exports with TS AST, check entry point, path loads and external names via `git grep -nwE`, test in-memory export removal | `3889c4ae86`, `2fc5e4bea2` | setup, DI-001 / AC-002 | Pass: [1687 added](evidence/IMP-00-install.excerpt.log), devkit bins relinked below; [2 unimported runtime exports, 7 types](evidence/IMP-01-exports.log). |
| IMP-02a | `pnpm -C S prepare:source` | base-equivalent | shared + Prisma | Pass: [generated Prisma Client v5.22.0](evidence/IMP-02a-prereqs.log). |
| IMP-02b,09 | `vitest run tests/architecture/others/node-access-boundaries.test.ts` | base-equivalent, final | additional boundary check / FU-001 | **Fail on both**: [before](evidence/IMP-02b-base-nas.excerpt.log), [after](evidence/IMP-09-nas.excerpt.log), each 3 pass and 1 fail, `expected [ 'NAS-80' ] to deeply equal []`. Only the scenario-name check fails. Pre-existing, reported by SD in SR-003. Not E9 or a regression. |
| IMP-03,04,04b | `tsc -p tsconfig.build.json --emitDeclarationOnly` twice; compare named exports, private types and back imports | move, final | AC-002, REQ-004 | Pass: 0 errors, 2396 declarations each [move](evidence/IMP-03-declarations-move.log), [private](evidence/IMP-04-declarations-private.log); [9 export drops, 21 remote-access declarations free of api imports](evidence/IMP-04b-api-shape.log). |
| IMP-05 | Compare git paths, exact source and `ts.transpileModule` bytes (target/module ESNext, no comments) against preceding step; grep and `git log --follow` | base → move → final | AC-001,002 | Pass: [R100, 1668 → 1668 → 1668 bytes](evidence/IMP-05-diff-emit.log); six specifier changes only, then 3981 → 3974 and 6473 → 6466, exactly two `export ` deletions in JS. |
| IMP-06 | `pnpm check:module-cycles --ticket` | final | AC-001 | Pass: [target and merge base 279813a777](evidence/IMP-06-cycles.log), d1 api ↔ remote-access 81 → 80, d2/d3 api/security ↔ remote-access/services 223 → 222 and 257 → 256. New pairs 0, review “no finding”; no warning to resolve. |
| IMP-07a–d | `pnpm -C S test:integration:prepare`; devkit filtered build, offline frozen install and Brief Studio build | final | AC-003 prerequisites | Pass: [server build, bootstrap and prerequisites](evidence/IMP-07a-prepare.excerpt.log), [devkit](evidence/IMP-07b-devkit.log), [relink](evidence/IMP-07c-relink.log), [bundle](evidence/IMP-07d-bundle.log). Verified server worker entry and importable application.json. |
| IMP-08 | `vitest run` remote-access unit folder, MCP local access, peer-client and tracked-imports | final | AC-003 / UC-002,003 | Pass: [244 tests, 21 files](evidence/IMP-08-unit.excerpt.log), including 95 tests in all 6 E9 unit files. |
| IMP-02c,10a,10b | `pnpm -C S typecheck` on final; `tsc -p tsconfig.tests.json --noEmit --pretty false` on both with 4096 MB heap; compare complete diagnostic output with `cmp` | base-equivalent, final | AC-003 | Pass at baseline: [gate](evidence/IMP-10a-server.excerpt.log) 0 production errors; the [base](evidence/IMP-02c-base-errors.log) and [final](evidence/IMP-10b-errors.log) raw tests compilers exit 2 with exactly the same 848 errors in 275 files, byte-identical diagnostics. |
| IMP-11 | `pnpm -C autobyteus-web typecheck` | final | cross-package callers | Pass: [0 production, 85 test errors in 35 files at baseline](evidence/IMP-11-web.excerpt.log); cross-package tests 0. |
| IMP-12a–c | `pnpm check:test-catalog` and `python3 scripts/check_{licensing,repository_artifact_hygiene}.py` (separate calls) | final | project gates | Pass: [3660 test files in 65 groups](evidence/IMP-12a-catalog.log), [licensing consistent](evidence/IMP-12b-license.log), [artifact hygiene passed](evidence/IMP-12c-hygiene.log). |
| IMP-13 | Traverse server and test-support relative imports with TS preProcessFile and resolveModuleName including types | final | conversation-order selection | Pass: [1315 files, no unresolved relative imports, no path to any of six files](evidence/IMP-13-reach.log). No ordering change; conversation-order run not triggered. |
| IMP-15 | `bash scripts/check_secrets.sh 279813a777..HEAD` | final | branch hygiene | Pass: [10 commits, no secrets](evidence/IMP-15-secrets.log). |

### Remaining validation and limits

- **Independent Code Review first (DEC-005)**. No changes after the checked source tree except ticket records. Inspect both diffs separately, especially module reachability and refusal handling. IR-001 is historical (handoff at `f7111e9ce3`); [IMP-01](evidence/IMP-01-exports.log) still applies to the pre-removal exports.
- **API/E2E:** complete E9 / AC-003, not executed or signed off by implementation. The 6 unit files are covered by IMP-08. Remaining 7 below; use the built server worker, devkit and Brief Studio package (IMP-07), clean scratch data and isolated loopback. Keep `RUN_CODEX_E2E` unset for the allowed gated skip unless explicitly selected. Consider the indirect peer-refusal and phone-origin routes from the plan and run the once-per-ticket web boundary and localization guards. Do not count design trials as post-commit proof.

```sh
# From the isolated scratch environment, at repository root:
pnpm -C autobyteus-server-ts exec vitest run \
  tests/integration/agent-tools/mcp/agent-tools-mcp-routes.integration.test.ts \
  tests/integration/agent-tools/mcp/application-agent-tools-mcp-routes.integration.test.ts \
  tests/integration/agent-tools/mcp/delegation-runtime-schema.integration.test.ts \
  tests/integration/application-backend/brief-studio-agent-tool-mcp.integration.test.ts \
  tests/e2e/node-desktop/node-desktop-routes.e2e.test.ts \
  tests/e2e/remote-access/phone-access-running-routes.e2e.test.ts \
  tests/e2e/runtime/codex-runtime/codex-agent-tools-empty-list.e2e.test.ts \
  --maxWorkers=1 --no-watch
```

- No broader suite: affected paths bounded; no change to fixtures, bootstrap, GraphQL operations or contract packages. Rule 12 not triggered (DEC-004); no fresh clone, release build or deployment. No access to user nodes/data. Leave generated `dist/` uncommitted. No release, publish, version or tag.
