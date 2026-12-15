# Implementation handoff · autobyteus-122 · Task 98 Round 23

## Test Impact Plan

Before source or matcher edits: reviewed package through SR-003 `a8a6ea1008`, source base `bc38f3d7e6`. S = `autobyteus-server-ts`. Read project DESIGN.md, TESTING.md, AGENTS.md (root and S), TEST-CATALOG.md and [E1–E14](investigation-notes.md). Ran `pnpm test-catalog:files runtime-management agent-runs teams app-runtime computers app-sdks others`. Searched across tests including gates for both type names, event file, gateway and observer names/paths, observation calls and `runtimeSubject`. The event or reader search reproduced E10's six files. No consumer imports the phase type.

- **runtime-management:** this is the event's declaration, not a change to runtime availability. Check imports, cycles, declaration emit, JS identity and exact subject type equality (scratch probe plus failing narrower control). Keep runtime capability tests unchanged.
- **agent-runs / teams:** strengthen only the existing ATTACHED matchers in `agent-run-lifecycle-observation.test.ts` (AGENT_RUN, run-1) and `team-run-service.test.ts` (TEAM_RUN; keep team-1). They already observe the real writers and check phases, but not the subject. Require both files to pass before and after the production edit. Keep and also run `agent-run-termination-service.test.ts` for its direct observation during terminal failure.
- **app-runtime / computers:** keep and run the E10 host-service, binding-deletion (including computers), single-stop and Brief Studio imported-package tests. Prepare integration outputs and explicitly build the Brief Studio bundle before testing; SD-01's missing bundle is an environment issue on the base, not an expected failure. **app-sdks:** build dependencies only. The other subject hits (communication WS, context capabilities, activation barrier, handler context, SDK conversations/connections and tutor session) supply fixtures or use app-facing descriptors, not the changed TS declaration. Keep as-is.
- **others:** E10's application framework boundaries plus tracked imports, module cycles, both typechecks, catalog, licensing, artifact and secret checks. API/E2E owns independent selection and broader execution.
- **Unchanged areas:** no change to run statuses, terminal behavior, streams, history, Org/collaboration, run UI or phone; no availability, tool, prompt, provider or owner input change. No SDK, transport, configuration, file, project, node, persistence, release or shared test-infrastructure change. No other group has a removed-name consumer. No tests added, retired, replaced or weakened. No live or full-suite runs planned by implementation.

## Upstream and implementation result

- **Initial IR-001** · [Revision record](implementation-revision-record.md). Worktree `/home/autobyteus/workspace/.codex/worktrees/run-lifecycle-event-subject`, branch `codex/run-lifecycle-event-subject` from `origin/personal` at `bc38f3d7e6`. Plan `05dcfcaae3` → two producer assertions `f98de4c797` → event type `0d8dcabe35`. Later implementation commits are ticket records only.
- [Approved SR-001](requirements-doc.md) and [design SR-002](design-spec.md) in `87534c4e86`; [solution handoff](solution-handoff.md), [investigation](investigation-notes.md), [SD-01](evidence/SD-01-measure.log) trial only. [ARCH-REV-001](architecture-review-revision-record.md) / [review](design-review-report.md) at `9c33c646a3`: Pass, 9.95/10. The Solution Designer addressed AR-001 (Low, wording) in [SR-003](solution-revision-record.md), `a8a6ea1008`, without changing scope or behavior. No code finding, other supplement or rework trigger. CRR, API-REV and DR: N/A.
- **Small / Low confirmed** per design Task Size And Architectural Risk. One type-only source file and two existing matchers; no execution or storage change. **Code Review** required under DEC-005, despite the ordinary direct route. Lightweight self-review completed below; no design escalation.

### Behavior trace

| ID | Production path and outcome |
| --- | --- |
| UC-001 · REQ-001/004/005 | `S/src/runtime-management/domain/observed-run-lifecycle-event.ts` now imports nothing. Its documented `runtimeSubject` is the same two-literal union. The only removed dependency is on the application binding record. Eight application files still import runtime-management. |
| UC-002 · REQ-002/003 | The gateway selects observation by the **binding** descriptor. `AgentRunService.observeAgentRunLifecycle` still supplies `AGENT_RUN`. The existing diagnostic vs terminal failure test now also checks that subject and `run-1` on ATTACHED. |
| UC-003 · REQ-002/003 | `TeamRunService.observeTeamRunLifecycle` still supplies `TEAM_RUN`. The existing failure test now checks it alongside `team-1` and ATTACHED. Both paths retain the gateway listener, `ApplicationRunObserverService` queue and phase handling. No producer, consumer, SDK or binding changes. |

