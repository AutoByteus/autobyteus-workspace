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

## SR-003: EC-05's cause and its fix (Design Impact IR-001)

**Cause** (code read by the Solution Designer, `run-folder-discovery.ts` and `episodic-catalog.ts`; it fits IMP-03):
- Since autobyteus-29 an Org's direct-agent unit lives in `agents/<unit>/`. So `RunFolderDiscovery.rootOf(memoryDir)` maps its journal change to an **agent** root.
- The catalog's refresh then calls `findRunsOfRoot(agent:<unit>)`. With an agent scope, `discover()` runs only `agentRuns()`, which names the run by its history row or definition id (`ec-host-…`), with subject AGENT and root agent.
- The **start pass** (`findRuns()`) takes Org members first and names the same run `manager`, with subject ORG_MEMBER and root agent_org.
- So the name depends on which pass wrote the entry last, not on the data. EC-05 sees it only when that unit is the newest run (the same-minute tie), which is why it is intermittent.
- The same split applies to an Org's Team unit: `teams/<unit>` maps to a team root, and `teamMembers()` gives no `orgName` and a team root.
- A second effect, to check in the fix: an entry rewritten by a scoped refresh carries the agent root. `refreshPass` for the Org's root then does not match it (`sameRoot`), so an Org delete may leave it behind.
- This is not a cross-process or admission effect; the engineer's guess there is superseded.

**Rule (the invariant, REQ-004):** discovery's record for a folder does not depend on the scope.
- `findRunsOfRoot(rootOf(f))` contains, for `f`, exactly the record `findRuns()` gives.

**Fix, in its owners:**
1. `RunFolderDiscovery.rootOf` returns the root the full pass reports the folder under. For an Org unit's folder that is the Org root, when the full pass would report the unit as that Org's member: its metadata has `containedIn`, or its Team tree names the Org, the Org is admitted, and its tree lists the unit. Otherwise it returns today's family root (EC-06's damaged case).
   - It may become async: its one caller is `EpisodicCatalog.journalChanged`, a fire-and-forget handler; keep that handler's error path.
   - `findRunsOfRoot(agent_org:…)` already walks the container's unit folders.
2. `refreshPass`: requests for the same root collapse as today. After the change, an Org unit's journal change refreshes the Org's root, so the start pass and refresh produce the same entries. Prove that an Org delete then removes its units' entries.
3. **No change** to the start pass, to `agentRuns()`'s naming of real agent runs, or to the Memory page and memory search: they use `findRuns()` only (checked: `findRunsOfRoot` and discovery's `rootOf` have one caller, the catalog).
4. The contract doc `agent_episodic_catalog.md`: one sentence saying an Org unit's run is refreshed and named as its Org's member.

**Stop and send a Design Impact** if `rootOf` needs data the Org location service cannot give without a new store or index, or if a fixture shows the full pass itself names a unit differently in two states with the same data.

**Size and risk (revised):** **Medium / Low**. The change is in one owner pair (discovery and the catalog), with no stored-data or schema change and one consumer of the scoped path. Route: direct.

## Change Scope

- **Changed:** `tests/e2e/memory/episodic-catalog.e2e.test.ts` (and the contract doc, if needed); `autobyteus-server-ts/src/projects/…/project-tasks.ts` (a comment).
- **Changed (SR-003):** `src/agent-memory/services/run-folder-discovery.ts` (`rootOf`), `src/agent-episodic-catalog/services/episodic-catalog.ts` (its caller), their tests; the contract doc.
- **Not changed:** `TESTING.md` and every other project rule file (SR-002); product code, unless a defect is found.
