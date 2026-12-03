# Implementation Handoff

## Upstream Artifact Package

- Route: direct, now `Medium` / `Low` (SR-003), scope SR-002 and SR-003. IR-001 sent EC-05 to the Solution Designer as a Design Impact. SR-003 answered it, and this round (IR-002) implements that answer. The package goes to `/api_e2e_engineer`.
- Requirements doc: `tickets/in-progress/episodic-catalog-703/requirements-doc.md` (REQ-001…004, AC-001…006; SR-002: no TESTING.md change; SR-003: REQ-004, AC-006).
- Investigation notes: `investigation-notes.md`. Design spec: `design-spec.md`. Solution revision record: `solution-revision-record.md` (SR-001…SR-003).
- Supplemental: `source-696-follow-ups.md` (FU-003: EC-06 deterministic, EC-05 once).

## Current Implementation Summary

### EC-06: test drift since autobyteus-29; the product is right (REQ-001, AC-001)

**The extra entry.** At the base `251999bb7f` (IMP-01), D's rebuilt catalog has 7 entries where EC-06 expects 6.
- The 7th is `runs.O3writer`, O3's writer.
- Its journal is `memory/agents/<O3writer>/work_journal`. Its own `run_metadata.json` has `containedIn` (asserted in the updated case).
- So it is O3's writer **unit run**, a run of its own.

**The red commit.** It is autobyteus-29's merge `dc9df13941` (2026-11-22, "an Org run is a container of runs"):
- at its first parent `cb5e1c80f3`, EC-01…EC-06 pass (IMP-02a; EC-07 was cut off there by the app restart, so it has no result on that commit);
- at `dc9df13941`, EC-06 fails the same way (IMP-02b).

