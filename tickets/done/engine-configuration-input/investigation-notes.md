# Investigation Notes · autobyteus-126 (Task 98 Round 25) · engine-configuration-input

## Investigation Meta

- Date: 2026-12-15 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/engine-configuration-input`, branch `codex/engine-configuration-input`, created right after `git fetch origin personal` from origin/personal `c091362d2517365c5985f2103ea49b9068dd00c8` (includes Round 24, autobyteus-124).
- S = `autobyteus-server-ts`.
- Authorities read (this conversation, 2026-12-15): solution-designer SKILL.md, requirements-engineering.md, ticket-scope.md, design-principles.md (whole), repository `DESIGN.md` (whole). Precedents: Round 22 (`tickets/done/collaboration-org-definition-type/`: a consumer-declared input contract) and Rounds 23–24 (`tickets/done/run-lifecycle-event-subject/`, `tickets/done/launch-signed-out-detail/`).

## Initial Request And Clarifications

- **User:** "Yesss let's only work on dependency ticket let's continue with the next round" (2026-12-15). Standing rule: I choose each round, one cut at a time. I measured this cut and proposed it to the Project Task Manager after autobyteus-124 was delivered.
- **Task autobyteus-126** (part of 98), IN_PROGRESS, depends on 124. My run cannot read part Tasks; the text is as the Project Task Manager pasted it (2026-12-15).
- **DIRECTION, as saved:** "The same approach as 122 and Round 22. Your change is an idea for the worker to check; the worker verifies and decides the exact shape: the engine's capability handler declares its own input contract, `ApplicationBackendConfiguration` (`readForBackend` / `resolveSecretForBackend`, typed with SDK contract types the engine already uses); the handler and the launcher use it instead of the Pick of the platform's service; the platform keeps passing its service, which the compiler checks at the launcher's construction. No behaviour change. Attention points: where the contract lives inside application-engine (the handler file, or a small types file the launcher also imports, without creating a new engine-internal cycle), and that it stays exactly the two methods the engine reads. Not in scope: application-engine <-> application-orchestration (a later round). Re-measure on the newest base."
- **CONSTRAINTS, as saved:** standing rules for 98 (architecture and code review, then finalization without asking, no release); re-fetch before the merge and tell the Project Task Manager the merge commit; no rule-file change (DESIGN.md, TESTING.md, RELEASE.md, GLOSSARY.md, AGENTS.md) without the user's yes on the exact wording; no publish, version or tag; no node touched; nothing against the user's node or real data (tests and a scratch setup only); bounded testing (one heavy job at a time, capped workers, no wait loops); nobody pauses without the founder's permission; do not disturb `codex/user-file-stale-etag` or its worktree; autobyteus-117, -123 and -125 stay parked.
- **DONE WHEN, as saved:**
  1. application-engine/ no longer imports application-platform/ (including type imports), and the module-cycle check shows application-engine <-> application-platform removed at depth 1 with 0 new pairs; depths 2 and 3 stay as they are unless a measured change is reported with its cause; the file-level cyclic group is not enlarged.
  2. Behaviour is unchanged: the backend's `configuration` capability returns the same values for `read` and `resolveSecret`, shown by the existing tests (the handler's unit test builds the handler three times) or a direct one if none pins it; the platform's service still fits the engine's declared contract (the compiler checks it); the emitted JavaScript of the changed files is the same apart from erased types; declaration emit has no errors.
  3. The server typecheck is at its baseline and the affected suites pass.
  4. Merged on origin/personal, docs synced where they name the module, worktree and branches cleaned up, follow-ups recorded, and the Project Task Manager told the merge commit.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | application-engine's only imports of application-platform are two identical type-only lines: `S/src/application-engine/services/application-engine-context-capability-handler.ts:2` and `S/src/application-engine/services/application-engine-launcher.ts:6`, `import type { ApplicationConfigurationService } from "../../application-platform/configuration/application-configuration-service.js"`. The ranking scan (statement regex, multi-line imports included) finds only these. | grep, scan |
| E2 | Both use only `Pick<ApplicationConfigurationService, "readForBackend" \| "resolveSecretForBackend">`: the handler's `applicationConfiguration` dependency (:16), used at :79 (`readForBackend(applicationId)`, the `configuration` / `read` operation) and :82 (`resolveSecretForBackend(applicationId, input.input.key)`, `resolveSecret`); the launcher's dependency (:42), only passed to the handler it builds (:54). | Read |
| E3 | The two methods on the platform's service: `readForBackend(applicationId: string): Promise<ApplicationConfigurationSnapshot>` (`S/src/application-platform/configuration/application-configuration-service.ts:141`) and `resolveSecretForBackend(applicationId: string, key: string): Promise<string>` (:153). `ApplicationConfigurationSnapshot` is an SDK contract type (`autobyteus-application-sdk-contracts/src/application-configuration.ts:146`, generic `M = undefined`); application-engine already imports `@autobyteus/application-sdk-contracts` in several files (e.g. `runtime/protocol.ts:24`, `worker/application-handler-context-factory.ts`). | Read, grep |
| E4 | **The other direction is the main line:** application-platform builds and runs the engine (4 files, 5 import lines: `runtime/application-platform-runtime-contracts.ts:18`, `runtime/create-application-orchestration-services.ts:19–20`, `runtime/build-application-platform-runtime.ts:12`, `runtime/application-platform-lifecycle-contracts.ts:14`). The platform's service reaches the launcher at `create-application-orchestration-services.ts:285` (the launcher is built at :280), from the platform's own input `applicationConfiguration: Pick<ApplicationConfigurationService, …>` (:120). | grep, Read |
| E5 | **Measured on this base** (evidence/SD-01-measure.log; throwaway worktree on `c091362d25`, removed): with the trial change committed, `check.mjs --ticket` → server depth 1 83/671/69 → 83/670/68, depths 2/3 unchanged (112, 132); totals d1 83→82, d2 224, d3 258; 0 new pairs; only `application-engine <-> application-platform` gone; review **no finding**. This worktree's base is the same commit, so the measurement holds. | Run (SD-01) |
| E6 | **No file edge added:** the trial removes two file edges (handler → service file, launcher → service file) and adds none: the launcher's new `type ApplicationBackendConfiguration` import is from the handler file, which it already imports (`ApplicationEngineContextCapabilityHandler`, :28). So no file-level cycle can grow (a cyclic group grows only with a new edge). | Read |
| E7 | Typecheck production 0, tests 848 in 275 files = baseline, PASS. Declaration emit (`tsc -p tsconfig.build.json --declaration --emitDeclarationOnly`): 0 errors; no emitted `.d.ts` under application-engine mentions application-platform. | Run (SD-01) |
| E8 | **Type equality:** a probe in src (removed after) shows the new type and the old Pick mutually assignable, and each method's `Parameters` and `ReturnType` `Equal`; only the negative control (`Promise<number>`) errors. | Run (SD-01) |
| E9 | **Emitted JavaScript** (`ts.transpileModule`, comments removed). Corrected by ARCH-REV-001 AR-001 (SR-003): the server package is ES modules (`S/package.json:5`, `"type": "module"`), but SD-01 transpiled with `module: NodeNext` and no file name, which emits CommonJS (`require`, `x_1.Name`) and hides a named import's layout. Emitted as ES modules (`module: ESNext`), the handler is identical, base vs trial; the trial's launcher differs only by a trailing comma in `import { ApplicationEngineContextCapabilityHandler, } from …`, left by the multi-line import after its `type` member is erased. The program is the same. With the type import on its own line (`import type { ApplicationBackendConfiguration } from "./application-engine-context-capability-handler.js";`), as the reviewer asked the implementer, the launcher is byte-identical too, so AC-002 holds as written. | Run (SD-01; ESM re-run 2026-12-15) |
| E10 | **What pins the behaviour:** `S/tests/unit/application-engine/application-engine-context-capability-handler.test.ts` builds the handler (:16 via `createHandler`, and :97, :118) and tests the `configuration` capability: `read` returns the service's snapshot and calls it with the host's application ID (:26–32); `resolveSecret` returns `{ value }` and calls with the host's ID and the worker's key, ignoring an ID in the input (:34–45); a typed refusal passes through (:47–55). Integration: `tests/integration/application-configuration/application-configuration-service.integration.test.ts` and `application-catalog-transition-secrets.integration.test.ts` call the service's two methods directly. No new test is needed: the change is type-only and the capability is pinned. | Read, grep |
| E11 | **Tests on this base (SD-01):** `tests/unit/application-engine`, `tests/unit/application-platform`, `application-run-control-service.test.ts`, `application-agent-tool-worker-invoker.test.ts` (both build the launcher): 26 files, 215 tests passed. Other launcher builders: `tests/integration/application-backend/application-engine-test-runtime.ts` (used by the application-backend integration tests). | Run, grep |
| E12 | **Whole-file dead-code check** of both touched files (every export and import): exports `ApplicationBackendConfiguration` (new; 1 importer, the launcher), `ApplicationEngineContextCapabilityHandler` (2 importers), `ApplicationEngineLauncher` (12). Every remaining import of both files is used (typecheck; read line by line). | grep (SD-01) |
| E13 | **Requirement-change test for the two pieces** (the engine's contract, the platform's service): a change to how the platform builds the snapshot or stores secrets touches only the service; the engine stopping to need `resolveSecret` touches only the contract; a new configuration operation touches both, as it does today. The contract re-states two method signatures, but it is the engine's input, typed by the SDK contract, and the compiler checks the platform's service against it where it is passed (E4) — the Round 22 ruling (a consumer-declared input contract, compiler-checked at the assigning site, is the fix for a misplaced piece, not a re-declared shape). | Analysis |
| E14 | Docs: `S/docs/modules/application_engine.md:62–63` says the host answers `context.configuration` "for its own application ID (`ApplicationConfigurationService`)" — still true (the platform supplies that service). No doc names the Pick or the import. | git grep |
| E15 | Remaining engine cycle, out of scope: application-engine → application-orchestration (2 files) vs the reverse (5 files). The handler's other dependencies (application-computers, application-agent-streaming) are one-way. | grep |

## Persisted Data And State Facts

- Nothing stored changes. No value crossing to the worker changes (E9, E10).

## Supplemental Artifact Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-01-measure.log` | Trial diff, cycle check, typecheck, declaration emit, type-equality probe, emitted-JS comparison, tests, whole-file export check | Evidence only |

## Assumptions, Unknowns And Risks

- None. Type-only change; emitted JS identical (E9); the capability is pinned (E10).

## Requirement Implications

- Two modified source files; no test change (E10).

## Notes For Architecture Design

- A misplaced piece (design principle 11): the engine's input is typed by reaching up into the module that builds the engine. The engine declares its input; the platform's service is checked against it where it is passed.
