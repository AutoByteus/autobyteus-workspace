# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved, SR-001, widened by SR-003)
- Upstream Investigation Notes: `investigation-notes.md` (E1–E9)
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-003, commit `74cc54b539`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`; `follow-ups.md` (FU-001–FU-003); `evidence/SD-01` to `SD-03`
- My evidence: `evidence/AR-01-dead-code-fix.diff` (round 1; now contained in SD-01)
- Relevant Solution Revision IDs: SR-001–SR-003
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2
- Trigger: SR-003, the revision for AR-001 and AR-002
- Prior Review Round Reviewed: ARCH-REV-001 (Fail 9.8)
- Latest Authoritative Round: 2
- Current-State Evidence Basis: base `751733192f`, still `origin/personal`. I applied the new SD-01 in a scratch worktree (the same server tree as `trial-163-local`), built it and compared it with the old SD-01 plus my fix. C and A are the two folders as design-spec.md names them.

## Routing Classification Review

- Task size: `Small`. Architectural risk: `Low`.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the user's standing rule for the improvement rounds. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Every blocking `Design Impact` finding is traceable to a requirement: N/A, no blocking finding.
- Use cases missing from the design: none found.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (the client depends on nothing in `agent-execution`) | Changed | Pass | My search and cycle check | Pass | Confirmed | AR-003 (wording of AC-001) |
| UC-002 (a run on Claude) | Passing through | Pass | The readers move unchanged; the rewritten function answers as before; suites | Pass | Confirmed | None |
| UC-003 (model list, sign-in check) | Passing through | Pass | The built client loads the real SDK; suites | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-trial.diff` | Pass | Pass | Pass | Pass | Pass | None |
| `evidence/SD-02-checks.log` | Pass | Pass | Pass | Pass. My typecheck and cycle totals are the same | Pass | None |
| `evidence/SD-03-emitted-js.diff` | Pass | Pass | Pass | Pass. It shows what AC-002 lists | Pass | None |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | None |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec, "Task Design Health Assessment" | None |
| Root cause explicit | Pass | A piece in the wrong folder (E1, E2) | None |
| Decision explicit | Pass | DEC-001–DEC-006 | None |
| Decision supported | Pass | E1–E9 | None |

### The two points of round 1

