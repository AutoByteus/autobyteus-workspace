# Design Spec · The server tests type project reads the frontend SDK from source

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–003, REQ-001–004, AC-001–004, DEC-001–005).
- Evidence: investigation-notes.md E1–E12 (E1, E8–E10 measured in a fresh clone of base b8485fcf1b).
- Design: SR-002, 2026-12-14 UTC, Solution Designer.

## Current-State Read

The server type gate (`autobyteus-server-ts/scripts/typecheck.mjs`) compiles two projects. The **server tests** project (`tsconfig.tests.json`) extends the build config, which resolves workspace packages through their built `dist` (`"paths": {}`). One integration test imports the Brief Studio page's generated GraphQL client, and the frontend SDK **from source** (E2). The client imports the SDK by package name, which resolves to the SDK's `dist/index.d.ts`. Nothing in the gate builds that file (E3), so a clean tree fails with TS2307 (E1), while a developer tree with an old build passes.

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One config file (three `paths` entries and a comment) and one sentence in TESTING.md.
- **architectural_risk: Low.** No runtime code, no data, no build or release path. The changed file has one reader (E5), which no release runs (E6).
- Route: Small/Low matches the direct rule. Per the standing user rule (DEC-004), it goes to the Architecture Reviewer first, and gets an independent code review before merge.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E1 | R0-base.log | Clean-tree FAIL, 1 production TS2307 at graphql-client.ts:1 | Problem real on base | — |
| E2 | brief-studio-imported-package.integration.test.ts:129–137 | Test already compiles the SDK from source; the client pulls the `dist` view | One view of the SDK: source | — |
| E3 | S/package.json:15 | `prepare:shared` does not build the frontend SDK; the server does not depend on it | Do not add it to the server's build chain | — |
| E5, E6 | `git grep` over sources, workflows, Dockerfiles, scripts | `tsconfig.tests.json` is read only by typecheck.mjs; no release path runs the server typecheck | Change is confined to a developer gate | — |
| E7 | SDK package.json `exports`, tsconfig.build.json | Three public entries, `src` → `dist` one-to-one | Map all three (DEC-003) | — |
| E8, E9 | R1, R2 logs | Option B and option A both PASS with baseline unchanged | Both feasible; choose by rules 5 and 12 | — |
| E10 | R3 log | Under B, a misuse of `ApplicationClient` fails as a production error | Coverage kept | — |

## Intended Change

`autobyteus-server-ts/tsconfig.tests.json` gets a `paths` block that maps the frontend SDK's three public entries to their source files. The block replaces the empty `paths` the project inherits from tsconfig.build.json, inside this project only. The file's comment and TESTING.md:41 say so.

## Change Scope (Mandatory)

| File | Change | Why |
| --- | --- | --- |
| `autobyteus-server-ts/tsconfig.tests.json` | Add `compilerOptions.paths` with exactly the three entries below. Extend the header comment with one sentence on why | REQ-001, REQ-002, REQ-004 |
| `TESTING.md` (row "Server typecheck", line 41) | Say that the tests project reads `@autobyteus/application-frontend-sdk` from its source, so the gate needs no frontend SDK build | REQ-004 (E12) |

Not changed (REQ-003): `tsconfig.build.json`, `tsconfig.json`, `vitest.config.ts`, `package.json` (all scripts, including `prepare:shared`, `prepare:source`, `pretypecheck`), `scripts/typecheck.mjs`, `typecheck-baseline.json`, the integration test, application packages, the SDK, web, Docker, `.github`.

## Terminology

- **Tests project**: the `server tests` project of the server type gate (`tsconfig.tests.json`), as named in typecheck.mjs. **Frontend SDK**: `@autobyteus/application-frontend-sdk`. No new domain word.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path (evidence) | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | `pnpm typecheck` → `pretypecheck` (`prepare:source`) → typecheck.mjs → tsc `-p tsconfig.tests.json` → test → graphql-client.ts → package name → SDK `dist/index.d.ts` (missing) → TS2307 (E1, E2) | Same up to the package name → `paths` → SDK `src/index.ts` → resolved | DS-001 |
| UC-002 | Unchanged result | Same with `dist` present → resolves to `dist` (E9) | Resolves to `src` whether or not `dist` exists | DS-001 |
| UC-003 | Kept coverage | Misuse caught only where `dist` exists | Caught everywhere, as a production error (E10) | DS-001 |

## Relevant Supplemental Task Artifacts

None.

## Task Design Health Assessment (Mandatory)

- The problem's cause is a gate that reads a build output its prepare does not make. That is DESIGN.md rule 12's anti-pattern ("A gate that reads a package's build output does not build it").
- The fix removes the read rather than adding the build. Rule 12 then has nothing left to build for this package. Its other obligations are met below.
- No workaround: no exclusion, no suppression, no baseline growth, no computed import (design principle 13).

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

