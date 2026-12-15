# Design Spec · Round 25 · The application engine declares its own configuration input

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–003, REQ-001–003, AC-001–003, DEC-001–004). Task autobyteus-126.
- Evidence: investigation-notes.md E1–E15. Design: SR-002, 2026-12-15 UTC, Solution Designer.
- Authorities read: design-principles.md (whole), repository `DESIGN.md` (whole), ticket-scope.md; precedents Rounds 22–24.

## Current-State Read

- The platform builds and runs the engine (E4). The engine types its configuration input as `Pick<ApplicationConfigurationService, "readForBackend" | "resolveSecretForBackend">`, importing the platform's service type in the handler (:2, :16) and the launcher (:6, :42), which only passes it on (:54) (E1, E2).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** Two source files, types only; no test change.
- **architectural_risk: Low.** Emitted JS identical (E9); type equality proven with a negative control (E8); behaviour pinned by existing tests (E10); nothing stored.
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported |
| --- | --- | --- | --- |
| E1–E3 | handler.ts:2, :16, :79, :82; launcher.ts:6, :42, :54; service.ts:141, :153 | Two methods used; their types are SDK contract types and `string` | The engine declares them |
| E4 | create-application-orchestration-services.ts:280, :285 | The platform passes its service to the launcher | Compiler checks the fit there |
| E5–E9 | SD-01 | d1 83→82, review no finding; no file edge added; typecheck baseline; d.ts 0 errors; types equal; JS identical | Shape confirmed on this base |
| E10 | handler test :26–55 | `read`, `resolveSecret`, refusal pinned | No new test |
| E13 | Analysis | Separate pieces pass the requirement-change test | Consumer-declared contract |

## Data Contract

- No stored shape changes; the worker-facing `context.configuration` answers are unchanged (REQ-002). Persisted data: **Not Affected**.

## Intended Change

### 1. `autobyteus-server-ts/src/application-engine/services/application-engine-context-capability-handler.ts`

- Replace :2 (`import type { ApplicationConfigurationService } from "../../application-platform/…"`) with `import type { ApplicationConfigurationSnapshot } from "@autobyteus/application-sdk-contracts";`.
- Before the class, declare:
  ```ts
  /** What the engine reads of an application's configuration to answer its backend's `configuration` capability (the platform's configuration service supplies it). */
  export type ApplicationBackendConfiguration = Readonly<{
    readForBackend(applicationId: string): Promise<ApplicationConfigurationSnapshot>;
    resolveSecretForBackend(applicationId: string, key: string): Promise<string>;
  }>;
  ```
- :16 `applicationConfiguration: Pick<ApplicationConfigurationService, …>` → `applicationConfiguration: ApplicationBackendConfiguration;`.

### 2. `autobyteus-server-ts/src/application-engine/services/application-engine-launcher.ts`

- Delete :6 (the platform import).
- :28 `import { ApplicationEngineContextCapabilityHandler } from "./application-engine-context-capability-handler.js";` → also import `type ApplicationBackendConfiguration` from the same file.
- :42 `applicationConfiguration: Pick<ApplicationConfigurationService, …>` → `applicationConfiguration: ApplicationBackendConfiguration;`.

- The exact trial diff is in `evidence/SD-01-measure.log` (2 files, 13 insertions, 5 deletions). The implementer owns the exact form (e.g. import layout, comment wording) within REQ-001.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `S/src/application-engine/services/application-engine-context-capability-handler.ts` | Modify: platform import replaced; contract declared and used | REQ-001 |
| `S/src/application-engine/services/application-engine-launcher.ts` | Modify: platform import removed; dependency typed with the contract | REQ-001 |

