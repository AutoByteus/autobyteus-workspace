# Design Spec · Round 21 · The launch check owns its unusable reasons

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001, revised SR-003 (UC-001–004, REQ-001–004, AC-001–004, DEC-001–006). Task autobyteus-118.
- Evidence: investigation-notes.md E1–E12. Design: SR-002, revised SR-003 (DI-001), 2026-12-15 UTC, Solution Designer. Prior review: ARCH-REV-001 Pass (9.95) covered SR-002; SR-003 needs its own review.
- Authorities read: design-principles.md (whole), repository `DESIGN.md` (whole); precedents Rounds 19–20.

## Current-State Read

- `LaunchConfigurationFallbackReason` (eight values) lives in `agent-collaboration/domain/launch-configuration-source.ts:19–27`. The usability check in launch-preferences decides six of them and imports the type for its unusable verdict (E1, E2); agent-collaboration's launch resolver decides the router's two (E2).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** Two modified files and one new file, types only.
- **architectural_risk: Low.** No runtime change (emitted JS identical, E8); the stored contract keeps its values (E9); the frozen copies are untouched (E5).
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Architecture Investigation Evidence

| Source | Path | Observation | Decision supported | Remaining uncertainty |
| --- | --- | --- | --- | --- |
| E1–E3 | launch-usability-check.ts:3, :31; launch-configuration-source.ts:19–37, :74–77 | Type-only; six reasons decided in launch-preferences | Move the six to their owner | — |
| E4 | agent-collaboration → launch-preferences (5 files) | Real direction | New edge follows it | — |
| E5 | app-data-migrations/frozen/… | Own copies, import nothing current | Untouched | — |
| E6 | SD-01 | Variant A grows file cycle 403→537; variant B does not; d1 87→86, 0 new | Import-free reason file | — |
| E7–E10 | SD-01, SD-02, tests | Typecheck baseline; 42 passed; JS identical; union equal; each reason pinned | No new test | — |

## Data Contract

- The stored `fallbacks[].reason` contract is unchanged: the same eight values (E9), the same runtime list and schema (E3). Persisted-data decision: **Not Affected**.

## Intended Change

### 1. New `autobyteus-server-ts/src/launch-preferences/launch-unusable-reason.ts`

```ts
/**
 * Why a candidate launch cannot be used: the reasons the launch usability check decides. A skipped layer records one
 * of these, or the Model Router's own reason (`LaunchConfigurationFallbackReason`).
 */
export type LaunchUnusableReason =
  | "incomplete"
  | "runtime_unavailable"
  | "signed_out"
  | "model_unavailable"
  | "blocked"
  | "model_settings_invalid";
```

No import. Its own file, so that the widely imported domain file does not import the usability check, which sits inside the large file-level cycle (E6 variant A).

### 2. `autobyteus-server-ts/src/launch-preferences/launch-usability-check.ts`

- Line 3 becomes `import type { LaunchUnusableReason } from "./launch-unusable-reason.js";`.
- :31 `reason: LaunchConfigurationFallbackReason` becomes `reason: LaunchUnusableReason`. Nothing else changes.

### 3. `autobyteus-server-ts/src/agent-collaboration/domain/launch-configuration-source.ts`

- First line: `import type { LaunchUnusableReason } from "../../launch-preferences/launch-unusable-reason.js";`.
- :19–27 become:
  ```ts
  /** Why a layer was skipped: the launch check's verdict, or the Model Router's own (`router_not_active`, `router_failed`). */
  export type LaunchConfigurationFallbackReason = LaunchUnusableReason | "router_not_active" | "router_failed";
  ```
- `LAUNCH_CONFIGURATION_FALLBACK_REASONS` (:74–77) and everything else stay as they are.

The exact trial diff is in `evidence/SD-01-measure.log` (variant B).

### 3b. Dead code in the touched file (SR-003, DI-001, REQ-004)

