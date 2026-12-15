# Investigation Notes · autobyteus-118 (Task 98 Round 21) · launch-unusable-reason-owner

## Investigation Meta

- Date: 2026-12-15 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/launch-unusable-reason-owner`, branch `codex/launch-unusable-reason-owner`, created right after `git fetch origin personal` from origin/personal `95ab764bdb5f9317fc3f471d8811530a18900be3` (includes Round 20, autobyteus-116). The app restarted mid-bootstrap (v1.5.18-beta.3 update); the branch had been created, and the worktree was attached to it afterwards, at the same commit.
- S = `autobyteus-server-ts`.
- Authorities read: solution-designer SKILL.md, requirements-engineering.md, design-principles.md (whole) and repository `DESIGN.md` (whole), in this conversation the same day; precedents Rounds 19 and 20 (`tickets/done/remote-collab-run-history-leaf/`, `tickets/done/definition-admission-package-leaf/`).

## Initial Request And Clarifications

- **User:** "Yesss let's only work on dependency ticket let's continue with the next round" (2026-12-15). Standing rule: I choose each round, one cut at a time.
- **Task autobyteus-118** (part of 98), IN_PROGRESS. My run cannot read part Tasks; the text is as the Project Task Manager pasted it (2026-12-15).
- **DIRECTION, as saved:** "This round is not a one-liner like Rounds 18–20: the reason type sits in the module that does not decide six of its reasons, so the change moves those six to their owner. … a new import-free file launch-preferences/launch-unusable-reason.ts exports `LaunchUnusableReason`, the six reasons the usability check decides; launch-usability-check.ts imports it for its unusable verdict; agent-collaboration's `LaunchConfigurationFallbackReason` becomes `LaunchUnusableReason | "router_not_active" | "router_failed"`: the same eight-value union, still exported from the same file, so nothing that uses it changes. The stored list LAUNCH_CONFIGURATION_FALLBACK_REASONS, the run-history schema and the frozen copies stay as they are. If the shape cannot be kept as measured (for example the file-level cycle grows), come back with the evidence and an alternative. Re-measure on the newest base."
- **CONSTRAINTS, as saved:** standing rules for 98 (architecture and code review, finalization without asking, no release); re-fetch before the merge and tell the Project Task Manager the merge commit; no rule-file change without the user's yes; no publish, version or tag; no node touched, nothing against the user's node or real data; bounded testing; no pausing without the founder's permission; do not disturb `codex/user-file-stale-etag` or its worktree; **the frozen migration copies under `app-data-migrations/frozen/` are not touched.**
- **DONE WHEN, as saved:**
  1. launch-preferences no longer imports agent-collaboration (type imports included); the cycle check shows agent-collaboration <-> launch-preferences removed at depth 1 with 0 new pairs; depths 2 and 3 stay as they are; the file-level cyclic group is not enlarged; the one new folder edge (agent-collaboration/domain → launch-preferences) has a recorded disposition;
  2. no behaviour change: `LaunchConfigurationFallbackReason` keeps exactly its eight values; each skipped layer and each unusable verdict carries the same reason as before, shown by the existing tests or a direct one if none pins it (13 test files name these reasons, among them `tests/unit/launch-preferences/launch-usability-check.test.ts`); stored launch sources read as before (stored list and run-history schema unchanged);
  3. server typecheck at its baseline and the affected suites pass;
  4. merged, docs synced where they name the module (the Task names `S/docs/modules/model_routing.md:75`), cleaned up, follow-ups recorded, the Project Task Manager told the merge commit.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | `S/src/launch-preferences/launch-usability-check.ts:3` `import type { LaunchConfigurationFallbackReason } from "../agent-collaboration/domain/launch-configuration-source.js"` is launch-preferences' only import of agent-collaboration (`grep -rn agent-collaboration src/launch-preferences` → this one line). It types the unusable verdict's `reason` (:31). | grep, Read |
| E2 | The usability check decides exactly six reasons: `incomplete` (:148), `model_settings_invalid` and `model_unavailable` (:197), `blocked` (:205, :207), `signed_out` (:229), `runtime_unavailable` (:231); `model_unavailable` also at :74, :217 and `blocked` at :91. agent-collaboration decides the other two, `router_not_active` and `router_failed` (`S/src/agent-collaboration/collaborators/collaborator-launch-resolver.ts:85, :177, :180`). | grep, Read (the Project Task Manager confirmed the sites) |
| E3 | `LaunchConfigurationFallbackReason` (`S/src/agent-collaboration/domain/launch-configuration-source.ts:19–27`) is used by `LaunchConfigurationFallback.reason` (:37) and the stored list `LAUNCH_CONFIGURATION_FALLBACK_REASONS` (:74–77), which `S/src/run-history/store/launch-configuration-source-schema.ts:4, :33` checks stored fallbacks against. No other production file names it (`grep`, frozen copies excluded). `launch-configuration-source.ts` imports nothing today. | grep, Read |
| E4 | agent-collaboration → launch-preferences is real: `collaborators/collaborator-definition-catalog.ts:12–13` (values), `collaborators/collaborator-launch-resolver.ts:7, :13–14`, `collaborators/collaborator-admission.ts:6`, `collaborators/collaborator-entry-builder.ts:3`, `runtime-choice/runtime-choice-check.ts:3`. | grep |
| E5 | Frozen copies exist (`S/src/app-data-migrations/frozen/server/agent-collaboration/domain/launch-configuration-source.ts` and two schema files) and declare their own copy of the union; they import nothing from current code, so this change cannot reach them. They are not touched. | grep; the Project Task Manager's read |
| E6 | **Measured** (evidence/SD-01-measure.log) on `95ab764bdb`, this worktree's base, in a throwaway worktree (removed). **Variant A** (export `LaunchUnusableReason` from `launch-usability-check.ts`): d1 87→86, 0 new pairs, but the file-level cyclic group grew from 403 to 537 members, because `launch-configuration-source.ts`, which many files import, would import a file inside the big cycle. Rejected. **Variant B** (chosen; an import-free `launch-preferences/launch-unusable-reason.ts`): d1 87→86 (only `agent-collaboration <-> launch-preferences` gone), d2 224 and d3 258 unchanged, 0 new pairs; the file-level group is not enlarged. The checker's review lists one new edge inside the existing folder groups at depths 2 and 3 (243 and 276 members, membership unchanged): `agent-collaboration/domain → launch-preferences` (type-only, to the new file). | Run |
| E7 | Variant B: typecheck production 0, tests 848 in 275 files = baseline, PASS. The 8 test files naming `launch-usability-check`, `LaunchUsabilityCheck`, `launch-configuration-source` or `LaunchConfigurationFallback`: 7 passed, 1 skipped by its own gate (`tests/e2e/projects/collaboration/collaboration-contract-stories.e2e.test.ts:35`, `enabled ? describe : describe.skip`); 42 passed, 3 skipped. | Run (SD-01) |
| E8 | **Emitted JavaScript**: `launch-usability-check.ts` identical (9,949 bytes) and `launch-configuration-source.ts` identical (1,130 bytes) before and after (`ts.transpileModule`, comments removed); the new file emits only the module marker (type-only). No runtime behaviour can change. | Run (SD-01) |
| E9 | **The union keeps exactly its eight values**: a scratch type program (the new reason file, the changed `launch-configuration-source.ts`, and a probe) checks `Equal<New, Old8>` with 0 diagnostics; its negative control (claiming a seven-value union is equal) fails with one diagnostic. | Run (evidence/SD-02-union-equality-probe.log) |
| E10 | Each reason is pinned by an existing test: `incomplete` (collaborator-launch-resolver.test.ts, launch-configuration-notes.test.ts), `runtime_unavailable` and `signed_out` and `model_settings_invalid` (launch-usability-check.test.ts :56–113, among others), `model_unavailable` (collaborator-launch-resolver.test.ts), `blocked` and `router_not_active` (collaborator-launch-resolver-exhaustion.test.ts), `router_failed` (collaborator-launch-resolver-model-routing.test.ts, submit-launch-choices-and-records.test.ts). | grep `reason: "<value>"` |
| E12 | **Dead constant in a touched file** (found by implementation, DI-001, evidence/IMP-10-layers.log; confirmed by the Solution Designer with `grep -rn CONFIGURED_LAUNCH_LAYERS`): `export const CONFIGURED_LAUNCH_LAYERS` (`launch-configuration-source.ts:72` at base) has no current reader. The current schema switched to `SKIPPABLE_LAUNCH_LAYERS` in d384968700 (`run-history/store/launch-configuration-source-schema.ts:6, :30`); the only other readers are the two frozen schemas, which import the frozen copy (`app-data-migrations/frozen/server/agent-collaboration/domain/launch-configuration-source.ts:35`). The server package is private, and no re-export, namespace or dynamic import reaches it. The type `ConfiguredLaunchLayer` is used (collaborator-launch-resolver.ts:25, :58, :82, :327–328) and stays. Removing the constant changes that file's emitted JS from 783 to 708 bytes (ESM, comments removed), the only change being that statement. | grep, git log, IMP-10 |
| E11 | Docs: `S/docs/modules/model_routing.md:75` names `launch-preferences/launch-usability-check.ts` as the owner of "Can run now". That stays true; optionally it can say that the check's reasons live in `launch-unusable-reason.ts`. | Read |

## Persisted Data And State Facts

- Stored launch sources (`fallbacks[].reason` in run execution trees) are checked against `LAUNCH_CONFIGURATION_FALLBACK_REASONS`, which is unchanged, as is its element type's value set (E9). Not Affected.

## Supplemental Artifact Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-01-measure.log` | Both variants: diff, cycle check, typecheck, tests, emitted-JS comparison | Evidence only |
| `evidence/SD-02-union-equality-probe.log` | Type-level proof that the union keeps its eight values, with a negative control | Evidence only |

## Assumptions, Unknowns And Risks

- None. Type-only change; emitted JS identical (E8); union equality proven (E9).

## Requirement Implications

- Two modified files and one new file, all type-only. No new test (E10 pins each reason; E9 pins the union).

## Notes For Architecture Design

- The reason type is a piece in the wrong module (design principle 11, "a type declared in a module that does not own it"): the usability check owns its six reasons; agent-collaboration composes them with the router's two for what a skipped layer records.
