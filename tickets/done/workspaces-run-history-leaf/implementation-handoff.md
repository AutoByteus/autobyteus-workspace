# Implementation handoff · autobyteus-114 (Task 98 Round 18)

## Test Impact Plan

Before code changes · 2026-12-15 · base 0c6fd3a63b · approved SR-001 / SR-002, ARCH-REV-001 pass. Read DESIGN.md, TESTING.md, server AGENTS.md and TEST-CATALOG.md. S = autobyteus-server-ts; paths below relative to S. Searched across tests including gated suites for createLateApplicationHost, late-application-host, ApplicationRunVisibility, useApplicationRunVisibility, isFolderListed, listVisibleWorkspaces and the application runs setting. Traced both assembly sites to the GraphQL workspace list. No behavior, required input, config, schema, runtime module or shared test infrastructure changes.

- **workspaces** (UC-001/002, AC-001/002): compare src/workspaces/workspace-manager.ts with base, including JS emit, grep for run-history from src/workspaces and run the committed-tree cycle check. Keep tests/unit/workspaces, in particular workspace-manager.test.ts autobyteus-732 for the injected rule off/on, ordinary folders and opening by ID. Semantic-memory exclusions also stay.
- **server-lifecycle** (UC-003, AC-003): add tests/unit/compositions/late-application-host.test.ts. No test directly proves the studio passes that same visibility instance to Workspaces. Drive the real setting reader with test-owned values and stand-in owners through bind. Remove only the handoff call in a private view and require the test to fail. No production API added.
- **run-history** and **app-runtime** (UC-002/003, AC-004): keep tests/integration/run-history/application-run-visibility.integration.test.ts (real owners and storage, listing, recovery, removal and deletion; its reader is injected) after test:integration:prepare. Keep tests/unit/standalone-application-host (second caller, including lifecycle and delegation). Other history, streaming, archive and application-page tests use the supplier, settings or lists, not the erased consumer type. No setting, caller or supplier implementation changes.
- **others**: keep tests/architecture/others/application-framework-boundaries.test.ts for the named assemblies. Check catalog, licensing, artifact hygiene, cycles --ticket, secrets and both typechecks (AC-001/004). No fresh-build trigger, GraphQL generation or contract-package change. API/E2E owns remaining independent checks and web guards.
- All other groups: no reachable behavior changes. No full unit sweep, renderer, live-provider, device or release checks in implementation. Clean scratch environments and private loopback only; serialize heavy jobs. Existing tests and assertions unchanged.

## Upstream artifact package

- Worktree `/home/autobyteus/workspace/.codex/worktrees/workspaces-run-history-leaf`, branch `codex/workspaces-run-history-leaf`, base `0c6fd3a63b`. Records in `tickets/in-progress/workspaces-run-history-leaf`.
- [Approved requirements](requirements-doc.md) SR-001 and [design](design-spec.md) SR-002 at `d2d59200a5`: [investigation E1–E6](investigation-notes.md), [history](solution-revision-record.md), [handoff](solution-handoff.md), [SD-01](evidence/SD-01-measure.log).
- [Architecture review](design-review-report.md) and [revision record](architecture-review-revision-record.md) at `1892c3e0af`: ARCH-REV-001 Pass 10/10, no findings.

## Current implementation summary

Initial [IR-001](implementation-revision-record.md). Basis SR-001, SR-002 and ARCH-REV-001. CRR, API-REV, DR, rework and triggering findings: N/A. Test Impact Plan at `0332d3b8e5`; code and test at `d2357126d8`.

Workspaces now names only the folder question it asks. Run history still implements the policy. Studio and standalone pass the same object as before. No existing test or assertion changed.

## Routing classification

**task_size: Small; architectural_risk: Low — confirmed** (design § Task Size And Architectural Risk). One erased type change and one new test. No contract, runtime, persistence, release or workflow changes. No escalation. Lightweight self-review: the method name and argument type match, the type is local, and TypeScript emitted byte-identical JS (IMP-10). DEC-004 requires **independent Code Review**, so this is not eligible for direct validation without review.

