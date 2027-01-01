# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `requirements-doc.md` (Approved, SR-001)
- Upstream Investigation Notes: `investigation-notes.md` (E1–E8)
- Upstream Solution Revision Record: `solution-revision-record.md`
- Reviewed Design Spec: `design-spec.md` (SR-002, commit `eeb4f336f9`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`; `follow-ups.md` (FU-001); `evidence/SD-01` to `SD-03`
- My evidence: `evidence/AR-01-dead-code-fix.diff`, on top of SD-01
- Relevant Solution Revision IDs: SR-001, SR-002
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-001`
- Current Review Round: 1
- Trigger: the SR-002 package
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Current-State Evidence Basis: base `751733192f`, still `origin/personal`. I applied SD-01 in a scratch worktree (the same tree as `trial-163-local`) and built it. C and A are the two folders as design-spec.md names them.

## Routing Classification Review

- Task size: `Small`. Architectural risk: `Low`.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the user's standing rule for the improvement rounds. This is not a routing inconsistency.
- Classification evidence or correction required: none. The fix for AR-001 does not change it.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`
- Every blocking `Design Impact` finding is traceable to a requirement: Yes (REQ-001).
- Use cases missing from the design: none found.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (the client depends on nothing in `agent-execution`) | Changed | Pass | My search and cycle check | Pass | Confirmed | AR-001 for "nothing unused stays" |
| UC-002 (a run on Claude) | Passing through | Pass | The bodies move unchanged; suites | Pass | Confirmed | None |
| UC-003 (model list, sign-in check) | Passing through | Pass | The built client loads the real SDK; suites | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-trial.diff` | Pass | Pass | Pass | Pass | Pass | AR-001 |
| `evidence/SD-02-checks.log` | Pass | Pass | Pass | Pass. My typecheck and cycle totals are the same | Pass | None |
| `evidence/SD-03-emitted-js.diff` | Pass | Pass | Pass | Pass. Apart from imports it shows only what AC-002 lists | Pass | Renew with SD-01 |
| `follow-ups.md` | Pass | Pass | Pass | Pass | Pass | AR-001, last point |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec, "Task Design Health Assessment" | None |
| Root cause explicit | Pass | A piece in the wrong folder (E1, E2) | None |
| Decision explicit | Pass | DEC-001–DEC-005 | None |
| Decision supported | Pass, one reason is wrong | DEC-003: AR-002 | AR-002 |

### The two points you asked about

1. **DEC-001 (the readers go to C): accepted.** Both the client and the backend read SDK values with them, and the backend already depends on C. So the edge points the way the spine does. The event converter also reads the backend's own events with them, but those events carry the SDK's values.
2. **DEC-002 (the SDK's `PermissionMode`): accepted.** The SDK owns this type, and our copy missed two values. Production passes only `"default"`. The import is type-only, and the backend already imports types from this package (`claude-command-backgrounding.ts:1`).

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
| Session event, log helper | `A/claude-runtime-shared.ts` | One owner | Yes for the event. `A/backend/claude-agent-run-backend.ts:20` has its own copy of the log helper, on the base too | Untouched file: see Residual Risks |

## Dependency Graph Verdict

`Pass`. `check.mjs` on my build: 75 / 217 / 248 → 74 / 216 / 247, 0 new pairs, no finding. The pair is gone at depths 1, 2 and 3. No file of `runtime-management` names `agent-execution` any more. The cause is removed (a misplaced piece moved to its owner), not only the edge. With my fix on top the result is the same.

## Interface Boundary Verdict

`Pass`.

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

`Fail`. The touched files hold dead code that the plan does not list: AR-001.

## Legacy / Backward-Compatibility Verdict

`Pass`. No re-export and no alias.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| One change | Pass | Pass | AR-001 | Pass |

## Example Adequacy Verdict

`Pass`. The exact diff is there.

## Design Walk Verdict

`Pass`. I walked the three use cases against the code.

### What I ran

| Check | On SD-01 | On SD-01 with my fix |
| --- | --- | --- |
| Build | exit 0 | exit 0 |
| Cycle check | 74 / 216 / 247, 0 new, no finding | The same |
| `pnpm typecheck` (server) | PASS: production 0, tests 711 in 242 | The same |
| Every suite that names a touched file or has `claude` in its path, and the architecture tests; no live gates | 78 files passed, 21 skipped; 582 tests passed, 115 skipped | 78 files passed, 21 skipped; 581 tests passed, 115 skipped. One test fewer: it tested only `resolveClaudePermissionMode` |
| Built client loads the real SDK | `query` is a function | Not repeated |

### Not run by me

The web typecheck, the nine faults of SD-02, the secret scan, the live Claude suites, and anything on macOS or Windows.

## Material Premise Validation

`N/A`. No finding rests on a scenario.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

**Fail** (`Design Impact`): one `Medium` and one `Low` finding. The solution itself is right. Only the cleanup of the touched files is incomplete, and `evidence/AR-01-dead-code-fix.diff` has it, tested.

## Findings

### AR-001 — Dead code in the touched files is not in the removal plan (`Medium`, category 10)

- **Rule:** dead code in the files a change touches goes with the change, also when it was dead before (Principle 17; `ticket-scope.md`, "This ticket"). The Scope Guardrail narrows this to "what this leaves unused". The design already goes further itself: `toLowerTrimmed` was dead before.
- **What is dead,** each confirmed by a search over `src` and `tests`:

| # | Where | What | Why it is dead |
| --- | --- | --- | --- |
| 1 | `A/claude-runtime-shared.ts` | `logger.error` | No user of this `logger` calls it |
| 2 | `A/session/claude-session-config.ts` | `resolveClaudePermissionMode` | Only its own test calls it. The design edits its type, and "Key Tradeoffs" names it as the thing that answers `"default"`. Production uses `DEFAULT_CLAUDE_PERMISSION_MODE` |
| 3 | `A/session/claude-session-tool-use-coordinator.ts` | `requestToolApprovalDecision` | Nobody calls it; one test fake lists it |
| 4 | `C/claude-sdk-client.ts` | The session option `debugFile` and its two conditions | Nobody sets it, tests included. The debug log of `DEBUG_CLAUDE_AGENT_SDK` stays |
| 5 | `C/claude-sdk-streaming-session.ts` | `stillQueued` of the interrupt outcome | Filled and never read |
| 6 | `A/session/claude-session-output-events.ts` | The branches of `resolveClaudeIncrementalDelta` for every `source` but `"result"` | Its one caller always passes `"result"` |
| 7 | `A/session/claude-turn-tracker.ts` | `origin` of the active turn | Written and never read; the listener gets its value directly |

- **Problem it causes:** a reader takes these for behaviour the product has. Item 2 already misled this design.
- **Protects:** REQ-001 ("nothing unused stays behind").
- **Required update:** add the seven removals to the plan and to SD-01, widen In Scope and AC-002 to match, renew SD-02 and SD-03, and correct "Key Tradeoffs".
- **My fix:** `evidence/AR-01-dead-code-fix.diff`. For item 6 I wrote a smaller function, `resolveClaudeResultRemainder`. It gave the same answer as the old one in all 1,860 cases I compared. You are free to solve it another way.
- **Record, do not change here:** these run in production, so they are not dead, but they have no production reason. A row in `follow-ups.md` for the unused-code sweep is enough.
  - Options only tests set: `createUuid` and `createTurnId` (`claude-turn-tracker.ts`), `now` (`claude-call-usage-tracker.ts` and `claude-background-task-registry.ts`).
  - 18 exports of the touched files that no other file imports.

### AR-002 — The reason of DEC-003 is not true (`Low`, category 1)

- **Where:** DEC-003: "The client calls `console` directly, as its folder does."
- **What the code does:** on the base no file of C calls `console` directly. The only other log line in C goes through a private `logger` that just forwards to `console.warn` (`claude-sdk-executable-path.ts`, a touched file). The decision is still right.
- **Required update:** correct the sentence, or make it true by removing that small `logger`. My fix does the second.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Use Cases And Behavior Basis` | 9.5 | AR-002 |
| 2 | `Data Contract And Persisted Data` | N/A | |
| 3 | `Data-Flow Spines` | 10 | |
| 4 | `Boundary Encapsulation` | 10 | |
| 5 | `Ownership Overlap And Reuse` | 10 | |
| 6 | `Dependency Graph` | 10 | |
| 7 | `Interface Boundaries` | 10 | |
| 8 | `Shared Structures` | 10 | |
| 9 | `Owner-To-File Mapping` | 10 | |
| 10 | `Removal And Legacy` | 8 | AR-001 |
| 11 | `Design Walk` | 10 | |

- Overall: **9.8** (average of ten categories). Category 10 is below the bar of 9.5.

## Classification

`Design Impact`

## Recommended Recipient

`/solution_designer`

## Residual Risks

- **Suggestions for follow-ups, untouched files:** `A/backend/claude-agent-run-backend.ts:20` has its own copy of the log helper. `ClaudeSession.permissionMode` (`A/session/claude-session.ts:178`) has no reader.
- The live Claude suites stay unrun, as the package says.

## Latest Authoritative Result

- Review Decision: **Fail**
- Material-Premise Gate: N/A
- Score: overall 9.8 / 10; category 1 is 9.5 (AR-002), category 10 is 8 (AR-001)
- Notes: next round, I compare the new SD-01 with SD-01 plus AR-01 first.
