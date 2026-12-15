# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/launch-unusable-reason-owner/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/launch-unusable-reason-owner/investigation-notes.md` (E1–E12)
- Upstream Solution Revision Record: `tickets/in-progress/launch-unusable-reason-owner/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/launch-unusable-reason-owner/design-spec.md` (SR-002 at `713a093cf5`; SR-003 at `6a0a494fe5`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md` (empty), `evidence/SD-01-measure.log`, `evidence/SD-02-union-equality-probe.log`; round 2: `implementation-handoff.md` (DI-001), `evidence/IMP-10-layers.log`
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003
- Architecture Review Revision Record: `tickets/in-progress/launch-unusable-reason-owner/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: design revision SR-003, which resolves implementation's Design Impact DI-001 (the dead `CONFIGURED_LAUNCH_LAYERS` in a touched file). Small/Low, reviewed under the standing user rule.
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Pass 9.95, SR-002)
- Latest Authoritative Round: 2
- Current-State Evidence Basis:
  - base `origin/personal` `95ab764bdb`;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/launch-unusable-reason-owner`, HEAD `713a093cf5` (ticket documents only);
  - my own reproduction in a throwaway worktree (removed): SD-01's variant B diff applied as one commit on `713a093cf5` gives the same three blobs as SD-01 (`4b923795b9`, `54d809be31`, `e558ea9e4e`);
  - S = `autobyteus-server-ts`.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed: two modified files and one new file, all type-only. The emitted JavaScript is identical, the eight values are kept, and the frozen copies are untouched.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood:
  - REQ-001: the six reasons move to launch-preferences in an import-free file. The verdict uses them, and agent-collaboration composes the eight.
  - REQ-002: no behavior change. The stored list, the schema and the frozen copies are untouched.
  - REQ-003: the pair is gone at d1, with 0 new pairs. The file-level group is not enlarged, and the new folder edge has a disposition.
  - REQ-004 (SR-003): the dead current constant `CONFIGURED_LAUNCH_LAYERS` is removed in its own commit, after the type-only commit.

### Current code (verified at the cited lines)

**The edge.**
- `grep -rn agent-collaboration src/launch-preferences` finds only `launch-usability-check.ts:3`, a type import.
- It types the unusable verdict's `reason` at `:31`.

**Who writes each reason.** I grepped every literal of the eight in `src`, excluding the frozen copies:
- The usability check writes the six: `:148` incomplete, `:197` model_unavailable and model_settings_invalid, `:205` and `:207` blocked, `:229` signed_out, `:231` runtime_unavailable.
- The resolver writes the router's two (`collaborator-launch-resolver.ts:85`, `:177`, `:180`).
- **One more site, missing from E2:** the resolver also writes `incomplete` itself, at `collaborator-launch-resolver.ts:365–366`. That is a runtime-only verdict with no model ("It names no model."), passed into `configuredFallback`, whose parameter is `Extract<LaunchVerdict, { usable: false }>`. So that value is written in the verdict's own vocabulary, and after the change it is checked against `LaunchUnusableReason`, which contains it. The design's ownership conclusion stands. Only its wording is imprecise (AR-001, Low).

**Who reads the reasons** (comparisons only, all compatible):
- `runtime-choice-check.ts:82` (verdict, `model_settings_invalid`);
- the resolver at `:416` and `:421`;
- `launch-configuration-notes.ts:44` and `:60`;
- `routing-decision-draft.ts:23`.

The `model_unavailable` at `standalone-in-place-runtime-switch.ts:38` is a different union, `RunModelSelectionValidationResult.kind`.

**The stored contract.**
- `LAUNCH_CONFIGURATION_FALLBACK_REASONS` (`:74–77`) and `launch-configuration-source-schema.ts:33` are unchanged.
- `launch-configuration-source.ts` imports nothing today.
- The frozen copies declare their own union and are not in the diff.

**The real direction.** agent-collaboration → launch-preferences is real (E4: five collaborator and runtime-choice files). So launch-preferences → agent-collaboration is the back edge.

### Behavior

- The emitted JavaScript is identical for both modified files (reproduced: 9065 and 783 bytes under my options). The new file emits only `export {};`.
- Every reason is pinned by an existing test (E10). I ran the 16 test files naming the reasons or the two types: 14 passed and 2 skipped by their own gates (`collaboration-contract-stories.e2e.test.ts:35`, `delegated-launch-config-defaults.e2e.test.ts:66`), with 94 tests passed and 6 skipped.

### Scope

- In scope: the three files, plus an optional docs clause.
- Every prospective blocking `Design Impact` finding is traceable: `Yes` (none raised).
- Remaining material ambiguity: none.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (structure) | Changed | Pass | Pass (E1, E4, E6, reproduced) | Pass | Confirmed | None |
| UC-002 (verdict reasons) | Passing through | Pass | Pass (E2 plus resolver `:366`; E10) | Pass | Confirmed | AR-001 (wording) |
| UC-003 (skipped layer / launch note) | Passing through | Pass | Pass (E9 reproduced; E10) | Pass | Confirmed | None |
| UC-004 (stored sources) | Passing through | Pass | Pass (E3; list and schema untouched) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-measure.log` | Pass | Pass (E6–E8) | Pass (both variants, review block, typecheck, suites, emitted JS) | Pass. My reproduction matches it line for line. | Pass | None |
| `evidence/SD-02-union-equality-probe.log` | Pass | Pass (E9) | Pass | Pass, with a note: the probe listed under its heading is the edited mutant (`notSame … = true`), although the result line describes the probe "as first written" (`= false`). The two results are unambiguous, and I reproduced both. | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | A type declared in the module that does not decide six of its values (Principle 11, misplaced piece) | None |
| Decision explicit | Pass | DEC-002, DEC-003, DEC-004 | None |
| Decision supported | Pass | E1–E11, reproduced | None |