Not applicable. No data.

## Persisted Data / State Transition Decision

None.

## Data-Flow Spine Inventory

| Spine | Scope | UC | Attached at | Start | End | Governing owner | Why it matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary (tooling) | UC-001–003 | — | `pnpm -C autobyteus-server-ts typecheck` | `[typecheck] PASS/FAIL` | `scripts/typecheck.mjs` with the shared gate runner; resolution owned by `tsconfig.tests.json` | The clean-tree result of the gate |

## Primary Execution Spine(s)

DS-001: `pretypecheck` → `prepare:source` (core, contracts, backend SDK, Prisma; unchanged) → typecheck.mjs → `server src` project (unchanged) → `server tests` project → module resolution of `@autobyteus/application-frontend-sdk[/…]` via `paths` → SDK source → baseline comparison → result.

## Return Or Event Spine(s)

None.

## Bounded Local / Internal Spines

None.

## Spine Narratives (Mandatory)

| Spine | Narrative | Main nodes | Governing owner | Off-spine |
| --- | --- | --- | --- | --- |
| DS-001 | A developer runs the server typecheck. Its prepare builds what it already built. The tests project compiles the server's tests; when one reaches the Brief Studio client, the client's SDK import resolves to the SDK's source, the same files the test itself imports, and the client is checked against them. The gate compares errors with the baseline and passes | prepare, typecheck.mjs, tsc tests project | `tsconfig.tests.json` (resolution) | baseline (unchanged) |

## Spine Actors / Main-Line Nodes

`autobyteus-server-ts/package.json` (`pretypecheck`), `scripts/typecheck.mjs`, `tsconfig.tests.json`, the SDK's `src/`.

## Ownership Map

- `tsconfig.tests.json` owns how the tests project resolves modules, and now this one package's entries. `prepare:source` stays the only owner of the build outputs the gate reads. The SDK owns its public entries (`exports`); the mapping follows them.

## Thin Entry Facades / Public Wrappers

None.

## Off-Spine Concerns Around The Spine

| Concern | Spines | Serves | Responsibility | Why | Risk if misplaced |
| --- | --- | --- | --- | --- | --- |
| Baseline | DS-001 | gate | holds test-file error count | unchanged at 848/275 | a moved count would hide or invent errors |

## Existing Capability / Subsystem Reuse Check

| Need | Search terms | Places | Found | Decision |
| --- | --- | --- | --- | --- |
| Resolve a workspace package to source in a type project | `paths` in tsconfigs | S/tsconfig.json (`autobyteus-ts/*` → `../autobyteus-ts/src/*`) | Existing pattern for dev/vitest | Reuse the mechanism (`paths`), scoped to the tests project |
| Build the frontend SDK | `application-frontend-sdk` in scripts | integration-test-prerequisites.mjs | Builds it for the integration runtime | Not reused: the gate does not need the build (DEC-002) |

## Main Domain Subject Naming Check

| Subject | Name | Natural? | Same everywhere? | Drift risk | Action |
| --- | --- | --- | --- | --- | --- |
| Frontend SDK | `@autobyteus/application-frontend-sdk` | Yes | Yes | Low | none |

## Dependency Rules

- The server still declares no dependency on the frontend SDK. The mapping exists only in the type project that already compiles SDK source through the test (E2). No new package edge, no `package.json` change.

## Interface Boundary Mapping

- The SDK's public entries (E7) ↔ their source files: `.` → `src/index.ts`, `./computer-screen` → `src/computer-screen.ts`, `./agent-chat` → `src/agent-chat/index.ts`.

## Interface Boundary Check

- Only public entries are mapped. No wildcard into SDK internals, so deep imports stay impossible, as `exports` already makes them.

## Subsystem / Capability-Area Allocation

Server tooling (type gate configuration).

## Draft File Responsibility Mapping

See Change Scope.

## Reusable Owned Structures Check

None introduced.

## Shared Structure Tightness Check

Not applicable.

## Final File Responsibility Mapping

| File | Responsibility after the change |
| --- | --- |
| `autobyteus-server-ts/tsconfig.tests.json` | The tests project: src and tests under the build policy, except that the frontend SDK, which the server does not build, is read from its source |
| `TESTING.md` row "Server typecheck" | States the same for people running the gate |

## Applied Patterns

TypeScript `paths` (relative to the config file; no `baseUrl` needed, TypeScript ≥ 4.1; server pins ^5.9.3).

## Target Subsystem / Folder / File Mapping

No files move.

## Folder Boundary Check

Unchanged.

## Derived Layering

Unchanged.

## Legacy Removal Policy (Mandatory)

Nothing legacy remains. The dependency on the SDK's `dist` in this gate is removed, not kept beside the new path.

## Removal / Decommission Plan (Mandatory)

