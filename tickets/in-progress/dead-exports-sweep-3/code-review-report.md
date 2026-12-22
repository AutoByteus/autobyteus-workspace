# Code Review Report — autobyteus-150 `dead-exports-sweep-3` (Task 98 Round 34)

## CRR-001: Implementation Review of IR-001 (latest authoritative result)

**Result: `Fail`, 9.8/10. One finding, CR-001 (Medium). Classification: `Design Impact`. Recipient: `/solution_designer`.**

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1. **Review scope:** `Full Review` of `e19bc82c07..e070f5a4a5` outside this ticket's folder: source commit `61b9af571e`, 23 files, +33 −92.
- **Trigger:** the user's standing rule (DEC-005). ARCH-REV-002 passed at 10.
- **Classification:** Small / Low. Confirmed.
- **Base:** `origin/personal` fetched at review time, still `e19bc82c07`.

### Use Cases And Behavior Basis

- **The implementation is what the design asked for.** Without `index` lines, the code diff equals `evidence/SD-04-trial.diff`.
- **UC-001, the interfaces show only what is used: not fully reached.** See CR-001. What the design lists is done:
  - Each of the 30 un-exported names occurs only in its own file. The two exceptions are `autobyteus-web`'s own `ParsedTeamLocalDefinitionId` and `SKILL_NAME_CONFLICT_CODE`, which are separate declarations.
  - `getLocalTeamIdFromSourcePaths` and `validateFlatTeamDefinition` occur nowhere. `getSkills` occurs only as an unrelated computed property in `autobyteus-web/stores/skillStore.ts`.
  - Every importer of `FlatTeamDefinitionLookup` takes it from the resolver.
- **UC-002, runtime behavior unchanged: confirmed.**
  - IMP-02's emitted JavaScript shows only dropped `export` keywords, the deleted code and the removed `filePath` field.
  - All callers of the two parse errors use `instanceof` or the message. No code reads `filePath` from a caught error, directly or with an `in` check. All six messages still name the file.
  - `assertValidFlatTeamDefinition` keeps its callers.
- **The red runs are not from this change.** IMP-08 fails the same two tests with the base's files. IMP-07's E-002/E-004 fail only as root, and IMP-10 and IMP-12 fail in web code this change does not touch. The last three were not rerun on the base; each has an existing follow-up ID.

### Findings

#### CR-001 (Medium, category 10, `Cleanup Completeness`): write-only members remain in three touched files, one of them orphaned by this change

| Part | Where (under `autobyteus-server-ts/src/`) | Evidence |
| --- | --- | --- |
| a. `localTeamId` on team source paths | `agent-team-definition/providers/team-definition-source-paths.ts:15, 23, 33`; filled at `:77`, `:108`, `:153` and in `agent-package-definitions/providers/agent-org-folder-reader.ts:100` | Its only reader was `getLocalTeamIdFromSourcePaths`, **which this change deletes**. Nothing reads it now |
| b. `localAgentId` on application-owned agent source paths | `agent-definition/providers/application-owned-agent-source.ts:22`; filled at `:38` | Nothing reads it. Dead since it was added |
| c. The seven ownership fields of `AgentSourcePaths` | `agent-definition/providers/agent-definition-source-paths.ts:20–26` | The only reader is a unit test (`team-local-agent-discovery.test.ts:84–89`). Both production callers, `update` and `delete`, use the paths only |

- **Contract it breaks:** No Dead Code (Core Principle 17) covers touched files, including code that was dead before; `DESIGN.md` rule 11 covers fields only tests read; and this ticket's DEC-003 covers every member of each touched file. The design states "No member, private or public, is write-only or read only by tests". That does not hold. It is the same kind of problem as AR-001.
- **Consequence:** no behavior breaks. For part c, though, updating or deleting a team-local agent reads the owning team's `team.md` only to fill fields nobody uses. If that file is missing or malformed, the server logs a "Falling back to team id…" warning that means nothing there. If it cannot be read for another reason, the update or delete fails.
- **Why `Design Impact` and not a local fix:** the implementer followed the design exactly, and REQ-001 says nothing else in the touched files changes. Part c also removes that file read, its warning and its failure, so UC-002's preserved boundary must say so, and one test's expectations change.
- **Suggested fix:** `evidence/CR-02-probe.diff` (7 files, +5 −48) removes all three parts, with the `readTeamOwnership` call, the `warn` parameter and the `readTeamOwnership` export that then have no use. In a throwaway worktree it added no type or unused-name error, and the 10 related test files passed (109 passed, 1 skipped).
- **Before finalizing the design:** the fix touches three more files, so the whole-file check applies to them too. I found two items there: `normalizedLocalAgentId` (`team-local-agent-discovery.ts:110, 118`), which nothing reads, and the export of `ORG_DEFINITION_FILES` (`agent-org-folder-reader.ts`), which no other file uses.
- **Cause, so it does not come a third time:** the earlier scans matched names within a file, and they were not used to look for members the deletions themselves orphan. `evidence/CR-01-dead-members.txt` holds a type-aware scan. Running it on the final tree, after all removals, finds this kind of leftover.

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | Write-only members in touched files | **Promote** → CR-001 | An engineering contract (Principle 17, `DESIGN.md` rule 11, DEC-003), with evidence from the type checker and a search |
| C-2 | `SkillService.resetInstance` is called only by tests | Reject | It is the test-reset pattern nine classes share. autobyteus-135 owns the decision, and this ticket leaves that pattern out of scope |
| C-3 | The parse errors no longer carry a separate `filePath` | Reject | Nothing read it, and the message carries the path. The design records the effect on whole-object logs |
| C-4 | Two un-exported error classes can no longer be checked with `instanceof` elsewhere | Reject | Nothing outside their files names them |

### Review Scorecard

| # | Category | Score | Open findings |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | none |
| 2 | Data Contract And Data-Model Tightness | 10 | none; nothing stored or exchanged changes |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | none; no flow changes |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | none |
| 5 | Dependency Graph And Direction | 10 | none; IMP-03: 76/220/254, 0 new pairs, review: no finding |
| 6 | API / Interface / Query / Command Clarity | 10 | none |
| 7 | Separation Of Concerns And File Placement | 10 | none; no source file grows |
| 8 | Naming Quality And Local Readability | 10 | none |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | none |
| 10 | Cleanup Completeness | **8** | CR-001 (Medium) |
| 11 | Tests And API/E2E Readiness | 10 | none; the one deleted test proved only the deleted method |

Overall **9.8/10**. Category 10 is below the 9.2 bar, so the result is `Fail`.

### Follow-ups

None added. FU-001 to FU-003 stand.