## Data Contract Verdict

`Pass`. The stored `fallbacks[].reason` contract keeps exactly its eight values. I reproduced this with my own probe:
- `Equal<New, Old8>` holds;
- `LaunchUnusableReason` equals the eight minus the router's two;
- the verdict's `reason` equals `LaunchUnusableReason`;
- the negative control, claiming a seven-value union is equal, fails with TS2322.

The runtime list and the schema are untouched.

## Persisted-Data Transition Verdict

`Pass`, Not Affected. Nothing stored changes form or values.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Delegation/launch → `CollaboratorLaunchResolver` → `LaunchUsabilityCheck` → verdict `{ usable: false, reason: LaunchUnusableReason }` → `configuredFallback` → `LaunchConfigurationFallback { reason }` (or `routerFallback`) → launch note / stored source → schema check against the list | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Entry Point Clear | Internals Internal | Bypass Controlled | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `LaunchVerdict` (launch-preferences) | Pass | Pass | Pass | Pass | Its reason type now sits with the verdict it belongs to. |
| `LaunchConfigurationFallback` (agent-collaboration) | Pass | Pass | Pass | Pass | It composes the check's reasons with the router's. |

## Existing Capability / Subsystem Reuse Verdict

| Need | Checked | Decision Sound | New Piece Justified | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| A type of the six | Pass (none exists; `LaunchVerdict` names the verdict) | Pass | Pass (one meaning, two users) | Pass | |

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| The six unusable reasons | launch-preferences (with `LaunchVerdict`) | One owner, composed by agent-collaboration | Pass. The resolver's own `incomplete` (`:366`) is written in the verdict's type, not a second copy. | None (wording: AR-001) |
| The router's two | agent-collaboration (resolver `:85`) | Stay | Pass | None |
| The eight-value union and the stored list | agent-collaboration | Stay, same values | Pass | None |
| The frozen copies | migrations, by rule | Untouched | Pass | None |

**DEC-002 holds.** A local six-value union beside an eight-value list would be two copies of six values that must change together. Moving the whole union would move the router's two reasons and the stored contract away from their owner.

## Dependency Graph Verdict

- **Module graph.** I built the server graph at depth 1, depth 2 and file level with the project checker's modules (`analyzeRevision`) at the base and at the candidate.
- **The edge removed:** `launch-preferences/launch-usability-check.ts → agent-collaboration/domain/launch-configuration-source.ts`, launch-preferences' only import of agent-collaboration. At d1, `agent-collaboration <-> launch-preferences` is gone: 87 → 86. D2 stays at 224 and d3 at 258, with 0 new pairs (reproduced).
- **The edges added:**
  - `launch-usability-check.ts → launch-unusable-reason.ts`, in the same folder;
  - `agent-collaboration/domain/launch-configuration-source.ts → launch-preferences/launch-unusable-reason.ts`, type-only. At d1 it is the existing direction. At d2 and d3 it is the one new folder edge. The checker's review block lists it inside the existing groups (243 and 276 members, membership unchanged).
- **DEC-003 holds:**
  - The target file imports nothing.
  - `launch-configuration-source.ts` is in no file cycle at the base or at the candidate.
  - The file-level group is not enlarged. Variant A, rejected, enlarged it from 403 to 537 members.
  - At d2 the direct edge flips to the owner's direction: `launch-preferences → agent-collaboration/domain` is gone and `agent-collaboration/domain → launch-preferences` is added. No pair forms.
  - Any home for the six outside agent-collaboration/domain adds this one edge from the domain. Keeping them in the domain keeps the pair. So the edge is the inherent cost of the right owner, and its leaf target keeps that cost to the minimum.
