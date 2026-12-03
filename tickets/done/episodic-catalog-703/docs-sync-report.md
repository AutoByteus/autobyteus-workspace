# Docs Sync Report — autobyteus-703 (episodic-catalog-703)

## Scope

- Ticket: `episodic-catalog-703` (Project Task `autobyteus-703`, requested by `/project_task_manager`).
- Trigger: API/E2E `API-REV-001` (`Pass`, 95 %), direct route, `task_size: Medium`, `architectural_risk: Low`. Code review: `Not Applicable` (direct route).
- Bootstrap base reference: `251999bb7f` (the ticket's merge base).
- Integrated base reference used for docs sync: `origin/personal` `d3205f3ec9`, merged into the delivery branch as `2b03967ce7` (98 base commits); then `d05a365fff` as `3324f0c626` (20 commits, autobyteus-45; none touches a doc this ticket changed or reviewed except `TESTING.md`, which the ticket does not change).
- Post-integration verification reference: `evidence/delivery/DEL-01` to `DEL-13` (see `release-deployment-report.md`, the rerun plan and "Second base move").

## Why Docs Were Updated

- Summary: the ticket fixes how the episodic catalog names a run after a journal change (an Org unit's run is refreshed as its Org's member, exactly as the start pass reports it), and repairs one test (EC-06) that had drifted since autobyteus-29. Implementation already updated the catalog's own module doc. Delivery checked the other long-lived docs that describe the same mechanism and added one sentence where a reader of the Memory page's doc would otherwise not learn that a refresh and the start pass now agree.
- Why this should live in long-lived project docs: the rule "a refresh reports a run exactly as the start pass does" is a property of the catalog that later work (autobyteus-527, which will read catalogs) relies on.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/agent_episodic_catalog.md` | the catalog's contract: "Which runs", "Journal change" | `Updated` (by implementation, `aca4db437e`, `74bf2a3a59`) | Two sentences: an Org container's unreadable tree leaves no run out and logs nothing; what hides an Org unit's run is its own unreadable metadata. And `rootOf` is the root the start pass reports the folder under, so a refresh names a run as the start pass does. Delivery read both against the code (`run-folder-discovery.ts`: `rootOf`, `containingOrgOf`, `familyRootOf`; `episodic-catalog.ts`: `journalChanged`) and found them accurate. |
| `autobyteus-server-ts/docs/modules/agent_memory.md` | "Independent Agents": the Memory page's local read of the catalog | `Updated` (delivery) | One sentence added: a journal change refreshes a run's entry as the start pass reports it, so a card's recorded name and an episode's `subject` and `place` (read from the entry's root: `candidateFromCatalog`, `subjectOf`, `placeOf`) do not depend on which pass wrote last. Source: API/E2E's finding that the Memory page reads the catalog's entries on the local node (the implementation handoff said it uses `findRuns()` only; that holds only for a remote node). The sentence rests on reading the code; no test drives the Memory page for an Org unit after a refresh. |
| `autobyteus-server-ts/docs/modules/memory_search.md` | names `RunFolderDiscovery` "which the episodic catalog shares" | `No change` | Memory search uses `findRuns()` only; `rootOf` and `findRunsOfRoot` have one caller, the catalog (checked in the design and again by delivery with `git grep`). |
| `autobyteus-server-ts/docs/modules/run_history.md` | the delete owners tell the catalog | `No change` | Still true; an Org delete now also removes the units' entries after a refresh (proven by a unit test, `episodic-catalog-org-unit-refresh.test.ts`). |
| `autobyteus-server-ts/docs/modules/agent_work_journal.md` | "the catalog follows `onJournalChanged`" | `No change` | Unchanged mechanism. |
| `autobyteus-server-ts/docs/modules/projects.md` | the `topRun` wording the ticket's comment copies | `No change` | The GraphQL comment now carries the wording the module doc already had (autobyteus-696). Comment only (`7e56118ea8`); the GraphQL schema is unchanged. |
| `autobyteus-web/docs/memory.md`, `GLOSSARY.md` ("Episodes") | Memory page wording | `No change` | Say only that episodes come from the catalog; still true. |
| `DESIGN.md` | project design rules | `No change` | Reviewed, nothing in this change contradicts it. The invariant the fix rests on (a scoped read must return the record the full read returns for the same folder) is a candidate design case for the Solution Designer; delivery does not write design cases (see "Proposals"). |
| `TESTING.md` | testing guideline | `No change` | Reviewed. The five wordings that were once part of this Task are held for the founder (SR-002) and are not in this branch; delivery did not touch TESTING.md. The file's "Derived episodic catalog" paragraph (`memory/episodic/` is derived and rebuilt at start) stays true and is what the release note's "rewritten at the next start" rests on. |
| `RELEASE.md` | release guide | `No change` | Followed as written; no release requested. |
| `docs/design-cases.md` | the Solution Designer's design cases | `No change` | This ticket adds none. Last case on `origin/personal` `d3205f3ec9`: Case 38 (autobyteus-721). |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/agent_episodic_catalog.md` | Behavior contract | see above (implementation's edits, kept) | the fix and EC-06's decision |
| `autobyteus-server-ts/docs/modules/agent_memory.md` | Behavior note | one sentence in "Independent Agents", `This node (LOCAL)` | the Memory page reads the entries the fix keeps stable |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| A refresh and the start pass name a run the same way | `rootOf` returns the root the full pass reports a folder under (an Org's unit run under its Org when its own record names it, the Org is admitted and its tree lists it; otherwise the family root). Before, an Org unit's journal change refreshed an agent root and named the run by its definition. | `design-spec.md` SR-003, `implementation-handoff.md` | `agent_episodic_catalog.md` ("Journal change"), `agent_memory.md` |
| EC-06's damage | Since autobyteus-29 an Org's units are runs of their own; a damaged Org container's tree hides none of them. The record that hides an Org agent unit's run is its own `run_metadata.json`. | `implementation-handoff.md` (EC-06), IMP-01, IMP-02a/b | `agent_episodic_catalog.md` ("Which runs") |
| autobyteus-527 | The feature is not built; when it reads catalogs it will see an agent's Org unit runs listed, and should identify an agent by its catalog folder (the definition id), not by its title | `implementation-handoff.md` (527) | not promoted: 527's owner is told through the PM (REQ-002, the Solution Designer's) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| a synchronous `RunFolderDiscovery.rootOf` that mapped an Org unit's folder to an agent or team root | an async `rootOf` that returns the full pass's root | `agent_episodic_catalog.md` |
| EC-06's damaged Org container tree as the damage that hides an Org unit's run | the unit's own damaged `run_metadata.json` | `agent_episodic_catalog.md` ("Which runs"), the test's header |

A grep of the long-lived docs for `rootOf` and `findRunsOfRoot` finds the catalog doc's line and two unrelated `RunningAgents.rootOf` lines (`agent_communication.md`, `remote_collaboration.md`), which name a different class.

## Proposals (not made; for the Solution Designer and the founder)

- **A design case** (the Solution Designer's call): "A scoped read must return the same record as the full read for the same folder." Autobyteus-703's EC-05 flipped a catalog's title because the full pass and a refresh of one root each named the same Org unit's run on their own rules. It would take the next free number at the time (`origin/personal` `d3205f3ec9` ends at Case 38; autobyteus-708's held Round 2 also needs one).
- No change to `TESTING.md`, `DESIGN.md` or `RELEASE.md` is proposed by delivery.

## No-Impact Decision

Not used: two docs were reviewed as needing text (the catalog's, by implementation; the Memory page's, by delivery).

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket to `tickets/done/`, verify the final tree, finalize.
- Notes: the held TESTING.md wordings (SR-002) are not delivered here; the handoff summary says so.
