# Design Spec

## Task Size And Architectural Risk

- `task_size`: **Medium**. Three reproductions, a likely fix in one store, a probe case per lookup, two doc edits.
- `architectural_risk`: **Low**. Web stores the views already own, plus docs. **Stop and send a Design Impact** if a fix needs a new web model of Org units, or showing Orgs under a Project.
- Route: **direct to implementation**.

## Design

1. **Reproduce each lookup** with a real Org (test data, an isolated instance under `env -i`), reusing autobyteus-696's SDV-06 setup (an Org whose manager delegates an agent worker and a Team worker), on desktop and phone. For each, record what the user sees and, if wrong, the commit range (`dc9df13941` is the suspect).
2. **L-2 (likely a fix).** `topLevelRunSources` must not count an Org member's open context as a top-level run. The web already knows an Org's units through the Org's composed view (the Org contexts store or the Org history). Use the existing source that 684 and 688's member views use, not a new list. Red store spec first, then a probe case.
3. **L-3.** Prove it with a probe case; fix it only if it fails.
4. **L-1.**
   - Prove the stop and remove re-read is right; the wider re-read is acceptable unless it shows wrong data.
   - State whether an Org could ever be started under a Project and listed in its run list, by `git log` and a run of the base before `dc9df13941`. If never, record it as the founder's product question (not built here).
5. **FU-004:** edit the doc comment in `projects/domain/models.ts` and the field list in `autobyteus-server-ts/docs/modules/projects.md`, each checked against `listed-top-run.ts` and the GraphQL type.

## Change Scope

- **Changed:** `autobyteus-web/stores/topLevelRunSources.ts` (and its users' specs) if L-2 holds; probe cases; `models.ts` (a comment only); `projects.md`.
- **Not changed:** the server's behavior; project rule files.
