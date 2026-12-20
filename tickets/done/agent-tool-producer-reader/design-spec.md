# Design Spec · Round 26 · Application agent tools declare what they read of orchestration

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–003, REQ-001–004, AC-001–004, DEC-001–005). Task autobyteus-132.
- Evidence: investigation-notes.md E1–E17. Design: SR-002, 2026-12-20 UTC, Solution Designer.
- Authorities: design-principles.md, repository `DESIGN.md` (rule 12), `TESTING.md` "Fresh-start build", `RELEASE.md` "Build-only release run", ticket-scope.md; precedents Rounds 22 and 25.

## Current-State Read

- The gateway imports two orchestration types (E1): a Pick of the availability service and the combined ownership reader, of which it calls one member (E2). That member is declared in orchestration but typed with agent-tools' identity (E3); its sibling member already lives outside orchestration (E4).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** Three source files, types only; two one-line test edits.
- **architectural_risk: Low.** Emitted JS identical (E12); types equal with a negative control (E11); nothing stored.
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported |
| --- | --- | --- | --- |
| E1–E3 | gateway.ts:9–10, :18–20, :34, :52–53; ownership-service.ts:20–24, :66, :116 | Two inputs, two methods used; the producer member is agent-tools' need | Agent-tools declares both |
| E4 | application_orchestration.md:305–315 | The sibling member's type already moved out so its consumer need not import orchestration | Same treatment |
| E5–E6 | platform runtime :107, :221, :379 | The combined reader stays for the platform | Compose, don't re-state |
| E7–E9, E11–E14 | SD-01 | Pair gone at d1–d3, no finding; no file edge; typecheck baseline; d.ts clean; types equal; JS identical; 84/85 (env) | Shape confirmed on this base |
| E10 | two tests | Stub member never called, now excess | Drop it |
| E15 | route file; S/package.json:15–20; Dockerfile.monorepo:47 | New workspace-package import | Fresh-start proof |

## Data Contract

- No stored or exchanged shape changes. Persisted data: **Not Affected**.

## Intended Change

### 1. `autobyteus-server-ts/src/application-agent-tools/domain/application-agent-tool-route.ts`

- Add `import type { ApplicationAgentToolCaller } from "@autobyteus/application-sdk-contracts";`.
- After `ApplicationAgentToolExecutionIdentity` (:7–18), declare:
  ```ts
  /** The live agent that produced a tool call, for its route's identity (application orchestration supplies it). */
  export type ApplicationAgentToolProducerReader = Readonly<{
    requireLiveApplicationToolProducer(identity: ApplicationAgentToolExecutionIdentity): Promise<ApplicationAgentToolCaller>;
  }>;
  ```

### 2. `autobyteus-server-ts/src/application-agent-tools/services/application-agent-tool-gateway.ts`

- Delete :9–10 (both orchestration imports); import `type ApplicationAgentToolProducerReader` from the route file (already imported, :2–4).
- Before the class, a module-private input:
  ```ts
  /** Whether the tool's application is active; throws when it is not (application orchestration supplies it). */
  type ApplicationAgentToolAvailability = Readonly<{
    requireApplicationActive(applicationId: string): Promise<void>;
  }>;
  ```
- :18 `availability: ApplicationAgentToolAvailability;` · :20 `ownership: ApplicationAgentToolProducerReader;`.

### 3. `autobyteus-server-ts/src/application-orchestration/services/application-run-ownership-service.ts`

- Add `ApplicationAgentToolProducerReader` to the existing route-file import (:5–7).
- :20–24 → `export type ApplicationRunOwnershipReader = LiveApplicationRunOwnershipReader & ApplicationAgentToolProducerReader;`. The class (:66) and its method (:116) are unchanged.

### 4. Tests

- Delete `hasLiveRunOwnership: vi.fn(async () => true),` at `S/tests/unit/application-agent-tools/application-agent-tool-gateway.test.ts:42` and `S/tests/integration/agent-tools/mcp/application-agent-tools-mcp-routes.integration.test.ts:89`.

- The exact trial diff is in `evidence/SD-01-measure.log`. The implementer owns import layout and comment wording within REQ-001/002. Keep each `import type` on its own line or a single line, so the ES-module output stays byte-identical (Round 25 AR-001).

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `S/src/application-agent-tools/domain/application-agent-tool-route.ts` | Modify: producer reader declared; SDK type import | REQ-001 |
| `S/src/application-agent-tools/services/application-agent-tool-gateway.ts` | Modify: orchestration imports removed; inputs typed with agent-tools' types | REQ-001 |
| `S/src/application-orchestration/services/application-run-ownership-service.ts` | Modify: combined reader composed | REQ-002 |
| `S/tests/unit/application-agent-tools/application-agent-tool-gateway.test.ts` | Modify: one stub line removed | REQ-003 |
| `S/tests/integration/agent-tools/mcp/application-agent-tools-mcp-routes.integration.test.ts` | Modify: one stub line removed | REQ-003 |

Deliberately left alone (Keep): `LiveApplicationRunOwnershipReader`; `ApplicationAvailabilityService`; the platform runtime contracts and wiring (E5); other agent-tools files. Follow-ups found during design: none.

## Terminology

- No new word. `ApplicationAgentToolProducerReader` names the producer of an application agent tool call, after the member it holds.

## Use Cases And Production Paths (Mandatory)