- In a **separate commit after** the type-only commit, delete the line `export const CONFIGURED_LAUNCH_LAYERS: readonly ConfiguredLaunchLayer[] = ["agent_default", "team_default"];` from `launch-configuration-source.ts` (E12). Nothing else in that commit.
- Keep `ConfiguredLaunchLayer`, `SKIPPABLE_LAUNCH_LAYERS`, `LAUNCH_CONFIGURATION_FALLBACK_REASONS` and every frozen copy (the frozen schemas read their own frozen constant).
- Proof (AC-003): the type-only commit keeps both files' emitted JS identical to base; after the deletion commit, `launch-configuration-source.ts`'s emitted JS (comments removed) equals the base output with exactly that one statement removed. Typecheck at baseline after both commits.

### 4. Docs (optional)

- `docs/modules/model_routing.md:75` stays true. Optionally add after the file name: "(its reasons: `launch-unusable-reason.ts`)". Delivery's docs sync decides.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `src/launch-preferences/launch-unusable-reason.ts` | Add (type-only, import-free) | REQ-001 |
| `src/launch-preferences/launch-usability-check.ts` | Import from the new file; verdict reason type | REQ-001 |
| `src/agent-collaboration/domain/launch-configuration-source.ts` | Union composed from the new type; then, in its own commit, the dead `CONFIGURED_LAUNCH_LAYERS` removed | REQ-001, REQ-002, REQ-004 |
| `docs/modules/model_routing.md` (optional) | One clause | — |

Deliberately left alone: `LAUNCH_CONFIGURATION_FALLBACK_REASONS`, `launch-configuration-source-schema.ts`, `app-data-migrations/frozen/**`, `collaborator-launch-resolver.ts` and every other user of the union, tests. Follow-ups found during design: none.

## Terminology

- **Unusable reason** (new type name, existing concept): why a launch candidate cannot be used, as the usability check decides it. It is a subset of the **fallback reason** (existing): why a layer was skipped. No glossary entry is needed: neither word appears in `GLOSSARY.md`, and the concept is not new.

## Use Cases And Production Paths (Mandatory)

- UC-002: delegation or launch → `CollaboratorLaunchResolver` → `LaunchUsabilityCheck` → verdict `{ usable: false, reason }` with one of six reasons. Unchanged.
- UC-003: the resolver records `LaunchConfigurationFallback { layer, reason }` for a skipped layer: a verdict's reason, or `routerFallback("router_not_active" | "router_failed")` (:85) → the launch note (`launch-configuration-notes.ts`). Unchanged.
- UC-004: run history reads stored sources → `launch-configuration-source-schema.ts:33` `oneOf(fallback.reason, LAUNCH_CONFIGURATION_FALLBACK_REASONS)`. Unchanged.

## Task Design Health Assessment (Mandatory)

- Change posture: refactor (ownership and dependency direction). Root cause: a type declared in a module that does not own all of it (Principle 11, misplaced piece). Refactor needed now: yes, this is the round.

## Spines

- Unchanged (Use Cases above). No return or bounded local spine is touched.

## Ownership Map

- launch-preferences (the usability check) owns the six unusable reasons; agent-collaboration owns the router's two, the composed fallback reason, the stored list and `LaunchConfigurationFallback`; run-history owns the stored-record check.

## Ownership Overlap Check (Principle 10)

- One pass. Today the six values have one written owner (agent-collaboration) while launch-preferences decides them; after the change the type has the deciding owner, and agent-collaboration composes it. `LAUNCH_CONFIGURATION_FALLBACK_REASONS` is a runtime list of the eight values typed by the union (as today; a runtime list is needed for the stored-record check). The frozen copies are migration-owned snapshots, separate by rule (Principle 4). Nothing new found.

## Existing Capability / Subsystem Reuse Check

- Searched `src/launch-preferences` and `src/agent-collaboration` for an existing type of the six (`Unusable`, `LaunchVerdict`, `reason:`): none; `LaunchVerdict` (:28–31) names the verdict, not its reasons.

