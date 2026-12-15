# Implementation handoff · autobyteus-118 · Task 98 Round 21

## Test Impact Plan

Before source edits (2026-12-15) at 00245c1f83; base 95ab764bdb. S = autobyteus-server-ts. Reviewed DESIGN.md, TESTING.md, S/AGENTS.md and TEST-CATALOG.md (unchanged from Round 20). Only ticket records differ so far. Reproduced the sole direct back edge at launch-usability-check.ts:3, used at :31. The change narrows the verdict reason, not the recorded fallback reason. Keep all existing tests unmodified per DEC-004. No change to a runtime gate, availability rule, default, routing, data, API or test setup.

Searched tests across layers including gated cases for launch-usability-check, launch-configuration-source, LaunchUsabilityCheck, LaunchVerdict, LaunchConfigurationFallback, LaunchConfigurationSource, the runtime list and reason literals. Catalog selections via pnpm test-catalog:files. SD-01 and ARCH-REV-001 cover trials, not case-level logs of the committed change. Collect individual cases on this branch for the applicable unit files:

- **runtime-management, collaboration** · UC-002/003 · AC-002/004: launch-usability-check (signed_out, model_settings_invalid, runtime_unavailable and canonical settings), collaborator-launch-resolver (incomplete, model_unavailable and bad settings), its defaults-only (refusals), exhaustion (blocked, router_not_active) and model-routing (router_failed, runtime-only no model at :112–123 per AR-001) suites. Also runtime-choice, collaborator-admission-launch-defaults, launch-configuration-notes and message-recipient-resolution for refusal, fallback and note propagation.
- **teams, llm-providers, collaboration, run-history** · UC-002–004 · AC-002–004: team-membership-planner, submit-launch-choices-and-records, run-tree-records, delegator-source and team-member-launch-source for member fallback, router records, projections and stored readback. Confirm untouched list, schema and frozen snapshots; compare transpiled JS of both modified files; scratch-only TypeScript equality check of six and eight literals with seven-value negative control (SD-02).
- **others** · UC-001 · AC-001/004: agy-live-model (unit with stand-ins, fallback wording only), tracked-imports, both typechecks, catalog, licensing, artifact hygiene and secret scan. Commit before the cycle check; inspect group membership, not only totals. Check no imports from agent-collaboration and no imports in the new file. No build-input, cross-package import, contract package or GraphQL operation change.
- **projects, collaboration**: leave collaboration-contract-stories and delegated-launch-config-defaults with API/E2E. Both gated by RUN_AGY_FAILURE_E2E and CLI availability (ARCH-REV-001). Do not enable live runtimes. **run-settings, orgs, composer**: keep independent web defaults, note fixtures and projection tests; they consume unchanged values, not the narrowed server type. Web guards and independent executable coverage belong to API/E2E.
- Other groups: no shared setup or runtime behavior changes. Model-selection kind, tool denial and background-inspection reasons are separate contracts; frozen fixtures, provider cases, independent client decisions, migrations and runtime switching do not depend on the narrowed type. No whole suite, live provider, UI, device or release work. Use isolated scratch paths and private loopback, one heavy job at a time.

### IR-002 impact update · SR-003 / DI-001

Before the separate removal, at 668c6a1055: git diff --name-only b94d7beae3 HEAD shows only ticket records. The only approved source delta is one unused value export in the launch source module. IMP-10 and E12 found no current consumer in any group, including tests and gated cases. Keep the prior selections and all tests unchanged.

- **Rerun:** cycle check, both typechecks, catalog, licensing, artifact hygiene and secret checks for the new commit. Compare base, type-only and final emits and verify source exclusions and union equality with control against the final file. For collaboration and run-history, rerun delegator-source, run-tree-records and team-member-launch-source: their runtime paths read the changed module's exports via schema or member projection.
- **Still valid:** IMP-00/02 setup, IMP-10 history and all other IMP-03/04 cases. The check, resolver, routing, note generation and test data are unchanged; those tests do not consume the deleted constant, and the resolver and notes use only types from this file. No import or path changes to re-exercise tracked-imports. Keep IMP-08/09 as the first-commit proof. No added test for an unread declaration; the new diff, grep, compiler and output checks prove the deletion and its limits.

## Upstream artifact package