- **Kept, not extended:**
  - launch-preferences still reaches agent-collaboration through third folders, by the existing pairs `agent-execution <-> launch-preferences` and `agent-team-execution <-> launch-preferences`;
  - at d2, launch-preferences still reaches `agent-collaboration/domain` through other folders.
  
  This change adds nothing to those pairs, and they remain on Task 98's list.
- **Import claims checked by the graph:** "launch-preferences imports nothing from agent-collaboration" holds, and "`launch-unusable-reason.ts` imports nothing" holds (0 out-edges). `Pass`.
- **Rule 12 not triggered:** `Pass`.

## Interface Boundary Verdict

| Interface | Subject | Singular | Identity Shape | Generic Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `LaunchVerdict` unusable branch, `reason: LaunchUnusableReason` | Pass | Pass (narrowed to exactly what it carries) | N/A | Low | Pass |
| `LaunchConfigurationFallbackReason` (same name, file and values) | Pass | Pass | N/A | Low | Pass |

The test typecheck's error set is identical at the base and at the candidate: 848 errors, the same messages ignoring positions. Production is at 0. So the narrowing breaks no caller.

## Subsystem / Capability-Area Allocation Verdict

| Area | Allocation | Reuse/Create | Supports Spines | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `S/src/launch-preferences` | Pass | Create (one file) | Pass | Pass | |
| `S/src/agent-collaboration/domain` | Pass | Reuse | Pass | Pass | |

## Reusable Owned Structures Verdict

