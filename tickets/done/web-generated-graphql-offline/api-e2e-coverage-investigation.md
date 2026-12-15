# API/E2E coverage investigation · autobyteus-112, Task 98 Round 17

2026-12-15 · SR-001 approved requirements, SR-002 design, E1–5 and SD-01, ARCH-REV-001, IR-001, CRR-001. Small / Low, both reviews required by DEC-004 and passed. No supplements. Review tip b153144282, base a4048795bb. No non-ticket changes since implementation 1f9b6e0392 (git diff --name-only 1f9b6e0392 HEAD -- ':!tickets'). No merge this round.

## Boundary and validity
F = autobyteus-server-ts/tests/architecture/others/web-generated-graphql-current.test.ts. This is a process-environment change in a test. It builds the server's real schema from source, spawns the web check on that SDL and once more on a changed SDL. The web script calls pnpm via PATH. Corepack must resolve the caller's cache even though the child has an isolated home. No application, HTTP transport, persisted user data, legacy path or browser behavior changed. The tool cache can persist online just as in normal pnpm use. Version unification is outside scope (FU-001).

F **Still Valid**: success and intentional schema rejection via byte comparison are still required; rejecting a stale file, not just returning zero, matters. Preserve all three assertions. No durable addition, deletion or update by API/E2E: the real routine runner is the changed file itself. No substitute snapshot or mock. Other server tests do not exercise this child; use AC-004's suite differential for regression evidence. A disposable observer can establish the actual spawn allowlist without adding permanent test-of-test instrumentation. No unresolved upstream ambiguity.

## Project execution discovery
- Root AGENTS.md, TESTING.md (Choosing the path, Cheap gates and whole suites, Fresh-start build, Environments), autobyteus-server-ts/AGENTS.md and autobyteus-web/AGENTS.md; no nearer TESTING*.md. Test-only diff matches no build inputs. No operation, generated artifact, pin, schema or contract change. No standalone build.
- Root, server and web package.json, server vitest.config.ts and tests/setup/test-environment-isolation.ts: run pnpm -C autobyteus-server-ts exec vitest run tests/architecture/others/web-generated-graphql-current.test.ts --no-watch in the prepared ticket tree (shared packages and Prisma generated). Vitest forks, project test database setup, architecture retains caller tool settings. No live credentials, services, ports, migrations of user data or app instances.
- autobyteus-web/scripts/codegen-local.mjs --check --schema-file bypasses a server build and uses temporary output. Use a pnpm shim for installed Corepack 0.36.0 per TESTING.md; cache rule verified against /usr/lib/node_modules/corepack/dist/lib/corepack.cjs:13017. Linux arm64, scratch HOME/TMPDIR and disposable Corepack cache containing 10.28.2 root and 10.28.1 web. No changes to host configuration. Remove probe files after recording. Dec 15 host-load instruction: records only before 14:20 UTC; defer codegen and gates until then.

## Planned cases
| ID | Scenario and requirements | Method / decision |
|---|---|---|
| API-01 | Changed UC-001, REQ-001 AC-001: offline and cached | Reused IMP-01 vs 02a–c, 03, 05a–c: actual root, isolated runner and unprivileged cache variants; check logged uid per run |
| API-02 | Preserved UC-002, REQ-001 AC-002: online first use | Reused IMP-04: cold explicit cache, real download |
| API-03 | Preserved UC-003/004, REQ-002 AC-003: stale output, missing tool, blocked network | Reused IMP-06a–c: require specific failures, not any red. Every successful F also asserts changed schema refused |
| API-04 | UC-001/003, REQ-001/002 AC-001/003: real child isolation and two statuses | Temporary probe only: offline F via Corepack with explicit cache and unused fallback roots. Observe actual spawn keys, scratch paths, policy and current/changed exits; no replacement responses. Verify cleanup |
| API-05 | All UCs, REQ-003 AC-004: scope, suite and typechecks | Reused IMP-07,08,09,09b,10,12a–c. Same code and runner; suite required by AC-004 but no reason for duplicate execution |
| API-06 | REQ-003 AC-004 and ticket gates | pnpm check:module-cycles --ticket at review tip and web boundary/localization checks |

Update: low-load request withdrawn by Solution Designer at 13:44 UTC. Proceed serially, one worker.