## Dependency Rules

- launch-preferences must not import agent-collaboration (this round's outcome); the cycle check enforces it.
- Added edges: `launch-usability-check.ts → launch-unusable-reason.ts` (same folder); `agent-collaboration/domain/launch-configuration-source.ts → launch-preferences/launch-unusable-reason.ts` (type-only). The second is the one new folder edge at depths 2/3 (DEC-003): it follows agent-collaboration → launch-preferences, and its target imports nothing, so it cannot close a cycle.
- Removed edge: `launch-usability-check.ts → agent-collaboration/domain/launch-configuration-source.ts`.
- Forbidden: `launch-configuration-source.ts` importing `launch-usability-check.ts` (variant A; it grows the file-level cycle, E6).

## Interface Boundary Mapping / Check

- `LaunchVerdict`'s unusable branch: `reason: LaunchUnusableReason` (narrower than before, exactly what it returns). The resolver assigns verdict reasons into `LaunchConfigurationFallback.reason`, which accepts them (subset). Typecheck baseline (E7).

## Empty Indirection Check (Principle 8)

- `LaunchUnusableReason` is a union of literals with one meaning, not a forwarding layer.

## Folder Boundary Check

- 0 new pairs; the file-level group is not enlarged (E6).

## Legacy Removal Policy / Removal Plan (Mandatory)

- Removed: launch-preferences' type import of agent-collaboration; the eight-literal definition is replaced by the composed union.
- Dead code in the touched files: `CONFIGURED_LAUNCH_LAYERS` (E12, found by implementation, DI-001; SR-003). Evidence that nothing reaches it: no current import (grep, IMP-10), the current schema reads `SKIPPABLE_LAUNCH_LAYERS` since d384968700, the frozen readers import the frozen copy, the package is private with no re-export. Removed in its own commit (3b). My SR-002 statement "none found" was wrong: I read only the lines I changed.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| Export the six from `launch-usability-check.ts` | File-level cycle 403→537 (E6) |
| Local six-value union, eight-value list kept separately | Two copies of six values (DEC-002) |
| Move the eight-value type to launch-preferences | The router's reasons and the stored contract belong to agent-collaboration |
| Touch the frozen copies | Task constraint; they are migration snapshots |

## Change / Refactor Sequence

1. Add the reason file; change the two type sites (one commit).
1b. Remove the dead `CONFIGURED_LAUNCH_LAYERS` (its own commit, 3b).
2. Cycle check (commit first) including its review block; typecheck; the affected test files; emitted-JS comparison; the union-equality probe (SD-02 method, scratch only).

## DESIGN.md Rule 12 Obligations

- Not triggered.

## Key Tradeoffs / Risks

- One new folder edge inside the existing groups (DEC-003). No other.

## Design Walk (Mandatory)

- UC-001: grep empty; d1 86, 0 new, file group unchanged (measured).
- UC-002: an incomplete / unsigned / unavailable / blocked / invalid-settings / missing-model candidate → the same reason literal; JS identical; tests pass (measured).
- UC-003: router not active or failed → `routerFallback` with its own literal, accepted by the composed union (typecheck, measured); verdict reasons accepted (subset).
- UC-004: stored reasons checked against the unchanged list; union equal (probe).
- Dependencies: each added edge is used by a type site; the removed edge has no remaining use.

## Guidance For Implementation

- Server tests need `pnpm exec prisma generate` and `pnpm prepare:shared` (from `autobyteus-server-ts`). Never commit `dist/`.
- The cycle check reads committed trees: commit first, then `node scripts/module-cycles/check.mjs --ticket`; read its review block, not only the totals.
- Union-equality probe and emitted-JS comparison: see SD-01 and SD-02; keep the probe out of the repository.
- No user nodes or real data; no release, publish, version or tag. Do not touch `codex/user-file-stale-etag`, its worktree, or `app-data-migrations/frozen/`.