## Reviewed behavior implementation trace

| Use case | Implementation and outcome | Evidence |
| --- | --- | --- |
| UC-001 · REQ-001/003 | S/src/workspaces/workspace-manager.ts: local unexported FolderListing at both the private field and useApplicationRunVisibility parameter. Removed the only import from run-history in workspaces. The reverse value import and re-export remain. | IMP-08, 10 |
| UC-002 · REQ-002 | The GraphQL workspaces resolver still calls listVisibleWorkspaces → isFolderListed. Ordinary folders stay listed; an installed app's folder is hidden while off, listed while on, still resolvable by ID. | IMP-04, including unchanged autobyteus-732 |
| UC-003 · REQ-002 | build-studio-server and start-standalone-application-host → createLateApplicationHost → useApplicationRunVisibility. The new S/tests/unit/compositions/late-application-host.test.ts checks one call by reference, the real ApplicationRunVisibility instance, and answers before binding, bound off/on, and after release. | IMP-01/02/04/05 |

Scope Guardrail: **Yes**. IMP-10 confirms just these two paths outside ticket records. No optional doc edit: S/docs/modules/workspaces.md:72–74 still describes the wiring accurately; Delivery owns docs sync.

## Design health, legacy and data

- **No Refactor Needed** beyond the reviewed type replacement. The class name was a type-level dependency, not a second implementation. The consumer declares the narrow shape; ownership, composition and rule stay separate. No design challenge. No shared base, generic common folder or lookup.
- Shared design guidance reapplied. No dead code in scope, legacy behavior, compatibility shim, exception or new follow-up. Workspace manager: 353 → 357 non-empty lines, +8/−3 in source; no size pressure.
- Persisted state **Not Affected** (design § Persisted Data / State Transition Decision). No migration, version check or stored field. No material new risks. TypeScript checks the supplier against the local method at the existing injection site.

## Checks run

Linux aarch64, Node 22.23.5, pnpm 10.28.2, Vitest 4.1.12. I = env -i, scratch HOME and TMPDIR, offline Corepack, private loopback-only network. V = pnpm -C autobyteus-server-ts exec vitest run PATHS --no-watch --reporter=verbose; server paths below relative to S. The server config points at tests/.tmp/server-data via tests/setup/prisma-env.ts. vi.stubEnv controls the setting read by AppConfig.get and is undone after the test; no mocked setting reader or real user data. No user node, credential, service or release action. Evidence through IMP-10 committed in `322cb86046`. Full local logs in `/tmp/leaf-114-a7mTC8`. All affected tests ran on the committed code; heavy jobs serialized.