### Self-review, removal and data

- Within Scope Guardrail and Change Scope. Dependency-direction refactor needed now: a runtime event borrowed a field type from an application record. No new import, layer, named type, fallback, compatibility path or legacy alias. The overlap finding matters: the set of bindable run kinds is **one vocabulary**. Per DEC-002 / SR-003 the additional inline copy is deliberate until [FU-001](follow-ups.md) (nonurgent, already recorded) addresses ownership. The scratch probe establishes equality today, not a permanent drift check.
- Checked all imports and exports in the event file and domain folder, including references outside the server. `ObservedRunLifecyclePhase` has no external user; only its export is gone. It is still used by the event. The private server package has no barrel, dynamic, plugin or public entry exposing this type. All remaining domain exports have users. Both test files still exercise live paths. In a TypeScript AST name scan, none of 24 agent or 51 team test imports and named variable declarations appeared only at its declaration. No other dead code found or follow-up added. Event file: 14 nonempty lines, +3/−4, below both size thresholds. Reviewed posture and ownership decision stand; no implementation-time exception.
- Data Contract: **Not Affected**. No schema, durable data, migration, frozen snapshot or wire change. Rendered frontend: **Not Applicable**, no surface or interaction changes. Rule 12 not triggered: two existing matchers, no new test file, cross-package import, script, tsconfig, codegen or workflow change.

### Environment and reproduction

Linux arm64, Node 22.23.5, pnpm 10.28.2, TypeScript 5.9.3, Vitest 4.1.12. `iso` in the logs means a cleared environment, scratch HOME/TMPDIR, cached offline Corepack and a network namespace with private loopback. Used cached packages and verified SHA-256 for the pinned Prisma engine binaries. Test-owned data only; no provider credentials, user nodes or real data. Heavy jobs serialized; one Vitest worker.

- IMP-04a includes `pnpm -C autobyteus-server-ts build` as its first step. Followed with the devkit dependency build, offline bin relink (the initial install warned that the unbuilt devkit CLI was missing) and explicit Brief Studio pack per TESTING.md. Verified the package manifest before IMP-05. No generated `dist/` output committed.
- IMP-10 compares committed changes outside this ticket, searches for remaining imports and phase consumers, then uses `ts.transpileModule` on both Git blobs with `tsconfig.build.json` options, comments removed and an absolute virtual `.mts` filename for NodeNext ESM. Also compared the actual server JS and inspected its declaration.
- IMP-11 uses the TypeScript compiler API in S, `tsconfig.build.json` with no emit plus a virtual file under src. Assign true to a strict type equality between the event subject and `ApplicationAgentBindingRecord["runtime"]["subject"]`, and separately to equality with the agent-only literal. Require zero diagnostics except one TS2322 at the narrower control. The probe stays out of Git.

## Checks Run

Environment as above; see logs for exact commands, paths and timestamps. V = `pnpm -C autobyteus-server-ts exec vitest run <paths> --no-watch --maxWorkers=1 --reporter=verbose`. The per-file counts come from verbose Vitest results.