None. No script, step or file is removed.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Map only `.` and leave the subpaths on `dist` | Two resolutions of one package in one project; reopens the clean-tree split (DEC-003) |
| Also build the SDK "just in case" | Unneeded work (rule 5); two views again |

## Concrete Examples / Shape Guidance

Target `autobyteus-server-ts/tsconfig.tests.json` (the comment wording is the implementer's; the three entries are exact):

```jsonc
{
  // The server tests project of `pnpm typecheck` (scripts/typecheck.mjs): src and tests under the build policy
  // (tsconfig.build.json). rootDir is the repository root because tests import the shared ../test-support.
  // The frontend SDK is the exception: the server does not depend on it or build it, and the one test that reaches it
  // compiles it from source, so its public entries resolve to src here and the gate needs no SDK build.
  "extends": "./tsconfig.build.json",
  "compilerOptions": {
    "rootDir": "..",
    "noEmit": true,
    "declaration": false,
    "declarationMap": false,
    "paths": {
      "@autobyteus/application-frontend-sdk": ["../autobyteus-application-frontend-sdk/src/index.ts"],
      "@autobyteus/application-frontend-sdk/computer-screen": ["../autobyteus-application-frontend-sdk/src/computer-screen.ts"],
      "@autobyteus/application-frontend-sdk/agent-chat": ["../autobyteus-application-frontend-sdk/src/agent-chat/index.ts"]
    }
  },
  "include": ["src", "tests"],
  "exclude": ["dist", "node_modules"]
}
```

TESTING.md:41, intent: after "under the build type policy", add that the tests project reads `@autobyteus/application-frontend-sdk` from its source, so the gate needs no frontend SDK build. "It builds the shared packages first" stays true.

## Change / Refactor Sequence

1. Edit tsconfig.tests.json as above. 2. Edit TESTING.md:41. 3. Run the proofs below.

## DESIGN.md Rule 12 Obligations

- **What the gate reads, and who builds it.** Unchanged: `autobyteus-ts`, `@autobyteus/application-sdk-contracts` and `@autobyteus/application-backend-sdk` `dist`, and the Prisma client, all built by the gate's own `pretypecheck` → `prepare:source` (the one owner). The frontend SDK is now read from source, so it needs no build. Its own import of the contracts package resolves to the contracts `dist`, which `prepare:shared` already builds (E11).
- **Fresh-start proof:** AC-001. A fresh clone of the ticket branch, `pnpm install --frozen-lockfile` only, then `pnpm -C autobyteus-server-ts typecheck`. The SDK `dist` must not exist before or after.
- **Build-only release run: not applicable, by evidence, not waived.** The rule asks for it so that a changed gate or build step is proven on the release runner. This change touches no build step, and the only reader of the changed file is the server typecheck, which no release path runs: no workflow, no Dockerfile, no release script. The desktop build runs the web typecheck, whose cross-package project does not reach the server's tests (E5, E6). The release run would therefore not execute the changed file. AC-004 re-checks the "one reader" fact on the final branch. **Reviewer attention:** if the Architecture Reviewer reads rule 12 as requiring the run regardless, the run is `pnpm release:test --ref codex/server-typecheck-frontend-sdk` before merge (RELEASE.md).

## Key Tradeoffs

- Source resolution vs. the "build policy" uniformity of the tests project. We take one documented exception for a package that is outside the server's build. In return, the gate does not depend on a build the server never needs.

## Risks

- R1 (investigation-notes): a new SDK entry needs a new mapping line. It fails visibly (TS2307) on any tree without the SDK `dist`, so it cannot pass silently.
- R2: none on runtime. The resolution is type-only for this project (`noEmit`; graphql-client's import is `import type`).

## Design Walk (Mandatory)

- A clean clone runs the gate: prepare builds core, contracts, backend SDK and Prisma. The `server src` project passes (0). The tests project reaches the client, maps the SDK to source and type-checks against it: 848 test-file errors, as baselined. PASS (E8).
- A tree with a stale SDK `dist`: the mapping wins over `exports`, so the stale `dist` is never read. Same result.
- A misuse in the client: production error (E10).
- A server build, vitest run, web typecheck or Docker build: they never read tsconfig.tests.json (E5, E6). No change.

## Guidance For Implementation

- Keep the diff to the two files. Do not touch prepare scripts or the baseline.
- Proofs to record (logs in the ticket's evidence folder): AC-001 (fresh clone, frozen install, gate; show no SDK `dist` before and after); AC-002 (after building the SDK, same counts); AC-003 (temporary misuse in graphql-client.ts → production error, then reverted; never committed); AC-004 (`git diff --stat` against the base; `git grep -n tsconfig.tests -- ':!tickets'`).
- Also run `pnpm -C autobyteus-web typecheck` once (TESTING.md "Both typechecks"). It is not expected to change.
- No user nodes, no real data, no release.
