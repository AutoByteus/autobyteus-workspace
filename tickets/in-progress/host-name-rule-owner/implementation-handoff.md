# Implementation handoff · autobyteus-133 · host-name-rule-owner

## Test Impact Plan · before edits

S = `autobyteus-server-ts`. Read root and S instructions, DESIGN.md, TESTING.md and TEST-CATALOG.md (unchanged since Round 26). At `f14d0c70bc` only records differ from `279813a777`. Used `pnpm test-catalog:files node-access remote-access agent-tools mcp-and-tool-lists app-runtime computers codex-runtime remote-collaboration others`. A grep over all S tests including gated ones for the six paths gives exactly [E9](investigation-notes.md)'s 13 files; also searched for normalized URL/Host comparisons, loopback and pairing decisions, refusals and settings.

- **UC-001 · AC-001,002:** first check whole-file dependencies, exports, runtime and test references and allowed JS deltas. After scope clearance confirm 100% rename, git history, no stale path, correct six imports, docs line and no remote-access → api import. Measure committed cycles including review. Compare ESNext emitted bytes and declaration emit. Keep tracked-imports and node-access-boundaries; record the pre-existing NAS-80 failure separately per [FU-001](follow-ups.md), already reported, not a reason to edit that test.
- **UC-002/003 · AC-003:** update only the parser import of `tests/unit/remote-access/request-host.test.ts` under SR-002. Keep its header/URL, malformed input, suffix and pairing lookup assertions. Keep sibling `node-browser-access` (configured settings), `remote-access-host-gate` (ordering and refusal), `paired-phone-host` and `pairing-auth-service` (open, consumed, expired and paired records), and `tests/unit/agent-tools/mcp/agent-tools-mcp-local-access.test.ts` (loopback checks). Also check peer-client's refusal handling. No new behavior to assert. Revisit edits and controls after DI-001.
- **API/E2E:** keep E9's node desktop and phone routes and gated Codex empty-list case, three MCP integrations (agent-tools routes, application-agent-tools routes and delegation schema) and Brief Studio agent-tool MCP. Use the built server worker plus importable package. Also consider the two indirect refusal cases `request-origin-and-phone-routes` and `peer-host-refused`. No change to clients, routes, permissions, policy or tool exposure, so other features, real providers, broad suites and UI journeys are not part of this implementation. No shared harness, GraphQL schema or stored shape change.
- **Project:** server/web typechecks, catalog, licensing, artifact hygiene, secret gate, conversation-order reachability check. API/E2E owns independent broader coverage. Rule 12 not triggered by the approved move (DEC-004); only built-in and relative imports. No user nodes or real data; one heavy job at a time; no release.

## IR-001 · Design Impact DI-001 · 2026-12-20 UTC

Initial implementation round; **only ticket records changed**. [Revision record](implementation-revision-record.md). Working tree `/home/autobyteus/workspace/.codex/worktrees/host-name-rule-owner`, branch `codex/host-name-rule-owner`, base `origin/personal` `279813a777`. [Requirements](requirements-doc.md) approved SR-001, [investigation](investigation-notes.md), [design](design-spec.md) SR-002, [history](solution-revision-record.md) including SR-003 (FU-001 only), [solution handoff](solution-handoff.md), [SD-01](evidence/SD-01-measure.log). ARCH-REV-001 [Pass 10/10](design-review-report.md), [review record](architecture-review-revision-record.md), no triggering findings. CRR / API-REV / DR: N/A.

**Routing: Solution Designer.** Retain `task_size: Small` and `architectural_risk: Low` for the reviewed move. No new behavior, contract, data or build input. Recheck after a revised removal plan. Direct-route self-review N/A: independent code review required by DEC-005 after implementation, not ready now.

### DI-001 · The importers' export surface is missing from E12

E12 is right about the moved file: all three exported rules and both helpers are used. But its conclusion “none” in the design's removal plan does not cover the five files whose imports will change. Principle 17 includes unused exports in those files even when pre-existing. [IMP-01](evidence/IMP-01-exports.log) checked the declarations, other tracked code including tests, package entry point and non-named loads. The private server does not expose these through `src/index.ts`. No namespace or barrel consumer found.

