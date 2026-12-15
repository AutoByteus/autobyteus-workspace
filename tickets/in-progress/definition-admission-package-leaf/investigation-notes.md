# Investigation Notes · autobyteus-116 (Task 98 Round 20) · definition-admission-package-leaf

## Investigation Meta

- Date: 2026-12-15 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/definition-admission-package-leaf`, branch `codex/definition-admission-package-leaf`, created right after `git fetch origin personal` from origin/personal `4e0cf3e49e1ff5777698adcd1f7e72fe328e2e70` (includes Round 19, autobyteus-115).
- S = `autobyteus-server-ts`.
- Authorities read: solution-designer SKILL.md, requirements-engineering.md, design-principles.md (whole) and repository `DESIGN.md` (whole), all in this conversation for Round 19 the same day; precedent `tickets/done/remote-collab-run-history-leaf/` (Round 19, ARCH-REV 10/10).

## Initial Request And Clarifications

- **User:** "Yesss let's only work on dependency ticket let's continue with the next round" (2026-12-15). Standing rule: I choose each round, one cut at a time.
- **Task autobyteus-116** (part of 98), IN_PROGRESS. My run can read only autobyteus-113, so the text is as the Project Task Manager pasted it (2026-12-15).
- **DIRECTION, as saved:** "`failureOf` takes admission's own failure shape instead of the supplier's record; nothing else changes. The same approach as autobyteus-106, -114, -115. Attention point for the worker: the null path (the default failure) must stay exactly as it is." The worker checks and decides the exact shape.
- **CONSTRAINTS, as saved:** standing rules for 98 (architecture and code review, finalization without asking, no release); re-fetch before the merge and tell the Project Task Manager the merge commit; no rule-file change without the user's yes; no publish, version or tag; no node touched, nothing against the user's node or real data; bounded testing; no pausing without the founder's permission; do not disturb `codex/user-file-stale-etag` or its worktree.
- **DONE WHEN, as saved:**
  1. collaboration-definition-admission/ no longer imports agent-package-definitions/ (type imports included); the cycle check shows the pair removed at depth 1 with 0 new pairs (depths 2 and 3 stay as they are);
  2. behaviour unchanged: a package Team or Org that fails to load is still unavailable with its load issue's code and reason (and the default failure when there is no issue), shown by the existing test (definition-admission-service.test.ts :80, :109) or a direct one if none pins it; no other file changes behaviour;
  3. server typecheck at its baseline and the affected suites pass;
  4. merged, docs synced where they name the module, cleaned up, follow-ups recorded, the Project Task Manager told the merge commit.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | `S/src/collaboration-definition-admission/services/definition-admission-service.ts:11` `import type { DefinitionLoadIssue } from "../../agent-package-definitions/domain/agent-package-definition-types.js"` is the folder's only import of agent-package-definitions. It is used only at :35, the parameter of `failureOf`, which reads `issue.code` and `issue.reason` and returns the default `{ code: "DEFINITION_CONTRACT_INVALID", reason: "The definition could not be loaded." }` when `issue` is null (:36). Callers: :129 (Teams) and :135 (Orgs), `entry.definition ? null : failureOf(entry.issue)`. | grep, Read |
| E2 | agent-package-definitions → collaboration-definition-admission is real: `createDefinitionSourceDescriptor` (value) in `providers/agent-org-folder-reader.ts:12` and `providers/agent-team-folder-reader.ts:7`; `type DefinitionSourceClass` in `domain/agent-package-definition-types.ts:4`. | grep |
| E3 | Admission's own failure shape already exists: `AdmissionSource["failure"]` = `Readonly<{ code: DefinitionAdmissionDiagnosticCode; reason: string }> \| null` (:30). `DefinitionLoadIssueCode` (4 codes, agent-package-definition-types.ts:14–18) is a subset of `DefinitionAdmissionDiagnosticCode` (6 codes, `domain/definition-admission-result.ts:7–13`), so a load issue fits the new parameter; the typecheck enforces it at :129 and :135, whose `entry.issue` comes typed from `AgentTeamAdmissionEntry` / `AgentOrgAdmissionEntry`. | Read, typecheck |
| E4 | The issue path is pinned: `S/tests/unit/collaboration-definition-admission/definition-admission-service.test.ts:72–83` (Org with an unsupported key → unavailable, `DEFINITION_CONTRACT_INVALID`, reason contains "Unsupported keys: schemaVersion"), :85–99 (duplicated Team identity → `DEFINITION_IDENTITY_DUPLICATED`, reason names both paths), :101–116 (legacy Team → `DEFINITION_CONTRACT_INVALID`). These run the real store and folder readers. | Read |
| E5 | The null path (no definition and no issue) has no test, and the store never produces it: `AgentPackageDefinitionStore.applyDefinition` stores a valid read with a definition and `issue: null` (:241–245), an invalid read with an issue (:247–258), an absent read not at all (:240); `markSourceUnavailable` only adds an issue (:117–129). The entry type (`issue: DefinitionLoadIssue \| null` with `definition: … \| null`, :34–42) still allows it, so `failureOf` keeps a default. The Task requires that the default stays exactly as it is; this round keeps it byte-identical (E7) and records the unreachability as FU-001. | Read |
| E6 | **Measured** (evidence/SD-01-measure.log) on `4e0cf3e49e`, the same commit this worktree starts from, in a throwaway worktree (removed): d1 88→87, only `agent-package-definitions <-> collaboration-definition-admission` gone; d2 224 and d3 258 unchanged; 0 new. Typecheck: production 0, tests 848 in 275 files = baseline, PASS. The 10 test files naming `DefinitionAdmissionService`: 9 test files, 44/44. | Run |
| E7 | **Emitted JavaScript identical**: `ts.transpileModule` (comments removed) of the file before and after gives the same output (8,680 bytes). The default failure and both branches are unchanged at runtime. | Run (SD-01) |
| E8 | Docs: `S/docs/modules/agent_package_definitions.md:211–219` ("Admission") describes what admission lists, not which types it imports; `DefinitionLoadIssue` is documented there (:50, :247) as agent-package-definitions' own type, which stays true. No doc names this import. | grep, Read |

## Persisted Data And State Facts

None.

## Supplemental Artifact Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-01-measure.log` | Diff, cycle check, typecheck, tests, emitted-JS comparison | Evidence only |

## Assumptions, Unknowns And Risks

- None. Type-only change; emitted JS identical (E7).

## Requirement Implications

- One type-only change in one file; no new test (E4 pins the issue path; E7 shows the default path is unchanged, and E5 shows it is not produced by the store).

## Notes For Architecture Design

- Consumer-declared shape, in the consumer's own vocabulary (`DefinitionAdmissionDiagnosticCode`), so no supplier record is re-declared.
