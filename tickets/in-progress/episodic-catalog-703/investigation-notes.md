# Investigation Notes

## Meta

- Package: `episodic-catalog-703`. Task autobyteus-703: autobyteus-696's urgent FU-003 (`autobyteus-server-ts/tests/e2e/memory/episodic-catalog.e2e.test.ts` EC-06 deterministic, EC-05 once; also seen by autobyteus-219, FU-219-01). The Task also carries six wording items, decided by the PM, for one docs commit with this merge.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/episodic-catalog-703`, branch `codex/episodic-catalog-703`, base `origin/personal` @ `251999bb7f`.

## The lead (code read; to prove)

- **EC-06** builds every catalog from a start with no `episodic/`, and leaves damaged Team and Org trees out with a warning. Its setup (in EC-03, `test.ts:~460–470`):
  - `T3` is a Team run whose tree EC-06 damages, with D as its mate;
  - `O3` is an **Org run whose tree EC-06 damages, with D as its writer**.
- **Since autobyteus-29** (`dc9df13941`, 2026-11-22; CM-3), an Org's direct agent is a **unit run of its own** in `memory/agents/<unit>/`, with its own `run_metadata.json` naming its agent definition.
- The catalog contract attributes an agent run by its own run metadata (`docs/modules/agent_episodic_catalog.md:95`: "the run metadata of an agent run (delegated or not)").
- So damaging the **container's** tree no longer hides the writer's run. The catalog lists it, which gives **7 where the case expects 6**, matching 219's "an `agents/` journal of a team member's run is listed". The test was written on 2026-11-17/18, before 29.
- **The likely decision:** test drift, with the product right under CM-3. EC-06 then needs to damage what *does* hide an Org unit's run today (the unit's own `run_metadata.json`), so its "damaged records are left out with a warning" claim stays proven.
- **To prove:** the bisect, green just before `dc9df13941` and red at it. The clock, trace and stamping commits of 2026-11-23/24 and the 646/677 work are the other suspects.
- **EC-05's** single extra `ec-host-*/catalog.md` write in a whole run may be the same cause, or an ordering effect. Check both.

## Wording items

**SR-002 (PM, 2026-12-03):** items 1, 2, 3, 4 and 6 change TESTING.md, a project rule file, and need the founder's own yes. The PM withdrew his approval in the founder's name. They are HELD and are not part of this merge. Only item 5 (a code comment, not a rule) goes with 703.

1. TESTING.md "Fresh-start build": `scripts/tests/**` is not a fresh-start build input on its own (697's delivery).
2. TESTING.md Rule 11 also names the Windows smoke `scripts/tests/windows/` (697).
3. TESTING.md: a test that reads or places a server's database takes the path from `serverDatabasePath` (`autobyteus-server-ts/src/config/server-database-location.ts`), never a literal `production.db` (707 FU-707-04).
4. TESTING.md: a change of where something is stored runs the gated suites that touch it before it counts as validated (707; design case 37).
5. `autobyteus-server-ts/src/projects/` GraphQL `TaskRoot.topRun` field comment (`project-tasks.ts`): the wording 696's REQ-004 used in `models.ts` and `projects.md` (704 FU-002).
6. TESTING.md: `test:conversation-order`'s trigger "run-history code changed" reads "code the suite imports" (704 delivery).