- Worktree `/home/autobyteus/workspace/.codex/worktrees/launch-unusable-reason-owner`, branch `codex/launch-unusable-reason-owner`, base `95ab764bdb`. Ticket records under `tickets/in-progress/launch-unusable-reason-owner`.
- [Requirements](requirements-doc.md) SR-001 and [design](design-spec.md) SR-002 at `713a093cf5`, revised by **SR-003** at `6a0a494fe5` (REQ-004, DEC-006, AC-003). See [investigation E1–E12](investigation-notes.md), [solution history](solution-revision-record.md), [initial handoff](solution-handoff.md), [SD-01](evidence/SD-01-measure.log) and [SD-02](evidence/SD-02-union-equality-probe.log). SR-003 governs the extra deletion and its proof.
- [Architecture review](design-review-report.md) and [revision record](architecture-review-revision-record.md): ARCH-REV-001 at `00245c1f83` passed (9.95); ARCH-REV-002 at `668c6a1055` passed (10.0), confirming AR-001 resolved with no remaining findings.

## Current implementation summary

Rework [IR-002](implementation-revision-record.md) after Design Impact DI-001. SR-001/002/003, ARCH-REV-001/002. CRR, API-REV and DR: N/A. Test Impact Plans: `f2c3c55cab`, `76f9e04b5b`.

- `b94d7beae3`: SD-01 variant B moves the six unusable verdict reasons to launch preferences. Collaboration composes those with the two router reasons. The comment describes the verdict without assuming only one writer (AR-001).
- `4c3f8e80a1`: a separate commit removes only the unused current CONFIGURED_LAUNCH_LAYERS declaration. No reader, test, stored value or runtime decision changed.

## Routing classification

**task_size: Small; architectural_risk: Low — confirmed** (design § Task Size And Architectural Risk). Three server files. Only the internal verdict type narrows. No change to public interfaces, persistence, release or workflows. Lightweight self-review complete. DI-001 resolved; no new escalation or material uncertainty. **Independent Code Review** required under DEC-005 even for Small/Low.

## Design health and removal check

- **Refactor Needed Now**, as reviewed. The reason type was in the wrong module. The import-free declaration avoids variant A's file cycle. No duplicate type, legacy path, compatibility wrapper, new shared base or additional behavior.
- Shared design guidance reapplied. The reverse type import and the repeated eight-literal type definition are gone. Sizes (non-empty): usability check 231 → 231, launch source 72 → 65, new leaf 11. Total +17/−12.
- **DI-001 resolved (Principle 17).** IR-001 reported the conflict between removing a dead export and preserving byte-identical JS. [IMP-10](evidence/IMP-10-layers.log) and E12 show d384968700 moved the current schema to SKIPPABLE_LAUNCH_LAYERS (:30). Both frozen readers import their frozen copy. No current consumer, re-export, dynamic or namespace access or public package entry reaches CONFIGURED_LAUNCH_LAYERS. SR-003 authorized just this removal; IMP-18 proves the one-line delta. The used ConfiguredLaunchLayer type stays. No other dead code found in scope. No deviations or follow-ups.
- Persisted state **Not Affected** (design § Data Contract). No stored field, string, schema, migration or reader changed.

## Reviewed behavior implementation trace

| Use case | Implementation and outcome | Evidence |
| --- | --- | --- |
| UC-001 · REQ-001/003 | S/src/launch-preferences/launch-unusable-reason.ts defines the six reasons without imports. launch-usability-check.ts:3,31 uses that type. S/src/agent-collaboration/domain/launch-configuration-source.ts:1,22 imports the leaf, not the check. | IMP-01, 08, 12, 18 |
| UC-002 · REQ-002 | Delegation → CollaboratorLaunchResolver → LaunchUsabilityCheck.check. The unusable branch now allows only the six reasons already returned (:148,197,205,207,229,231). Resolver :365–366 also constructs incomplete when a runtime-only layer lacks a model; same verdict type and behavior, covered by resolver model-routing §3.2. | IMP-03, 08, 18 |
| UC-003 · REQ-002 | configuredFallback takes the verdict reason; routerFallback adds router_not_active or router_failed (:82–86,177,180). LaunchConfigurationFallback.reason still carries the original eight values into the note and routing record. | IMP-03, 08, 09, 13, 18 |
| UC-004 · REQ-002/004 | Run history still checks fallback.reason at launch-configuration-source-schema.ts:33 against the same list (now :68–71). Only the unread layer constant was removed. run-tree-records exercises a Team's runtime_unavailable fallback; team-member-launch-source checks persisted origins. | IMP-03, 04, 08, 09, 13, 14, 18 |

Scope Guardrail: **Yes**. IMP-08 and IMP-18 prove exactly the three specified files outside ticket records. Relative to SD-01 variant B only the new comment and the approved deletion differ. Tests, consumers, product docs, schema, active lists and frozen snapshots are untouched.

## Graph disposition · DEC-003

