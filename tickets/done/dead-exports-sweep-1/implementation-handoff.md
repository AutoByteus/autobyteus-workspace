# Implementation handoff · autobyteus-141 · Round 31

## Test Impact Plan

Before source edits, at SR-003 (`6d049bd269`, same source as `4452aedf72`). [IMP-00](evidence/IMP-00-impact.log) lists the catalog command, search and selected paths. The 22 + 4 match [investigation E10](investigation-notes.md) by path, including the vault test's same-named path. No test imports a name being removed. Keep all tests unchanged. This corrects the public surface of private server modules, not a feature; adding a runtime test for a missing TypeScript export would not test a user action.

- UC-001: check declaration forms, remaining consumers, absence of the removed hooks and adapter, exact diff and committed-tree module pairs. UC-002: compare emitted ES modules per file and compile declarations; run server and web typecheck gates, including the test projects.
- `node-access`, `mcp-and-tool-lists`, `memory-sync`: verify existing admission/credential and gateway consumers and the memory hub path. Run E10's 21 unit files and one focused gateway integration (imports the three edited classes) after integration preparation. Include the same E10 consumers in `remote-access`, `app-pages`, `computers`, `file-explorer`, `orgs`, `teams`, `streaming`.
- Composition files: pick `server-lifecycle`, `app-runtime`, `projects`, `migrations`, `remote-collaboration` (catalog rule 9), `collaboration` and `restart-resume`. E10 exercises the roots and standalone hosts. The four edits are type visibility only; no startup, service assembly, data migration, remote or restart changes justify running unrelated suites.
- `others`: architecture suite (includes projects path hit), catalog, licensing, artifact and secret checks. API/E2E owns E10's four end-to-end files (node access, memory sync and two projects, including helper/fixture users); compare node access on base too on container hosts. Do not mask failures.
- Five gated hits including `extensions` and `runtime-management` use retained values/functions only: typecheck, no Docker/live/agy run here. All other groups lack both a changed behavior and a removed-name consumer; no tool exposure, settings, API, UI, platform or build input changes. Do not expand to unrelated or live runs.

## Upstream artifact package and implementation

Initial [IR-001](implementation-revision-record.md), branch `codex/dead-exports-sweep-1` from `origin/personal` at `4452aedf72`. [Approved requirements](requirements-doc.md) SR-001, [investigation](investigation-notes.md), [design](design-spec.md) SR-002 and [solution handoff](solution-handoff.md). [Architecture review](design-review-report.md) ARCH-REV-001, Pass 9.89/10 ([review record](architecture-review-revision-record.md)). [SR-003](solution-revision-record.md) corrected AR-001 and AR-002 wording at `6d049bd269`; no design change or re-review. No rework trigger; CRR, API-REV and DR: N/A.

**Routing classification: Small / Low, confirmed.** The one source commit `e89e94aae0` matches the design's size and architectural risk section: 18 files, +28/−61, no new production dependency, permission, API or data contract. No design escalation. **Code Review** required by DEC-006; direct-route self-review not applicable. Plan commit: `3829899e91`.

## Reviewed behavior implementation trace

S = `autobyteus-server-ts`. No changes outside the scope guardrail. [File and declaration list](evidence/IMP-04-removals.log).

| Use case | Implementation and preserved path | Evidence |
| --- | --- | --- |
| UC-001 · REQ-001, REQ-003 | Made 28 declarations local: 13 in node-access, 2 memory-sync/hub, 9 mcp-gateway, 4 compositions. Removed the three unused gateway reset exports and their only-purpose static methods. Deleted the unreferenced `memory-sync/hub/imported-memory-explorer-adapter.ts`, removing the hub's imports of agent-memory. | AC-001: IMP-02/04/06. No hidden re-export or placeholder. |
| UC-002 · REQ-002, REQ-003 | CLI usage, owner credential intake, access codes, socket and refusal logic retain their values. Dispatcher, catalog, executor and token service still use the original instances and constructors. The hub getter still creates the same class. The four composition edits erase at compile time. | AC-002: IMP-03/05/06. AC-003: IMP-07/10; four E2Es remain for API/E2E. |

### Design health, removal and data

- Refactor needed now, as designed: exports and resets outlived their consumers. Checked the full surviving files, not just changed lines. Each remaining export has a reader. Test-only importers of production values still use `ACCESS_CODE_PREFIX`, `localControlSocketPath`, `LAUNCH_CREDENTIAL_ID` and `MCP_GATEWAY_EXECUTION_SCOPE_ID`; the separate hub reset has a test user (DEC-003, autobyteus-135). Dynamic test imports use retained refusal, launch and collaboration APIs. No new follow-up or scope extension to part 2.
- Principle 17 and DESIGN.md rule 11: in-scope dead code removed. No compatibility layer, parallel shapes, fallback, design exception or new responsibility. Max 439 nonempty lines, no growth, largest per-file delta 14 lines. DEC-004: no changed build inputs under rule 12.
- Persisted data: **Not Affected** (design Data Contract); no migration, read/write path or frozen file changed. Frontend rendered-result check: **Not Applicable**, no UI, message or user interaction change.

## Checks run