**The decision.** The run is rightly listed: test drift.
- **The contract,** `agent_episodic_catalog.md`, "Which runs": an agent run is attributed by "the run metadata of an agent run (delegated or not)".
- **CM-3:** an Org's agent is a unit run of its own.
- **How discovery reaches it:** `run-folder-discovery.ts` `discover()` takes Org members first, from the Org's tree. With O3's tree damaged, the unit isn't found there, so `agentRuns()` reaches it as `agents/<O3writer>`, and its readable metadata names D.
- **The damaged Org tree logs nothing** (IMP-01's evidence: `o3Warnings: []`). The units no longer live in the Org's folder, so the tree leaves no run folder out.

**The test now** (`aca4db437e`):
- **Damage:** EC-06 damages what hides an Org unit's run today, the writer unit's own `run_metadata.json`. It expects the `RUN_FOLDER_DISCOVERY_RECORD_UNREADABLE` warning naming `agent:<O3writer>` with `run_metadata.json`.
- **The Team case is unchanged:** T3's damaged Team tree still hides its member and warns.
- **The header and title** say what each damage hides.
- **The contract doc** gained one sentence: an Org container's unreadable tree leaves no run out today; an Org agent unit is hidden by its own unreadable metadata.
- **IMP-04:** the whole file passes 7/7 alone, and the O3 warning names the unit's `run_metadata.json`.

### EC-05: its own cause, fixed under SR-003 (REQ-001, REQ-004, AC-006)

**The cause** (IR-001's evidence IMP-03; the Solution Designer's reading in SR-003; reproduced red by the new tests):
- An Org's direct-agent unit lives in `agents/<unit>/` and a Team unit in `agent_teams/<unit>/`.
- So `RunFolderDiscovery.rootOf` mapped a unit's journal change to an agent or team root, and the catalog's refresh (`findRunsOfRoot` of that root) named the run by its definition, with subject AGENT.
- The start pass (`findRuns()`, Org members first) names the same run as its Org's member (`manager`).
- So a catalog's title flipped with whichever pass wrote last. EC-05 saw it only when that unit was the newest run, because of the same-minute tie.
- An Org delete also missed entries that a refresh had re-rooted.

**The fix** (`74bf2a3a59`, `d4bf21186d`):
- `rootOf` (now async; its one caller is the catalog) returns the root the full pass reports the folder under.
  - For an Org's unit run, that is the Org, when the run's own record names it (`containedIn`: the agent run's metadata, or the Team tree for a Team unit's member), the Org is admitted and its tree lists the run.
  - Otherwise it is the family root, which covers a damaged or unadmitted Org (EC-06 unchanged).
  - A record read that fails also falls back to the family root, as the full pass's guarded sources do.
- `EpisodicCatalog.journalChanged` awaits it. A failure there is logged as `EPISODIC_CATALOG_REFRESH_FAILED`, and the change waits for the next one.
- The start pass, the Memory page and memory search are unchanged; they use `findRuns()` only. Delegated runs need nothing: today's trees list only configured members (`executionKind` is `"configured"`), so a delegated run is an agent run in both passes.
- The contract doc gained one sentence under "Journal change".

**Proof:**
- **Red on the base code (IMP-05):**
  - `run-folder-discovery-root-of.test.ts`: for each fixture folder, `findRunsOfRoot(rootOf(f))` gives `f` the full pass's record. The fixtures are an agent run; a delegated run; a Team member; an Org's direct unit and Team unit's member with the Org active and archived; a damaged Org container; an unadmitted Org (real stores). The test also checks the family-root fallback.
  - `episodic-catalog-org-unit-refresh.test.ts`: a unit's journal change keeps its catalog as the start pass wrote it. On the base, the title became `org_one-analyst-def` instead of `analyst`. After that refresh, an Org delete removes the units' entries.
- **Green:** both pass after the fix, and the three unit suites they belong to pass 272/272 (IMP-09).
- **EC-05:**
  - before the fix it failed 3 of 6 at the base (IMP-03);
  - after the fix the whole file passed 7/7 four times (IMP-07 runs 1–3 at `74bf2a3a59`, IMP-08 at `d4bf21186d`), each with EC-05 writing exactly the expected catalogs.
  - H's title is still `manager` in some runs and `EC Host …` in others, because H's runs tie in the same minute. That is the contract's rule ("the newest run's name"), and it no longer changes within a run.

### 527 (REQ-002, AC-003)

- **Since SR-003**, a catalog's title no longer changes across a start or a refresh without a data change. It still follows the newest run's name: when an agent's runs start in the same minute, its name may be its Org member name or its definition's name.
- **The feature isn't built:** autobyteus-527 ("agents and the memory maintenance team use the episodic catalog", part of 530) is still a TODO Task, and no code in the repository reads the catalogs; agents read them as files.
- **When built, it will see two things:**
  - each agent's catalog now lists that agent's Org agent unit runs, as the contract says;
  - A maintainer should identify an agent by its catalog folder (the definition id), not by its title.
- **This needs to reach 527's owner** through the PM (REQ-002).

### The comment (REQ-003, AC-004; SR-002)

- **What changed:** the GraphQL `TaskRoot.topRun` field comment (`autobyteus-server-ts/src/api/graphql/types/project-tasks.ts`) now carries the wording 696 gave `models.ts` and `projects.md`: the top of the delegation tree, or, when that top is a unit run of an Org (CM-3), the Org run that holds the unit (`listedTopRunOf`). Comment only, in its own commit `7e56118ea8`.
- **No TESTING.md change** (SR-002): `git diff --name-only 251999bb7f HEAD` lists no TESTING.md.

## Routing Classification (Mandatory)

- Task size: `Medium` (SR-003); architecture risk: `Low`. Confirmed: one owner pair (discovery and the catalog), no stored data, one consumer of the scoped path.
- New design impact or escalation trigger: none open. `rootOf` needed no new store or index, and the full pass names a unit the same way in every fixture state.
- Lightweight self-review (direct route), done:
  - one behavior change, which I fixed in `d4bf21186d`: `rootOf` could newly fail, which would have dropped a refresh, so it now falls back to the family root;
  - the error path of the fire-and-forget handler is kept;
  - no other caller of discovery's `rootOf`; the other `rootOf` calls belong to the running-agents registry;
  - no dead code.
- Route: `/api_e2e_engineer`.

## Reviewed Behavior Implementation Trace

| Behavior ID | Change / Preserved Outcome | Path / Key Files | Result |
| --- | --- | --- | --- |
| REQ-001 EC-06 | The claim kept: a damaged record that hides a run leaves it out with a warning, using what hides an Org unit today | `tests/e2e/memory/episodic-catalog.e2e.test.ts` (EC-06), `docs/modules/agent_episodic_catalog.md` | 7/7 (IMP-04); red commit `dc9df13941` (IMP-02a/b) |
| REQ-001 / REQ-004 EC-05 | A refresh names a run as the start pass does | `src/agent-memory/services/run-folder-discovery.ts` (`rootOf`, `containingOrgOf`, `familyRootOf`), `src/agent-episodic-catalog/services/episodic-catalog.ts` (`journalChanged`), contract doc | AC-006 tests red (IMP-05), then green (IMP-09); EC-05 4/4 (IMP-07, IMP-08) |
| REQ-002 | 527 stated | — | above |
| REQ-003 / AC-004 | The `topRun` comment; no TESTING.md | `src/api/graphql/types/project-tasks.ts` | `7e56118ea8` |

## Checks Run

| Check ID | Command Or Steps | Commit Tested | Environment | Result | Evidence |
| --- | --- | --- | --- | --- | --- |
| IMP-00 | install (filtered) and the server's build | `251999bb7f` | macOS | Pass | `evidence/implementation/IMP-00-setup-build.log` |
| IMP-01 | the whole file, gated (`RUN_AGY_FAILURE_E2E=1`, the scripted AGY CLI), `env -i` | `251999bb7f` | env -i | EC-06 Fail; others Pass | `IMP-01-base.txt`, `IMP-01-base/` |
| IMP-02a | the file at 29's first parent, its own build | `cb5e1c80f3` | env -i | EC-01…EC-06 Pass (EC-07 cut off by the app restart) | `IMP-02a-before-29.txt` |
| IMP-02b | the file at 29's merge, its own build | `dc9df13941` | env -i | EC-05 and EC-06 Fail | `IMP-02b-at-29.txt` |
| IMP-02c | EC-01…EC-05 at 29's merge with a throwaway probe (not committed) | `dc9df13941` | env -i | EC-05 Pass that run | `IMP-02c-ec05-at-29-probe.txt` |
| IMP-03 | EC-01…EC-05 at the base, six times, with a throwaway probe (not committed) | `251999bb7f` | env -i | EC-05 failed 3 of 6; each failure is H's title | `IMP-03-ec05-probe.txt` |
| IMP-04 | the whole file, alone | `aca4db437e` (server built at `251999bb7f`, the same source) | env -i | 7/7 Pass | `IMP-04-fixed.txt`, `IMP-04-fixed/` |
| IMP-05 | the two AC-006 tests on the base code | `251999bb7f` source + the new tests | macOS | 2 Fail (expected red) | `IMP-05-ac006-red.txt` |
| IMP-06 | the server's build | `74bf2a3a59` | macOS | Pass | `IMP-06-build.log` |
| IMP-07 | the whole file, three times in a row | `74bf2a3a59` | env -i | 7/7 each | `IMP-07-run1…3.txt`, `IMP-07-run1…3/` |
| IMP-08 | the build, then the whole file | `d4bf21186d` | env -i | 7/7 | `IMP-08-build.log`, `IMP-08-final.txt`, `IMP-08-final/` |
| IMP-09 | unit suites agent-memory, agent-episodic-catalog, memory-search (the AC-006 tests included); narrow tsc of the changed files | `d4bf21186d` | macOS | 272/272; tsc exit 0 | `IMP-09-unit.txt` |

- Not run: the whole server E2E run and the whole unit suite (API/E2E's, AC-002's first half).
- IMP-04 (EC-06, at `aca4db437e`) is superseded by IMP-07 and IMP-08, which ran the whole file, EC-06 included, on the fix.
- Load: one run at a time; the 1-minute load was 13–54 from other work.
- No Docker; synthetic data only; the probes were removed (`git status` clean before each commit).

## Commits

- `aca4db437e`: test and contract doc (EC-06).
- `7e56118ea8`: the `topRun` comment, alone.
- `74bf2a3a59`: SR-003's fix with its tests and the contract sentence; `d4bf21186d`: the family-root fallback and its test.
- The evidence is committed with these documents.
