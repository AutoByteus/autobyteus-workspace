# Investigation Notes · autobyteus-121 (Task 98 Round 22) · collaboration-org-definition-type

## Investigation Meta

- Date: 2026-12-15 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/collaboration-org-definition-type`, branch `codex/collaboration-org-definition-type`, created right after `git fetch origin personal` from origin/personal `f291892fae79fe714cacad40e9f50859913a7338` (includes autobyteus-119). The app restarted during design (v1.5.18-beta.4 update); the worktree was intact afterwards.
- S = `autobyteus-server-ts`.
- Authorities read (this conversation, 2026-12-15): solution-designer SKILL.md, requirements-engineering.md, ticket-scope.md, design-principles.md (whole), repository `DESIGN.md` (whole). Precedents: Rounds 19–21 (`tickets/done/remote-collab-run-history-leaf/`, `tickets/done/definition-admission-package-leaf/`, `tickets/done/launch-unusable-reason-owner/`).

## Initial Request And Clarifications

- **User:** "Yesss let's only work on dependency ticket let's continue with the next round" (2026-12-15). Standing rule: I choose each round, one cut at a time. I proposed this cut to the Project Task Manager after autobyteus-119 was delivered.
- **Task autobyteus-121** (part of 98), IN_PROGRESS, depends on 119. My run cannot read part Tasks; the text is as the Project Task Manager pasted it (2026-12-15).
- **DIRECTION, as saved:** "The same approach as 106, 114, 115, 116 (type-only leaf). Your change is an idea for the worker to check; the worker verifies and decides the exact shape: resolved-collaboration-topology.ts stops importing AgentOrgDefinition. `ResolvedAgentOrgDefinition.definition` is declared as only what collaboration reads of the Org definition, `Readonly<{ name: string; handoffs: ...CollaborationHandoff[] }>`, typed with collaboration's own CollaborationHandoff. The resolver and callers keep passing the real AgentOrgDefinition, which fits the narrower type. Attention points: the readonly-ness of `handoffs` against the class's mutable array (no copy or behaviour change), and any code or test that reads other fields of `definition` on a resolved Org. Re-measure on the newest base."
- **CONSTRAINTS, as saved:** standing rules for 98 (architecture and code review, then finalization without asking, no release); re-fetch before the merge and tell the Project Task Manager the merge commit; no rule-file change (DESIGN.md, TESTING.md, RELEASE.md, GLOSSARY.md, AGENTS.md) without the user's yes on the exact wording; no publish, version or tag; no node touched; nothing against the user's node or real data; bounded testing (one heavy job at a time, capped workers, no wait loops); nobody pauses without the founder's permission; do not disturb `codex/user-file-stale-etag` or its worktree; autobyteus-117 stays parked.
- **DONE WHEN, as saved:**
  1. agent-collaboration/ no longer imports agent-org-definition/ (type imports included); the cycle check shows agent-collaboration <-> agent-org-definition removed at depth 1 with 0 new pairs; depths 2 and 3 stay as they are unless a measured change is reported with its cause; the file-level cyclic group is not enlarged.
  2. Behaviour unchanged: compiling an Org's handoffs gives the same result and labels (compileOrg), shown by the existing tests or a direct one if none pins it; no other file changes behaviour; the emitted JavaScript of the changed file is the same apart from erased types.
  3. Server typecheck at its baseline; the affected suites pass.
  4. Merged on origin/personal, docs synced where they name the module, worktree and branches cleaned up, follow-ups recorded, the Project Task Manager told the merge commit.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | agent-collaboration's only import of agent-org-definition is `S/src/agent-collaboration/definition/resolved-collaboration-topology.ts:1` `import type { AgentOrgDefinition }`, used once, at :27 (`definition: AgentOrgDefinition`). `grep -rn "agent-org-definition/" src/agent-collaboration` (any line, so multi-line imports are covered) → this one line. | grep, Read |
| E2 | The other direction is real and broad: agent-org-definition imports agent-collaboration in 4 files, among them the class itself (`S/src/agent-org-definition/domain/agent-org-definition.ts:2–5` imports `CollaborationHandoff` and `cloneCollaborationHandoffs` from `agent-collaboration/domain/collaboration-handoff.ts`), the resolver (`services/agent-org-definition-resolver.ts:4–9`), the service and the config provider. So the Org definition is built on collaboration's handoff contract; collaboration's back-import is the edge to remove. | grep |
| E3 | **Readers of a resolved Org's `definition`:** only `S/src/agent-collaboration/definition/collaboration-handoff-compiler.ts:62` (`org.definition.handoffs`) and `:63` (`org.definition.name`, in the owner label `AgentOrg '<name>'`). The other files typed with `ResolvedAgentOrgDefinition` (definition-endpoint-catalog.ts:42, collaboration-launch-configuration-resolver.ts:71, agent-org-container-plan.ts:60, agent-org-run-planner.ts:14) read `members`/`definitionId` only; `collaborator-candidate-policy.ts:182` reads `.definition.id` of a different type (`AdmissibleCollaboratorDefinition`). The compiler confirms it: with the narrowed type, the server typecheck (production and tests) stays at its baseline (E7), so no source or test reads another field or passes it where an `AgentOrgDefinition` is needed. The one test that builds a topology uses `{} as ResolvedAgentOrgDefinition['definition']` (`S/tests/unit/agent-collaboration/collaboration/collaboration-launch-configuration-resolver.test.ts:19`) and still compiles. | grep, typecheck (E7) |
| E4 | **Readonly against the class's mutable array:** `AgentOrgDefinition.handoffs` is `CollaborationHandoff[]` (`agent-org-definition.ts:37`); a mutable array is assignable to `readonly CollaborationHandoff[]`, so the resolver keeps passing the same object (`agent-org-definition-resolver.ts:78` `definition: input.definition`), no copy. The compiler's own reader already takes `readonly CollaborationHandoff[]` (`collaboration-handoff-compiler.ts:81`). Typecheck at baseline (E7). | Read, typecheck |
| E5 | **Writers:** the only constructor of a `ResolvedAgentOrgDefinition` is `AgentOrgDefinitionResolver.resolve` (`agent-org-definition-resolver.ts:77–81`); its callers pass a real `AgentOrgDefinition` (agent-org-run-planner.ts:37, agent-org-definition-service.ts:118–125, definition-admission-service.ts:93, and the endpoint catalog path). | grep `compileOrg`, Read |
| E6 | **Measured on the current base** (evidence/SD-01-measure.log; throwaway worktree on `f291892fae`, removed): `check.mjs --ticket` → depth 1 86→85, only `agent-collaboration <-> agent-org-definition` gone; depths 2/3 224/258 unchanged; 0 new pairs; review: **no finding** (no file-level group enlarged, no new edge inside a cyclic group). Server edges d1 674→673. The earlier measurement on `7fa69d388f` gave the same (evidence/SD-00-measure-earlier-base.log); both files were unchanged between the bases. | Run |
| E7 | Same candidate: typecheck production 0 errors, tests 848 in 275 files = baseline, PASS. Affected suites (8 files: collaboration-launch-configuration-resolver, org-owned-team-local-agent (integration, calls `compileOrg`), org-follows-definition, agent-org-container-lifecycle, definition-admission-service, org-local-roundtrip, org-container-messaging, org-delegated-run-messaging): 69/69 passed. | Run (SD-01) |
| E8 | **Emitted JavaScript** of `resolved-collaboration-topology.ts` (`ts.transpileModule`, comments removed): identical before and after (type-only file; 11 bytes, the module marker). No runtime behaviour can change. | Run (SD-01) |
| E9 | **No existing test pins `compileOrg`'s result content or its owner label** `AgentOrg '<name>'`: the only direct test asserts a length (`S/tests/integration/collaboration-definition-admission/org-owned-team-local-agent.test.ts:98`, `toHaveLength(2)`); `grep -rn "AgentOrg '" tests` finds only restore/stream messages from other owners. A direct test prototype (SD-01, "probe direct compileOrg test"): an Org built with the **real `AgentOrgDefinition` class**, two Agent members, one Org-level handoff → `[{ from: "/designer", to: "/engineer", rules: [...] }]`; with empty rules → throws `AgentOrg 'Delivery' handoffs[0].rules must be non-empty.` (the label from :63, used at :199). It passes 2/2 with the base file and 2/2 with the candidate file. | grep, Run |
| E10 | **Whole-file dead-code check** of the one touched file (every import and export; `git grep -w` over S/src and S/tests, frozen copies excluded, then the whole repository): `ResolvedAgentOrgDefinitionMember` (2 other files), `ResolvedAgentOrgDefinition` (7), `ResolvedCollaborationAgent` (1), the imports `ResolvedTeamDefinitionAgent` and `ResolvedFlatTeamDefinition` (both used in the file) are live. `ResolvedAgentOrgDefinitionAgent` (:7) and `ResolvedAgentOrgDefinitionTeam` (:14) are **exported but imported nowhere** in the repository; they are used only inside the file (the member union :22–24, `ResolvedCollaborationAgent` :32–34). The types live; their `export` is dead. No dynamic import, re-export or barrel reaches the file; the server package is private. | git grep |
| E11 | Docs: no Markdown outside `tickets/` names `resolved-collaboration-topology` or `ResolvedAgentOrgDefinition` (`git grep` over `*.md`). Delivery's docs sync confirms. | git grep |

## Persisted Data And State Facts

- Nothing stored changes: the type describes an in-memory resolution result. Not Affected.

## Supplemental Artifact Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-01-measure.log` | Candidate diff, cycle check, typecheck, direct-test prototype (base and candidate), affected suites, emitted-JS comparison on the current base | Evidence only |
| `evidence/SD-00-measure-earlier-base.log` | The first measurement, on `7fa69d388f`, used to propose the round | Evidence only |

## Assumptions, Unknowns And Risks

- None. Type-only change; emitted JS identical (E8); every reader checked by the compiler (E3, E7).

## Requirement Implications

- One modified source file (types only) and one new test file (E9).

## Notes For Architecture Design

- A piece is in the wrong module (design principle 11): collaboration names the Org definition class to read two fields, although the Org definition is built on collaboration's own handoff contract (E2). Declaring what collaboration reads, with its own `CollaborationHandoff`, removes the back edge; the Org definition still fits it, checked by the compiler where the resolver assigns it (E4, E5).