| ID | Command / steps | Commit | Env | Exercises | Criteria | Result | Evidence | Look for |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | V tests/unit/compositions/late-application-host.test.ts | d2357126d8 | I | Studio visibility | AC-003 | Pass | [Case](evidence/IMP-01-wiring.excerpt.log) | 1 passed |
| IMP-02 | Remove only late-application-host.ts:32 in a private bind mount, repeat IMP-01 | d2357126d8 + mutation | I | Sensitivity to missing injection | AC-003 | Fail | [Expected red](evidence/IMP-02-mutation.excerpt.log) | called 1 times, but got 0 times |
| IMP-03 | pnpm -C autobyteus-server-ts test:integration:prepare | d2357126d8 | I | Fresh local server and prerequisites | AC-004 | Pass | [Build](evidence/IMP-03-prepare.log) | Integration test prerequisites are present |
| IMP-04 | V tests/unit/workspaces tests/unit/standalone-application-host tests/integration/run-history/application-run-visibility.integration.test.ts tests/unit/compositions/late-application-host.test.ts | d2357126d8 | I | Manager, standalone, real owners and studio wiring | AC-002–004 | Pass | [Cases](evidence/IMP-04-affected.excerpt.log) | 80 passed in 14 files, including autobyteus-732 |
| IMP-05 | V tests/architecture/others/application-framework-boundaries.test.ts | d2357126d8 | I | Assembly rules | AC-004 | Pass | [Cases](evidence/IMP-05-assemblies.excerpt.log) | 26 passed |
| IMP-06 | pnpm -C autobyteus-server-ts typecheck | d2357126d8 | I | Server and tests | AC-004 | Pass | [Server](evidence/IMP-06-server.log) | 848 in 275 files |
| IMP-07 | pnpm -C autobyteus-web typecheck | d2357126d8 | I | Web and cross-package imports | AC-004 | Pass | [Web](evidence/IMP-07-web.log) | 85 in 35 files |
| IMP-08 | pnpm check:module-cycles --ticket | d2357126d8 | I | Dependency graph | AC-001 | Pass | [Graph](evidence/IMP-08-cycles.log) | 3 gone, 0 new |
| IMP-09a | pnpm check:test-catalog | d2357126d8 | I | Test placement | AC-004 | Pass | [Catalog](evidence/IMP-09a-catalog.log) | 3637 test files in 65 groups |
| IMP-09b | python3 scripts/check_licensing.py | d2357126d8 | I | Licenses | AC-004 | Pass | [Licenses](evidence/IMP-09b-license.log) | Licensing is consistent |
| IMP-09c | python3 scripts/check_repository_artifact_hygiene.py | d2357126d8 | I | Tracked files | AC-004 | Pass | [Artifacts](evidence/IMP-09c-hygiene.log) | hygiene check passed |
| IMP-10 | git diff --stat 0c6fd3a63b HEAD, grep -rn run-history src/workspaces, compare TypeScript 5.9.3 ESM transpile of both revisions with the built JS | d2357126d8 | I | Scope and JS equivalence | AC-001/004 | Pass | [Scope](evidence/IMP-10-scope.log) | no match, SHA-256 447dcc97… on all three |
| IMP-11 | bash scripts/check_secrets.sh 0c6fd3a63b..HEAD | 322cb86046 | I | Ticket through IMP-10 | Hygiene | Pass | [Secrets](evidence/IMP-11-secret.log) | no secrets found |

IMP-02 is a required failure, not a product red. Before and after hashes outside the private mount match; IMP-04 reran the case on the real source. The 80 passes include Workspaces 52, standalone 22, integration 5 and the new case. Both typechecks report zero production errors with test-file counts at baseline. Nuxt prepare emitted duplicate store import warnings (getters and actions) outside this change.

IMP-10 harness notes: [first attempt](evidence/IMP-10-scope-unset-scratch.excerpt.log) omitted the scratch path from env -i. [Second](evidence/IMP-10-scope-default-cjs.excerpt.log) compared matching CommonJS results against an ESM build: standalone transpileModule does not read the package type. Passed the path explicitly and used a virtual .mts filename with the build options for both inputs. The result matches the actual ESM build. No project edits for these corrections.

Base merged this round: **No**. Target and merge base 0c6fd3a63b. IMP-08 ticket mode: 90→89, 225→224, 259→258. Gone: run-history ↔ workspaces at depth 1 and run-history/services ↔ workspaces at depths 2 and 3. No new pairs or warning. Delivery must re-fetch and verify integration before merge.

## Frontend rendered-result check

Not Applicable: type-only backend change. No rendered frontend, interaction or style changed.

## Downstream coverage and limits

Keep prior evidence for unchanged code. API/E2E owns independent coverage assessment, any remaining guards and executable sign-off. See Test Impact Plan for exclusions. Untracked dist folders from prerequisites are not ticket files. DEC-004: independent code review first, then validation and delivery; report the merge SHA to the Project Task Manager through the Solution Designer. No release, publish, version or tag.
