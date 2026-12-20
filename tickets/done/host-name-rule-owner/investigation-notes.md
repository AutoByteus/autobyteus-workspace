# Investigation Notes · autobyteus-133 (Task 98 Round 27) · host-name-rule-owner

## Investigation Meta

- Date: 2026-12-20 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/host-name-rule-owner`, branch `codex/host-name-rule-owner`, created right after `git fetch origin personal` from origin/personal `279813a7775f5eeb9ff4ff775e0f351180fa4b3e` (includes Round 26).
- S = `autobyteus-server-ts`.
- Authorities: solution-designer SKILL.md, requirements-engineering.md, ticket-scope.md, design-principles.md, repository `DESIGN.md` (rule 12), `TESTING.md` "Fresh-start build". Precedents: Rounds 24 (a piece moved to its owner, `tickets/done/launch-signed-out-detail/`), 25 and 26 (lessons: ES-module emit comparison; rule 12 check; test sets listed by path).

## Initial Request And Clarifications

- **User:** standing direction for Task 98 ("you decide, same approach, slowly and steady"); 2026-12-16: "Let's continue".
- **Task autobyteus-133** (part of 98), IN_PROGRESS, created by /project_task_manager from my measured proposal (verbatim, with SD-01 attached). Done when: merged on personal, verified with my gates, cleaned up, follow-ups recorded; no release (hold until #882 merges). My run cannot read part Tasks; the text is as the Project Task Manager pasted it (2026-12-20).

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | remote-access's only import of api: `S/src/remote-access/services/remote-access-pairing-service.ts:2` `import { hostNameOfUrl } from "../../api/security/request-host-name.js"`, used at :180 and :185 (a stored URL's host compared with a request's host). The ranking scan finds only this line. api → remote-access: 8 files (api serves remote access). | grep, scan |
| E2 | `S/src/api/security/request-host-name.ts` (52 lines) imports only `node:net`. Exports: `normalizeHostName` (lowercase, IPv6 brackets and one trailing dot removed), `hostNameOfUrl` (a stored or configured URL's normalized host), `parseRequestHostName` (a `Host` header's normalized name). Its doc comment: "Normalizes a host name as a node compares it … so both compare equal." It is one rule of the node: how it compares host names. | Read |
| E3 | **Its users** (all by path): `S/src/api/security/node-browser-access.ts:4` (`hostNameOfUrl`, `normalizeHostName`), `remote-access-host-gate.ts:6` and `remote-access-request-host.ts:2` (`parseRequestHostName`), `S/src/agent-tools/mcp/agent-tools-mcp-local-access.ts:8` (`parseRequestHostName`), the pairing service (E1), and `S/tests/unit/remote-access/request-host.test.ts:3`. | grep |
| E4 | **The owner:** `S/src/node-access/domain/` holds the node's admission rules, including the sibling `client-address.ts` (`normalizeClientAddress`: how the node normalizes a client's address for admission; imports only `node:net`). The `Host` checks that use E2 are admission: the Host gate (DNS rebinding defence) and node browser access (`docs/features/remote_access.md:13–15`). | Read |
| E5 | **No new module direction:** remote-access → node-access (5 files), agent-tools → node-access (1), api → node-access (several, e.g. api/security) exist; node-access → remote-access, → agent-tools and → api are 0. | grep |
| E6 | **Measured on this base** (evidence/SD-01-measure.log; throwaway worktree on `279813a777`, removed): with the file moved and the 6 import paths updated, `check.mjs --ticket` → server d1 83/668/67 → 83/667/66, d2 111 → 110, d3 131 → 130; totals 81→80, 223→222, 257→256; 0 new pairs; gone: `api <-> remote-access` (d1) and `api/security <-> remote-access/services` (d2, d3); review **no finding**. | Run (SD-01) |
| E7 | Typecheck production 0; tests 848 in 275 = baseline, PASS. Declaration emit 0 errors; no remote-access `.d.ts` mentions `api/`. | Run (SD-01) |
| E8 | **Emitted JavaScript** (`ts.transpileModule`, `module: ESNext`, comments removed): the moved file byte-identical (1,668 bytes); each of the 5 importers identical apart from the import specifier. | Run (SD-01) |
| E9 | **Tests, by path** (every test file that imports a touched file): `tests/e2e/node-desktop/node-desktop-routes.e2e.test.ts`, `tests/e2e/remote-access/phone-access-running-routes.e2e.test.ts`, `tests/e2e/runtime/codex-runtime/codex-agent-tools-empty-list.e2e.test.ts`, `tests/integration/agent-tools/mcp/agent-tools-mcp-routes.integration.test.ts`, `tests/integration/agent-tools/mcp/application-agent-tools-mcp-routes.integration.test.ts`, `tests/integration/agent-tools/mcp/delegation-runtime-schema.integration.test.ts`, `tests/integration/application-backend/brief-studio-agent-tool-mcp.integration.test.ts`, `tests/unit/agent-tools/mcp/agent-tools-mcp-local-access.test.ts`, `tests/unit/remote-access/node-browser-access.test.ts`, `tests/unit/remote-access/paired-phone-host.test.ts`, `tests/unit/remote-access/pairing-auth-service.test.ts`, `tests/unit/remote-access/remote-access-host-gate.test.ts`, `tests/unit/remote-access/request-host.test.ts` (all under S). SD-01: 11 files passed, 128 tests; `codex-agent-tools-empty-list.e2e.test.ts` skipped by its own gate (`RUN_CODEX_E2E=1`, :25); `brief-studio-agent-tool-mcp.integration.test.ts:170` failed for the environment (`applications/brief-studio/dist/importable-package` not built in a throwaway worktree). | Run (SD-01) |
| E10 | **No workspace-package import added:** the moved file imports only `node:net`; the importers change only a relative path. DESIGN.md rule 12 / TESTING.md Fresh-start build is not triggered (no item of `TESTING.md` "Fresh-start build" "When" list is touched). | Read |
| E11 | **Docs naming the file:** `S/docs/features/remote_access.md:14` ("`Host` parsing in `request-host-name.ts`", beside `src/api/security/remote-access-request-host.ts`). No other doc outside `tickets/` names it. | grep |
| E12 | **Whole-file dead-code check of the moved file** (the five importers: E14): 3 exports all have users (E3); `splitHostAndPort` and `isValidOptionalPortSuffix` are module-private and used. The importers' imports are unchanged apart from the path. | Read, grep |
| E13 | **Requirement-change test** (the host-name rule vs the remote-access host gate and browser access that use it): a change to how the node compares host names (e.g. also strip a zone ID) touches only the rule; a change to which hosts are allowed touches only the gate's policy. The rule has no remote-access or HTTP-layer knowledge. | Analysis |
| E14 | **Whole-file dead-code check of the five importers** (SR-004; the implementer's DI-001, `evidence/IMP-01-exports.log`; re-checked by the Solution Designer with `git grep -lw` over tracked non-ticket, non-Markdown files): nine exports nothing imports, each used in its own file: types `NodeBrowserAccess` (`node-browser-access.ts:13`), `ConfiguredOrigins` (:24), `ConfiguredHosts` (:29), `ConfiguredClientNetworks` (:78); function `parseConfiguredClientNetworks` (:84, called :108); types `RequestHostPolicy` (`remote-access-request-host.ts:5`; a test names it only in a `describe` label) and `RequestHostPolicyInput` (:10); type `AgentToolsMcpLocalAccessDecision` (`agent-tools-mcp-local-access.ts:10`); function `buildMobileUrlFromServerBaseUrl` (`remote-access-pairing-service.ts:34`, called :111). The server is private with no `exports` map; no barrel, namespace or dynamic load re-exports them. Dropping the two functions' `export` changes ESNext emit by exactly 7 bytes each. Exports that only tests import, of live production code: `parseConfiguredOrigins`, `parseConfiguredHosts`, `isLoopbackHostHeader`, `RemoteAccessPairingService` (kept). **Test-only production code** (DESIGN.md rule 11): `resetNodeBrowserAccessForTests` (:135; 3 unit test files) and `resetRemoteAccessPairingServiceForTests` (:213; 2 e2e files) → FU-002. | IMP-01, git grep |

## Persisted Data And State Facts

- Nothing stored changes.

## Supplemental Artifact Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-01-measure.log` | Pair analysis, owner check, 6 rejected candidates with reasons, trial diff, cycle check, typecheck, declaration emit, ES-module emitted-JS comparison, tests (listed by path) | Evidence only |

## Assumptions, Unknowns And Risks

- None. File move with identical content (E8).

## Requirement Implications

- One file moved; 5 importers, 1 test and 1 docs line updated.

## Notes For Architecture Design

- A piece in the wrong module (design principle 11): a dependency-free node rule sits in the HTTP layer, so a feature module reaches up into `api` for it. It moves to the module that owns its sibling rule.