1. **DEC-001 (the readers go to C): accepted.** Both the client and the backend read SDK values with them, and the backend already depends on C. So the edge points the way the spine does. The event converter also reads the backend's own events with them, but those events carry the SDK's values.
2. **DEC-002 (the SDK's `PermissionMode`): accepted.** The SDK owns this type, and our copy missed two values. Production passes only `"default"`. The import is type-only, and the backend already imports types from this package (`claude-command-backgrounding.ts:1`).

### The new points of round 2

1. **DEC-005 (`requestClose` of the session goes): accepted.** Production closes a Claude session only through the opening's `release()` (`claude-session-process.ts:138`). That call ends the input and closes the query itself, and a new test holds both.
2. **The two live suites that now call `release()`: accepted, read and not run.** `release()` lets the CLI end by closing its input first, and production closes the same way. Frames that arrive afterwards end the reading loop with an error, which the integration suite already catches. The other suite reads no frame after its result.
3. **The `payload` parameter of `createStatusEvent`: accepted.** Its one caller never passed it.

## Data Contract Verdict

`N/A`. No stored or exchanged shape changes.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

`Pass`. DS-001 to DS-003 match the code.

## Boundary Encapsulation Verdict

`Pass`. The readers are part of what C offers; no internal part of C is opened for them.

## Existing Capability / Subsystem Reuse Verdict

`Pass`. I found no shared owner for such readers either. Keeping the private helpers of E6 apart is right, because their rules differ.

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem |
| --- | --- | --- | --- | --- |
| Readers of SDK values | `C/claude-sdk-values.ts` | One owner | Yes | None |
| The SDK's package name | `C/claude-sdk-client.ts` | One owner | Yes | None |
| Permission type | The SDK | One owner | Yes | None |
| Session event, log helper | `A/claude-runtime-shared.ts` | One owner | Yes for the event. `A/backend/claude-agent-run-backend.ts:20` has its own copy of the log helper, on the base too | Untouched file: FU-003 |

## Dependency Graph Verdict

`Pass`. `check.mjs` on my build: 75 / 217 / 248 → 74 / 216 / 247, 0 new pairs, no finding. The pair is gone at depths 1, 2 and 3. No file of `runtime-management` names `agent-execution` any more. The cause is removed (a misplaced piece moved to its owner), not only the edge.

## Interface Boundary Verdict

`Pass`. A streaming session now has one way to be closed.

## Subsystem / Capability-Area Allocation Verdict

`Pass`.

## Reusable Owned Structures Verdict

`Pass`. The identical `asString` in C goes.

## Shared Structure Tightness Verdict

`Pass`.

## File Responsibility Mapping Verdict

`Pass`. What stays in `claude-runtime-shared.ts` belongs to the run.

## Subsystem / Folder / File Placement Verdict

`Pass`. `claude-sdk-values.ts` fits its neighbours.

## Removal / Decommission Completeness Verdict

`Pass`. The nine dead pieces are in the plan and in SD-01. My scans of the touched files show no other dead code, and the change leaves nothing new without a reader. FU-002 has the options only tests set and the needless exports.

## Legacy / Backward-Compatibility Verdict

`Pass`. No re-export and no alias.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One change | Pass | Pass | Pass | Pass |

## Example Adequacy Verdict

`Pass`. The exact diff is there.

## Design Walk Verdict

`Pass`. I walked the three use cases against the code.

### What I ran

| Check, on the new SD-01 | Result |
| --- | --- |
| Comparison with the old SD-01 plus my fix | The two further removals, the two live suites, and the new and changed tests. Nothing else |
| Build | exit 0 |
| Cycle check | 74 / 216 / 247, 0 new, no finding |
| `pnpm typecheck` (server) | PASS: production 0, tests 711 in 242 |
| Unused names in the touched source files | None |
| Every suite that names a touched file or has `claude` in its path, and the architecture tests; no live gates | 78 files passed, 21 skipped; 584 tests passed, 115 skipped |
| Built client loads the real SDK | Yes, in round 1. That code is unchanged |

### Not run by me

The web typecheck, the 18 faults of SD-02, the secret scan, the live Claude suites, and anything on macOS or Windows.

## Material Premise Validation

`N/A`. No finding rests on a scenario.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

**Pass.** AR-001 and AR-002 are resolved; see ARCH-REV-002 in the revision record. One new `Low` finding remains, which implementation can correct in passing.

## Findings

### AR-003 — AC-001 asks for a search that cannot come back empty (`Low`, category 1)

- **Where:** AC-001 says the nine pieces of E9 are "nowhere in code". `design-spec.md`, Intended Change 7, says "Test doubles lose the removed members".
- **What the code has:** three of the names live on for other things. `requestClose` is a local function in `claude-sdk-session-opening.ts:39`, and a member of the test double `FakeClaudeStreamingSession`, which the session tests read to see that a session was closed. `debugFile` is the SDK's own option, and `origin` is a common word.
- **Problem it causes:** whoever checks AC-001 by a search gets hits and cannot tell whether it holds. The code is right.
- **Required update:** say "no longer declared where E9 names them", and name the test double's `requestClose` as the one that stays.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | AR-003 |
| 2 | `Data Contract And Persisted Data` | N/A | |
| 3 | `Data-Flow Spines` | 10 | |
| 4 | `Boundary Encapsulation` | 10 | |
| 5 | `Ownership Overlap And Reuse` | 10 | |
| 6 | `Dependency Graph` | 10 | |
| 7 | `Interface Boundaries` | 10 | |
| 8 | `Shared Structures` | 10 | |
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | 10 | |
| 11 | `Design Walk` | 10 | |

- Overall: **9.95** (average of ten categories). Every category meets the bar of 9.5.

## Classification

None (Pass)

## Recommended Recipient

`/implementation_engineer`

## Residual Risks

- The live Claude suites stay unrun. Two of them have a changed close step that only the typecheck and my reading cover.
- **Suggestion for FU-003, untouched file:** `ClaudeSession.permissionMode` (`A/session/claude-session.ts:178`) has no reader.

## Latest Authoritative Result

- Review Decision: **Pass**
- Material-Premise Gate: N/A
- Score: overall 9.95 / 10; category 1 is 9.5 (AR-003)
- Notes: implementation applies the new SD-01 only; it contains AR-01.