Implementation checks only. Linux arm64, Node 22.23.5, pnpm 10.28.2, TypeScript 5.9.3. Commands using `iso` ran with an empty inherited environment, scratch HOME and TMPDIR, offline Corepack and a private loopback network. One heavy job at a time. `vit` = `pnpm -C autobyteus-server-ts exec vitest run <paths> --no-watch --maxWorkers=1 --reporter=verbose`. Evidence headers carry the exact commands or steps; full local logs for excerpts are under `/tmp/imp-141-ETsf15`. No base merge.

| ID · commit | Command / scope | Result and evidence |
| --- | --- | --- |
| IMP-00 · 6d049bd269 | Catalog groups and symbol/consumer search, UC-001/002 | [Pass](evidence/IMP-00-impact.log): 22 + 4 E10 paths; no removed-name test user. |
| IMP-01 · ce968dfb08, 6d049bd269 | Frozen install without scripts; S Prisma generate, prepare:shared | [Pass](evidence/IMP-01-setup.excerpt.log): all exit 0. Devkit bin warnings on install before its build; SR-003 changed records only. |
| IMP-02 · e89e94aae0 | `pnpm check:module-cycles --ticket`, AC-001 | [Pass](evidence/IMP-02-cycles.log): target and base 4452aedf72. 77/221/255 → 76/220/254. Gone: agent-memory ↔ memory-sync at d1; agent-memory/services ↔ memory-sync/hub at d2/d3. 0 new pairs, review: no finding. |
| IMP-03 · e89e94aae0 | `pnpm -C autobyteus-server-ts test:integration:prepare`, AC-002/003 | [Pass](evidence/IMP-03-build.excerpt.log): clean server build incl. declaration emit, sanitized bootstrap smoke and SDK/devkit/Brief Studio prerequisites. |
| IMP-04 · e89e94aae0 | AC-001 anchored grep; diff vs base and [SD-01](evidence/SD-01-measure.log) | [Pass](evidence/IMP-04-removals.log): 28 declarations once each in original files, none exported. Hooks, methods and adapter absent. All 18 paths and nonblank edits match. |
| IMP-05 · e89e94aae0 | AC-002 `ts.transpileModule` ESNext/ES2022, comments removed; compare to 4452aedf72 | [Pass](evidence/IMP-05-js.log): **8** identical files (4 composition + 4 node-access), not 7 as estimated. In the other 9, byte-for-byte equality after removing only 6 constant and 1 class export keywords, 3 resets and 3 static methods. Adapter deleted. |
| IMP-06 · e89e94aae0 | Check emitted declarations and named imports resolving to each surviving file, REQ-003 | [Pass](evidence/IMP-06-readers.log): 17 declaration files present, no remaining export without a named importer. |
| IMP-07 · e89e94aae0 | `vit` E10's 22 unit/integration paths, AC-003 | [Pass](evidence/IMP-07-e10.excerpt.log): 226/226 including gateway NAS-25; exact path set verified. |
| IMP-08 · e89e94aae0 | Conversation-order relative import traversal through built server and fixtures | [Pass](evidence/IMP-08-reach.log): no edited module reached; no conversation-order run required. |
| IMP-09 · e89e94aae0 | `vit tests/architecture`, server boundaries | [Fail, pre-existing](evidence/IMP-09-architecture.excerpt.log): 85 passed; only NAS-80 missing from test names (autobyteus-827 B). Same assertion at 3cf3fab978, identical contract and scanned paths there, on the base, and here. |
| IMP-10 · e89e94aae0 | `pnpm -C autobyteus-server-ts typecheck`, AC-003 | [Pass](evidence/IMP-10-server.excerpt.log): production 0; tests project 845 errors in 274 files, at baseline (compiler exit 2, gate 0). |
| IMP-11 · e89e94aae0 | `pnpm -C autobyteus-web typecheck`, TypeScript gate | [Pass](evidence/IMP-11-web.excerpt.log): production errors 0, cross-package tests 0; 85 test errors in 35 files, at baseline. |
| IMP-12 · e89e94aae0 | `pnpm check:test-catalog`, licensing, artifact hygiene, `check_secrets.sh 4452aedf72..HEAD` | [Pass](evidence/IMP-12-cheap-gates.log): 3,664 test files mapped; all four exit 0. |
| IMP-13 · e89e94aae0 | Web boundary, localization boundary and literal audit | [Pass](evidence/IMP-13-web-guards.log): both guards passed; zero unresolved findings. |

### Downstream coverage and limitations

- API/E2E owns independent coverage and the remaining AC-003 tests. Reuse unchanged results above. Run E10's four exact files from [IMP-00](evidence/IMP-00-impact.log): `node-access-model`, `memory-sync-api`, `projects-graphql`, `project-task-boundaries` in the clean test environment. No E2E run or API sign-off claimed here.
- **Container host:** this environment has `/.dockerenv`. Run `node-access-model.e2e.test.ts` per its header on both the candidate and `4452aedf72`, recording both. Only identical NAS-07/NAS-11 (200 vs 403) and NAS-29 (missing refusal) failures are anticipated by DEC-005: NA-4 admits even the injected address in a container. Do not waive any different failure. On a non-container host all should pass. This is separate from the pre-existing NAS-80 architecture failure. [FU-001 and FU-002](follow-ups.md) stay out of scope.
- Not run: five gated E2E consumers (retained imports, covered by test typecheck), full unrelated suites, live/provider tests, separate GraphQL/contract or fresh-start packaging checks (no such inputs changed). No user nodes, user data, release, version, tag or publication. Leave untracked build outputs out of commits. No work on the parked stale-ETag branch.