Pass.

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Specialized Variant | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `LaunchUnusableReason` ⊂ `LaunchConfigurationFallbackReason` | Pass | Pass | Pass (composed, not copied) | Pass (core six, plus the router's two) | Pass | |

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/launch-preferences/launch-unusable-reason.ts` | Pass | Pass | N/A | Pass | Its own file so the widely imported domain file does not import the cycle-bound check (E6) |
| `src/launch-preferences/launch-usability-check.ts` | Pass | Pass | Pass | Pass | |
| `src/agent-collaboration/domain/launch-configuration-source.ts` | Pass | Pass | Pass | Pass | |

## Subsystem / Folder / File Placement Verdict

`Pass`. Placement is justified by measurement, against variant A.

## Removal / Decommission Completeness Verdict

| Item | Named | Replacement | Scope Explicit | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The `LaunchConfigurationFallbackReason` import in launch-preferences | Pass | Pass | Pass | Pass | |
| The eight-literal definition | Pass | The composed union | Pass | Pass | |
| `CONFIGURED_LAUNCH_LAYERS` (dead, SR-003) | Pass | None needed: no current reader | Pass (its own commit; `ConfiguredLaunchLayer`, `SKIPPABLE_LAUNCH_LAYERS`, the list and the frozen copies stay) | Pass | See Round 2 below |

**Round 2 (SR-003): the dead constant, verified.**

- **No reader.** `git grep -w CONFIGURED_LAUNCH_LAYERS` over the tracked tree (tickets excluded) finds only:
  - the declaration (`launch-configuration-source.ts:67` at `6a0a494fe5`, `:72` at base);
  - the frozen copy (`frozen/server/agent-collaboration/domain/launch-configuration-source.ts:35`);
  - its two frozen readers, which import the frozen copy (`frozen/server/run-history/store/launch-configuration-source-schema.ts:7`, `released-trees-before-task-agent-own-run/launch-configuration-source-schema.ts:12`).
  
  Nothing in `tests` or in any other workspace package reads it.
- **No hidden access.** No `export *`, `import * as` or dynamic `import()` of `launch-configuration-source` exists outside the frozen copies. The server package is `private`.
- **History confirmed.** d384968700 moved the current schema to `SKIPPABLE_LAUNCH_LAYERS` (IMP-10's diff excerpt). The constant is used 0 times in its own file.
- **Whole-file check of the three touched files** (my ARCH-REV-001 had also checked only the changed lines): every other export has an outside reader or is used inside its file. `SkippableLaunchLayer`, `LaunchUsabilityResult`, `invalidModelMessage` and `exhaustedDetail` are used in their own files. `CONFIGURED_LAUNCH_LAYERS` is the only dead item.
- **The emitted-JS proof is sound** (TypeScript 5.9.3, ESNext, comments removed):
  - the type-only commit `b94d7beae3` emits JavaScript identical to the base;
  - the base output contains the statement exactly once;
  - `b94d7beae3` with that line deleted emits exactly the base output minus that statement, 783 → 708 bytes.
- **Commit sequence:** the separate commit keeps the type-only commit's identical-JS proof meaningful, and isolates the one runtime-visible deletion for code review.
- **Graph unaffected:** deleting a value export changes no import edge.
- **Scope:** removing an unreachable export changes no behavior. DEC-006 within the same direction and the Scope Guardrail's out-of-scope note are consistent. Principle 17 and the standing fix-along-the-way rule apply.

## Legacy / Backward-Compatibility Verdict

| Area | Compat Path | Clean Cut | Verdict | Notes |
| --- | --- | --- | --- | --- |
| The union name, kept | No alias, same declaration site | Pass | Pass | |

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One commit → cycle check including its review block → typecheck → suites → emitted JS → probe (kept out of the repository) | Pass | Pass (none) | Pass | Pass |

## Example Adequacy Verdict

| Topic | Needed | Present | Bad Shape | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| The exact diff (SD-01, variant B) | Yes | Pass | Pass (variant A, local copy, moving all eight, touching the frozen copies) | Pass | |

## Design Walk Verdict

`Pass`. My walk:
- **An unusable candidate:** the check writes one of its six reasons, and the verdict type now names exactly those.
- **A runtime-only layer the router did not complete:** the resolver builds `{ usable: false, reason: "incomplete" }` (`:366`), which is still valid.
- **A router not active or failed:** `routerFallback` writes its own literal, and the composed union accepts it.
- **A stored source read back:** checked against the unchanged list. The union equals the eight values (probe).
- **Runtime:** the JavaScript is identical.
- **Graph:** the d1 pair is gone, one leaf edge is added inside the existing d2/d3 groups, and no file cycle grows.

## Material Premise Validation

None.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass` (ARCH-REV-002, SR-003).

## Findings

No open findings. AR-001 is **resolved**. Implementation applied the reworded doc comment in `b94d7beae3`: "Why a launch candidate cannot be used (`LaunchVerdict` with `usable: false`). A skipped layer records one of these reasons or a Model Router reason …". REQ-001 and the design spec still say "the six reasons the usability check decides" in passing. The code, which is the artifact that lasts, is right, so this needs no action.

### AR-001 — Low (writing): the six are not only decided by the usability check — Resolved in Round 2

- **Protects:** REQ-001 (the doc comment says what the type means and who decides it), UC-002.
- **Where:**
  - investigation-notes E2: "agent-collaboration decides the other two";
  - the design's doc comment for `LaunchUnusableReason`: "the reasons the launch usability check decides";
  - Terminology: "as the usability check decides it".
- **What the code shows:** the resolver also writes `incomplete` itself, at `collaborator-launch-resolver.ts:365–366`, for a runtime-only layer the Model Router did not complete ("It names no model."). It does so through the verdict's own type (`configuredFallback`'s `Extract<LaunchVerdict, { usable: false }>`). The structure is right: the reason type belongs with the verdict, and the resolver's use stays type-checked. Only the comment overstates who decides.
- **Proportionate response, while implementing:** word the doc comment by meaning rather than by sole decider. For example: "Why a candidate launch cannot be used: the reasons of the launch usability check's unusable verdict (`LaunchVerdict`). A skipped layer records one of these, or the Model Router's own reason (`LaunchConfigurationFallbackReason`)." No design change and no re-review are needed.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — (AR-001 resolved) |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **10.0 / 10** (11 applicable categories). Round 1 was 9.95, with category 5 at 9.5 because of AR-001.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, to continue from `f3493fe65b` with the SR-003 deletion commit, then an independent code review before merge. An informational note goes to `/solution_designer`.

## Residual Risks

- None material.
- launch-preferences still reaches agent-collaboration through the existing `agent-execution` and `agent-team-execution` pairs. Those pairs are kept, not extended, and remain on Task 98's list.
- The optional `model_routing.md:75` clause stays optional. The line stays true either way.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-002, SR-003)
- Material-Premise Gate: `Pass`
- Score: overall 10.0/10; no category below 10 (AR-001 resolved)
- Notes:
  - DEC-002 (the six with their verdict, composed into the eight) holds.
  - DEC-003 (one leaf edge inside unchanged d2/d3 groups; no file-group growth) holds, verified on the graph.
  - DEC-004 (no new test: each reason is pinned, the JavaScript is identical, and the union is proven equal with a negative control) holds.
  - DEC-006 (remove the dead `CONFIGURED_LAUNCH_LAYERS` in its own commit; AC-003 compares against the base output minus exactly that statement) holds, verified.
