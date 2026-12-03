# Implementation Handoff

## Upstream Artifact Package

- Route: direct (`Small` / `Low`), scope SR-002. This round ends with a **Design Impact** for EC-05 (below), so it goes to `/solution_designer`.
- Requirements doc: `tickets/in-progress/episodic-catalog-703/requirements-doc.md` (REQ-001…003, AC-001…005; SR-002: no TESTING.md change).
- Investigation notes: `investigation-notes.md`. Design spec: `design-spec.md`. Solution revision record: `solution-revision-record.md` (SR-001, SR-002).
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

### EC-05: its own cause, a product-side one → Design Impact (REQ-001)

**What changes.** At the built server's first start, EC-05 sometimes finds one extra catalog written: H's.
- The probe (IMP-03) caught three failures in six runs, and IMP-02b one at 29's merge.
- In every failure **the only change is H's title line**: `# Episodic catalog: ec-host-<suffix>` became `# Episodic catalog: manager`.

**Why** (IMP-03, runs c1–c3, with H's runs and the run-history index):
- **The title rule:** the title is the newest run's agent name as discovery reports it (contract "Header name"; `catalog-markdown-renderer.ts` `agentNameOf`).
- **The tie:** H's four runs start within the same minute, so which one is newest changes from run to run.
  - c1: the newest is `T1manager`, a Team member, named `manager` both times;
  - c2: the newest is `H`, a standalone run, named by its history row `EC Host …` both times;
  - c3: the newest is `O1manager`, an **Org agent unit**.
- **What flips the name in c3:**
  - Before the start, in the test's server process, `O1manager` was reported through the `agents/` path. It had no history row, so it was named by its definition id, `ec-host-<suffix>`.
  - After the built server's start, it was reported through its Org's tree (`discover()` takes Org members first), so it was named by its member address, `manager`.
  - Same run, no data change: the catalog is rewritten.
- **The tie only decides whether the unit is the newest run.** The fault is that an Org agent unit is named two ways, depending on whether discovery locates it through its Org at that moment.
  - In c3 the index after the start had history rows for `O1manager` and `O3manager` (`EC Host …`) that it lacked before. So the run-history index also differs between the test's server and the built server's first start.
- **Since when:** this exists only since autobyteus-29, when Org agent units became runs in `agents/`. It failed at `dc9df13941` (IMP-02b) and passed once at its first parent (IMP-02a; one run, so that pass doesn't prove it).

**Why it's a Design Impact, not a test change:**
- **The claim at stake:** EC-05 proves AC-007 b, "exactly those catalogs are brought up to date". A catalog rewritten at a start with no data change breaks that claim; it isn't test drift.
- **What a fix must decide:** which name an Org agent unit's run carries (its member name, as an Org member, or its history row or definition id, as an agent run), and that discovery reports it the same way in every server process. That's a decision about discovery and the run-history index, beyond a small fix.
- **Not yet found:** why the test's server process didn't locate `O1manager` through its Org. O1 was archived in EC-03; the Org's package admission or location index in that process is a likely candidate, but I didn't check it.
- **No product code was changed.**

### 527 (REQ-002, AC-003)

- **The feature isn't built:** autobyteus-527 ("agents and the memory maintenance team use the episodic catalog", part of 530) is still a TODO Task, and no code in the repository reads the catalogs; agents read them as files.
- **When built, it will see two things:**
  - each agent's catalog now lists that agent's Org agent unit runs, as the contract says;
  - EC-05's cause can flip a catalog's title, and its `index.md` name, between an Org member name (`manager`) and the agent's definition name or id across a restart. A maintainer should therefore identify an agent by its catalog folder (the definition id), not by the title.
- **This needs to reach 527's owner** through the PM (REQ-002).

### The comment (REQ-003, AC-004; SR-002)

- **What changed:** the GraphQL `TaskRoot.topRun` field comment (`autobyteus-server-ts/src/api/graphql/types/project-tasks.ts`) now carries the wording 696 gave `models.ts` and `projects.md`: the top of the delegation tree, or, when that top is a unit run of an Org (CM-3), the Org run that holds the unit (`listedTopRunOf`). Comment only, in its own commit `7e56118ea8`.
- **No TESTING.md change** (SR-002): `git diff --name-only 251999bb7f HEAD` lists no TESTING.md.

## Routing Classification (Mandatory)

- Task size: `Small`; architecture risk: `Low`. Confirmed for EC-06 and the comment.
- New design impact or escalation trigger: **EC-05**, a product-side inconsistency since autobyteus-29 (above).
- Route: `Design Impact` to `/solution_designer`.

## Reviewed Behavior Implementation Trace

| Behavior ID | Change / Preserved Outcome | Path / Key Files | Result |
| --- | --- | --- | --- |
| REQ-001 EC-06 | The claim kept: a damaged record that hides a run leaves it out with a warning, using what hides an Org unit today | `tests/e2e/memory/episodic-catalog.e2e.test.ts` (EC-06), `docs/modules/agent_episodic_catalog.md` | 7/7 (IMP-04); red commit `dc9df13941` (IMP-02a/b) |
| REQ-001 EC-05 | Cause named | — | Design Impact (IMP-03) |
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

- Not run: the whole server E2E run (API/E2E's, AC-002's first half). EC-05 can still fail there by chance until the Design Impact is decided.
- Load: one run at a time; the 1-minute load was 13–54 from other work.
- No Docker; synthetic data only; the probes were removed (`git status` clean before each commit).

## Commits

- `aca4db437e`: test and contract doc (EC-06).
- `7e56118ea8`: the `topRun` comment, alone.
- The evidence is committed with these documents.
