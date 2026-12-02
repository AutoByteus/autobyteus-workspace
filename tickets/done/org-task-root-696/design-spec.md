# Design Spec

## Basis

- `requirements-doc.md` SR-001 and `investigation-notes.md`. The cause was read in code and is to be confirmed by AC-003.

## Task Size And Architectural Risk

- `task_size`: **Small**. One resolver, its specs, the probe's run, and possibly one web comment.
- `architectural_risk`: **Low**. It changes the value of an existing field in one presentation case. There is no stored, contract-shape or route change.
- Route: **direct to implementation**.

## Design

**The rule.** A Task root's `topRun` is where the worker's row is listed (SR-080). Under CM-3 a unit run's rows are listed in its **container's** view. So `topRun` is the top of the delegation tree, and when that top is a unit run of an Org container, it is that container (`{ kind: "agent_org", runId: containedIn.orgRunId }`).

**The owner.** The `topRun` resolver passed to the Project Task service (`autobyteus-server-ts/src/compositions/collaboration-composition.ts:211`, `topRun: (run) => tree.topOf(...)`; its type is `TaskTopRunResolver` in `projects/services/task-root-view-builder.ts:12`).
- Map `tree.topOf(run)` through the container directory the composition already has (`containers`, `OrgContainerDirectory`; `containedInOf(run)` is what `CollaborationTree.containedIn` uses).
- If `containedInOf` is async, make the resolver async where it is called (`buildTaskRootView`, `ProjectTaskViews`). Alternatively use a synchronous read the directory already offers; do not add a cache.
- Do **not** change `DelegationIndex.topOf`. Its "top of the delegation tree" meaning has other readers (`agentOf`, the rules' `teamScoped`).

**The web.** No change expected: `isTaskRootTopRunListed` already handles an `agent_org` top through `agentOrgHistory`, and the card opens "as clicking that row does". **Confirm with SDV-06** that the Org view's composed tree lists the unit's worker row and that the click opens it. If it does not, stop and report: the opening path would then need a design addition.

**Proof, in this order:**
1. **AC-003.** SDV-06 (Org) on `cb5e1c80f3` (green expected) and on `dc9df13941` (red expected). Each needs its own install and server build, run one at a time under the load rule (if the load is high, do other work first; no wait loops). Name the commit.
2. A red spec for AC-002 on the current base, then the fix, then green.
3. SDV-06 on the fix, all 12 openings.

## Change Scope

- **Changed:** `autobyteus-server-ts/src/compositions/collaboration-composition.ts` (the resolver); `task-root-view-builder.ts` and `project-task-views.ts` only if the resolver becomes async; specs.
- **Not changed:** `DelegationIndex.topOf`, the Org model, the web (unless SDV-06 shows otherwise), stored data, project rule files.
