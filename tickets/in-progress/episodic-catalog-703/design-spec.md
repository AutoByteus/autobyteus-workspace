# Design Spec

## Task Size And Architectural Risk

- `task_size`: **Small**. One E2E file, probably, plus a docs commit.
- `architectural_risk`: **Low**. **Stop and send a Design Impact** if the bisect shows a product defect in the catalog's attribution beyond a small fix in its owner.
- Route: **direct to implementation**.

## Design

1. **Reproduce** EC-06 (and EC-05) alone and in the whole file, with `env -i` and the file's gate.
   - Log which run is the extra entry and where its journal and metadata live (expected: O3's writer unit run in `memory/agents/<unit>/`).
2. **Bisect** from 493's last green (2026-11-18) to the base.
   - First suspect: autobyteus-29's merge `dc9df13941`, green before it and red at it.
   - Others: the clock, trace and stamping commits of 2026-11-23/24, and 646/677.
3. **Decide by the contract** (`agent_episodic_catalog.md:95`, attribution by an agent run's own metadata) and CM-3 (units are runs of their own).
   - **If the unit's run is rightly listed:** keep EC-06's claim by damaging what hides an Org unit's run today (its own `run_metadata.json`), and expect the warning that names it. Leave the container-tree damage for the Team case (T3) if it still hides its members.
   - Update the contract doc's line on Orgs if it still says otherwise.
   - EC-05: same cause, or name its own, and fix it.
4. **527:** state whether the maintenance feature reads catalogs in a way this changes (it lists one more of the agent's runs).
5. **Comment commit (SR-002):** only the `project-tasks.ts` `TaskRoot.topRun` comment, checked against the current text. **No TESTING.md edit**: the five wordings are held for the founder and are not in this branch.

## Change Scope

- **Changed:** `tests/e2e/memory/episodic-catalog.e2e.test.ts` (and the contract doc, if needed); `autobyteus-server-ts/src/projects/…/project-tasks.ts` (a comment).
- **Not changed:** `TESTING.md` and every other project rule file (SR-002); product code, unless a defect is found.
