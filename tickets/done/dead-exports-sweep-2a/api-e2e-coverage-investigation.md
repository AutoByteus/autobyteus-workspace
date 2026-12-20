# API/E2E investigation · autobyteus-143 · Round 32
2026-12-20 · codex/dead-exports-sweep-2a · Small / Low · I=36b7702df1; product 863d1a9a0f on 1b4121f8d3. No merge.
Approved SR-001–003, requirements-doc, investigation-notes E1–13, design-spec steps 1–3, solution-handoff, design-review-report ARCH-REV-001, implementation-handoff IR-001, code-review-report CRR-001 and histories, follow-ups FU-001/002. Standing reviews passed. SR-003 confines the scan to three folder roots. No unresolved upstream gap.

## Surfaces and constraints
S=autobyteus-server-ts. Root AGENTS.md and TESTING.md (Choosing the path; Test layers; Cheap gates; Environments; Rules; Evidence), TEST-CATALOG.md and S/AGENTS.md apply; no closer testing guide. S/package.json, vitest.config.ts, tests/setup/{test-environment-isolation,prisma-global-setup,prisma-test-config,test-launch-credential}.ts and test-support/live-e2e/test-runtime-bootstrap.mjs: Node 22, pnpm -C S exec vitest run <paths> --no-watch --maxWorkers=2, serialized forks. Reuse prepared worktree S dist and Brief Studio package (IMP-01/03); isolated env -i, scratch HOME/temp, mount private tests/.tmp for SQLite migration reset, private network loopback. Suites own launch secrets, files and server teardown. No live gate, vault, external calls or user state. No change to deployment, builds, dependencies, persistence, migrations, public contracts, tool exposure or UI. No rule 12 or compatibility path. No new or edited durable test warranted beyond IR-001.

## Plan and test validity
| Case | Mapping | Selection and decision |
| --- | --- | --- |
| API-01 Reused + inventory | UC-001/002 REQ-001–003 AC-001–003 | Confirm only records since product commit. Reuse IMP-00–13 incl greps, flags, JS and declaration proof, typechecks and guards by their handoff IDs. Independently partition SD-01-test-files.txt with IMP-07 and IMP-00. Keep IMP-07's config defaults/overrides, env, run passes, proxy host, catalog, dispatch, MCP and Brief Studio paths (28 groups across SD-01). Stale import and three direct assertions of the deleted session predicate already removed only in S/tests/unit/agent-tools/mcp/agent-tool-mcp-run-session-id.test.ts; valid update per DEC-002, no replacement of non-product check: production derives normalized IDs then uses a registry map. Vectors and empty input retained; exercise real lookup below. |
| API-02 | UC-002 REQ-002 AC-003 | Keep project-task-index-status-load.integration: default skip is correct; separately enable its documented test gate on 4 projects × 50 tasks to prove config/bootstrap, restart and mixed ready/needs-update state; not a 20,000-task desktop benchmark. |
| API-03 | UC-002 REQ-002/003 AC-003 | Keep remaining ten IMP-00 paths: WebSocket status, team communication, four context file routes including size refusals, org files, restart workspace, server HTTP contract and run file changes. Real request handlers and process state, not just imports. |
| API-04 | UC-002 REQ-002 AC-002/003 | Keep extra team-agent-tools-mcp-lifecycle.integration: rejection, stop and restored session routing twice. Real indirect caller not selected by direct imports. |
| API-05 | UC-002 REQ-002 AC-002/003 | Keep extra agent-tools-mcp-json-text-lists.e2e: session activation, tools/call, accepted and refused input through dispatcher and result mapper. |
| API-06 | UC-002 REQ-002 AC-002/003 | Keep extra integrations-graphql.e2e: real built node with test vault; fresh catalog, refused paths/connect, import and removal with files intact. |
| API-07 | UC-001 REQ-003 AC-001 | Check committed cycles --ticket in clean scratch clone against current tracking snapshot. Avoid touching unrelated dirty edits. |

Out of scope: live provider credentials/CLI, hosting, real GitHub, UI/desktop, deployment, full scale benchmarking, untouched modules and independent namesakes. No changed behavior to cover there. NAS-80 predates scope (827 B). No rule changes or edits to frozen files or other worktrees. Stage only ticket evidence and reports.

API-02b (added after API-02): same opt-in command on base sources and tests in a private mount; distinguish setup regression from impact of this sweep.

API-REV-002: CRR-002 (8450287fd1) confirms API-02/02b are outside scope (urgent FU-003). Retain failed opt-in results separately; the existing gate is valid for AC-003. No new or changed test inputs.