| Check and evidence | Command or steps | Commit / environment | Code and criteria | Result / look for |
| --- | --- | --- | --- | --- |
| [IMP-00](evidence/IMP-00-install.excerpt.log) | `corepack pnpm install --frozen-lockfile --ignore-scripts` | a8a6ea1008 / worktree | dependencies | Pass, 1664 packages |
| [IMP-01](evidence/IMP-01-prepare.log) | `pnpm -C autobyteus-server-ts prepare:source` | a8a6ea1008 / worktree | shared builds and Prisma | Pass, three builds and Generated Prisma Client (v5.22.0) |
| [IMP-02](evidence/IMP-02-before.excerpt.log) | V both producer files | f98de4c797 / base source | lifecycle observation, AC-003 | Pass, 25/25 on event blob `f4b33e8152` |
| [IMP-03](evidence/IMP-03-cycles.log) | `pnpm check:module-cycles --ticket` | 0d8dcabe35 / committed trees | direct dependencies, AC-001 | Pass, 85→84 / 224 / 258, only application-orchestration ↔ runtime-management gone, 0 new, `review: no finding` |
| [IMP-04a](evidence/IMP-04a-integration.log) | `pnpm -C autobyteus-server-ts test:integration:prepare` | 0d8dcabe35 / worktree | server build, declarations, integration prerequisites | Pass, `Integration test prerequisites are present.` |
| [IMP-04b](evidence/IMP-04b-devkit.log) | `pnpm --filter "@autobyteus/application-devkit..." run build` | 0d8dcabe35 / worktree | devkit and dependencies | Pass, 4 builds |
| [IMP-04c](evidence/IMP-04c-relink.log) | `pnpm install --frozen-lockfile --offline` | 0d8dcabe35 / worktree | CLI links | Pass, `# exit 0` |
| [IMP-04d](evidence/IMP-04d-bundle.log) | `pnpm -C applications/brief-studio build` | 0d8dcabe35 / worktree | bundle for AC-004 | Pass, generated `dist/importable-package` |
| [IMP-05](evidence/IMP-05-affected.excerpt.log) | V both producers and E10's six files | 0d8dcabe35 / built bundle | observers, boundary and producers, AC-003/004 | Pass, 81/81 across eight files: 25 producer, 27 reader, 26 architecture and **3/3 Brief Studio** |
| [IMP-06](evidence/IMP-06-extra.excerpt.log) | V agent-run-termination-service and tracked-imports | 0d8dcabe35 / worktree | extra observer and imports | Pass, 9/9 |
| [IMP-07](evidence/IMP-07-server.log) | `pnpm -C autobyteus-server-ts typecheck` | 0d8dcabe35 / worktree | server, AC-004 | Pass, 0 production; test baseline 848 in 275 files |
| [IMP-08](evidence/IMP-08-web.log) | `pnpm -C autobyteus-web typecheck` | 0d8dcabe35 / worktree | cross-package callers | Pass, 0 production; test baseline 85 in 35 files |
| [IMP-09a](evidence/IMP-09a-catalog.log) | `pnpm check:test-catalog` | 0d8dcabe35 / worktree | test placement | Pass, 3655 files in 65 groups |
| [IMP-09b](evidence/IMP-09b-license.log) | `python3 scripts/check_licensing.py` | 0d8dcabe35 / worktree | licensing | Pass, 10028 files |
| [IMP-09c](evidence/IMP-09c-hygiene.log) | `python3 scripts/check_repository_artifact_hygiene.py` | 0d8dcabe35 / worktree | artifacts | Pass, 125474 files |
| [IMP-10](evidence/IMP-10-proof.log) | Diff, imports, references, JS and declaration checks above | 0d8dcabe35 / vs bc38f3d7e6 and f98de4c797 | scope and emit, AC-001/002 | Pass, no back import; one source blob `24aaf9722c` and two matchers only; both outputs and actual build identical (11 bytes) |
| [IMP-11](evidence/IMP-11-types.log) | Scratch exact subject type and negative control as above | 0d8dcabe35 / build project | type contract, AC-002 | Pass, line 4 equal; sole diagnostic TS2322 at 5:7 (negative control) |
| [IMP-12](evidence/IMP-12-secret.log) | `bash scripts/check_secrets.sh bc38f3d7e6..HEAD` | 6d2c0acc4e / worktree | seven commits through IR-001 and IMP-00–11 evidence | Pass, `secret gate: PASS (no secrets found)` |

## Remaining validation

- No base merge or rebase. Review direct dependencies, not all transitive reachability: the old path through credential-proxy and api is outside this round. No other known implementation risk beyond FU-001.
- Independent Code Review first, then API/E2E's independent coverage assessment. Reuse unchanged results; check for any missed observer paths and apply remaining `others` and web guards. No broader suites, live providers or UI sessions here. No changed GraphQL operation or contract package requiring regeneration. These checks are not API/E2E sign-off.
- No changes to upstream review/design records: four whitespace flags in the full base comparison are in design-review-report.md, design-spec.md and SD-01. Implementation and product diffs are clean.
- No push, merge, release, version, publish or tag by implementation. Delivery owns integration with `personal` after validation.
