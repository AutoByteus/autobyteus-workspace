# Code Review Report — autobyteus-150 `dead-exports-sweep-3` (Task 98 Round 34)

## CRR-002: Implementation Review of IR-002 (latest authoritative result)

**Result: `Pass`, 10/10. CR-001 is resolved. No open finding.**

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 2.
- **Review scope:** `Targeted Delta Review` of `c43540ed21` (design steps 6–14, 20 files, +61 −102). It answers CR-001 and stays within that kind of change: members and exports nothing uses. Steps 1–5 (`61b9af571e`) are unchanged since CRR-001. The whole change is 37 files, +94 −194 against `08e2a74b86`.
- **Trigger:** IR-002, after SR-005 to SR-008 and ARCH-REV-005 (Pass, 10).
- **Classification:** Small / Low. Confirmed.
- **Base:** `08e2a74b86` is merged. `origin/personal` is now `9e5503e2d7`; the difference is only under `tickets/`, so it adds no user of a removed name.

### Prior Finding Resolution

| Finding | Status | Evidence |
| --- | --- | --- |
| CR-001 (Medium) | **Resolved** | `localTeamId`, `localAgentId` and the seven ownership fields are gone, with the code that filled them. So are `normalizedLocalAgentId` and the `ORG_DEFINITION_FILES` export. The design's own rescan found more, also removed: `ownerApplicationId` in the member-resolution types, both `getDisabledSkills`, the Team service's reload method, `logger.error`, an unread result field and a branch that never ran. |

- **My rescan of the final tree** (the CR-01 script on all 25 touched source files) gives 37 hits. E16 and E21 trace each one: read through a structurally equal type, required by an interface in an untouched file (FU-004), a type filter, or the test-reset pattern of autobyteus-135. No touched source file has an export without a user in another source file.
- **Correction to CRR-001.** I wrote that without the early `team.md` read an unreadable file would no longer fail an update. That was wrong: the update would still fail, but after writing the files (E17). The design keeps the read, which is right.

### Use Cases And Behavior Basis

- **The code is what the design asks for.** Without `index` lines, `c43540ed21` equals `evidence/SD-14-increment.diff`.
- **UC-001, interfaces show only what is used: reached.**
- **UC-002, unchanged behavior: confirmed.**
  - `inspectGitHubSkillSource` does what `inspectSkillSource` did for its only two callers: inspect the repository, then run the name check, which throws on a conflict. Both callers read only `records` and `warnings`. The removed default tier belonged to the branch that never ran.
  - `assertNoIncomingSkillNameConflicts` now returns nothing. Its other two production callers already ignored the result.
  - The manual reload in production goes through `AgentDefinitionService`, whose method is identical to the removed one.
- **UC-003, saving a team-local agent: preserved.** The `readTeamOwnership` call stays in the same place; only the use of its result is gone, so the readable and malformed cases cannot differ. The new test covers the unreadable case, and it fails when the call is removed (IMP-32).

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-5 | `readTeamOwnership` is called and its result ignored | Reject | It guards the save: an unreadable `team.md` must stop it before any file changes. A comment and a test say so (DEC-008). Whether to keep the guard is FU-006, for the user |
| C-6 | Five test files drop the second of two reloads in a row | Reject | Both services use the same process-wide package definitions and the same `reloadAllPackages()`, so the second call repeated the first |
| C-7 | Four stubs in untouched tests still return an object where the method now returns nothing | Reject | Nothing reads the value, then or now, and the types accept it |
| C-8 | `disabled-skills-store.test.ts` no longer reads the list from the store | Reject | The ten cases remain and check what production uses: `isDisabled` and the stored file. Two are stricter than before |

### Structural Checks And Evidence

- **Dependencies:** no new edge; one type import goes. IMP-22: 76/220/254, 0 new pairs, no review finding.
- **Types and unused names:** server 0 production errors and 773 in 265 test files, web 85 in 35, both at baseline. No unused name in a touched file (IMP-23, IMP-24, IMP-30).
- **Tests:** IMP-26: 79 of 87 suites pass and 7 skip; the one failure is E-002/E-004, which fail only as root (existing follow-up). IMP-27: 63 passed. IMP-29: 85 passed. IMP-28 fails only on NAS-86, also with the base's files.
- **Not executed:** `github-agent-package-import.integration.test.ts` needs live access. Its one removed cleanup line is type-checked only, and is covered by C-6.

### Review Scorecard

| # | Category | Score |
| --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 |
| 2 | Data Contract And Data-Model Tightness | 10 |
| 3 | Data-Flow Spine Clarity And Preservation | 10 (carried from CRR-001) |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 |
| 5 | Dependency Graph And Direction | 10 |
| 6 | API / Interface / Query / Command Clarity | 10 |
| 7 | Separation Of Concerns And File Placement | 10 (carried from CRR-001) |
| 8 | Naming Quality And Local Readability | 10 |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 |
| 10 | Cleanup Completeness | 10 (was 8; CR-001 resolved) |
| 11 | Tests And API/E2E Readiness | 10 |

Overall **10/10**. No open finding.

### Follow-ups

None added. FU-001 to FU-006 stand; FU-006 is a question for the user.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).

---

## CRR-001: Implementation Review of IR-001 (superseded by CRR-002)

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
