# Investigation Notes · autobyteus-132 (Task 98 Round 26) · agent-tool-producer-reader

## Investigation Meta

- Date: 2026-12-20 UTC (first trial 2026-12-16 on `5063272bc2`). Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/agent-tool-producer-reader`, branch `codex/agent-tool-producer-reader`, created right after `git fetch origin personal` from origin/personal `d82f742a4e5769a69608786a3532fdec05cca519`.
- S = `autobyteus-server-ts`.
- Authorities: solution-designer SKILL.md, requirements-engineering.md, ticket-scope.md, design-principles.md, repository `DESIGN.md` (rule 12 re-read 2026-12-16), `TESTING.md` "Fresh-start build", `RELEASE.md` "Build-only release run". Precedents: Round 25 (`tickets/done/engine-configuration-input/`, consumer-declared input; its SR-003 lessons: ES-module emit comparison, rule 12 for any new workspace-package import), Round 22 (consumer-declared contract ruling).

## Initial Request And Clarifications

- **User:** standing direction for Task 98 ("you decide, same approach, slowly and steady"); 2026-12-16: "Let's continue" (and asked why I had stopped after Round 25: my mistake, recorded).
- **Task autobyteus-132** (part of 98), IN_PROGRESS, created by /project_task_manager from my measured proposal (its description holds the proposal verbatim, with SD-01 attached). Done when: merged on personal, verified with my gates, cleaned up, follow-ups recorded; no release (the release hold for #882 stays). My run cannot read part Tasks; the text is as the Project Task Manager pasted it (2026-12-20).
- **Release hold (2026-12-20, founder side via the Project Task Manager):** no beta or stable release from personal until #882 is merged and confirmed. This round cuts no tag.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | application-agent-tools' only imports of application-orchestration are two type-only lines in `S/src/application-agent-tools/services/application-agent-tool-gateway.ts`: :9 `ApplicationAvailabilityService` and :10 `ApplicationRunOwnershipReader`. The ranking scan (statement regex, multi-line imports included) finds only these. | grep, scan |
| E2 | The gateway uses `availability: Pick<ApplicationAvailabilityService, "requireApplicationActive">` (:18), called at :34, and `ownership: ApplicationRunOwnershipReader` (:20), of which it calls only `requireLiveApplicationToolProducer(route.identity)` (:52–53). | Read |
| E3 | `ApplicationRunOwnershipReader` (`S/src/application-orchestration/services/application-run-ownership-service.ts:20–24`) = `LiveApplicationRunOwnershipReader` (runtime-management) `& Readonly<{ requireLiveApplicationToolProducer(identity: ApplicationAgentToolExecutionIdentity): Promise<ApplicationAgentToolCaller> }>`. The second member is agent-tools' need, typed with agent-tools' own `ApplicationAgentToolExecutionIdentity` (`S/src/application-agent-tools/domain/application-agent-tool-route.ts:7`, imported by the service at :5–7) and the SDK's `ApplicationAgentToolCaller`. `ApplicationRunOwnershipService implements ApplicationRunOwnershipReader` (:66); the method is at :116. | Read |
| E4 | **Precedent, the sibling member:** `S/docs/modules/application_orchestration.md:305–315`: the `hasLiveRunOwnership` port's type, `LiveApplicationRunOwnershipReader`, "lives in `runtime-management/domain/application-owned-run.ts`, so run history reads it without importing application orchestration". The tool-producer member has no such home yet. | Read |
| E5 | **Other users of the combined reader:** `S/src/application-platform/runtime/application-platform-runtime-contracts.ts:9, :107` (`hostManagement.runOwnership`, read by `compositions/build-studio-server.ts:329` as a `LiveApplicationRunOwnershipReader`); the platform passes `services.runOwnershipService` to the gateway (`build-application-platform-runtime.ts:221`) and as `runOwnership` (:379). Unchanged by the cut. | grep |
| E6 | **The other direction is the main line:** application-orchestration → application-agent-tools, 4 files (ownership service → route domain; catalog-transition, reentry and run-control services → catalog and call-lifecycle types). | grep |
| E7 | **Measured on this base** (evidence/SD-01-measure.log; throwaway worktree rebased on `d82f742a4e`, removed): `check.mjs --ticket` → server d1 83/669/68 → 83/668/67, d2 112 → 111, d3 132 → 131; totals 82→81, 224→223, 258→257; 0 new pairs; gone: the pair at d1 and `application-agent-tools/services <-> application-orchestration/services` at d2 and d3; review **no finding**. | Run (SD-01) |
| E8 | **No file edge added:** the producer reader goes into the route domain file, which both the gateway (:2–4) and the ownership service (:5–7) already import. The two removed file edges are gateway → availability service and gateway → ownership service. | Read |
| E9 | Typecheck production 0; tests 848 in 275 = baseline, PASS, with E10's two test edits (without them, 850 in 276: two excess-property errors). Declaration emit 0 errors; no application-agent-tools `.d.ts` mentions application-orchestration. | Run (SD-01) |
| E10 | **Two test stubs carry a member the gateway never calls:** `hasLiveRunOwnership: vi.fn(async () => true)` at `S/tests/unit/application-agent-tools/application-agent-tool-gateway.test.ts:42` and `S/tests/integration/agent-tools/mcp/application-agent-tools-mcp-routes.integration.test.ts:89`. With the narrower input they are excess properties (TS2353). Removing the line is the fix (DESIGN.md: tests follow the code). | Run, Read |
| E11 | **Type probe** (src, removed after): old and new `ApplicationRunOwnershipReader` mutually assignable, both members `Equal`; the new producer reader's method `Equal` to the old member; the gateway's availability input `Equal` to the old Pick's method; the old reader fits the gateway's `ownership`; only the negative control errors. | Run (SD-01) |
| E12 | **Emitted JavaScript**, compiled as ES modules (`module: ESNext`; the server is `"type": "module"`), comments removed: identical for all three source files (525, 1,975 and 5,189 bytes). | Run (SD-01) |
| E13 | **Tests** (set listed; corrected by ARCH-REV-001 AR-001, SR-003). **SD-01 ran 9 files:** the 7 whose source names a touched file's path (`tests/integration/agent-tools/mcp/application-agent-tools-mcp-routes.integration.test.ts`, `tests/integration/application-backend/brief-studio-agent-tool-mcp.integration.test.ts`, `tests/integration/run-history/application-owned-studio-run-model-config.integration.test.ts`, `tests/unit/agent-execution/backends/autobyteus/application-agent-tools/application-agent-tool.test.ts`, `tests/unit/agent-tools/mcp/agent-tool-mcp-session-service.test.ts`, `tests/unit/application-agent-tools/application-agent-tool-gateway.test.ts`, `tests/unit/application-orchestration/application-run-ownership-service.test.ts`), `tests/architecture/others/application-framework-boundaries.test.ts` (it names `ApplicationRunOwnershipService`), and the rest of `tests/unit/application-agent-tools` (`application-agent-tool-worker-invoker.test.ts`): 8 of 9 files, 84 of 85 tests. The one failure is environmental: `brief-studio-agent-tool-mcp.integration.test.ts:170` needs `applications/brief-studio/dist/importable-package`, not built in a throwaway worktree (as in Round 23). **The reviewer's set, 13 files, all pass with the Brief Studio bundle and the server's `dist/` built:** the 9 above plus `tests/integration/application-platform/application-removed-never-opened-reconciliation.integration.test.ts`, `tests/unit/application-orchestration/application-availability-service.test.ts`, `tests/unit/application-orchestration/application-execution-event-journal-recovery.test.ts` (they name the touched types) and `tests/integration/application-backend/brief-studio-imported-package.integration.test.ts`. `application-framework-boundaries.test.ts:2674` checks only `LiveApplicationRunOwnershipReader` in the studio config: unaffected. | Run (SD-01; ARCH-REV-001) |
| E14 | **Whole-file dead-code check** of the 3 source files: every export has importers (route file: identity 2, producer reader 2, route 6, clone 2; gateway 6; ownership reader 1, ownership service 5); every remaining import is used (`ApplicationAgentToolExecutionIdentity` and `ApplicationAgentToolCaller` stay used by the service's method at :116). The availability input is module-private (one user). | grep (SD-01) |
| E15 | **New workspace-package import:** the route file newly imports `ApplicationAgentToolCaller` from `@autobyteus/application-sdk-contracts`. application-agent-tools already imports that package in 5 files (SD-01 said "7": that was the number of import lines). TESTING.md `:335` makes it a build input (DESIGN.md rule 12). The gate's own prepare step builds it: `S/package.json:15` `prepare:shared` (`--filter @autobyteus/application-sdk-contracts`), reached by `prebuild` (:17) and `pretypecheck` (:20) via `prepare:source` (:16). Release paths that compile the file: `S/docker/Dockerfile.monorepo:47` (`pnpm -C autobyteus-server-ts build`) and the desktop build (`typecheck`, then `prepare-server`). | grep, Read |
| E16 | **Requirement-change test** (the agent-tools reader vs orchestration's combined reader): how orchestration decides the live producer touches only the service; agent-tools needing more of the producer (another field of the caller) touches the agent-tools type and the service, as today; the studio's live-ownership rule touches only `LiveApplicationRunOwnershipReader`. The combined reader is composed from the two consumer-owned ports, not re-stated. | Analysis |
| E17 | Docs: `S/docs/modules/application_orchestration.md:305–315` describes the sibling port's home; no doc names the gateway's inputs or the tool-producer member. A one-sentence docs sync (the tool-producer port lives in agent-tools' route domain) is the delivery engineer's call. | git grep |

## Persisted Data And State Facts

- Nothing stored changes; no value crosses differently (E12).

## Supplemental Artifact Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-01-measure.log` | Pair analysis, trial diff, cycle check, typecheck, declaration emit, type probe, ES-module emitted-JS comparison, tests, whole-file export check | Evidence only |

## Assumptions, Unknowns And Risks

- None. Type-only change; emitted JS identical (E12).

## Requirement Implications

- Three modified source files; two one-line test edits (E10).

## Notes For Architecture Design

- A misplaced piece (design principle 11): agent-tools' input member is declared in orchestration. It moves to agent-tools, next to the identity it takes, as its sibling member already moved to runtime-management (E4).