- UC-002: MCP / agent tool call → `ApplicationAgentToolGateway.invoke` → `availability.requireApplicationActive(applicationId)` (refusal → `APPLICATION_TOOL_UNAVAILABLE`) → catalog freshness → `ownership.requireLiveApplicationToolProducer(route.identity)` → payload validation → worker invocation. The platform supplies `ApplicationAvailabilityService` and `ApplicationRunOwnershipService` (`build-application-platform-runtime.ts:218–221`). Only the declared input types change.
- UC-003: `hostManagement.runOwnership.hasLiveRunOwnership` → `ApplicationRunOwnershipService`. Untouched.

## Task Design Health Assessment (Mandatory)

- Change posture: refactor (dependency direction). Root cause: agent-tools' input member declared in orchestration, and the gateway's inputs typed through orchestration (Principle 11, misplaced piece). Refactor needed now: yes, this is the round.

## Spines

- Unchanged.

## Ownership Map

- application-agent-tools owns what the gateway reads: the producer reader (exported, as orchestration implements it) and the availability input (private). application-orchestration owns the service that fulfils both, and the combined reader the platform hands out. runtime-management keeps the studio's live-ownership port.

## Ownership Overlap Check (Principle 10)

- One pass. Items: the producer reader (agent-tools), the live-ownership port (runtime-management), the combined reader (orchestration), the availability input (agent-tools, private) vs `ApplicationAvailabilityService` (orchestration). Requirement-change test (E16): how orchestration resolves a producer touches only the service; agent-tools needing more of the producer touches its type and the service, as today; the studio's rule touches only the live-ownership port. The combined reader is the intersection of the two ports, not a second declaration of either member. The availability input re-states one method signature, compiler-checked where the platform passes the service (`build-application-platform-runtime.ts:218–221`; Round 22 ruling). Nothing else found.

## Existing Capability / Subsystem Reuse Check

- Searched agent-tools for an existing producer or availability port: none. The identity type and the SDK's `ApplicationAgentToolCaller` are reused.

## Dependency Rules

- application-agent-tools must not import application-orchestration (this round's outcome); the cycle check enforces it.
- Removed file edges: gateway → `application-availability-service.ts`; gateway → `application-run-ownership-service.ts`. Added: none (E8). New package import: the route file → `@autobyteus/application-sdk-contracts` (a package the module already uses; DEC-004).
- Kept: orchestration → agent-tools (E6), the main line.

## Interface Boundary Mapping / Check

- The gateway's constructor input keeps the same structural type except for the excess-property check on the narrower `ownership` (E10); the platform's wiring compiles unchanged (E9).

## Empty Indirection Check (Principle 8)

- No new layer: two types naming the gateway's inputs.

## Folder Boundary Check

- 0 new pairs; review "no finding" (E7).

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: both orchestration imports in agent-tools; the member's declaration in orchestration (now composed).
- Dead code in the touched files, export by export and import by import (E14): none.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Keep re-stating the member in orchestration's reader | Two declarations of one signature; composing keeps one |
| Declare the producer reader in the gateway file | Adds a file edge from orchestration's service to agent-tools' gateway (DEC-002) |
| Move `ApplicationRunOwnershipReader` whole into agent-tools | Its other member is runtime-management's studio port; the platform hands the combined reader out |

## Change / Refactor Sequence

1. Source and test edits (one commit, or source then tests).
2. Cycle check (commit first) including its review block; AC-001 grep; typecheck; declaration emit; type probe (src, not committed) with a negative control; ES-module emitted-JS comparison (base vs head, three files); the affected suites, the Brief Studio integration on a built bundle (AC-003); the fresh-start proof (AC-004).

## DESIGN.md Rule 12 Obligations

- **Triggered** by the route file's new import of `@autobyteus/application-sdk-contracts` (TESTING.md `:335`), although agent-tools already imports that package in 5 files and nothing else changes: no `package.json`, tsconfig, script, workflow or lockfile.
- **What the gates read:** the package's `dist/` (through its `exports`). **Its own prepare step:** `S/package.json:15` `prepare:shared`, reached by `pretypecheck` (:20) and `prebuild` (:17) through `prepare:source` (:16); the one existing owner.
- **Release paths that compile the file:** the Server Docker Release (`S/docker/Dockerfile.monorepo:47`) and the desktop build (`autobyteus-web` `typecheck`, then `prepare-server`).
- **Proof (DEC-004 / AC-004):** fresh clone (`git clone --no-local`) of the implementation commit; `pnpm install --frozen-lockfile` alone; then `pnpm -C autobyteus-server-ts typecheck`, `pnpm -C autobyteus-server-ts build`, `pnpm -C autobyteus-web typecheck`. Not required: desktop packaging, the Docker image, the build-only release run (no `RELEASE.md` "Build-only release run" item changes).

## Key Tradeoffs / Risks

- None beyond DEC-002's choice of file.

## Design Walk (Mandatory)

- UC-001: grep empty; d1/d2/d3 81/223/257, 0 new, review no finding; no file edge added (measured).
- UC-002: JS identical; the gateway tests call both inputs; the platform's services compile against the new inputs at `:218–221`.
- UC-003: untouched; the architecture test at `:2674` unaffected.

## Guidance For Implementation

- Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared` (from `autobyteus-server-ts`). Never commit `dist/`.
- The cycle check reads committed trees: commit first, then `node scripts/module-cycles/check.mjs --ticket`; read its review block.
- Emitted JS: `ts.transpileModule` with `module: ESNext` (the server is an ES-module package), comments removed.
- The Brief Studio integration needs `applications/brief-studio/dist/importable-package` built.
- No user nodes or real data; no release, publish, version or tag (release hold for #882). Do not touch `codex/user-file-stale-etag`, its worktree, or `app-data-migrations/frozen/`.