- Two **functions are live locally** but nobody imports them. `api/security/node-browser-access.ts:84` defines `parseConfiguredClientNetworks` (used at :108); `remote-access/services/remote-access-pairing-service.ts:34` defines `buildMobileUrlFromServerBaseUrl` (used at :111). In memory, deleting only each `export ` changes the base's ES module by exactly seven bytes: 3958 → 3951 and 6467 → 6460 respectively.
- Seven **type exports** also lack an importer: `NodeBrowserAccess`, `ConfiguredOrigins`, `ConfiguredHosts` and `ConfiguredClientNetworks` in `node-browser-access.ts`; `RequestHostPolicy` and `RequestHostPolicyInput` in `remote-access-request-host.ts` (the former's test hit is a describe label); `AgentToolsMcpLocalAccessDecision` in `agent-tools-mcp-local-access.ts`. Making these module-private would alter only TypeScript, but still violate the exact diff.
- **Distinct: test isolation.** `resetNodeBrowserAccessForTests` (:135, three unit files) and `resetRemoteAccessPairingServiceForTests` (:213, two route E2E files) have real test callers but no product calls. Please resolve their treatment under DESIGN.md rule 11 and Principle 17. Removing them would need a plan to isolate state in those tests, beyond the single allowed test import. Do not equate these hooks with functions used by production locally and also imported by tests.

**Decision needed:** The Scope Guardrail, REQ-002 and AC-002 permit only the rename, six specifiers and the docs line. Both emitted-JS and source constraints prevent an unreviewed cleanup. Please reconcile the removal plan, scope, and proof with Principle 17. Suggested split: retain the exact approved move and its byte checks as the first commit; in a distinct commit remove the nine unused export modifiers only, keeping all live definitions. Verify the second emit against the first minus only the two runtime export keywords. Account separately for any approved test isolation change and proof. This concerns implementation boundaries, not a change to any supported request or refusal.

### Behavior trace and design health

| Use cases | Requirement / proof | Current path and outcome |
| --- | --- | --- |
| UC-001 | REQ-001,003 / AC-001 | Pairing still imports the api rule; move to `node-access/domain` and cycle proof pending. |
| UC-002 | REQ-002,003 / AC-002,003 | HTTP gate, browser settings and agent-tools MCP still use the base Host rules. No decision or input changed. |
| UC-003 | REQ-002,003 / AC-002,003 | Pairing's pending and paired host lookups still call the original `hostNameOfUrl`. No change. |

- Within Scope Guardrail: **yes**. Dependency-direction refactor needed now: agree with the diagnosis (node admission rule in the HTTP layer) and ownership; removal assessment challenged and routed as Design Impact. No legacy shim, dual path, new structure or deviation introduced. No source file grew; removal of the old path and Principle 17 completion blocked on DI-001. No other dead code reported outside scope.
- Persisted data: **Not Affected** (design Data Contract); no migration, fallback or deviation. Rendered frontend: **Not Applicable** (server-internal move). No real user nodes/data. No release, publish, version or tag.

### Checks run

Linux aarch64, Node 22.23.5, pnpm 10.28.2, scratch HOME/TMPDIR and loopback-only network, offline Corepack. No base merge.

| ID | Command / steps | Commit | Code / criteria | Result | Evidence / look for |
| --- | --- | --- | --- | --- | --- |
| IMP-00 | `corepack pnpm install --frozen-lockfile --ignore-scripts`, cached offline | `3889c4ae86` | workspace setup for AC-001–003 | Pass | [Install](evidence/IMP-00-install.excerpt.log): 1687 added, exit 0. Devkit CLI not built yet; link warnings. |
| IMP-01 | Enumerate TS 5.9.3 exports in rule and five importers; `git grep -nwE` each symbol outside its file (tracked non-ticket, non-Markdown), inspect path loads with TS AST, compare in-memory `ts.transpileModule` output with and without two export keywords (ESNext, no comments) | `2fc5e4bea2` (source and tests identical to base) | AC-002 / DI-001 | Pass as diagnostic, **not** AC sign-off | [Export references and control](evidence/IMP-01-exports.log): both runtime helpers show `0 other files`, both emits differ by 7 bytes. |

Not run: move-dependent checks, builds, typechecks and tests pending scope decision; API/E2E still owns broader validation per plan above. The existing NAS-80 architecture-test failure predates the move (SR-003 / FU-001), not a regression or this blocker.