IMP-01 and IMP-12, ticket mode, target origin/personal and merge base 95ab764bdb, candidates b94d7beae3 and 4c3f8e80a1 respectively. Only agent-collaboration ↔ launch-preferences gone, depth 1 87 → 86; depths 2/3 still 224/258, 0 new pairs. **Both review findings accepted per DEC-003**: the same new type-only edge agent-collaboration/domain → launch-preferences (T/V/D 1/0/0) inside the unchanged 243-member depth-2 and 276-member depth-3 groups. It follows the existing top-level direction and ends at an import-free file. No new, enlarged or merged file group. Existing indirect dependencies via agent-execution and agent-team-execution remain separate Task 98 work.

## Checks run

I = Linux aarch64, Node 22.23.5, pnpm 10.28.2, env -i, scratch HOME and TMPDIR, offline Corepack, private loopback. V = pnpm -C autobyteus-server-ts exec vitest run PATHS --no-watch --maxWorkers=2 --reporter=verbose; server config disables file parallelism. Evidence through IMP-10 committed at `cfe1af6b3b`, IMP-11 at `f3493fe65b`, IMP-12–18 at `f093fa1f80`. Full logs under `/tmp/leaf-118-FKr9qs`. Heavy checks serialized. No user node, user data or real credential used.

| ID | Command / steps | Commit | Env | Exercises | Criteria | Result | Evidence | Look for |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-00 | corepack pnpm install --frozen-lockfile --ignore-scripts (offline) | 00245c1f83 | I | Fresh worktree | Setup | Pass | [Install](evidence/IMP-00-install.excerpt.log) | added 1664, done |
| IMP-01 | pnpm check:module-cycles --ticket | b94d7beae3 | I | Committed folder graph | AC-001 | Pass | [Graph](evidence/IMP-01-cycles.log) | 87 → 86; review entries disposed above |
| IMP-02 | pnpm -C autobyteus-server-ts prepare:source | b94d7beae3 | I | prepare:shared + prisma generate | Setup | Pass | [Build](evidence/IMP-02-prepare.log) | Generated Prisma Client |
| IMP-03 | V paths listed in log header | b94d7beae3 | I | Verdicts, resolver, notes and records | AC-002/004 | Pass | [Cases](evidence/IMP-03-affected.excerpt.log) | 94 passed, 14 files |
| IMP-04 | V team-member-launch-source and tracked-imports paths in log | b94d7beae3 | I | Readback and tracked import boundaries | AC-001/003 | Pass | [Cases](evidence/IMP-04-readback.excerpt.log) | 3 passed |
| IMP-05 | pnpm -C autobyteus-server-ts typecheck | b94d7beae3 | I | Server and tests | AC-004 | Pass | [Server](evidence/IMP-05-server.log) | production 0, tests 848 in 275 files |
| IMP-06 | pnpm -C autobyteus-web typecheck | b94d7beae3 | I | Web and cross-package imports | AC-004 | Pass | [Web](evidence/IMP-06-web.log) | production 0, tests 85 in 35 files |
| IMP-07a | pnpm check:test-catalog | b94d7beae3 | I | Test inventory | AC-004 | Pass | [Catalog](evidence/IMP-07a-catalog.log) | 3637 test files in 65 groups |
| IMP-07b | python3 scripts/check_licensing.py | b94d7beae3 | I | Licensing | AC-004 | Pass | [Licenses](evidence/IMP-07b-license.log) | Licensing is consistent |
| IMP-07c | python3 scripts/check_repository_artifact_hygiene.py | b94d7beae3 | I | Tracked files | AC-004 | Pass | [Artifacts](evidence/IMP-07c-hygiene.log) | hygiene check passed |
| IMP-08 | Scope diff and grep, TypeScript emit at 95ab764bdb vs HEAD; compare to aa15228c95 | b94d7beae3 | I | Imports, list, reason sites, AR-001 | AC-001–004 | Pass | [Scope](evidence/IMP-08-scope.log) | grep exit 1, zero imports in leaf, JS identical |
| IMP-09 | Scratch SD-02 equality and seven-value negative control | b94d7beae3 | I | Fallback, list element and unusable unions | AC-003 | Pass | [Proof](evidence/IMP-09-union.log) | positive 0 diagnostics, control one TS2322 |
| IMP-10 | git grep -w CONFIGURED_LAUNCH_LAYERS, inspect d384968700, simulate removing only that export in memory | b94d7beae3 | I | Dead-code check in modified domain file | DI-001 | Pass (conflict confirmed) | [References](evidence/IMP-10-layers.log) | no current reader, 783 → 708 bytes if removed |
| IMP-11 | bash scripts/check_secrets.sh 95ab764bdb..HEAD | cfe1af6b3b | I | Ticket through IMP-10 | Hygiene | Pass | [Secrets](evidence/IMP-11-secret.log) | no secrets found |
| IMP-12 | pnpm check:module-cycles --ticket | 4c3f8e80a1 | I | Final committed folder graph | AC-001 | Pass | [Graph](evidence/IMP-12-cycles.log) | 86/224/258, 0 new pairs, DEC-003 above |
| IMP-13 | Repeat SD-02 equality and seven-value negative control in scratch | 4c3f8e80a1 | I | Final fallback, list element and unusable unions | AC-003 | Pass | [Proof](evidence/IMP-13-union.log) | positive 0 diagnostics, control one TS2322 |
| IMP-14 | V delegator-source, run-tree-records, team-member-launch-source paths in log | 4c3f8e80a1 | I | Runtime value exports via record projections and readback | AC-002–004 | Pass | [Cases](evidence/IMP-14-records.excerpt.log) | 4 passed in 3 files |
| IMP-15 | pnpm -C autobyteus-server-ts typecheck | 4c3f8e80a1 | I | Server and tests | AC-004 | Pass | [Server](evidence/IMP-15-server.log) | production 0, tests 848 in 275 files |
| IMP-16 | pnpm -C autobyteus-web typecheck | 4c3f8e80a1 | I | Web and cross-package imports | AC-004 | Pass | [Web](evidence/IMP-16-web.log) | production 0, tests 85 in 35 files |
| IMP-17a | pnpm check:test-catalog | 4c3f8e80a1 | I | Test inventory | AC-004 | Pass | [Catalog](evidence/IMP-17a-catalog.log) | 3637 test files in 65 groups |
| IMP-17b | python3 scripts/check_licensing.py | 4c3f8e80a1 | I | Licensing | AC-004 | Pass | [Licenses](evidence/IMP-17b-license.log) | Licensing is consistent |
| IMP-17c | python3 scripts/check_repository_artifact_hygiene.py | 4c3f8e80a1 | I | Tracked files | AC-004 | Pass | [Artifacts](evidence/IMP-17c-hygiene.log) | hygiene check passed |
| IMP-18 | Scope diff and grep, compare declarations and TS emit at base, type-only and final revisions | 4c3f8e80a1 | I | Leaf, usability, stored reasons, layers, dead export | AC-001/003 | Pass | [Delta](evidence/IMP-18-final.log) | 1 deletion only since type-only commit; 783 → 708 bytes |
| IMP-19 | bash scripts/check_secrets.sh 95ab764bdb..HEAD | f093fa1f80 | I | Ticket through IMP-18 | Hygiene | Pass | [Secrets](evidence/IMP-19-secret.log) | 11 commits, no secrets found |