Deliberately left alone (Keep): `ApplicationConfigurationService` and its users; `create-application-orchestration-services.ts` (its input keeps its own Pick of its own module's service, :120); the handler's other dependencies; tests (E10); docs (E14). Follow-ups found during design: none (application-engine <-> application-orchestration is a later round of 98, not a follow-up).

## Terminology

- No new word. `ApplicationBackendConfiguration` names what the backend's configuration capability is answered from, after the SDK's `ApplicationConfiguration` (`read`, `resolveSecret`) and the service's `…ForBackend` methods.

## Use Cases And Production Paths (Mandatory)

- UC-002/UC-003: worker `context.configuration.read()` / `.resolveSecret(key)` → engine protocol context capability → `ApplicationEngineLauncher` → `ApplicationEngineContextCapabilityHandler.handle` (:76–87) → `applicationConfiguration.readForBackend(applicationId)` / `.resolveSecretForBackend(applicationId, key)` → the platform's `ApplicationConfigurationService` (passed at `create-application-orchestration-services.ts:285`). Only the declared type of the dependency changes.

## Task Design Health Assessment (Mandatory)

- Change posture: refactor (dependency direction). Root cause: the engine's input typed through the module that builds it (Principle 11, misplaced piece). Refactor needed now: yes, this is the round.

## Spines

- Unchanged.

## Ownership Map

- application-engine owns its input contract (what it reads to answer the capability); application-platform owns the configuration service that fulfils it.

## Ownership Overlap Check (Principle 10)

- One pass. Items: the engine's contract (two method signatures) and the platform's service (their implementation, and everything else it does). Separate owners, with the requirement-change test (E13): how the platform builds the snapshot or keeps secrets touches only the service; the engine no longer needing one of the methods touches only the contract; a new configuration operation touches both, exactly as with today's Pick. The re-stated signatures are compiler-checked against the service where the platform passes it (`:285`); a drift fails the typecheck (Round 22 ruling). Nothing else found.

## Existing Capability / Subsystem Reuse Check

- Searched application-engine and the SDK contracts for an existing type with these two methods: the SDK's `ApplicationConfiguration` has the worker-side shape (`read()`, `resolveSecret(key)` → `ApplicationSecret`, no application ID), not the host side; nothing in the engine declares the host side. Its `ApplicationConfigurationSnapshot` is reused.

## Dependency Rules

- application-engine must not import application-platform (this round's outcome); the cycle check enforces it.
- Removed file edges: handler → `application-platform/configuration/application-configuration-service.ts`; launcher → the same. Added: none (the launcher → handler edge exists, :28; the SDK contracts are a package, already imported by the engine).
- Kept: application-platform → application-engine (E4), the main line.

## Interface Boundary Mapping / Check

- The handler's and launcher's constructor inputs keep the same structural type (E8); every caller compiles unchanged (typecheck baseline, E7).

## Empty Indirection Check (Principle 8)

- No new layer: a type naming the engine's input.

## Folder Boundary Check

- 0 new pairs; review "no finding" (E5).

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: both application-platform imports in application-engine.
- Dead code in the touched files, checked export by export and import by import (E12): none; every export has importers, every import is used.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Keep a re-export of the platform's type in the engine | Keeps the edge |
| A separate types file for the contract | One type, one caller, one pass-through; the launcher already imports the handler's file (DEC-002) |
| Move `ApplicationConfigurationService` into the engine | It is the platform's configuration owner, used by its API, bundles and secrets; the engine needs two methods |

## Change / Refactor Sequence

1. The two-file change (one commit).
2. Cycle check (commit first) including its review block; grep AC-001; typecheck; declaration emit; type-equality probe (src, not committed) with a negative control; emitted-JS comparison (base vs head, both files); the affected suites (AC-003).

## DESIGN.md Rule 12 Obligations

- **Triggered** (corrected in SR-003 after the implementer's question; SR-002 said "not triggered"). The handler newly imports `@autobyteus/application-sdk-contracts`, a workspace package: rule 12's "an import from one workspace package into code another package's gate compiles", and TESTING.md's Fresh-start build trigger "a new import of another workspace package in any file the build type-checks" (`TESTING.md:335`). Nothing else changes: no `package.json`, tsconfig, script, workflow or lockfile; the server already depends on the package and imports it in application-engine (E3).
- **What the gates read:** the package's build output (`dist/`, through its `exports`). **The prepare step that builds it, the gate's own:** `autobyteus-server-ts` `prepare:shared` (`--filter @autobyteus/application-sdk-contracts … build`), reached by `pretypecheck` and `prebuild` → `prepare:source` (`S/package.json:15–20`). The one existing owner is used; no second list.
- **Which release paths compile this file:** the Server Docker Release (`Dockerfile.monorepo:47`, `pnpm -C autobyteus-server-ts build`) and the desktop build (`autobyteus-web` `build:electron:*`: `pnpm typecheck`, whose cross-package test project compiles the server files the web tests import, then `prepare-server`, the server build).
- **Proof (DEC-005):** API/E2E's Fresh-start build: a fresh clone of the implementation commit (`git clone --no-local`), `pnpm install --frozen-lockfile` alone, then from the clone `pnpm -C autobyteus-server-ts typecheck`, `pnpm -C autobyteus-server-ts build` and `pnpm -C autobyteus-web typecheck`, each to its baseline/pass. The implementer's own clean-clone typechecks count as implementation checks; API/E2E may reuse them under shared/reusing-test-results.md if they ran on the same commit, but the server build is still needed.
- **Not required:** the desktop packaging (`build:electron:*`), the Docker image and the build-only release run (`RELEASE.md:308–319`). No release workflow, packaging, runner or build step or gate changes, and both release paths compile this file only through the server build and the web typecheck above, after the same frozen install. Record them as "not run, not required (DEC-005)".

## Key Tradeoffs / Risks

- None beyond DEC-002's choice of file.

## Design Walk (Mandatory)

- UC-001: grep empty; d1 82, 0 new, review no finding; no file edge added (measured).
- UC-002/UC-003: JS identical; the handler test pins both operations and the refusal; the platform's service compiles against the contract at :285.

## Guidance For Implementation

- Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared` (from `autobyteus-server-ts`). Never commit `dist/`.
- The cycle check reads committed trees: commit first, then `node scripts/module-cycles/check.mjs --ticket`; read its review block.
- Emitted-JS comparison, declaration emit and type probe: SD-01 method.
- No user nodes or real data; no release, publish, version or tag. Do not touch `codex/user-file-stale-etag`, its worktree, or `app-data-migrations/frozen/`.
