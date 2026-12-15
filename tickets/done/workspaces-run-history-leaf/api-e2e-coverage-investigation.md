# Coverage investigation · autobyteus-114 / Task 98 Round 18
2026-12-15 · SR-001/002, E1–6, ARCH-REV-001, IR-001, CRR-001. Small / Low, both reviews required and passed. Review tip 070cfe56b5 vs 0c6fd3a63b. git diff --name-only d2357126d8 HEAD -- ':!tickets' empty: checks from implementation still apply, no base merge.

## Boundary and supported scenarios
S = autobyteus-server-ts. Changed UC-001: the workspaces consumer needs one structural method rather than a type import from run-history. No new import of another package. Preserved UC-002/003: studio and standalone assemble the real visibility; GraphQL workspaces lists ordinary folders and applies the current Show application runs setting to owned folders. Inspect registration and ID access during setting changes. No change in state format, legacy behavior, transport, configuration, client or UI. No unsupported scenarios or unresolved design issues.

## Discovery and environment
- Root AGENTS.md, TESTING.md (Choosing the path, Cheap gates, Fresh-start build, Environments), S/AGENTS.md and TEST-CATALOG.md. No closer testing guide. Source diff removes a type import; test imports within package. Neither triggers fresh-build proof. No contract or operation edits. Full suite not justified for erased type and isolated new test.
- Root, server and web package.json; S/vitest.config.ts with isolated server fork setup; S/tests/setup/prisma-env.ts. Reuse prepared integration build from IMP-03. No live provider, ports, running node, desktop or user data. Sequential checks and clean environment; use Corepack with scratch cache containing both pnpm pins for project gates.
- For an independent check use node --input-type=module in S against dist, hash-check manager against IMP-10. Use private offline process, scratch HOME/TMPDIR and AppConfig data. Follow tests/helpers/application-storage-composition.ts: storage capability, application folder allocation with real platform store, installed bundle fixture. Public manager APIs and production GraphQL schema. Close workspaces, remove probe data. No production service to start.

## Cases and durable decisions
| Case | Scenario and criteria | Method and validity |
|---|---|---|
| API-01 | UC-001 REQ-001/003 AC-001/004 | Reused IMP-10 scope, grep and ESM equivalence; check local type and comment. Compare graph separately |
| API-02 | UC-003 REQ-002 AC-003 | Reused IMP-01/02. New tests/unit/compositions/late-application-host.test.ts Still Valid: injection once and identity, real setting, bind/release and missing-line mutant |
| API-03 | UC-002/003 REQ-002/003 AC-002–004 | Reused IMP-03–05. tests/unit/workspaces including autobyteus-732, tests/unit/standalone-application-host, tests/integration/run-history/application-run-visibility.integration.test.ts and architecture assembly rules Still Valid. Check real storage and unchanged assertions |
| API-04 | UC-002/003 REQ-002 AC-002/003 | Temporary executable probe only: connect GraphQL workspaces, real manager, host and owner store through setting changes. Existing cases prove each responsibility but inject opposite sides. No need for a second durable fixture for unchanged runtime |
| API-05 | All REQ-003 AC-004 | Reused IMP-06/07/09a–c, baseline types, placement, license and artifact gates |
| API-06 | UC-001 REQ-003 AC-001 | pnpm check:module-cycles --ticket on review tip and web boundary/localization checks |

No additional test changes, retirements or stale expectations. Other run-history behavior and web journeys outside changed boundary. No data transition or compatibility layer to validate.