IMP-08: TypeScript 5.9.3 ts.transpileModule, tsconfig.build.json, removeComments: true. For package ESM (virtual .mts name), both revisions emit 9,065 bytes for the check and 783 for launch source, with identical hashes. The leaf emits only the module marker. An isolated .ts file under NodeNext without package context emits CommonJS: 9,949 and 1,130 bytes, matching SD-01.

IMP-18 repeats the ESM comparison across `95ab764bdb`, `b94d7beae3` and `4c3f8e80a1`. The usability check stays identical at 9,065 bytes. The domain file first matches the base, then exactly matches the base minus `export const CONFIGURED_LAUNCH_LAYERS = ["agent_default", "team_default"];`. The new file emits only `export {};`. The diff and direct comparison preserve ConfiguredLaunchLayer and both active lists.

**97 distinct passing cases** across IMP-03/04. IMP-14 rechecked four of those after the deletion; it adds no new cases to the count. Reuse the other 93 per the IR-002 impact update: neither the reason paths nor their imports or fixtures changed. IMP-13 verifies the final type contract.

Base merged this round: **No**. Fresh install warned that the unbuilt devkit CLI could not be linked; no devkit CLI is consumed here. Nuxt prepare warned about duplicate store imports. Untracked dist folders are build outputs only.

## Frontend rendered-result check

Not Applicable: server types and removal of an unused export only, no rendered frontend or interaction change.

## Downstream coverage and limits

- DI-001 resolved. Ready for independent code review. Reuse unchanged checks. No E2E run by Implementation. ARCH-REV-001 reports 14 passed files plus two gated files skipped (six cases). IMP-08 names both gates. API/E2E owns those assessments, the web guards and independent validation. No live-provider evidence required for these server changes.
- Delivery decides the optional clause at S/docs/modules/model_routing.md:75, which remains accurate. Re-fetch before merge; report the merge SHA via Solution Designer to the Project Task Manager. No release, publish, version or tag. Do not disturb the parked stale-ETag worktree or branch.
